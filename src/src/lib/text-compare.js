/** Local text comparison. Row indices always refer to the unchanged input text. */
export const DEFAULT_RULES = Object.freeze({
  algorithm: "standard",
  leadingWhitespace: false,
  embeddedWhitespace: true,
  trailingWhitespace: false,
  caseSensitive: true,
  orphanImportant: true,
  compareEndings: false,
  ignoreComments: false,
  ignoreStrings: false,
  commentStyle: "c",
  grammar: [],
  unimportant: [],
  replacements: [],
  tabSize: 4,
  neverAlign: false,
  independentLines: false,
  skewTolerance: 100,
  closeness: 0.35,
  columns: null,
});

const now = () => globalThis.performance?.now() ?? Date.now();
const linesOf = (text) => (text === "" ? [] : String(text).split("\n"));
const inRanges = (ranges, side, line) =>
  ranges.some((r) => r.side === side && line >= r.from && line <= r.to);

function expression(pattern, flags = "") {
  if (!pattern) return null;
  return new RegExp(
    pattern,
    [...new Set(`${flags.replace(/[gy]/g, "")}g`)].join(""),
  );
}

// Mark lexical elements without deleting offsets so higher-priority grammar can
// explicitly protect an important element inside an otherwise ignored region.
function lexicalLines(lines, rules, format = "") {
  let block = false;
  let quote = "";
  const extension = String(format).toLowerCase().replace(/^.*\./, "");
  const style =
    rules.commentStyle === "auto"
      ? /^(sql)$/.test(extension)
        ? "sql"
        : /^(py|python|sh|bash|rb|ruby|yaml|yml|toml)$/.test(extension)
          ? "hash"
          : /^(html|xml|svg)$/.test(extension)
            ? "html"
            : "c"
      : rules.commentStyle;
  return lines.map((line) => {
    const ignored = new Uint8Array(line.length);
    for (let i = 0; i < line.length; i += 1) {
      const c = line[i];
      const next = line[i + 1];
      if (block) {
        ignored[i] = 1;
        if (block === "html" && line.startsWith("-->", i)) {
          ignored.fill(1, i, i + 3);
          block = false;
          i += 2;
        } else if (block === "c" && c === "*" && next === "/") {
          ignored.fill(1, i, i + 2);
          block = false;
          i += 1;
        }
        continue;
      }
      if (quote) {
        if (quote.length === 3) {
          if (line.startsWith(quote, i)) {
            if (rules.ignoreStrings) ignored.fill(1, i, i + 3);
            quote = "";
            i += 2;
          } else if (rules.ignoreStrings) ignored[i] = 1;
          continue;
        }
        if (rules.ignoreStrings) ignored[i] = 1;
        if (c === "\\" && next) {
          if (rules.ignoreStrings) ignored[i + 1] = 1;
          i += 1;
        } else if (c === quote) quote = "";
        continue;
      }
      if (
        rules.ignoreComments &&
        style === "html" &&
        line.startsWith("<!--", i)
      ) {
        ignored.fill(1, i, i + 4);
        block = "html";
        i += 3;
        continue;
      }
      if (
        rules.ignoreComments &&
        ["c", "sql", "all"].includes(style) &&
        c === "/" &&
        next === "*"
      ) {
        ignored.fill(1, i, i + 2);
        block = "c";
        i += 1;
        continue;
      }
      if (
        rules.ignoreComments &&
        ((["c", "all"].includes(style) && c === "/" && next === "/") ||
          (["sql", "all"].includes(style) && c === "-" && next === "-") ||
          (["hash", "all"].includes(style) && c === "#"))
      ) {
        ignored.fill(1, i);
        break;
      }
      if (c === '"' || c === "'" || c === "`") {
        quote =
          style === "hash" && c !== "`" && line.startsWith(c.repeat(3), i)
            ? c.repeat(3)
            : c;
        if (rules.ignoreStrings) ignored.fill(1, i, i + quote.length);
        i += quote.length - 1;
      }
    }
    // Ordinary string literals do not continue across physical lines.
    if (quote.length === 1 && quote !== "`" && !line.endsWith("\\")) quote = "";
    return ignored;
  });
}

