import {
  getExtension,
  normalizeRelPath,
  stripExtension,
} from "./folder-compare-model.js";

export const DEFAULT_COMPARE_SETTINGS = Object.freeze({
  compareSize: true,
  compareTimestamp: true,
  timestampToleranceSec: 2,
  ignoreDst: false,
  ignoreTimezone: false,
  compareCase: false,
  caseSensitiveAlign: false,
  ignoreExtensionAlign: false,
  unicodeNormalize: true,
  overrideQuickTests: true,
  contentMethod: "none", // "none" | "crc32" | "binary" | "rules"
  textRules: {
    ignoreWhitespace: true,
    ignoreCase: false,
    ignoreLineEndings: true,
    ignoreComments: false,
  },
  folderDisplay: "matching-only", // "always" | "matching-only" | "hide-empty"
  viewMode: "tree", // "tree" | "flatten"
  flattenMatchBy: "path", // "path" | "name"
  displayFilter: "all", // "all" | "diffs" | "same" | "orphans" | "diffs-no-orphans" | "left-newer" | "right-newer" | "left-orphans" | "right-orphans"
  ignoreMinor: false,
  suppressFilters: false,
  sortBy: "name", // "name" | "ext" | "size" | "date" | "status"
  sortDir: "asc", // "asc" | "desc"
  foldersFirst: true,
  nameFilterText: "",
  includeFiles: [],
  excludeFiles: [],
  includeFolders: [],
  excludeFolders: [],
  filterRegexMode: false,
  excludeSystemFiles: false,
  minSizeBytes: null,
  maxSizeBytes: null,
  modifiedAfter: null,
  modifiedBefore: null,
  alignmentOverrides: [],
});

export const SYSTEM_IGNORE_PATTERNS = [
  ".DS_Store",
  "Thumbs.db",
  "desktop.ini",
  "._*",
];

export const COMMON_IGNORE_PRESET_TEXT =
  "-.git/;-node_modules/;-dist/;-.DS_Store;-Thumbs.db;-*.log";

function mergeSettings(settings = {}) {
  return {
    ...DEFAULT_COMPARE_SETTINGS,
    ...settings,
    textRules: {
      ...DEFAULT_COMPARE_SETTINGS.textRules,
      ...(settings.textRules || {}),
    },
  };
}

function globToRegExp(pattern) {
  let out = "^";
  for (let i = 0; i < pattern.length; i += 1) {
    const ch = pattern[i];
    if (ch === "*") {
      out += ".*";
    } else if (ch === "?") {
      out += ".";
    } else if ("\\^$.|+()[]{}".includes(ch)) {
      out += `\\${ch}`;
    } else {
      out += ch;
    }
  }
  out += "$";
  return new RegExp(out, "i");
}

function compileSinglePattern(rawPattern, regexMode) {
  const trimmed = String(rawPattern || "").trim();
  if (!trimmed) return null;
  try {
    if (regexMode) {
      return new RegExp(trimmed, "i");
    }
    return globToRegExp(trimmed);
  } catch {
    return null;
  }
}

export function parseQuickNameFilter(text = "") {
  const tokens = String(text || "")
    .split(/[;,\n]+/)
    .map((item) => item.trim())
    .filter(Boolean);

  const includeFiles = [];
  const excludeFiles = [];
  const includeFolders = [];
  const excludeFolders = [];

  for (const token of tokens) {
    const isExclude = token.startsWith("-");
    const body = isExclude ? token.slice(1).trim() : token;
    if (!body) continue;

    const isFolderOnly = body.endsWith("/");
    const cleanBody = isFolderOnly ? body.slice(0, -1).trim() : body;
    if (!cleanBody) continue;

    if (isFolderOnly) {
      if (isExclude) excludeFolders.push(cleanBody);
      else includeFolders.push(cleanBody);
    } else if (isExclude) {
      excludeFiles.push(cleanBody);
    } else {
      includeFiles.push(cleanBody);
    }
  }

  return { includeFiles, excludeFiles, includeFolders, excludeFolders };
}

