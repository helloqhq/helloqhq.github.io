import {
  compareCells,
  compareKeySortValues,
  getEffectiveHandling,
  getKeySortValue,
  getTableDataSlice,
  resolveColumnTypes,
} from "./table-compare-model.js";

/**
 * Computes word/char-level inline diff segments for the detail inspector.
 * Output: { leftParts: [{ text, type }], rightParts: [{ text, type }] }
 */
export function computeInlineTextDiff(leftText, rightText) {
  const a = String(leftText ?? "");
  const b = String(rightText ?? "");
  if (a === b) {
    return {
      leftParts: a ? [{ text: a, type: "same" }] : [],
      rightParts: b ? [{ text: b, type: "same" }] : [],
    };
  }
  if (!a) {
    return {
      leftParts: [],
      rightParts: [{ text: b, type: "add" }],
    };
  }
  if (!b) {
    return {
      leftParts: [{ text: a, type: "del" }],
      rightParts: [],
    };
  }

  // Trim common prefix & suffix first
  let prefixLen = 0;
  const minLen = Math.min(a.length, b.length);
  while (prefixLen < minLen && a[prefixLen] === b[prefixLen]) {
    prefixLen += 1;
  }
  let suffixLen = 0;
  while (
    suffixLen < minLen - prefixLen &&
    a[a.length - 1 - suffixLen] === b[b.length - 1 - suffixLen]
  ) {
    suffixLen += 1;
  }

  const prefix = a.slice(0, prefixLen);
  const suffix = suffixLen > 0 ? a.slice(a.length - suffixLen) : "";
  const midA = a.slice(prefixLen, a.length - suffixLen);
  const midB = b.slice(prefixLen, b.length - suffixLen);

  // Tokenize by characters for short strings or by words/chunks for longer strings
  const tokenize = (s) => {
    if (s.length <= 240) return Array.from(s);
    return s.match(/\S+|\s+/g) || [s];
  };

  const tokA = tokenize(midA);
  const tokB = tokenize(midB);

  const leftParts = [];
  const rightParts = [];
  if (prefix) {
    leftParts.push({ text: prefix, type: "same" });
    rightParts.push({ text: prefix, type: "same" });
  }

  if (tokA.length * tokB.length > 40000) {
    if (midA) leftParts.push({ text: midA, type: "del" });
    if (midB) rightParts.push({ text: midB, type: "add" });
  } else {
    const m = tokA.length;
    const n = tokB.length;
    const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
    for (let i = m - 1; i >= 0; i -= 1) {
      for (let j = n - 1; j >= 0; j -= 1) {
        if (tokA[i] === tokB[j]) {
          dp[i][j] = dp[i + 1][j + 1] + 1;
        } else {
          dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
        }
      }
    }
    let i = 0;
    let j = 0;
    const pushPart = (arr, text, type) => {
      if (!text) return;
      const last = arr[arr.length - 1];
      if (last && last.type === type) last.text += text;
      else arr.push({ text, type });
    };
    while (i < m && j < n) {
      if (tokA[i] === tokB[j]) {
        pushPart(leftParts, tokA[i], "same");
        pushPart(rightParts, tokB[j], "same");
        i += 1;
        j += 1;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        pushPart(leftParts, tokA[i], "del");
        i += 1;
      } else {
        pushPart(rightParts, tokB[j], "add");
        j += 1;
      }
    }
    while (i < m) {
      pushPart(leftParts, tokA[i], "del");
      i += 1;
    }
    while (j < n) {
      pushPart(rightParts, tokB[j], "add");
      j += 1;
    }
  }

  if (suffix) {
    const pushSuffix = (arr) => {
      const last = arr[arr.length - 1];
      if (last && last.type === "same") last.text += suffix;
      else arr.push({ text: suffix, type: "same" });
    };
    pushSuffix(leftParts);
    pushSuffix(rightParts);
  }

  return { leftParts, rightParts };
}