function normalizedLines(lines, side, rules, format) {
  const grammar = rules.grammar
    .map((r) => ({
      re: expression(r.pattern, r.flags),
      important: r.important !== false,
    }))
    .filter((r) => r.re);
  const unimportant = rules.unimportant
    .map((r) => expression(r.pattern, r.flags))
    .filter(Boolean);
  const replacements = rules.replacements.map((r) => ({
    ...r,
    re: r.regex ? expression(r.left, r.flags) : null,
  }));
  const lexical =
    rules.ignoreComments || rules.ignoreStrings
      ? lexicalLines(lines, rules, format)
      : null;
  return lines.map((original, lineIndex) => {
    let line = original;
    if (lexical || grammar.length || unimportant.length) {
      const ignored = lexical?.[lineIndex] ?? new Uint8Array(line.length);
      const claimed = new Uint8Array(line.length);
      for (const { re, important } of grammar) {
        for (const match of line.matchAll(re)) {
          for (let i = match.index; i < match.index + match[0].length; i += 1) {
            if (!claimed[i]) {
              claimed[i] = 1;
              ignored[i] = important ? 0 : 1;
            }
          }
        }
      }
      for (const re of unimportant) {
        for (const match of line.matchAll(re)) {
          for (let i = match.index; i < match.index + match[0].length; i += 1)
            if (!claimed[i]) ignored[i] = 1;
        }
      }
      let retained = "";
      for (let i = 0; i < line.length; i += 1)
        if (!ignored[i]) retained += line[i];
      line = retained;
    }
    for (const r of replacements) {
      if (side === "left" && r.left)
        line = r.regex
          ? line.replace(r.re, r.right ?? "")
          : line.split(r.left).join(r.right ?? "");
    }
    if (Array.isArray(rules.columns) && rules.columns.length) {
      let column = 1;
      let selected = "";
      for (const character of line) {
        const width =
          character === "\t"
            ? Math.max(1, rules.tabSize) -
              ((column - 1) % Math.max(1, rules.tabSize))
            : 1;
        for (let n = 0; n < width; n += 1) {
          if (
            rules.columns.some(
              (r) =>
                r.important !== false &&
                column + n >= r.from &&
                column + n <= r.to,
            )
          )
            selected += character === "\t" ? " " : character;
        }
        column += width;
      }
      line = selected;
    }
    if (!rules.leadingWhitespace) line = line.replace(/^\s+/, "");
    if (!rules.trailingWhitespace) line = line.replace(/\s+$/, "");
    if (!rules.embeddedWhitespace) line = line.replace(/\s+/g, "");
    if (!rules.caseSensitive) line = line.toLocaleLowerCase("und");
    return line;
  });
}

function simpleChanges(a0, a1, b0, b1, out) {
  for (let i = a0; i < a1; i += 1) out.push([i, null]);
  for (let i = b0; i < b1; i += 1) out.push([null, i]);
}