export function compileFilters(rawSettings) {
  const settings = mergeSettings(rawSettings);
  const quick = parseQuickNameFilter(settings.nameFilterText);
  const regexMode = Boolean(settings.filterRegexMode);

  const compileList = (list) =>
    (list || [])
      .map((p) => compileSinglePattern(p, regexMode))
      .filter(Boolean);

  const includeFiles = compileList([
    ...quick.includeFiles,
    ...(settings.includeFiles || []),
  ]);
  const excludeFiles = compileList([
    ...quick.excludeFiles,
    ...(settings.excludeFiles || []),
  ]);
  const includeFolders = compileList([
    ...quick.includeFolders,
    ...(settings.includeFolders || []),
  ]);
  const excludeFolders = compileList([
    ...quick.excludeFolders,
    ...(settings.excludeFolders || []),
  ]);
  const systemExclude = settings.excludeSystemFiles
    ? SYSTEM_IGNORE_PATTERNS.map((p) => globToRegExp(p))
    : [];

  return {
    includeFiles,
    excludeFiles,
    includeFolders,
    excludeFolders,
    systemExclude,
    hasFileInclude: includeFiles.length > 0,
    hasFolderInclude: includeFolders.length > 0,
    minSizeBytes:
      settings.minSizeBytes !== null && settings.minSizeBytes !== ""
        ? Number(settings.minSizeBytes)
        : null,
    maxSizeBytes:
      settings.maxSizeBytes !== null && settings.maxSizeBytes !== ""
        ? Number(settings.maxSizeBytes)
        : null,
    modifiedAfter: settings.modifiedAfter ? Number(settings.modifiedAfter) : null,
    modifiedBefore: settings.modifiedBefore
      ? Number(settings.modifiedBefore)
      : null,
  };
}

function matchesAny(regexList, name, relPath) {
  return regexList.some((re) => re.test(name) || re.test(relPath));
}

export function passesEntryFilters(entry, compiledFilters) {
  if (!entry) return true;
  const { name, relPath, kind, size, lastModified } = entry;

  if (compiledFilters.systemExclude.length > 0) {
    if (matchesAny(compiledFilters.systemExclude, name, relPath)) {
      return false;
    }
  }

  if (kind === "dir") {
    if (matchesAny(compiledFilters.excludeFolders, name, relPath)) {
      return false;
    }
    if (
      compiledFilters.hasFolderInclude &&
      !matchesAny(compiledFilters.includeFolders, name, relPath)
    ) {
      return false;
    }
    return true;
  }

  // Also check ancestor directories so flatten mode respects folder filters
  if (entry.parentPath) {
    const parts = entry.parentPath.split("/").filter(Boolean);
    let acc = "";
    let folderIncluded = !compiledFilters.hasFolderInclude;
    for (const seg of parts) {
      acc = acc ? `${acc}/${seg}` : seg;
      if (matchesAny(compiledFilters.excludeFolders, seg, acc)) {
        return false;
      }
      if (
        !folderIncluded &&
        matchesAny(compiledFilters.includeFolders, seg, acc)
      ) {
        folderIncluded = true;
      }
    }
    if (!folderIncluded) {
      return false;
    }
  } else if (compiledFilters.hasFolderInclude) {
    return false;
  }

  if (matchesAny(compiledFilters.excludeFiles, name, relPath)) {
    return false;
  }
  if (
    compiledFilters.hasFileInclude &&
    !matchesAny(compiledFilters.includeFiles, name, relPath)
  ) {
    return false;
  }
  if (
    compiledFilters.minSizeBytes !== null &&
    !Number.isNaN(compiledFilters.minSizeBytes) &&
    size < compiledFilters.minSizeBytes
  ) {
    return false;
  }
  if (
    compiledFilters.maxSizeBytes !== null &&
    !Number.isNaN(compiledFilters.maxSizeBytes) &&
    size > compiledFilters.maxSizeBytes
  ) {
    return false;
  }
  if (
    compiledFilters.modifiedAfter !== null &&
    !Number.isNaN(compiledFilters.modifiedAfter) &&
    lastModified < compiledFilters.modifiedAfter
  ) {
    return false;
  }
  if (
    compiledFilters.modifiedBefore !== null &&
    !Number.isNaN(compiledFilters.modifiedBefore) &&
    lastModified > compiledFilters.modifiedBefore
  ) {
    return false;
  }

  return true;
}