function buildKeyDescriptors(columns, resolvedTypes, settings) {
  const keyIndices = [];
  for (let i = 0; i < columns.length; i += 1) {
    if (columns[i].isKey) keyIndices.push(i);
  }
  if (keyIndices.length === 0) {
    for (let i = 0; i < columns.length; i += 1) {
      keyIndices.push(i);
    }
  }
  const regional = settings?.regional;
  return keyIndices.map((colIdx) => ({
    colIdx,
    col: columns[colIdx],
    resolvedType: resolvedTypes[colIdx],
    handling: getEffectiveHandling(columns[colIdx], settings),
    direction: columns[colIdx].keyDirection === "desc" ? "desc" : "asc",
    regional,
  }));
}

function buildRowKeyVector(row, side, keyDescriptors) {
  return keyDescriptors.map((kd) => {
    const rawIdx = side === "left" ? kd.col.leftColIndex : kd.col.rightColIndex;
    const rawVal = rawIdx !== null && rawIdx >= 0 ? (row[rawIdx] ?? "") : "";
    return getKeySortValue(rawVal, kd.resolvedType, kd.regional, kd.handling);
  });
}

function compareRowKeyVectors(vecA, vecB, keyDescriptors) {
  for (let i = 0; i < keyDescriptors.length; i += 1) {
    const cmp = compareKeySortValues(vecA[i], vecB[i], keyDescriptors[i].direction);
    if (cmp !== 0) return cmp;
  }
  return 0;
}

function buildRowSignature(row, side, keyDescriptors) {
  if (keyDescriptors.length === 0) return "";
  const parts = keyDescriptors.map((kd) => {
    const rawIdx = side === "left" ? kd.col.leftColIndex : kd.col.rightColIndex;
    const rawVal = rawIdx !== null && rawIdx >= 0 ? (row[rawIdx] ?? "") : "";
    const sv = getKeySortValue(rawVal, kd.resolvedType, kd.regional, kd.handling);
    return `${sv.kind}:${sv.str}`;
  });
  return parts.join("\u0001");
}

function computeRowCloseness(leftRow, rightRow, columns, resolvedTypes, settings) {
  if (!leftRow || !rightRow || columns.length === 0) return 0;
  let score = 0;
  let weightTotal = 0;
  const regional = settings?.regional;
  for (let i = 0; i < columns.length; i += 1) {
    const col = columns[i];
    if (col.leftColIndex === null || col.rightColIndex === null) continue;
    const lv = leftRow[col.leftColIndex] ?? "";
    const rv = rightRow[col.rightColIndex] ?? "";
    const weight = col.isKey ? 2 : 1;
    weightTotal += weight;
    if (lv === "" && rv === "") {
      score += 0.25 * weight;
      continue;
    }
    const handling = getEffectiveHandling(col, settings);
    const cmp = compareCells(lv, rv, handling, resolvedTypes[i], regional);
    if (cmp.status === "same") {
      score += weight;
    } else if (cmp.status === "minor") {
      score += 0.75 * weight;
    } else if (lv && rv) {
      // Partial string overlap bonus
      const a = lv.toLowerCase();
      const b = rv.toLowerCase();
      if (a.includes(b) || b.includes(a)) score += 0.35 * weight;
    }
  }
  return weightTotal > 0 ? score / weightTotal : 0;
}