/** Myers shortest-edit-path, storing a bounded trace for backtracking. */
function myers(a, b, a0, a1, b0, b1, out, budget) {
  while (a0 < a1 && b0 < b1 && a[a0] === b[b0]) {
    out.push([a0++, b0++]);
  }
  let suffix = 0;
  while (
    a0 < a1 - suffix &&
    b0 < b1 - suffix &&
    a[a1 - suffix - 1] === b[b1 - suffix - 1]
  )
    suffix += 1;
  const endA = a1 - suffix;
  const endB = b1 - suffix;
  const n = endA - a0;
  const m = endB - b0;
  if (!n || !m) simpleChanges(a0, endA, b0, endB, out);
  else {
    // Disjoint inputs need no path search, including 100,000 completely changed lines.
    const available = new Set(a.slice(a0, endA));
    let common = false;
    for (let j = b0; j < endB && !common; j += 1) common = available.has(b[j]);
    if (!common) simpleChanges(a0, endA, b0, endB, out);
    else {
      const trace = [];
      let v = new Map([[1, 0]]);
      let distance = -1;
      search: for (let d = 0; d <= n + m; d += 1) {
        if (budget.remaining < 2 * d + 1) break;
        budget.remaining -= 2 * d + 1;
        trace.push(v);
        const next = new Map();
        for (let k = -d; k <= d; k += 2) {
          const down = v.get(k + 1) ?? -Infinity;
          const across = v.get(k - 1) ?? -Infinity;
          let x = k === -d || (k !== d && across < down) ? down : across + 1;
          let y = x - k;
          while (x < n && y < m && a[a0 + x] === b[b0 + y]) {
            x += 1;
            y += 1;
          }
          next.set(k, x);
          if (x >= n && y >= m) {
            distance = d;
            break search;
          }
        }
        v = next;
      }
      if (distance < 0) {
        budget.degraded = true;
        // Preserve shared unique lines without an unbounded quadratic search.
        const anchors = uniqueAnchors(a, b, a0, endA, b0, endB);
        let x = a0;
        let y = b0;
        for (const [ai, bi] of anchors) {
          simpleChanges(x, ai, y, bi, out);
          out.push([ai, bi]);
          x = ai + 1;
          y = bi + 1;
        }
        simpleChanges(x, endA, y, endB, out);
      } else {
        const reverse = [];
        let x = n;
        let y = m;
        for (let d = distance; d >= 0; d -= 1) {
          const previous = trace[d];
          const k = x - y;
          const previousK =
            k === -d ||
            (k !== d &&
              (previous.get(k - 1) ?? -Infinity) <
                (previous.get(k + 1) ?? -Infinity))
              ? k + 1
              : k - 1;
          const previousX = previous.get(previousK) ?? 0;
          const previousY = previousX - previousK;
          while (x > previousX && y > previousY)
            reverse.push([a0 + --x, b0 + --y]);
          if (d > 0) {
            if (x === previousX) reverse.push([null, b0 + --y]);
            else reverse.push([a0 + --x, null]);
          }
        }
        for (let i = reverse.length - 1; i >= 0; i -= 1) out.push(reverse[i]);
      }
    }
  }
  for (let i = suffix; i > 0; i -= 1) out.push([a1 - i, b1 - i]);
}

// Patience diff: unique common lines, longest increasing subsequence, recursive gaps.
function uniqueAnchors(a, b, a0, a1, b0, b1) {
  const left = new Map();
  const right = new Map();
  for (let i = a0; i < a1; i += 1) left.set(a[i], left.has(a[i]) ? -1 : i);
  for (let j = b0; j < b1; j += 1) right.set(b[j], right.has(b[j]) ? -1 : j);
  const candidates = [];
  for (let i = a0; i < a1; i += 1) {
    if (left.get(a[i]) === i && right.has(a[i]) && right.get(a[i]) >= 0)
      candidates.push([i, right.get(a[i])]);
  }
  const tails = [];
  const previous = new Int32Array(candidates.length).fill(-1);
  for (let i = 0; i < candidates.length; i += 1) {
    let low = 0;
    let high = tails.length;
    while (low < high) {
      const mid = (low + high) >>> 1;
      if (candidates[tails[mid]][1] < candidates[i][1]) low = mid + 1;
      else high = mid;
    }
    if (low) previous[i] = tails[low - 1];
    tails[low] = i;
  }
  const answer = [];
  for (let at = tails.at(-1); at !== undefined && at >= 0; at = previous[at])
    answer.push(candidates[at]);
  return answer.reverse();
}