export function getAlignKey(name, kind, settings) {
  let key = String(name || "");
  if (settings.unicodeNormalize && typeof key.normalize === "function") {
    key = key.normalize("NFC");
  }
  if (kind === "file" && settings.ignoreExtensionAlign) {
    key = stripExtension(key);
  }
  if (!settings.caseSensitiveAlign) {
    key = key.toLowerCase();
  }
  return `${kind}:${key}`;
}

function isTimestampSame(leftMs, rightMs, settings) {
  if (!settings.compareTimestamp) return { same: true, newerSide: null };
  const toleranceSec = Math.max(0, Number(settings.timestampToleranceSec) || 0);
  const diffMs = leftMs - rightMs;
  const absSec = Math.abs(diffMs) / 1000;

  if (absSec <= toleranceSec) {
    return { same: true, newerSide: null };
  }
  if (settings.ignoreDst && Math.abs(absSec - 3600) <= toleranceSec) {
    return { same: true, newerSide: null };
  }
  if (settings.ignoreTimezone) {
    const mod = absSec % 3600;
    if (mod <= toleranceSec || 3600 - mod <= toleranceSec) {
      return { same: true, newerSide: null };
    }
  }
  return {
    same: false,
    newerSide: diffMs > 0 ? "left" : "right",
  };
}

export function evaluatePairStatus(leftEntry, rightEntry, contentResult, rawSettings) {
  const settings = mergeSettings(rawSettings);
  if (leftEntry && !rightEntry) {
    return {
      status: "left-only",
      rawStatus: "left-only",
      newerSide: null,
      reasons: ["orphan-left"],
    };
  }
  if (!leftEntry && rightEntry) {
    return {
      status: "right-only",
      rawStatus: "right-only",
      newerSide: null,
      reasons: ["orphan-right"],
    };
  }

  if (leftEntry.kind === "dir" || rightEntry.kind === "dir") {
    const caseDiff =
      settings.compareCase && leftEntry.name !== rightEntry.name;
    return {
      status: caseDiff ? "different" : "same",
      rawStatus: caseDiff ? "different" : "same",
      newerSide: null,
      reasons: caseDiff ? ["case"] : [],
    };
  }

  const reasons = [];
  let newerSide = null;

  if (settings.compareSize && leftEntry.size !== rightEntry.size) {
    reasons.push("size");
  }

  const timeCheck = isTimestampSame(
    leftEntry.lastModified,
    rightEntry.lastModified,
    settings,
  );
  if (!timeCheck.same) {
    reasons.push("time");
    newerSide = timeCheck.newerSide;
  }

  if (settings.compareCase && leftEntry.name !== rightEntry.name) {
    reasons.push("case");
  }

  let rawStatus = reasons.length > 0 ? "different" : "same";

  if (contentResult && contentResult.status && contentResult.status !== "pending") {
    if (contentResult.status === "same") {
      if (settings.overrideQuickTests) {
        rawStatus = "same";
      }
    } else if (contentResult.status === "minor") {
      if (settings.overrideQuickTests || reasons.length === 0) {
        rawStatus = "minor";
      } else {
        rawStatus = "different";
      }
      if (!reasons.includes("content")) reasons.push("content-minor");
    } else if (contentResult.status === "different") {
      rawStatus = "different";
      if (!reasons.includes("content")) reasons.push("content");
    }
  }

  const effectiveStatus =
    rawStatus === "minor" && settings.ignoreMinor ? "same" : rawStatus;

  return {
    status: effectiveStatus,
    rawStatus,
    newerSide,
    reasons,
  };
}

function indexSourceChildren(source) {
  const map = new Map(); // parentPath -> VirtualEntry[]
  if (!source?.entries) return map;
  for (const entry of source.entries.values()) {
    const parent = entry.parentPath || "";
    if (!map.has(parent)) {
      map.set(parent, []);
    }
    map.get(parent).push(entry);
  }
  return map;
}

