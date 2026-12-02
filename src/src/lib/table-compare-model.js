/**
 * Table Compare domain model, column mapping, regional number/date/boolean parsing,
 * column type detection, cell semantic comparison, and bilingual sample datasets.
 */

export const MAX_TABLE_RECOMMENDED_BYTES = 15 * 1024 * 1024;
export const MAX_TABLE_RECOMMENDED_ROWS = 50000;

export const DEFAULT_COLUMN_HANDLING = {
  type: "detected", // "detected" | "text" | "numeric" | "date" | "boolean"
  unimportant: false,
  numericTolerance: 0,
  dateToleranceMs: 0,
  ignoreCase: false,
  ignoreWhitespace: false,
};

export const DEFAULT_REGIONAL_SETTINGS = {
  decimalSeparator: ".", // "." | ","
  thousandsSeparator: ",", // "," | "." | " " | ""
};

export const DEFAULT_VIEW_SETTINGS = {
  filter: "all", // "all" | "diff" | "same" | "left-only" | "right-only"
  layout: "side-by-side", // "side-by-side" | "over-under"
  showRowNumbers: true,
  showWhitespace: false,
  showThumbnail: true,
  showDetails: true,
  fontSize: 12,
  disableEditing: false,
};

export const DEFAULT_TABLE_COMPARE_SETTINGS = {
  alignmentMode: "sorted", // "sorted" | "standard" | "myers" | "patience" | "unaligned"
  closenessMatching: true,
  ignoreUnimportant: false,
  defaultHandling: { ...DEFAULT_COLUMN_HANDLING },
  regional: { ...DEFAULT_REGIONAL_SETTINGS },
  view: { ...DEFAULT_VIEW_SETTINGS },
};

const MONTH_MAP = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

export function createEmptyRawTable(side = "left") {
  return {
    name: "",
    sourceKind: "empty", // "empty" | "file" | "paste" | "sample"
    encoding: "utf-8",
    bom: false,
    formatType: "delimited", // "delimited" | "fixed" | "spreadsheet" | "html"
    delimiter: "",
    quoteChar: '"',
    mergeConsecutiveDelimiters: false,
    trimDelimiterWhitespace: true,
    fixedWidths: "",
    hasHeaderMode: "auto", // "auto" | "header" | "data"
    detectedHasHeader: true,
    sheetNames: [],
    activeSheet: "",
    rawRows: [],
    dirty: false,
    byteSize: 0,
    side,
  };
}

export function normalizeRawRows(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return [];
  let maxCols = 0;
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    if (Array.isArray(row) && row.length > maxCols) {
      maxCols = row.length;
    }
  }
  if (maxCols === 0) return rows.map(() => [""]);
  return rows.map((row) => {
    const normalized = new Array(maxCols);
    for (let c = 0; c < maxCols; c += 1) {
      normalized[c] = row && row[c] !== undefined && row[c] !== null ? String(row[c]) : "";
    }
    return normalized;
  });
}

export function getTableColCount(table) {
  if (!table || !Array.isArray(table.rawRows) || table.rawRows.length === 0) return 0;
  let maxCols = 0;
  for (let i = 0; i < table.rawRows.length; i += 1) {
    if (table.rawRows[i].length > maxCols) maxCols = table.rawRows[i].length;
  }
  return maxCols;
}

export function resolveHasHeader(table) {
  if (!table || !Array.isArray(table.rawRows) || table.rawRows.length === 0) return false;
  if (table.hasHeaderMode === "header") return true;
  if (table.hasHeaderMode === "data") return false;
  return Boolean(table.detectedHasHeader);
}

export function getTableHeaders(table) {
  const colCount = getTableColCount(table);
  if (colCount === 0) return [];
  if (resolveHasHeader(table) && table.rawRows.length > 0) {
    const first = table.rawRows[0];
    return Array.from({ length: colCount }, (_, idx) => {
      const val = String(first[idx] ?? "").trim();
      return val || `Col ${idx + 1}`;
    });
  }
  return Array.from({ length: colCount }, (_, idx) => `Col ${idx + 1}`);
}

/**
 * Returns data rows excluding header row (if active), along with 1-based physical row numbers.
 */