function patience(a, b, a0, a1, b0, b1, out, budget, depth = 0) {
  while (a0 < a1 && b0 < b1 && a[a0] === b[b0]) out.push([a0++, b0++]);
  let suffix = 0;
  while (
    a0 < a1 - suffix &&
    b0 < b1 - suffix &&
    a[a1 - suffix - 1] === b[b1 - suffix - 1]
  )
    suffix += 1;
  const ea = a1 - suffix;
  const eb = b1 - suffix;
  const anchors = depth < 64 ? uniqueAnchors(a, b, a0, ea, b0, eb) : [];
  if (!anchors.length) myers(a, b, a0, ea, b0, eb, out, budget);
  else {
    let x = a0;
    let y = b0;
    for (const [ai, bi] of anchors) {
      patience(a, b, x, ai, y, bi, out, budget, depth + 1);
      out.push([ai, bi]);
      x = ai + 1;
      y = bi + 1;
    }
    patience(a, b, x, ea, y, eb, out, budget, depth + 1);
  }
  for (let i = suffix; i > 0; i -= 1) out.push([a1 - i, b1 - i]);
}

function similarity(a, b) {
  if (a === b) return 1;
  if (!a || !b) return 0;
  if (Math.min(a.length, b.length) / Math.max(a.length, b.length) < 0.15)
    return 0;
  if (Math.min(a.length, b.length) < 2)
    return a.includes(b) || b.includes(a)
      ? (2 * Math.min(a.length, b.length)) / (a.length + b.length)
      : 0;
  // Multiset bigram Dice coefficient is linear, including very long source lines.
  const grams = new Map();
  for (let i = 0; i < a.length - 1; i += 1) {
    const gram = a.slice(i, i + 2);
    grams.set(gram, (grams.get(gram) ?? 0) + 1);
  }
  let shared = 0;
  for (let i = 0; i < b.length - 1; i += 1) {
    const gram = b.slice(i, i + 2);
    const count = grams.get(gram) ?? 0;
    if (count) {
      shared += 1;
      grams.set(gram, count - 1);
    }
  }
  return (2 * shared) / Math.max(1, a.length + b.length - 2);
}

function pairChanges(alignment, left, right, rules, isolated, budget) {
  if (rules.neverAlign) return alignment;
  const out = [];
  let at = 0;
  while (at < alignment.length) {
    if (alignment[at][0] !== null && alignment[at][1] !== null) {
      out.push(alignment[at++]);
      continue;
    }
    const aa = [];
    const bb = [];
    while (
      at < alignment.length &&
      (alignment[at][0] === null || alignment[at][1] === null)
    ) {
      const [a, b] = alignment[at++];
      if (a !== null) aa.push(a);
      if (b !== null) bb.push(b);
    }
    let ai = 0;
    let bi = 0;
    const threshold = Math.max(0, Math.min(1, Number(rules.closeness) || 0));
    const window = Math.min(
      Math.max(aa.length, bb.length),
      Math.max(0, Math.floor(Number(rules.skewTolerance) || 0)),
    );
    while (ai < aa.length && bi < bb.length) {
      if (inRanges(isolated, "left", aa[ai])) {
        out.push([aa[ai++], null]);
        continue;
      }
      if (inRanges(isolated, "right", bb[bi])) {
        out.push([null, bb[bi++]]);
        continue;
      }
      let best = null;
      // Bounded lookahead around each edge avoids O(n*m) changed blocks.
      for (let skip = 0; skip <= window; skip += 1) {
        if (skip && budget.similarity <= 0) {
          budget.similarityBounded = true;
          break;
        }
        for (const [aSkip, bSkip] of skip
          ? [
              [skip, 0],
              [0, skip],
            ]
          : [[0, 0]]) {
          if (ai + aSkip >= aa.length || bi + bSkip >= bb.length) continue;
          const a = aa[ai + aSkip];
          const b = bb[bi + bSkip];
          if (inRanges(isolated, "left", a) || inRanges(isolated, "right", b))
            continue;
          budget.similarity -= left[a].length + right[b].length;
          const score = similarity(left[a], right[b]);
          if (
            score >= threshold &&
            (!best || score - skip * 0.015 > best.value)
          )
            best = { aSkip, bSkip, value: score - skip * 0.015 };
        }
        if (best?.value >= 0.9) break;
      }
      if (!best) {
        out.push([aa[ai++], null]);
        out.push([null, bb[bi++]]);
        continue;
      }
      for (let n = 0; n < best.aSkip; n += 1) out.push([aa[ai++], null]);
      for (let n = 0; n < best.bSkip; n += 1) out.push([null, bb[bi++]]);
      out.push([aa[ai++], bb[bi++]]);
    }
    while (ai < aa.length) out.push([aa[ai++], null]);
    while (bi < bb.length) out.push([null, bb[bi++]]);
  }
  return out;
}