function matchDisplayFilter(node, settings) {
  const filter = settings.displayFilter || "all";
  if (filter === "all") return true;

  if (node.kind === "dir") {
    const s = node.summary;
    const hasAnyDiff =
      s.diffCount > 0 || s.minorCount > 0 || s.leftOrphanCount > 0 || s.rightOrphanCount > 0;
    const isCompletelySame =
      !hasAnyDiff &&
      (s.sameCount > 0 || (node.left && node.right && node.children.length === 0));

    switch (filter) {
      case "same":
        return s.sameCount > 0 || isCompletelySame;
      case "diffs":
        return (
          s.diffCount > 0 ||
          (!settings.ignoreMinor && s.minorCount > 0) ||
          s.leftOrphanCount > 0 ||
          s.rightOrphanCount > 0 ||
          node.status !== "same"
        );
      case "orphans":
        return s.leftOrphanCount > 0 || s.rightOrphanCount > 0 || node.status === "left-only" || node.status === "right-only";
      case "diffs-no-orphans":
        return s.diffCount > 0 || (!settings.ignoreMinor && s.minorCount > 0);
      case "left-newer":
        return s.leftNewerCount > 0;
      case "right-newer":
        return s.rightNewerCount > 0;
      case "left-orphans":
        return s.leftOrphanCount > 0 || node.status === "left-only";
      case "right-orphans":
        return s.rightOrphanCount > 0 || node.status === "right-only";
      default:
        return true;
    }
  }

  switch (filter) {
    case "same":
      return node.status === "same";
    case "diffs":
      return node.status !== "same";
    case "orphans":
      return node.status === "left-only" || node.status === "right-only";
    case "diffs-no-orphans":
      return node.status === "different" || node.status === "minor";
    case "left-newer":
      return (
        (node.status === "different" || node.status === "minor") &&
        node.newerSide === "left"
      );
    case "right-newer":
      return (
        (node.status === "different" || node.status === "minor") &&
        node.newerSide === "right"
      );
    case "left-orphans":
      return node.status === "left-only";
    case "right-orphans":
      return node.status === "right-only";
    default:
      return true;
  }
}

function compareNodes(a, b, settings) {
  if (settings.foldersFirst && a.kind !== b.kind) {
    return a.kind === "dir" ? -1 : 1;
  }
  const dir = settings.sortDir === "desc" ? -1 : 1;
  const aName = (a.left?.name || a.right?.name || "").toLowerCase();
  const bName = (b.left?.name || b.right?.name || "").toLowerCase();

  let cmp = 0;
  switch (settings.sortBy) {
    case "ext": {
      const aExt = a.left?.ext || a.right?.ext || "";
      const bExt = b.left?.ext || b.right?.ext || "";
      cmp = aExt.localeCompare(bExt) || aName.localeCompare(bName);
      break;
    }
    case "size": {
      const aSize = Math.max(
        a.left?.size ?? a.summary?.leftBytes ?? 0,
        a.right?.size ?? a.summary?.rightBytes ?? 0,
      );
      const bSize = Math.max(
        b.left?.size ?? b.summary?.leftBytes ?? 0,
        b.right?.size ?? b.summary?.rightBytes ?? 0,
      );
      cmp = aSize - bSize || aName.localeCompare(bName);
      break;
    }
    case "date": {
      const aDate = Math.max(a.left?.lastModified || 0, a.right?.lastModified || 0);
      const bDate = Math.max(b.left?.lastModified || 0, b.right?.lastModified || 0);
      cmp = aDate - bDate || aName.localeCompare(bName);
      break;
    }
    case "status": {
      const order = {
        different: 0,
        minor: 1,
        "left-only": 2,
        "right-only": 3,
        same: 4,
      };
      cmp =
        (order[a.status] ?? 9) - (order[b.status] ?? 9) ||
        aName.localeCompare(bName);
      break;
    }
    case "name":
    default:
      cmp = aName.localeCompare(bName, undefined, { numeric: true });
      break;
  }
  return cmp * dir;
}