function alignSorted(leftRows, rightRows, columns, resolvedTypes, settings) {
  const keyDescriptors = buildKeyDescriptors(columns, resolvedTypes, settings);
  const leftEntries = leftRows.map((row, idx) => ({
    idx,
    vec: buildRowKeyVector(row, "left", keyDescriptors),
  }));
  const rightEntries = rightRows.map((row, idx) => ({
    idx,
    vec: buildRowKeyVector(row, "right", keyDescriptors),
  }));

  leftEntries.sort((a, b) => {
    const c = compareRowKeyVectors(a.vec, b.vec, keyDescriptors);
    return c !== 0 ? c : a.idx - b.idx;
  });
  rightEntries.sort((a, b) => {
    const c = compareRowKeyVectors(a.vec, b.vec, keyDescriptors);
    return c !== 0 ? c : a.idx - b.idx;
  });

  const pairs = [];
  let li = 0;
  let ri = 0;

  while (li < leftEntries.length && ri < rightEntries.length) {
    const cmp = compareRowKeyVectors(leftEntries[li].vec, rightEntries[ri].vec, keyDescriptors);
    if (cmp < 0) {
      pairs.push({ leftIdx: leftEntries[li].idx, rightIdx: null });
      li += 1;
    } else if (cmp > 0) {
      pairs.push({ leftIdx: null, rightIdx: rightEntries[ri].idx });
      ri += 1;
    } else {
      // Collect runs of identical key vectors on both sides
      let lEnd = li + 1;
      while (
        lEnd < leftEntries.length &&
        compareRowKeyVectors(leftEntries[li].vec, leftEntries[lEnd].vec, keyDescriptors) === 0
      ) {
        lEnd += 1;
      }
      let rEnd = ri + 1;
      while (
        rEnd < rightEntries.length &&
        compareRowKeyVectors(rightEntries[ri].vec, rightEntries[rEnd].vec, keyDescriptors) === 0
      ) {
        rEnd += 1;
      }

      const lCount = lEnd - li;
      const rCount = rEnd - ri;
      if (lCount === 1 && rCount === 1) {
        pairs.push({ leftIdx: leftEntries[li].idx, rightIdx: rightEntries[ri].idx });
      } else if (lCount * rCount <= 225) {
        // Greedy best-match pairing within duplicate-key group
        const candidates = [];
        for (let a = li; a < lEnd; a += 1) {
          for (let b = ri; b < rEnd; b += 1) {
            candidates.push({
              a,
              b,
              score: computeRowCloseness(
                leftRows[leftEntries[a].idx],
                rightRows[rightEntries[b].idx],
                columns,
                resolvedTypes,
                settings,
              ),
            });
          }
        }
        candidates.sort((x, y) => y.score - x.score || x.a - y.a || x.b - y.b);
        const usedL = new Set();
        const usedR = new Set();
        const matched = [];
        for (const c of candidates) {
          if (usedL.has(c.a) || usedR.has(c.b)) continue;
          usedL.add(c.a);
          usedR.add(c.b);
          matched.push({ leftIdx: leftEntries[c.a].idx, rightIdx: rightEntries[c.b].idx });
        }
        matched.sort((x, y) => x.leftIdx - y.leftIdx);
        for (const m of matched) pairs.push(m);
        for (let a = li; a < lEnd; a += 1) {
          if (!usedL.has(a)) pairs.push({ leftIdx: leftEntries[a].idx, rightIdx: null });
        }
        for (let b = ri; b < rEnd; b += 1) {
          if (!usedR.has(b)) pairs.push({ leftIdx: null, rightIdx: rightEntries[b].idx });
        }
      } else {
        const common = Math.min(lCount, rCount);
        for (let k = 0; k < common; k += 1) {
          pairs.push({ leftIdx: leftEntries[li + k].idx, rightIdx: rightEntries[ri + k].idx });
        }
        for (let k = common; k < lCount; k += 1) {
          pairs.push({ leftIdx: leftEntries[li + k].idx, rightIdx: null });
        }
        for (let k = common; k < rCount; k += 1) {
          pairs.push({ leftIdx: null, rightIdx: rightEntries[ri + k].idx });
        }
      }
      li = lEnd;
      ri = rEnd;
    }
  }

  while (li < leftEntries.length) {
    pairs.push({ leftIdx: leftEntries[li].idx, rightIdx: null });
    li += 1;
  }
  while (ri < rightEntries.length) {
    pairs.push({ leftIdx: null, rightIdx: rightEntries[ri].idx });
    ri += 1;
  }

  return { pairs, simplified: false };
}