function characterMarks(a, b) {
  if (a === b) return [[], []];
  let prefix = 0;
  const aa = Array.from(a);
  const bb = Array.from(b);
  while (prefix < aa.length && prefix < bb.length && aa[prefix] === bb[prefix])
    prefix += 1;
  let suffix = 0;
  while (
    suffix < aa.length - prefix &&
    suffix < bb.length - prefix &&
    aa[aa.length - suffix - 1] === bb[bb.length - suffix - 1]
  )
    suffix += 1;
  const offsets = (text) => {
    const out = [0];
    for (const char of text) out.push(out.at(-1) + char.length);
    return out;
  };
  const ax = offsets(aa);
  const bx = offsets(bb);
  const left = [];
  const right = [];
  const append = (marks, from, to) => {
    if (from === to) return;
    if (marks.at(-1)?.to === from) marks.at(-1).to = to;
    else marks.push({ from, to });
  };
  if (aa.length + bb.length > 8000) {
    append(left, ax[prefix], ax[aa.length - suffix]);
    append(right, bx[prefix], bx[bb.length - suffix]);
  } else {
    const alignment = [];
    myers(
      aa,
      bb,
      prefix,
      aa.length - suffix,
      prefix,
      bb.length - suffix,
      alignment,
      { remaining: 50000 },
    );
    for (const [i, j] of alignment) {
      if (j === null) append(left, ax[i], ax[i + 1]);
      if (i === null) append(right, bx[j], bx[j + 1]);
    }
  }
  return [left, right];
}