function pairListsAtLevel({
  leftList,
  rightList,
  parentPath,
  settings,
  contentResults,
}) {
  const pairs = [];
  const usedLeft = new Set();
  const usedRight = new Set();

  // 1. Apply explicit alignment overrides first
  const overrides = settings.alignmentOverrides || [];
  if (overrides.length > 0) {
    const leftByPath = new Map(leftList.map((e) => [e.relPath, e]));
    const rightByPath = new Map(rightList.map((e) => [e.relPath, e]));
    for (const ov of overrides) {
      const lPath = normalizeRelPath(ov.leftPath);
      const rPath = normalizeRelPath(ov.rightPath);
      const lEntry = leftByPath.get(lPath);
      const rEntry = rightByPath.get(rPath);
      if (
        lEntry &&
        rEntry &&
        lEntry.kind === rEntry.kind &&
        !usedLeft.has(lPath) &&
        !usedRight.has(rPath)
      ) {
        usedLeft.add(lPath);
        usedRight.add(rPath);
        pairs.push({ left: lEntry, right: rEntry, manualAligned: true });
      }
    }
  }

  // 2. Group remaining by alignment key
  const rightBuckets = new Map();
  for (const rEntry of rightList) {
    if (usedRight.has(rEntry.relPath)) continue;
    const key = getAlignKey(rEntry.name, rEntry.kind, settings);
    if (!rightBuckets.has(key)) rightBuckets.set(key, []);
    rightBuckets.get(key).push(rEntry);
  }

  for (const lEntry of leftList) {
    if (usedLeft.has(lEntry.relPath)) continue;
    const key = getAlignKey(lEntry.name, lEntry.kind, settings);
    const bucket = rightBuckets.get(key);
    let rEntry = null;
    if (bucket && bucket.length > 0) {
      // Prefer exact name match when bucket has multiple entries (e.g. case-insensitive collisions)
      const exactIdx = bucket.findIndex((item) => item.name === lEntry.name);
      rEntry = exactIdx >= 0 ? bucket.splice(exactIdx, 1)[0] : bucket.shift();
      usedRight.add(rEntry.relPath);
    }
    usedLeft.add(lEntry.relPath);
    pairs.push({ left: lEntry, right: rEntry, manualAligned: false });
  }

  for (const rEntry of rightList) {
    if (usedRight.has(rEntry.relPath)) continue;
    pairs.push({ left: null, right: rEntry, manualAligned: false });
  }

  return pairs.map(({ left, right, manualAligned }) => {
    const kind = left?.kind || right?.kind || "file";
    const leftKey = left ? left.relPath : "";
    const rightKey = right ? right.relPath : "";
    const nodeKey = `${kind}:${leftKey}<>${rightKey}`;
    const contentResult =
      kind === "file" ? contentResults?.get(nodeKey) || null : null;
    const evalResult = evaluatePairStatus(left, right, contentResult, settings);

    return {
      key: nodeKey,
      relPath: left?.relPath || right?.relPath || parentPath,
      displayName: left?.name || right?.name || "",
      kind,
      left,
      right,
      manualAligned,
      contentResult,
      ...evalResult,
      children: [],
      summary: {
        sameCount: 0,
        diffCount: 0,
        minorCount: 0,
        leftOrphanCount: 0,
        rightOrphanCount: 0,
        leftNewerCount: 0,
        rightNewerCount: 0,
        leftBytes: left?.size || 0,
        rightBytes: right?.size || 0,
        hasDiff: false,
        hasMinor: false,
        hasLeftOnly: false,
        hasRightOnly: false,
      },
      filteredOut: false,
      suppressed: false,
      filteredSide: null,
    };
  });
}

function emptySummary() {
  return {
    sameCount: 0,
    diffCount: 0,
    minorCount: 0,
    leftOrphanCount: 0,
    rightOrphanCount: 0,
    leftNewerCount: 0,
    rightNewerCount: 0,
    leftBytes: 0,
    rightBytes: 0,
    hasDiff: false,
    hasMinor: false,
    hasLeftOnly: false,
    hasRightOnly: false,
  };
}