function alignUnaligned(leftLen, rightLen) {
  const maxLen = Math.max(leftLen, rightLen);
  const pairs = new Array(maxLen);
  for (let i = 0; i < maxLen; i += 1) {
    pairs[i] = {
      leftIdx: i < leftLen ? i : null,
      rightIdx: i < rightLen ? i : null,
    };
  }
  return { pairs, simplified: false };
}

function alignStandardRange(leftSigs, rightSigs, lStart, lEnd, rStart, rEnd) {
  const pairs = [];
  let li = lStart;
  let ri = rStart;
  const LOOKAHEAD = 160;

  while (li < lEnd && ri < rEnd) {
    if (leftSigs[li] === rightSigs[ri]) {
      pairs.push({ leftIdx: li, rightIdx: ri });
      li += 1;
      ri += 1;
      continue;
    }

    // Search nearest match within bounded lookahead window
    let bestL = -1;
    let bestR = -1;
    let bestDist = Infinity;

    const maxL = Math.min(lEnd, li + LOOKAHEAD);
    const maxR = Math.min(rEnd, ri + LOOKAHEAD);

    const rightPositions = new Map();
    for (let r = ri; r < maxR; r += 1) {
      if (!rightPositions.has(rightSigs[r])) {
        rightPositions.set(rightSigs[r], r);
      }
    }

    for (let l = li; l < maxL; l += 1) {
      if (l - li >= bestDist) break;
      const rMatch = rightPositions.get(leftSigs[l]);
      if (rMatch !== undefined) {
        const dist = (l - li) + (rMatch - ri);
        if (dist < bestDist) {
          bestDist = dist;
          bestL = l;
          bestR = rMatch;
        }
      }
    }

    if (bestL === -1) {
      pairs.push({ leftIdx: li, rightIdx: null });
      pairs.push({ leftIdx: null, rightIdx: ri });
      li += 1;
      ri += 1;
    } else {
      while (li < bestL) {
        pairs.push({ leftIdx: li, rightIdx: null });
        li += 1;
      }
      while (ri < bestR) {
        pairs.push({ leftIdx: null, rightIdx: ri });
        ri += 1;
      }
    }
  }

  while (li < lEnd) {
    pairs.push({ leftIdx: li, rightIdx: null });
    li += 1;
  }
  while (ri < rEnd) {
    pairs.push({ leftIdx: null, rightIdx: ri });
    ri += 1;
  }
  return pairs;
}

function alignMyersRange(leftSigs, rightSigs, lStart, lEnd, rStart, rEnd) {
  const N = lEnd - lStart;
  const M = rEnd - rStart;
  if (N === 0 && M === 0) return { pairs: [], simplified: false };
  if (N === 0) {
    const p = [];
    for (let j = rStart; j < rEnd; j += 1) p.push({ leftIdx: null, rightIdx: j });
    return { pairs: p, simplified: false };
  }
  if (M === 0) {
    const p = [];
    for (let i = lStart; i < lEnd; i += 1) p.push({ leftIdx: i, rightIdx: null });
    return { pairs: p, simplified: false };
  }

  const MAX_D = Math.min(N + M, 3000);
  const offset = MAX_D;
  let v = new Int32Array(2 * MAX_D + 1);
  v.fill(-1);
  v[offset + 1] = 0;
  const trace = [];
  let foundD = -1;

  for (let d = 0; d <= MAX_D; d += 1) {
    const snapshot = new Int32Array(v);
    trace.push(snapshot);
    for (let k = -d; k <= d; k += 2) {
      let x;
      if (k === -d || (k !== d && v[offset + k - 1] < v[offset + k + 1])) {
        x = v[offset + k + 1];
      } else {
        x = v[offset + k - 1] + 1;
      }
      let y = x - k;
      while (x < N && y < M && leftSigs[lStart + x] === rightSigs[rStart + y]) {
        x += 1;
        y += 1;
      }
      v[offset + k] = x;
      if (x >= N && y >= M) {
        foundD = d;
        break;
      }
    }
    if (foundD !== -1) break;
  }

  if (foundD === -1) {
    return {
      pairs: alignStandardRange(leftSigs, rightSigs, lStart, lEnd, rStart, rEnd),
      simplified: true,
    };
  }

  const reversed = [];
  let x = N;
  let y = M;
  for (let d = foundD; d >= 0; d -= 1) {
    const vPrev = trace[d];
    const k = x - y;
    let prevK;
    if (k === -d || (k !== d && vPrev[offset + k - 1] < vPrev[offset + k + 1])) {
      prevK = k + 1;
    } else {
      prevK = k - 1;
    }
    const prevX = vPrev[offset + prevK];
    const prevY = prevX - prevK;

    while (x > prevX && y > prevY) {
      x -= 1;
      y -= 1;
      reversed.push({ leftIdx: lStart + x, rightIdx: rStart + y });
    }
    if (d > 0) {
      if (x > prevX) {
        x -= 1;
        reversed.push({ leftIdx: lStart + x, rightIdx: null });
      } else if (y > prevY) {
        y -= 1;
        reversed.push({ leftIdx: null, rightIdx: rStart + y });
      }
    }
  }

  reversed.reverse();
  return { pairs: reversed, simplified: false };
}