export function compareTexts(
  leftText,
  rightText,
  inputRules = {},
  options = {},
) {
  const started = now();
  if (options.sortLines) {
    const sorted = (text) =>
      linesOf(text)
        .map((line, original) => ({ line, original }))
        .sort((a, b) =>
          a.line.localeCompare(b.line, undefined, {
            numeric: true,
            sensitivity: "base",
          }),
        );
    const a = sorted(leftText);
    const b = sorted(rightText);
    const result = compareTexts(
      a.map((r) => r.line).join("\n"),
      b.map((r) => r.line).join("\n"),
      inputRules,
      {
        ...options,
        sortLines: false,
        anchors: [],
        isolated: [],
        ignored: [],
        leftEndings: options.leftEndings
          ? a.map((r) => options.leftEndings[r.original])
          : undefined,
        rightEndings: options.rightEndings
          ? b.map((r) => options.rightEndings[r.original])
          : undefined,
      },
    );
    for (const row of result.rows) {
      if (row.left !== null) row.left = a[row.left].original;
      if (row.right !== null) row.right = b[row.right].original;
    }
    result.duration = now() - started;
    result.sorted = true;
    return result;
  }
  const rules = { ...DEFAULT_RULES, ...inputRules };
  rules.grammar ??= [];
  rules.unimportant ??= [];
  rules.replacements ??= [];
  const left = linesOf(leftText);
  const right = linesOf(rightText);
  const nl = normalizedLines(left, "left", rules, options.leftFormat);
  const nr = normalizedLines(right, "right", rules, options.rightFormat);
  const isolated = options.isolated ?? [];
  const ignored = options.ignored ?? [];
  const al = nl.map((line, i) =>
    inRanges(isolated, "left", i) ? Symbol() : line,
  );
  const ar = nr.map((line, i) =>
    inRanges(isolated, "right", i) ? Symbol() : line,
  );
  const budget = {
    remaining: 1000000,
    degraded: false,
    similarity: 2000000,
    similarityBounded: false,
  };
  const alignment = [];
  const anchors = options.anchors ?? [];
  let previousLeft = -1;
  let previousRight = -1;
  for (const anchor of anchors) {
    if (
      !Number.isInteger(anchor.left) ||
      !Number.isInteger(anchor.right) ||
      anchor.left <= previousLeft ||
      anchor.right <= previousRight ||
      anchor.left >= left.length ||
      anchor.right >= right.length
    )
      throw new Error(
        "Alignment points must be increasing, valid line indices.",
      );
    previousLeft = anchor.left;
    previousRight = anchor.right;
  }
  let fromLeft = 0;
  let fromRight = 0;
  for (const anchor of [
    ...anchors,
    { left: left.length, right: right.length },
  ]) {
    if (rules.algorithm === "none") {
      for (
        let i = 0;
        i < Math.max(anchor.left - fromLeft, anchor.right - fromRight);
        i += 1
      )
        alignment.push([
          fromLeft + i < anchor.left ? fromLeft + i : null,
          fromRight + i < anchor.right ? fromRight + i : null,
        ]);
    } else if (rules.algorithm === "patience")
      patience(
        al,
        ar,
        fromLeft,
        anchor.left,
        fromRight,
        anchor.right,
        alignment,
        budget,
      );
    else
      myers(
        al,
        ar,
        fromLeft,
        anchor.left,
        fromRight,
        anchor.right,
        alignment,
        budget,
      );
    if (anchor.left < left.length) alignment.push([anchor.left, anchor.right]);
    fromLeft = anchor.left + 1;
    fromRight = anchor.right + 1;
  }
  const paired =
    rules.algorithm === "standard"
      ? pairChanges(alignment, nl, nr, rules, isolated, budget)
      : alignment;
  const counts = { same: 0, important: 0, minor: 0, leftOnly: 0, rightOnly: 0 };
  const sections = [];
  const rows = paired.map(([li, ri], index) => {
    const l = li === null ? "" : left[li];
    const r = ri === null ? "" : right[ri];
    const endingLeft = li === null ? undefined : options.leftEndings?.[li];
    const endingRight = ri === null ? undefined : options.rightEndings?.[ri];
    const endingDiff =
      endingLeft !== undefined &&
      endingRight !== undefined &&
      endingLeft !== endingRight;
    let status;
    if (li !== null && ri !== null && l === r && !endingDiff) status = "same";
    else if (
      li !== null &&
      ri !== null &&
      nl[li] === nr[ri] &&
      (!endingDiff || !rules.compareEndings)
    )
      status = "minor";
    else if (
      (li === null || ri === null) &&
      !rules.orphanImportant &&
      (li === null ? nr[ri] : nl[li]) === ""
    )
      status = "minor";
    else status = "important";
    if (
      status !== "same" &&
      ((li !== null && inRanges(ignored, "left", li)) ||
        (ri !== null && inRanges(ignored, "right", ri)))
    )
      status = "minor";
    counts[status] += 1;
    if (ri === null) counts.leftOnly += 1;
    if (li === null) counts.rightOnly += 1;
    let section = null;
    if (status !== "same") {
      let current = sections.at(-1);
      if (rules.independentLines || !current || current.to !== index - 1) {
        current = { id: sections.length, from: index, to: index, status };
        sections.push(current);
      }
      current.to = index;
      if (status === "important") current.status = "important";
      section = current.id;
    }
    const [leftMarks, rightMarks] = characterMarks(l, r);
    return {
      index,
      left: li,
      right: ri,
      status,
      leftMarks,
      rightMarks,
      section,
    };
  });
  const warnings = [];
  if (budget.degraded)
    warnings.push(
      "The exact edit-path budget was exceeded; remaining regions use unique-line anchors.",
    );
  if (budget.similarityBounded)
    warnings.push(
      "Similarity lookahead was bounded for this large changed region; nearby lines use direct similarity.",
    );
  return { rows, sections, counts, duration: now() - started, warnings };
}