function addSummary(target, childSummary) {
  target.sameCount += childSummary.sameCount;
  target.diffCount += childSummary.diffCount;
  target.minorCount += childSummary.minorCount;
  target.leftOrphanCount += childSummary.leftOrphanCount;
  target.rightOrphanCount += childSummary.rightOrphanCount;
  target.leftNewerCount += childSummary.leftNewerCount;
  target.rightNewerCount += childSummary.rightNewerCount;
  target.leftBytes += childSummary.leftBytes;
  target.rightBytes += childSummary.rightBytes;
  target.hasDiff = target.hasDiff || childSummary.hasDiff;
  target.hasMinor = target.hasMinor || childSummary.hasMinor;
  target.hasLeftOnly = target.hasLeftOnly || childSummary.hasLeftOnly;
  target.hasRightOnly = target.hasRightOnly || childSummary.hasRightOnly;
}

export function buildComparisonTree(
  leftSource,
  rightSource,
  rawSettings = {},
  contentResults = null,
) {
  const settings = mergeSettings(rawSettings);
  const compiledFilters = compileFilters(settings);
  const leftIndex = indexSourceChildren(leftSource);
  const rightIndex = indexSourceChildren(rightSource);

  if (settings.viewMode === "flatten") {
    const leftFiles = Array.from(leftSource?.entries?.values() || []).filter(
      (e) => e.kind === "file",
    );
    const rightFiles = Array.from(rightSource?.entries?.values() || []).filter(
      (e) => e.kind === "file",
    );

    const flatPairs = [];
    if (settings.flattenMatchBy === "name") {
      const pairs = pairListsAtLevel({
        leftList: leftFiles,
        rightList: rightFiles,
        parentPath: "",
        settings,
        contentResults,
      });
      flatPairs.push(...pairs);
    } else {
      // Align by full relative path respecting caseSensitiveAlign / unicodeNormalize / ignoreExtensionAlign
      const rightMap = new Map();
      for (const r of rightFiles) {
        const segs = r.relPath.split("/");
        const normKey = segs
          .map((seg, i) =>
            getAlignKey(seg, i === segs.length - 1 ? "file" : "dir", settings),
          )
          .join("/");
        if (!rightMap.has(normKey)) rightMap.set(normKey, []);
        rightMap.get(normKey).push(r);
      }
      const usedRight = new Set();
      for (const l of leftFiles) {
        const segs = l.relPath.split("/");
        const normKey = segs
          .map((seg, i) =>
            getAlignKey(seg, i === segs.length - 1 ? "file" : "dir", settings),
          )
          .join("/");
        const bucket = rightMap.get(normKey);
        const r = bucket && bucket.length > 0 ? bucket.shift() : null;
        if (r) usedRight.add(r.relPath);
        const nodeKey = `file:${l.relPath}<>${r ? r.relPath : ""}`;
        const contentResult = contentResults?.get(nodeKey) || null;
        const evalResult = evaluatePairStatus(l, r, contentResult, settings);
        flatPairs.push({
          key: nodeKey,
          relPath: l.relPath,
          displayName: l.relPath,
          kind: "file",
          left: l,
          right: r,
          manualAligned: false,
          contentResult,
          ...evalResult,
          children: [],
          summary: emptySummary(),
          filteredOut: false,
          suppressed: false,
          filteredSide: null,
        });
      }
      for (const r of rightFiles) {
        if (usedRight.has(r.relPath)) continue;
        const nodeKey = `file:<>${r.relPath}`;
        const contentResult = contentResults?.get(nodeKey) || null;
        const evalResult = evaluatePairStatus(null, r, contentResult, settings);
        flatPairs.push({
          key: nodeKey,
          relPath: r.relPath,
          displayName: r.relPath,
          kind: "file",
          left: null,
          right: r,
          manualAligned: false,
          contentResult,
          ...evalResult,
          children: [],
          summary: emptySummary(),
          filteredOut: false,
          suppressed: false,
          filteredSide: null,
        });
      }
    }

    const totalStats = emptySummary();
    const visibleRoots = [];

    for (const node of flatPairs) {
      const leftPass = node.left ? passesEntryFilters(node.left, compiledFilters) : true;
      const rightPass = node.right ? passesEntryFilters(node.right, compiledFilters) : true;
      const bothPresent = Boolean(node.left && node.right);
      const passesEntry = bothPresent
        ? leftPass || rightPass
        : node.left
          ? leftPass
          : rightPass;

      if (!passesEntry && !settings.suppressFilters) {
        continue;
      }
      if (!passesEntry && settings.suppressFilters) {
        node.suppressed = true;
      } else if (bothPresent && leftPass !== rightPass) {
        node.filteredSide = leftPass ? "right" : "left";
      }

      if (!matchDisplayFilter(node, settings)) {
        if (!settings.suppressFilters) continue;
        node.suppressed = true;
      }

      if (node.status === "same") totalStats.sameCount += 1;
      else if (node.status === "minor") totalStats.minorCount += 1;
      else if (node.status === "left-only") totalStats.leftOrphanCount += 1;
      else if (node.status === "right-only") totalStats.rightOrphanCount += 1;
      else totalStats.diffCount += 1;

      if (node.newerSide === "left" && node.status !== "same") {
        totalStats.leftNewerCount += 1;
      }
      if (node.newerSide === "right" && node.status !== "same") {
        totalStats.rightNewerCount += 1;
      }
      totalStats.leftBytes += node.left?.size || 0;
      totalStats.rightBytes += node.right?.size || 0;

      visibleRoots.push(node);
    }

    visibleRoots.sort((a, b) => compareNodes(a, b, settings));
    return {
      roots: visibleRoots,
      stats: totalStats,
    };
  }

  // Tree mode
  function buildLevel(leftParentPath, rightParentPath, ancestorExcluded) {
    const leftChildren = leftParentPath === null ? [] : leftIndex.get(leftParentPath) || [];
    const rightChildren = rightParentPath === null ? [] : rightIndex.get(rightParentPath) || [];
    const paired = pairListsAtLevel({
      leftList: leftChildren,
      rightList: rightChildren,
      parentPath: leftParentPath || rightParentPath || "",
      settings,
      contentResults,
    });

    const resultNodes = [];

    for (const node of paired) {
      const leftPass = node.left ? passesEntryFilters(node.left, compiledFilters) : true;
      const rightPass = node.right ? passesEntryFilters(node.right, compiledFilters) : true;
      const bothPresent = Boolean(node.left && node.right);
      const selfPass =
        !ancestorExcluded &&
        (bothPresent ? leftPass || rightPass : node.left ? leftPass : rightPass);

      if (node.kind === "dir") {
        const subExcluded = ancestorExcluded || !selfPass;
        if (subExcluded && !settings.suppressFilters) {
          continue;
        }
        const childNodes = buildLevel(
          node.left ? node.left.relPath : null,
          node.right ? node.right.relPath : null,
          subExcluded,
        );
        node.children = childNodes;

        const dirSummary = emptySummary();
        for (const child of childNodes) {
          if (child.kind === "dir") {
            addSummary(dirSummary, child.summary);
          } else if (!child.filteredOut) {
            if (child.status === "same") dirSummary.sameCount += 1;
            else if (child.status === "minor") {
              dirSummary.minorCount += 1;
              dirSummary.hasMinor = true;
            } else if (child.status === "left-only") {
              dirSummary.leftOrphanCount += 1;
              dirSummary.hasLeftOnly = true;
            } else if (child.status === "right-only") {
              dirSummary.rightOrphanCount += 1;
              dirSummary.hasRightOnly = true;
            } else {
              dirSummary.diffCount += 1;
              dirSummary.hasDiff = true;
            }
            if (child.newerSide === "left" && child.status !== "same") {
              dirSummary.leftNewerCount += 1;
            }
            if (child.newerSide === "right" && child.status !== "same") {
              dirSummary.rightNewerCount += 1;
            }
            dirSummary.leftBytes += child.left?.size || 0;
            dirSummary.rightBytes += child.right?.size || 0;
          }
        }
        node.summary = dirSummary;

        // Folder's own aggregate status
        if (
          dirSummary.hasDiff ||
          dirSummary.hasLeftOnly ||
          dirSummary.hasRightOnly ||
          node.status === "left-only" ||
          node.status === "right-only"
        ) {
          if (node.status === "same") {
            node.status = "different";
          }
        } else if (dirSummary.hasMinor) {
          node.status = settings.ignoreMinor ? "same" : "minor";
        }

        if (subExcluded) {
          node.suppressed = true;
        } else if (bothPresent && leftPass !== rightPass) {
          node.filteredSide = leftPass ? "right" : "left";
        }

        const hasVisibleChildren = childNodes.length > 0;
        const folderAllowedByDisplay =
          settings.folderDisplay === "always"
            ? true
            : hasVisibleChildren ||
              (settings.folderDisplay === "matching-only" &&
                (node.status === "left-only" || node.status === "right-only"));

        const passesDisplay = matchDisplayFilter(node, settings);
        if ((!folderAllowedByDisplay || !passesDisplay) && !settings.suppressFilters) {
          continue;
        }
        if (!folderAllowedByDisplay || !passesDisplay) {
          node.suppressed = true;
        }

        node.children.sort((a, b) => compareNodes(a, b, settings));
        resultNodes.push(node);
      } else {
        if (!selfPass && !settings.suppressFilters) {
          continue;
        }
        if (!selfPass && settings.suppressFilters) {
          node.suppressed = true;
        } else if (bothPresent && leftPass !== rightPass) {
          node.filteredSide = leftPass ? "right" : "left";
        }

        if (!matchDisplayFilter(node, settings)) {
          if (!settings.suppressFilters) {
            continue;
          }
          node.suppressed = true;
        }

        node.summary = {
          ...emptySummary(),
          sameCount: node.status === "same" ? 1 : 0,
          diffCount: node.status === "different" ? 1 : 0,
          minorCount: node.status === "minor" ? 1 : 0,
          leftOrphanCount: node.status === "left-only" ? 1 : 0,
          rightOrphanCount: node.status === "right-only" ? 1 : 0,
          leftNewerCount:
            node.newerSide === "left" && node.status !== "same" ? 1 : 0,
          rightNewerCount:
            node.newerSide === "right" && node.status !== "same" ? 1 : 0,
          leftBytes: node.left?.size || 0,
          rightBytes: node.right?.size || 0,
          hasDiff: node.status === "different",
          hasMinor: node.status === "minor",
          hasLeftOnly: node.status === "left-only",
          hasRightOnly: node.status === "right-only",
        };
        resultNodes.push(node);
      }
    }

    resultNodes.sort((a, b) => compareNodes(a, b, settings));
    return resultNodes;
  }

  const roots = buildLevel("", "", false);
  const totalStats = emptySummary();
  for (const node of roots) {
    addSummary(totalStats, node.summary);
  }
  return { roots, stats: totalStats };
}