function longestIncreasingSubsequenceIndices(arr) {
  if (arr.length === 0) return [];
  const tails = [];
  const tailIndices = [];
  const prev = new Int32Array(arr.length).fill(-1);

  for (let i = 0; i < arr.length; i += 1) {
    const val = arr[i].rIdx;
    let lo = 0;
    let hi = tails.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (tails[mid] < val) lo = mid + 1;
      else hi = mid;
    }
    tails[lo] = val;
    tailIndices[lo] = i;
    if (lo > 0) prev[i] = tailIndices[lo - 1];
  }

  const res = [];
  let curr = tailIndices[tailIndices.length - 1];
  while (curr !== -1) {
    res.push(arr[curr]);
    curr = prev[curr];
  }
  res.reverse();
  return res;
}

function alignPatienceRange(leftSigs, rightSigs, lStart, lEnd, rStart, rEnd) {
  const pairs = [];
  let ls = lStart;
  let le = lEnd;
  let rs = rStart;
  let re = rEnd;

  while (ls < le && rs < re && leftSigs[ls] === rightSigs[rs]) {
    pairs.push({ leftIdx: ls, rightIdx: rs });
    ls += 1;
    rs += 1;
  }

  const tail = [];
  while (ls < le && rs < re && leftSigs[le - 1] === rightSigs[re - 1]) {
    le -= 1;
    re -= 1;
    tail.push({ leftIdx: le, rightIdx: re });
  }
  tail.reverse();

  if (ls === le && rs === re) {
    return { pairs: pairs.concat(tail), simplified: false };
  }

  const leftFreq = new Map();
  const leftPos = new Map();
  for (let i = ls; i < le; i += 1) {
    const s = leftSigs[i];
    leftFreq.set(s, (leftFreq.get(s) || 0) + 1);
    leftPos.set(s, i);
  }
  const rightFreq = new Map();
  const rightPos = new Map();
  for (let j = rs; j < re; j += 1) {
    const s = rightSigs[j];
    rightFreq.set(s, (rightFreq.get(s) || 0) + 1);
    rightPos.set(s, j);
  }

  const uniqueMatches = [];
  for (let i = ls; i < le; i += 1) {
    const s = leftSigs[i];
    if (leftFreq.get(s) === 1 && rightFreq.get(s) === 1) {
      uniqueMatches.push({ lIdx: i, rIdx: rightPos.get(s) });
    }
  }

  if (uniqueMatches.length === 0) {
    const sub = alignMyersRange(leftSigs, rightSigs, ls, le, rs, re);
    return {
      pairs: pairs.concat(sub.pairs, tail),
      simplified: sub.simplified,
    };
  }

  const anchors = longestIncreasingSubsequenceIndices(uniqueMatches);
  let simplified = false;
  let curL = ls;
  let curR = rs;

  for (const anchor of anchors) {
    if (curL < anchor.lIdx || curR < anchor.rIdx) {
      const sub = alignPatienceRange(leftSigs, rightSigs, curL, anchor.lIdx, curR, anchor.rIdx);
      if (sub.simplified) simplified = true;
      for (const p of sub.pairs) pairs.push(p);
    }
    pairs.push({ leftIdx: anchor.lIdx, rightIdx: anchor.rIdx });
    curL = anchor.lIdx + 1;
    curR = anchor.rIdx + 1;
  }

  if (curL < le || curR < re) {
    const sub = alignPatienceRange(leftSigs, rightSigs, curL, le, curR, re);
    if (sub.simplified) simplified = true;
    for (const p of sub.pairs) pairs.push(p);
  }

  return { pairs: pairs.concat(tail), simplified };
}