export function getTableDataSlice(table) {
  if (!table || !Array.isArray(table.rawRows) || table.rawRows.length === 0) {
    return { rows: [], startPhysicalRow: 1 };
  }
  const hasHeader = resolveHasHeader(table);
  if (hasHeader) {
    return {
      rows: table.rawRows.slice(1),
      startPhysicalRow: 2,
    };
  }
  return {
    rows: table.rawRows,
    startPhysicalRow: 1,
  };
}

export function parseNumberText(raw, regional = DEFAULT_REGIONAL_SETTINGS) {
  if (raw === null || raw === undefined) return { ok: false, value: NaN };
  let s = String(raw).trim();
  if (!s) return { ok: false, value: NaN };

  // Strip optional surrounding parentheses for accounting negatives e.g. "(123.45)"
  let negativeFromParen = false;
  if (s.startsWith("(") && s.endsWith(")")) {
    negativeFromParen = true;
    s = s.slice(1, -1).trim();
  }

  // Strip common currency symbols or trailing percent? Keep strict enough not to confuse dates or IDs.
  // Allow optional leading currency ($ € £ ¥) or trailing %.
  let isPercent = false;
  if (/^[$€£¥]/.test(s)) {
    s = s.slice(1).trim();
  }
  if (s.endsWith("%")) {
    isPercent = true;
    s = s.slice(0, -1).trim();
  }
  if (!s) return { ok: false, value: NaN };

  const dec = regional?.decimalSeparator === "," ? "," : ".";
  let thou = regional?.thousandsSeparator ?? ",";
  if (thou === dec) thou = "";

  if (thou) {
    // Only remove thousands separators if they don't appear in invalid positions
    if (thou === " ") {
      s = s.replace(/\s+/g, "");
    } else {
      const escapedThou = thou.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      // Check valid grouping or clean removal when followed by digits
      const groupPattern = new RegExp(`^[+-]?\\d{1,3}(?:${escapedThou}\\d{3})+(?:${dec === "," ? "," : "\\."}\\d+)?(?:[eE][+-]?\\d+)?$`);
      if (groupPattern.test(s)) {
        s = s.split(thou).join("");
      } else if (s.includes(thou)) {
        // Still allow e.g. 1,0000 only if decimal is different? No, reject malformed thousands to avoid parsing dates/lists as numbers
        return { ok: false, value: NaN };
      }
    }
  }

  if (dec === ",") {
    if (s.includes(".")) return { ok: false, value: NaN };
    s = s.replace(",", ".");
  }

  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)) {
    return { ok: false, value: NaN };
  }

  let num = Number(s);
  if (!Number.isFinite(num)) return { ok: false, value: NaN };
  if (negativeFromParen) num = -Math.abs(num);
  if (isPercent) num /= 100;
  // Normalize -0 to 0
  if (Object.is(num, -0)) num = 0;
  return { ok: true, value: num };
}

export function parseBooleanText(raw) {
  if (raw === null || raw === undefined) return { ok: false, value: false };
  const s = String(raw).trim().toLowerCase();
  if (!s) return { ok: false, value: false };
  if (s === "true" || s === "yes" || s === "y" || s === "是" || s === "真") {
    return { ok: true, value: true };
  }
  if (s === "false" || s === "no" || s === "n" || s === "否" || s === "假") {
    return { ok: true, value: false };
  }
  if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s)) {
    const n = Number(s);
    if (Number.isFinite(n)) {
      return { ok: true, value: n !== 0 };
    }
  }
  return { ok: false, value: false };
}

function isValidDateParts(year, month1, day, hour = 0, min = 0, sec = 0, ms = 0) {
  if (month1 < 1 || month1 > 12 || day < 1 || day > 31) return false;
  if (hour < 0 || hour > 23 || min < 0 || min > 59 || sec < 0 || sec > 59 || ms < 0 || ms > 999) {
    return false;
  }
  const d = new Date(Date.UTC(year, month1 - 1, day, hour, min, sec, ms));
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month1 - 1 &&
    d.getUTCDate() === day
  );
}