export function flattenVisibleRows(roots, expandedKeys, searchText = "") {
  const rows = [];
  const diffRowIndices = [];
  const needle = String(searchText || "").trim().toLowerCase();

  function walk(nodes, depth) {
    for (const node of nodes) {
      const isDir = node.kind === "dir";
      const isExpanded = isDir && expandedKeys.has(node.key);
      const nameMatch =
        !needle ||
        node.displayName.toLowerCase().includes(needle) ||
        node.relPath.toLowerCase().includes(needle);

      if (nameMatch) {
        const index = rows.length;
        rows.push({
          index,
          depth,
          node,
          isExpanded,
          hasChildren: isDir && (node.children.length > 0 || node.left?.isArchive || node.right?.isArchive),
        });
        if (!isDir && node.status !== "same") {
          diffRowIndices.push(index);
        }
      } else if (isDir) {
        // When searching, still search inside directories
      }

      if (isDir && (isExpanded || needle)) {
        walk(node.children, depth + 1);
      }
    }
  }

  walk(roots, 0);
  return { rows, diffRowIndices };
}

export function collectAllDirKeys(roots, onlyWithDiffs = false) {
  const keys = new Set();
  function walk(nodes) {
    for (const node of nodes) {
      if (node.kind === "dir") {
        if (!onlyWithDiffs || node.status !== "same") {
          keys.add(node.key);
          walk(node.children);
        }
      }
    }
  }
  walk(roots);
  return keys;
}

export function collectFilePairNodes(roots) {
  const list = [];
  function walk(nodes) {
    for (const node of nodes) {
      if (node.kind === "file" && node.left && node.right) {
        list.push(node);
      } else if (node.kind === "dir") {
        walk(node.children);
      }
    }
  }
  walk(roots);
  return list;
}