function applyClosenessMatching(pairs, leftRows, rightRows, columns, resolvedTypes, settings) {
  const out = [];
  let i = 0;

  while (i < pairs.length) {
    if (pairs[i].leftIdx !== null && pairs[i].rightIdx !== null) {
      out.push(pairs[i]);
      i += 1;
      continue;
    }

    // Collect contiguous mismatch block of left-only and right-only pairs
    const leftOrphans = [];
    const rightOrphans = [];
    while (
      i < pairs.length &&
      (pairs[i].leftIdx === null || pairs[i].rightIdx === null)
    ) {
      if (pairs[i].leftIdx !== null) leftOrphans.push(pairs[i].leftIdx);
      if (pairs[i].rightIdx !== null) rightOrphans.push(pairs[i].rightIdx);
      i += 1;
    }

    if (
      leftOrphans.length === 0 ||
      rightOrphans.length === 0 ||
      leftOrphans.length * rightOrphans.length > 400
    ) {
      for (const l of leftOrphans) out.push({ leftIdx: l, rightIdx: null });
      for (const r of rightOrphans) out.push({ leftIdx: null, rightIdx: r });
      continue;
    }

    // DP sequence alignment maximizing closeness above threshold (keeps relative order)
    const L = leftOrphans.length;
    const R = rightOrphans.length;
    const MIN_SIMILARITY = 0.38;
    const scores = Array.from({ length: L }, () => new Float32Array(R));
    for (let a = 0; a < L; a += 1) {
      for (let b = 0; b < R; b += 1) {
        const sim = computeRowCloseness(
          leftRows[leftOrphans[a]],
          rightRows[rightOrphans[b]],
          columns,
          resolvedTypes,
          settings,
        );
        scores[a][b] = sim >= MIN_SIMILARITY ? sim : -1;
      }
    }

    const dp = Array.from({ length: L + 1 }, () => new Float32Array(R + 1));
    for (let a = L - 1; a >= 0; a -= 1) {
      for (let b = R - 1; b >= 0; b -= 1) {
        let best = Math.max(dp[a + 1][b], dp[a][b + 1]);
        if (scores[a][b] >= 0) {
          const matchScore = scores[a][b] + dp[a + 1][b + 1];
          if (matchScore > best) best = matchScore;
        }
        dp[a][b] = best;
      }
    }

    let a = 0;
    let b = 0;
    while (a < L && b < R) {
      if (scores[a][b] >= 0 && Math.abs(dp[a][b] - (scores[a][b] + dp[a + 1][b + 1])) < 1e-5) {
        out.push({ leftIdx: leftOrphans[a], rightIdx: rightOrphans[b] });
        a += 1;
        b += 1;
      } else if (dp[a + 1][b] >= dp[a][b + 1]) {
        out.push({ leftIdx: leftOrphans[a], rightIdx: null });
        a += 1;
      } else {
        out.push({ leftIdx: null, rightIdx: rightOrphans[b] });
        b += 1;
      }
    }
    while (a < L) {
      out.push({ leftIdx: leftOrphans[a], rightIdx: null });
      a += 1;
    }
    while (b < R) {
      out.push({ leftIdx: null, rightIdx: rightOrphans[b] });
      b += 1;
    }
  }

  return out;
}