export function parseDateText(raw) {
  if (raw === null || raw === undefined) return { ok: false, value: NaN };
  const s = String(raw).trim();
  if (!s) return { ok: false, value: NaN };
  // Reject pure small integers so IDs aren't misread as dates
  if (/^[+-]?\d+(?:\.\d+)?$/.test(s)) return { ok: false, value: NaN };

  // 1. ISO 8601 with explicit timezone (Z or +/-HH:MM)
  if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d{1,6})?)?(?:Z|[+-]\d{2}:?\d{2})$/i.test(s)) {
    const ts = Date.parse(s);
    if (Number.isFinite(ts)) return { ok: true, value: ts };
  }

  // 2. Y-M-D or Y/M/D or Y.M.D or Y年M月D日 with optional time HH:mm[:ss[.SSS]]
  let m = s.match(
    /^(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})日?(?:[T\s]+(\d{1,2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?)?(?:\s*(AM|PM))?$/i,
  );
  if (m) {
    const year = Number(m[1]);
    const month = Number(m[2]);
    const day = Number(m[3]);
    let hour = m[4] ? Number(m[4]) : 0;
    const min = m[5] ? Number(m[5]) : 0;
    const sec = m[6] ? Number(m[6]) : 0;
    const ms = m[7] ? Number(m[7].padEnd(3, "0")) : 0;
    const ampm = m[8]?.toUpperCase();
    if (ampm === "PM" && hour < 12) hour += 12;
    if (ampm === "AM" && hour === 12) hour = 0;
    if (isValidDateParts(year, month, day, hour, min, sec, ms)) {
      return { ok: true, value: Date.UTC(year, month - 1, day, hour, min, sec, ms) };
    }
    return { ok: false, value: NaN };
  }

  // 3. M/D/Y or M-D-Y (US style) with optional time
  m = s.match(
    /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?)?(?:\s*(AM|PM))?$/i,
  );
  if (m) {
    const first = Number(m[1]);
    const second = Number(m[2]);
    const year = Number(m[3]);
    let hour = m[4] ? Number(m[4]) : 0;
    const min = m[5] ? Number(m[5]) : 0;
    const sec = m[6] ? Number(m[6]) : 0;
    const ms = m[7] ? Number(m[7].padEnd(3, "0")) : 0;
    const ampm = m[8]?.toUpperCase();
    if (ampm === "PM" && hour < 12) hour += 12;
    if (ampm === "AM" && hour === 12) hour = 0;
    // Prefer MM/DD/YYYY if month <= 12, fallback to DD/MM/YYYY if first > 12
    const month = first <= 12 ? first : second;
    const day = first <= 12 ? second : first;
    if (isValidDateParts(year, month, day, hour, min, sec, ms)) {
      return { ok: true, value: Date.UTC(year, month - 1, day, hour, min, sec, ms) };
    }
    return { ok: false, value: NaN };
  }

  // 4. Named month e.g. "05-Nov-2026" or "Nov 5, 2026"
  m = s.match(/^(\d{1,2})[\s-]([A-Za-z]{3,9})[\s,-]+(\d{4})$/);
  if (m && MONTH_MAP[m[2].toLowerCase()] !== undefined) {
    const day = Number(m[1]);
    const month = MONTH_MAP[m[2].toLowerCase()] + 1;
    const year = Number(m[3]);
    if (isValidDateParts(year, month, day)) {
      return { ok: true, value: Date.UTC(year, month - 1, day) };
    }
  }
  m = s.match(/^([A-Za-z]{3,9})\s+(\d{1,2}),?\s+(\d{4})$/);
  if (m && MONTH_MAP[m[1].toLowerCase()] !== undefined) {
    const month = MONTH_MAP[m[1].toLowerCase()] + 1;
    const day = Number(m[2]);
    const year = Number(m[3]);
    if (isValidDateParts(year, month, day)) {
      return { ok: true, value: Date.UTC(year, month - 1, day) };
    }
  }

  // 5. Pure time HH:mm[:ss[.SSS]] anchored to epoch day
  m = s.match(/^(\d{1,2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(?:\s*(AM|PM))?$/i);
  if (m) {
    let hour = Number(m[1]);
    const min = Number(m[2]);
    const sec = m[3] ? Number(m[3]) : 0;
    const ms = m[4] ? Number(m[4].padEnd(3, "0")) : 0;
    const ampm = m[5]?.toUpperCase();
    if (ampm === "PM" && hour < 12) hour += 12;
    if (ampm === "AM" && hour === 12) hour = 0;
    if (hour >= 0 && hour <= 23 && min <= 59 && sec <= 59) {
      return { ok: true, value: Date.UTC(1970, 0, 1, hour, min, sec, ms) };
    }
  }

  return { ok: false, value: NaN };
}

/**
 * Infers column type from non-empty sample strings.
 */
export function detectColumnType(values, regional = DEFAULT_REGIONAL_SETTINGS) {
  const samples = [];
  for (let i = 0; i < values.length && samples.length < 250; i += 1) {
    const v = String(values[i] ?? "").trim();
    if (v !== "") samples.push(v);
  }
  if (samples.length === 0) return "text";

  let boolTextCount = 0;
  let boolValidCount = 0;
  let numValidCount = 0;
  let dateValidCount = 0;

  for (let i = 0; i < samples.length; i += 1) {
    const s = samples[i];
    const lower = s.toLowerCase();
    if (
      lower === "true" ||
      lower === "false" ||
      lower === "yes" ||
      lower === "no" ||
      lower === "是" ||
      lower === "否" ||
      lower === "真" ||
      lower === "假"
    ) {
      boolTextCount += 1;
      boolValidCount += 1;
    } else if (parseBooleanText(s).ok) {
      boolValidCount += 1;
    }

    if (parseNumberText(s, regional).ok) {
      numValidCount += 1;
    }
    if (parseDateText(s).ok) {
      dateValidCount += 1;
    }
  }

  const threshold = Math.ceil(samples.length * 0.85);
  if (boolTextCount > 0 && boolValidCount >= threshold) {
    return "boolean";
  }
  if (numValidCount >= threshold) {
    return "numeric";
  }
  if (dateValidCount >= threshold) {
    return "date";
  }
  return "text";
}

export function getEffectiveHandling(column, settings) {
  const def = settings?.defaultHandling || DEFAULT_COLUMN_HANDLING;
  if (!column || column.useDefault !== false) {
    return { ...DEFAULT_COLUMN_HANDLING, ...def };
  }
  return { ...DEFAULT_COLUMN_HANDLING, ...(column.handling || {}) };
}

export function resolveColumnTypes(columns, leftDataRows, rightDataRows, settings) {
  const regional = settings?.regional || DEFAULT_REGIONAL_SETTINGS;
  return columns.map((col) => {
    const handling = getEffectiveHandling(col, settings);
    if (handling.type && handling.type !== "detected") {
      return handling.type;
    }
    const samples = [];
    if (col.leftColIndex !== null && col.leftColIndex >= 0) {
      for (let r = 0; r < leftDataRows.length && samples.length < 150; r += 1) {
        const val = leftDataRows[r]?.[col.leftColIndex];
        if (val !== undefined && val !== "") samples.push(val);
      }
    }
    if (col.rightColIndex !== null && col.rightColIndex >= 0) {
      for (let r = 0; r < rightDataRows.length && samples.length < 300; r += 1) {
        const val = rightDataRows[r]?.[col.rightColIndex];
        if (val !== undefined && val !== "") samples.push(val);
      }
    }
    return detectColumnType(samples, regional);
  });
}

export function normalizeTextCell(raw, handling) {
  let s = String(raw ?? "");
  if (handling?.ignoreWhitespace) {
    s = s.trim().replace(/\s+/g, " ");
  }
  if (handling?.ignoreCase) {
    s = s.toLowerCase();
  }
  return s;
}

/**
 * Produces a canonical comparison/sorting value for key alignment.
 */
export function getKeySortValue(raw, resolvedType, regional, handling) {
  const text = String(raw ?? "");
  if (resolvedType === "numeric") {
    const parsed = parseNumberText(text, regional);
    if (parsed.ok) return { kind: "num", num: parsed.value, str: String(parsed.value) };
  } else if (resolvedType === "date") {
    const parsed = parseDateText(text);
    if (parsed.ok) return { kind: "num", num: parsed.value, str: String(parsed.value) };
  } else if (resolvedType === "boolean") {
    const parsed = parseBooleanText(text);
    if (parsed.ok) return { kind: "num", num: parsed.value ? 1 : 0, str: parsed.value ? "1" : "0" };
  }
  const norm = normalizeTextCell(text, handling);
  return { kind: "str", num: NaN, str: norm };
}

export function compareKeySortValues(a, b, direction = "asc") {
  const mult = direction === "desc" ? -1 : 1;
  if (a.kind === "num" && b.kind === "num") {
    if (a.num < b.num) return -1 * mult;
    if (a.num > b.num) return 1 * mult;
    return 0;
  }
  if (a.kind !== b.kind) {
    // Numbers sort before fallback strings deterministically
    return (a.kind === "num" ? -1 : 1) * mult;
  }
  if (a.str < b.str) return -1 * mult;
  if (a.str > b.str) return 1 * mult;
  return 0;
}

/**
 * Compares two cell values under column handling and regional settings.
 * Returns { status: "same" | "minor" | "diff", reason, leftParsed, rightParsed, delta }
 */
export function compareCells(leftRaw, rightRaw, handling, resolvedType, regional) {
  const leftText = leftRaw === undefined || leftRaw === null ? "" : String(leftRaw);
  const rightText = rightRaw === undefined || rightRaw === null ? "" : String(rightRaw);

  if (leftText === rightText) {
    return { status: "same", reason: "exact", leftParsed: null, rightParsed: null, delta: null };
  }

  if (resolvedType === "numeric") {
    const lp = parseNumberText(leftText, regional);
    const rp = parseNumberText(rightText, regional);
    if (lp.ok && rp.ok) {
      const diff = rp.value - lp.value;
      const absDiff = Math.abs(diff);
      if (absDiff <= 1e-12) {
        return {
          status: "same",
          reason: "numeric-equal",
          leftParsed: lp.value,
          rightParsed: rp.value,
          delta: 0,
        };
      }
      const tol = Math.max(0, Number(handling?.numericTolerance) || 0);
      if (handling?.unimportant) {
        return {
          status: "minor",
          reason: "unimportant-column",
          leftParsed: lp.value,
          rightParsed: rp.value,
          delta: diff,
        };
      }
      if (tol > 0 && absDiff <= tol + 1e-12) {
        return {
          status: "minor",
          reason: "numeric-tolerance",
          leftParsed: lp.value,
          rightParsed: rp.value,
          delta: diff,
        };
      }
      return {
        status: "diff",
        reason: "numeric-diff",
        leftParsed: lp.value,
        rightParsed: rp.value,
        delta: diff,
      };
    }
  } else if (resolvedType === "date") {
    const lp = parseDateText(leftText);
    const rp = parseDateText(rightText);
    if (lp.ok && rp.ok) {
      const diff = rp.value - lp.value;
      const absDiff = Math.abs(diff);
      if (absDiff === 0) {
        return {
          status: "same",
          reason: "date-equal",
          leftParsed: lp.value,
          rightParsed: rp.value,
          delta: 0,
        };
      }
      const tol = Math.max(0, Number(handling?.dateToleranceMs) || 0);
      if (handling?.unimportant) {
        return {
          status: "minor",
          reason: "unimportant-column",
          leftParsed: lp.value,
          rightParsed: rp.value,
          delta: diff,
        };
      }
      if (tol > 0 && absDiff <= tol) {
        return {
          status: "minor",
          reason: "date-tolerance",
          leftParsed: lp.value,
          rightParsed: rp.value,
          delta: diff,
        };
      }
      return {
        status: "diff",
        reason: "date-diff",
        leftParsed: lp.value,
        rightParsed: rp.value,
        delta: diff,
      };
    }
  } else if (resolvedType === "boolean") {
    const lp = parseBooleanText(leftText);
    const rp = parseBooleanText(rightText);
    if (lp.ok && rp.ok) {
      if (lp.value === rp.value) {
        return {
          status: "same",
          reason: "boolean-equal",
          leftParsed: lp.value,
          rightParsed: rp.value,
          delta: null,
        };
      }
      return {
        status: handling?.unimportant ? "minor" : "diff",
        reason: handling?.unimportant ? "unimportant-column" : "boolean-diff",
        leftParsed: lp.value,
        rightParsed: rp.value,
        delta: null,
      };
    }
  }

  // Text or mixed fallback
  if (handling?.unimportant) {
    return {
      status: "minor",
      reason: "unimportant-column",
      leftParsed: null,
      rightParsed: null,
      delta: null,
    };
  }

  if (handling?.ignoreCase || handling?.ignoreWhitespace) {
    const ln = normalizeTextCell(leftText, handling);
    const rn = normalizeTextCell(rightText, handling);
    if (ln === rn) {
      return {
        status: "minor",
        reason: "text-rule-match",
        leftParsed: null,
        rightParsed: null,
        delta: null,
      };
    }
  }

  return {
    status: "diff",
    reason: "value-diff",
    leftParsed: null,
    rightParsed: null,
    delta: null,
  };
}

/**
 * Builds comparison columns from left/right tables.
 * Supports positional mapping (default) or matching by normalized header names.
 */
export function buildComparisonColumns(
  leftTable,
  rightTable,
  { matchByHeader = false, defaultKeyColIndex = 0 } = {},
) {
  const leftHeaders = getTableHeaders(leftTable);
  const rightHeaders = getTableHeaders(rightTable);
  const columns = [];

  if (matchByHeader && (leftHeaders.length > 0 || rightHeaders.length > 0)) {
    const rightByName = new Map();
    rightHeaders.forEach((h, idx) => {
      const key = h.trim().toLowerCase();
      if (!rightByName.has(key)) rightByName.set(key, []);
      rightByName.get(key).push(idx);
    });
    const usedRight = new Set();

    leftHeaders.forEach((lh, lIdx) => {
      const key = lh.trim().toLowerCase();
      const candidates = rightByName.get(key) || [];
      const rIdx = candidates.find((c) => !usedRight.has(c)) ?? null;
      if (rIdx !== null) usedRight.add(rIdx);
      columns.push({
        id: `col_${columns.length}`,
        name: "",
        leftColIndex: lIdx,
        rightColIndex: rIdx,
        isKey: columns.length === defaultKeyColIndex,
        keyDirection: "asc",
        visible: true,
        width: 148,
        useDefault: true,
        handling: { ...DEFAULT_COLUMN_HANDLING },
      });
    });

    rightHeaders.forEach((rh, rIdx) => {
      if (usedRight.has(rIdx)) return;
      columns.push({
        id: `col_${columns.length}`,
        name: "",
        leftColIndex: null,
        rightColIndex: rIdx,
        isKey: false,
        keyDirection: "asc",
        visible: true,
        width: 148,
        useDefault: true,
        handling: { ...DEFAULT_COLUMN_HANDLING },
      });
    });
    return columns;
  }

  const maxCols = Math.max(leftHeaders.length, rightHeaders.length);
  for (let i = 0; i < maxCols; i += 1) {
    columns.push({
      id: `col_${i}`,
      name: "",
      leftColIndex: i < leftHeaders.length ? i : null,
      rightColIndex: i < rightHeaders.length ? i : null,
      isKey: i === defaultKeyColIndex,
      keyDirection: "asc",
      visible: true,
      width: 148,
      useDefault: true,
      handling: { ...DEFAULT_COLUMN_HANDLING },
    });
  }
  return columns;
}

export function getColumnDisplayName(col, leftHeaders, rightHeaders) {
  if (col.name && col.name.trim()) return col.name.trim();
  if (col.leftColIndex !== null && leftHeaders[col.leftColIndex]) {
    return leftHeaders[col.leftColIndex];
  }
  if (col.rightColIndex !== null && rightHeaders[col.rightColIndex]) {
    return rightHeaders[col.rightColIndex];
  }
  return `Col ${(col.leftColIndex ?? col.rightColIndex ?? 0) + 1}`;
}

export function createSampleTables(language = "zh") {
  const isEn = language === "en";
  const leftRows = isEn
    ? [
        ["SKU", "Product", "Stock", "Price", "Updated", "Active", "Notes"],
        ["A-1001", "Wireless Mouse", "120", "29.90", "2026-10-01", "true", "Main warehouse"],
        ["A-1002", "Mechanical Keyboard", "45", "89.00", "2026-10-02", "true", "Blue switch"],
        ["A-1003", "USB-C Hub 7-in-1", "80", "34.50", "2026-10-03", "true", "Restocked"],
        ["A-1004", "27\" 4K Monitor", "18", "349.00", "2026-10-04", "true", "Display unit"],
        ["A-1005", "Laptop Stand", "60", "24.00", "2026-10-05", "false", "Legacy batch"],
        ["A-1006", "Desk Lamp LED", "95", "39.80", "2026-10-06", "true", "Warm white"],
        ["A-1007", "Webcam 1080p", "32", "55.00", "2026-10-07", "true", "With tripod"],
        ["A-1008", "Cable Organizer", "200", "9.90", "2026-10-08", "true", "Pack of 5"],
      ]
    : [
        ["SKU", "商品名称", "库存", "单价", "更新日期", "在售", "备注"],
        ["A-1001", "无线静音鼠标", "120", "129.00", "2026-10-01", "true", "主仓现货"],
        ["A-1002", "机械键盘 87键", "45", "299.00", "2026-10-02", "true", "青轴版本"],
        ["A-1003", "USB-C 扩展坞", "80", "158.50", "2026-10-03", "true", "本周补货"],
        ["A-1004", "27寸 4K 显示器", "18", "1899.00", "2026-10-04", "true", "样品间已验"],
        ["A-1005", "铝合金笔记本支架", "60", "88.00", "2026-10-05", "false", "老批次清仓"],
        ["A-1006", "护眼桌面台灯", "95", "169.80", "2026-10-06", "true", "暖白光"],
        ["A-1007", "高清摄像头 1080P", "32", "219.00", "2026-10-07", "true", "含三脚架"],
        ["A-1008", "桌面理线收纳盒", "200", "29.90", "2026-10-08", "true", "5件装"],
      ];

  // Right table: intentionally shuffled rows, formatting diffs, tolerance diffs, missing/added rows, note column diff
  const rightRows = isEn
    ? [
        ["SKU", "Product", "Stock", "Price", "Updated", "Active", "Notes"],
        ["A-1003", "USB-C Hub 7-in-1", "78", "34.5", "2026/10/03", "1", "Restocked Oct"],
        ["A-1001", "wireless mouse", "120", "29.9", "2026/10/01", "true", "Warehouse A"],
        ["A-1004", "27\" 4K Monitor", "18", "349.40", "2026-10-04", "true", "Display unit"],
        ["A-1002", "Mechanical Keyboard", "30", "99.00", "2026-10-02", "true", "Red switch"],
        ["A-1006", "Desk Lamp LED", "95", "39.80", "2026-10-06", "true", "Warm white"],
        ["A-1007", "Webcam 1080p", "32", "55.00", "2026-10-07", "true", "With tripod"],
        ["A-1008", "Cable Organizer", "200", "9.90", "2026-10-08", "true", "Pack of 5"],
        ["A-1009", "Ergonomic Wrist Rest", "50", "18.50", "2026-10-09", "true", "New SKU"],
      ]
    : [
        ["SKU", "商品名称", "库存", "单价", "更新日期", "在售", "备注"],
        ["A-1003", "USB-C 扩展坞", "78", "158.5", "2026/10/03", "1", "十月补货"],
        ["A-1001", "无线静音鼠标 ", "120", "129", "2026/10/01", "true", "A区货架"],
        ["A-1004", "27寸 4K 显示器", "18", "1899.40", "2026-10-04", "true", "样品间已验"],
        ["A-1002", "机械键盘 87键", "30", "329.00", "2026-10-02", "true", "红轴版本"],
        ["A-1006", "护眼桌面台灯", "95", "169.80", "2026-10-06", "true", "暖白光"],
        ["A-1007", "高清摄像头 1080P", "32", "219.00", "2026-10-07", "true", "含三脚架"],
        ["A-1008", "桌面理线收纳盒", "200", "29.90", "2026-10-08", "true", "5件装"],
        ["A-1009", "人体工学腕托", "50", "59.00", "2026-10-09", "true", "本月新品"],
      ];

  const leftTable = {
    ...createEmptyRawTable("left"),
    name: isEn ? "inventory_oct_v1.csv" : "库存清单_10月_v1.csv",
    sourceKind: "sample",
    delimiter: ",",
    detectedHasHeader: true,
    rawRows: normalizeRawRows(leftRows),
  };

  const rightTable = {
    ...createEmptyRawTable("right"),
    name: isEn ? "inventory_oct_v2.csv" : "库存清单_10月_v2.csv",
    sourceKind: "sample",
    delimiter: ",",
    detectedHasHeader: true,
    rawRows: normalizeRawRows(rightRows),
  };

  const columns = buildComparisonColumns(leftTable, rightTable, { matchByHeader: false });
  // Configure sample columns to showcase numeric tolerance & unimportant column out of the box
  if (columns[3]) {
    columns[3] = {
      ...columns[3],
      useDefault: false,
      handling: {
        ...DEFAULT_COLUMN_HANDLING,
        type: "numeric",
        numericTolerance: 0.5,
      },
    };
  }
  if (columns[6]) {
    columns[6] = {
      ...columns[6],
      useDefault: false,
      handling: {
        ...DEFAULT_COLUMN_HANDLING,
        type: "text",
        unimportant: true,
      },
    };
  }

  return { leftTable, rightTable, columns };
}