/** Returns original rows (with their index) and optional context around differences. */
export function getVisibleRows(
  result,
  { filter = "all", context = 0, ignoreMinor = false } = {},
) {
  if (filter === "all") return result.rows.filter((row) => !row.hiddenTerminal);
  if (filter === "none") return [];
  const different = (row) =>
    row.status === "important" || (!ignoreMinor && row.status === "minor");
  if (filter === "same")
    return result.rows.filter((row) => !row.hiddenTerminal && !different(row));
  const visible = new Uint8Array(result.rows.length);
  const radius = Math.max(0, Math.floor(Number(context) || 0));
  // Intervals are merged so a large context setting remains linear.
  let until = -1;
  for (let i = 0; i < result.rows.length; i += 1) {
    if (!different(result.rows[i])) continue;
    const from = Math.max(until + 1, i - radius, 0);
    const to = Math.min(result.rows.length - 1, i + radius);
    visible.fill(1, from, to + 1);
    until = Math.max(until, to);
  }
  return result.rows.filter((_, i) => visible[i]);
}

/** Copies an inclusive alignment-row range and returns the complete target text. */
export function copyRange(
  leftText,
  rightText,
  result,
  rowFrom,
  rowTo,
  source = "left",
) {
  if (source !== "left" && source !== "right")
    throw new Error("Unknown copy source.");
  if (result.sorted)
    throw new Error(
      "Sorted comparisons are a view only; copy from the original comparison.",
    );
  const destination = source === "left" ? "right" : "left";
  const sourceLines = linesOf(source === "left" ? leftText : rightText);
  const targetLines = linesOf(source === "left" ? rightText : leftText);
  const from = Math.max(0, Math.min(result.rows.length, Math.floor(rowFrom)));
  const to = Math.min(result.rows.length - 1, Math.floor(rowTo));
  if (from > to) return targetLines.join("\n");
  const selected = result.rows.slice(from, to + 1);
  const content = selected
    .filter((row) => row[source] !== null)
    .map((row) => sourceLines[row[source]]);
  const existing = selected
    .filter((row) => row[destination] !== null)
    .map((row) => row[destination]);
  let start;
  if (existing.length) start = existing[0];
  else {
    start = targetLines.length;
    for (let i = to + 1; i < result.rows.length; i += 1) {
      if (result.rows[i][destination] !== null) {
        start = result.rows[i][destination];
        break;
      }
    }
  }
  return [
    ...targetLines.slice(0, start),
    ...content,
    ...targetLines.slice(start + existing.length),
  ].join("\n");
}

/** Display rules also determine the sections used by copy/navigation commands. */
export function comparisonForDisplay(
  result,
  {
    ignoreMinor = false,
    independentLines = false,
    leftText = "",
    rightText = "",
  } = {},
) {
  const sections = [];
  const lastLeft = leftText.split("\n").length - 1;
  const lastRight = rightText.split("\n").length - 1;
  let hiddenSame = 0;
  const rows = result.rows.map((row, index) => {
    const hiddenTerminal =
      leftText.endsWith("\n") &&
      rightText.endsWith("\n") &&
      row.left === lastLeft &&
      row.right === lastRight;
    const status = ignoreMinor && row.status === "minor" ? "same" : row.status;
    if (hiddenTerminal && row.status === "same") hiddenSame++;
    let section = null;
    if (status !== "same" && !hiddenTerminal) {
      let current = sections.at(-1);
      if (!current || current.to !== index - 1 || independentLines) {
        current = { id: sections.length, from: index, to: index, status };
        sections.push(current);
      }
      current.to = index;
      if (status === "important") current.status = "important";
      section = current.id;
    }
    return {
      ...row,
      status,
      section,
      hiddenTerminal,
      ...(status === "same" && row.status !== "same"
        ? { leftMarks: [], rightMarks: [] }
        : {}),
    };
  });
  return {
    ...result,
    rows,
    sections,
    counts: { ...result.counts, same: result.counts.same - hiddenSame },
  };
}