/**
 * Full comparison pipeline: resolves column types, aligns rows, evaluates cells, aggregates stats.
 */
export function compareTables({ leftTable, rightTable, columns, settings }) {
  const { rows: leftRows, startPhysicalRow: leftStartPhys } = getTableDataSlice(leftTable);
  const { rows: rightRows, startPhysicalRow: rightStartPhys } = getTableDataSlice(rightTable);
  const resolvedTypes = resolveColumnTypes(columns, leftRows, rightRows, settings);

  const mode = settings?.alignmentMode || "sorted";
  let alignRes;

  if (mode === "sorted") {
    alignRes = alignSorted(leftRows, rightRows, columns, resolvedTypes, settings);
  } else if (mode === "unaligned") {
    alignRes = alignUnaligned(leftRows.length, rightRows.length);
  } else {
    const keyDescriptors = buildKeyDescriptors(columns, resolvedTypes, settings);
    const leftSigs = leftRows.map((r) => buildRowSignature(r, "left", keyDescriptors));
    const rightSigs = rightRows.map((r) => buildRowSignature(r, "right", keyDescriptors));

    // Trim common prefix & suffix for speed
    let prefix = 0;
    const minLen = Math.min(leftSigs.length, rightSigs.length);
    while (prefix < minLen && leftSigs[prefix] === rightSigs[prefix]) {
      prefix += 1;
    }
    let suffix = 0;
    while (
      suffix < minLen - prefix &&
      leftSigs[leftSigs.length - 1 - suffix] === rightSigs[rightSigs.length - 1 - suffix]
    ) {
      suffix += 1;
    }

    const headPairs = [];
    for (let i = 0; i < prefix; i += 1) {
      headPairs.push({ leftIdx: i, rightIdx: i });
    }
    const tailPairs = [];
    for (let s = suffix; s > 0; s -= 1) {
      tailPairs.push({
        leftIdx: leftSigs.length - s,
        rightIdx: rightSigs.length - s,
      });
    }

    const lEnd = leftSigs.length - suffix;
    const rEnd = rightSigs.length - suffix;
    let midRes;

    if (mode === "myers") {
      midRes = alignMyersRange(leftSigs, rightSigs, prefix, lEnd, prefix, rEnd);
    } else if (mode === "patience") {
      midRes = alignPatienceRange(leftSigs, rightSigs, prefix, lEnd, prefix, rEnd);
    } else {
      midRes = {
        pairs: alignStandardRange(leftSigs, rightSigs, prefix, lEnd, prefix, rEnd),
        simplified: false,
      };
    }

    let combinedPairs = headPairs.concat(midRes.pairs, tailPairs);
    if (settings?.closenessMatching) {
      combinedPairs = applyClosenessMatching(
        combinedPairs,
        leftRows,
        rightRows,
        columns,
        resolvedTypes,
        settings,
      );
    }
    alignRes = { pairs: combinedPairs, simplified: midRes.simplified };
  }

  const ignoreUnimportant = Boolean(settings?.ignoreUnimportant);
  const regional = settings?.regional;
  const colHandlings = columns.map((c) => getEffectiveHandling(c, settings));

  const columnDiffCounts = new Array(columns.length).fill(0);
  const columnMinorCounts = new Array(columns.length).fill(0);

  let sameCount = 0;
  let minorCount = 0;
  let diffCount = 0;
  let leftOnlyCount = 0;
  let rightOnlyCount = 0;

  const evaluatedRows = alignRes.pairs.map((pair, alignedIndex) => {
    const hasLeft = pair.leftIdx !== null;
    const hasRight = pair.rightIdx !== null;
    const leftRow = hasLeft ? leftRows[pair.leftIdx] : null;
    const rightRow = hasRight ? rightRows[pair.rightIdx] : null;

    const cells = columns.map((col, cIdx) => {
      const lv =
        hasLeft && col.leftColIndex !== null && col.leftColIndex >= 0
          ? (leftRow[col.leftColIndex] ?? "")
          : "";
      const rv =
        hasRight && col.rightColIndex !== null && col.rightColIndex >= 0
          ? (rightRow[col.rightColIndex] ?? "")
          : "";

      if (!hasLeft) {
        return {
          leftValue: "",
          rightValue: rv,
          status: "right-only",
          effectiveStatus: "right-only",
          reason: "right-only",
          delta: null,
        };
      }
      if (!hasRight) {
        return {
          leftValue: lv,
          rightValue: "",
          status: "left-only",
          effectiveStatus: "left-only",
          reason: "left-only",
          delta: null,
        };
      }
      if (col.leftColIndex === null || col.rightColIndex === null) {
        // Unmapped column on one side
        const status = colHandlings[cIdx].unimportant ? "minor" : "diff";
        const effectiveStatus = status === "minor" && ignoreUnimportant ? "same" : status;
        if (effectiveStatus === "diff") columnDiffCounts[cIdx] += 1;
        else if (effectiveStatus === "minor") columnMinorCounts[cIdx] += 1;
        return {
          leftValue: lv,
          rightValue: rv,
          status,
          effectiveStatus,
          reason: col.leftColIndex === null ? "unmapped-left" : "unmapped-right",
          delta: null,
        };
      }

      const res = compareCells(lv, rv, colHandlings[cIdx], resolvedTypes[cIdx], regional);
      const effectiveStatus = res.status === "minor" && ignoreUnimportant ? "same" : res.status;
      if (effectiveStatus === "diff") columnDiffCounts[cIdx] += 1;
      else if (effectiveStatus === "minor") columnMinorCounts[cIdx] += 1;

      return {
        leftValue: lv,
        rightValue: rv,
        status: res.status,
        effectiveStatus,
        reason: res.reason,
        leftParsed: res.leftParsed,
        rightParsed: res.rightParsed,
        delta: res.delta,
      };
    });

    let rowStatus = "same";
    let rowEffectiveStatus = "same";
    if (!hasLeft) {
      rowStatus = "right-only";
      rowEffectiveStatus = "right-only";
      rightOnlyCount += 1;
    } else if (!hasRight) {
      rowStatus = "left-only";
      rowEffectiveStatus = "left-only";
      leftOnlyCount += 1;
    } else {
      let hasDiff = false;
      let hasMinor = false;
      for (let c = 0; c < cells.length; c += 1) {
        if (cells[c].status === "diff") hasDiff = true;
        else if (cells[c].status === "minor") hasMinor = true;
      }
      rowStatus = hasDiff ? "diff" : hasMinor ? "minor" : "same";
      rowEffectiveStatus =
        rowStatus === "minor" && ignoreUnimportant ? "same" : rowStatus;

      if (rowEffectiveStatus === "diff") diffCount += 1;
      else if (rowEffectiveStatus === "minor") minorCount += 1;
      else sameCount += 1;
    }

    return {
      alignedIndex,
      leftDataIndex: pair.leftIdx,
      rightDataIndex: pair.rightIdx,
      leftPhysicalRow: hasLeft ? leftStartPhys + pair.leftIdx : null,
      rightPhysicalRow: hasRight ? rightStartPhys + pair.rightIdx : null,
      status: rowStatus,
      effectiveStatus: rowEffectiveStatus,
      cells,
    };
  });

  return {
    rows: evaluatedRows,
    stats: {
      totalRows: evaluatedRows.length,
      leftRowCount: leftRows.length,
      rightRowCount: rightRows.length,
      sameCount,
      minorCount,
      diffCount,
      leftOnlyCount,
      rightOnlyCount,
      resolvedTypes,
      columnDiffCounts,
      columnMinorCounts,
      simplified: alignRes.simplified,
    },
  };
}
