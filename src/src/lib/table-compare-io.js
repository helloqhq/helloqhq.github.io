import Papa from "papaparse";
import * as XLSX from "xlsx";
import iconv from "iconv-lite";
import { Buffer } from "buffer";
import {
  createEmptyRawTable,
  getColumnDisplayName,
  getTableHeaders,
  normalizeRawRows,
  parseBooleanText,
  parseDateText,
  parseNumberText,
} from "./table-compare-model.js";

export const TABLE_ENCODINGS = [
  { value: "utf-8", label: "UTF-8" },
  { value: "utf-16le", label: "UTF-16 LE" },
  { value: "utf-16be", label: "UTF-16 BE" },
  { value: "gb18030", label: "GB18030" },
  { value: "gbk", label: "GBK" },
  { value: "big5", label: "Big5" },
  { value: "windows-1252", label: "Windows-1252" },
  { value: "iso-8859-1", label: "ISO-8859-1" },
];

const ENCODING_ALIASES = {
  utf8: "utf-8",
  utf16le: "utf-16le",
  utf16be: "utf-16be",
  "utf-16": "utf-16le",
  cp1252: "windows-1252",
  latin1: "iso-8859-1",
};

export function normalizeTableEncoding(value = "utf-8") {
  const normalized = String(value || "utf-8")
    .toLowerCase()
    .replace(/_/g, "-");
  const resolved = ENCODING_ALIASES[normalized] || normalized;
  if (!TABLE_ENCODINGS.some((e) => e.value === resolved)) {
    throw new Error(`Unsupported encoding: ${value}`);
  }
  return resolved;
}

export function detectBomAndEncoding(bytes) {
  if (!bytes || bytes.length === 0) {
    return { encoding: "utf-8", bom: false, offset: 0 };
  }
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return { encoding: "utf-8", bom: true, offset: 3 };
  }
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return { encoding: "utf-16le", bom: true, offset: 2 };
  }
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    return { encoding: "utf-16be", bom: true, offset: 2 };
  }
  const sample = bytes.subarray(0, 4096);
  let evenZeros = 0;
  let oddZeros = 0;
  for (let i = 0; i < sample.length; i += 1) {
    if (sample[i] === 0) {
      if (i % 2) oddZeros += 1;
      else evenZeros += 1;
    }
  }
  if (sample.length > 3 && oddZeros > sample.length / 5 && evenZeros < sample.length / 20) {
    return { encoding: "utf-16le", bom: false, offset: 0 };
  }
  if (sample.length > 3 && evenZeros > sample.length / 5 && oddZeros < sample.length / 20) {
    return { encoding: "utf-16be", bom: false, offset: 0 };
  }
  return { encoding: "utf-8", bom: false, offset: 0 };
}

export function decodeTableBytes(bytesInput, encodingOverride = "auto") {
  const bytes =
    bytesInput instanceof Uint8Array ? bytesInput : new Uint8Array(bytesInput || 0);
  const detected = detectBomAndEncoding(bytes);
  const encoding =
    encodingOverride && encodingOverride !== "auto"
      ? normalizeTableEncoding(encodingOverride)
      : detected.encoding;

  let slice = bytes;
  let bom = false;
  if (detected.bom && encoding === detected.encoding) {
    slice = bytes.subarray(detected.offset);
    bom = true;
  }

  let text = "";
  if (encoding.startsWith("utf-")) {
    try {
      text = new TextDecoder(encoding, { fatal: true, ignoreBOM: true }).decode(slice);
    } catch {
      throw new Error(`ENCODE_DECODE_FAILED:${encoding}`);
    }
  } else {
    text = iconv.decode(Buffer.from(slice.buffer, slice.byteOffset, slice.byteLength), encoding);
    if (text.includes("\ufffd")) {
      throw new Error(`ENCODE_DECODE_FAILED:${encoding}`);
    }
  }

  // Strip Ctrl+Z EOF marker if present at end of legacy CSV/TXT files
  if (text.endsWith("\u001a")) {
    text = text.slice(0, -1);
  }

  return { text, encoding, bom };
}

export function encodeTableText(text, encoding = "utf-8", bom = false) {
  const normEncoding = normalizeTableEncoding(encoding);
  const cleanText = String(text ?? "");

  if (normEncoding === "utf-8") {
    const body = new TextEncoder().encode(cleanText);
    if (!bom) return body;
    const out = new Uint8Array(3 + body.length);
    out.set([0xef, 0xbb, 0xbf], 0);
    out.set(body, 3);
    return out;
  }

  if (normEncoding === "utf-16le" || normEncoding === "utf-16be") {
    const encoded = iconv.encode(cleanText, normEncoding);
    const body = new Uint8Array(encoded);
    if (!bom) return body;
    const out = new Uint8Array(2 + body.length);
    out.set(normEncoding === "utf-16le" ? [0xff, 0xfe] : [0xfe, 0xff], 0);
    out.set(body, 2);
    return out;
  }

  // Strict round-trip check for legacy encodings so unrepresentable chars are never silently turned into '?'
  const encoded = iconv.encode(cleanText, normEncoding);
  const roundTrip = iconv.decode(encoded, normEncoding);
  if (roundTrip !== cleanText) {
    throw new Error(`ENCODE_UNREPRESENTABLE:${normEncoding}`);
  }
  return new Uint8Array(encoded);
}

/**
 * Heuristically decides if the first row looks like a header row.
 */
export function detectFirstLineHeader(rows) {
  if (!Array.isArray(rows) || rows.length < 2) return false;
  const first = rows[0] || [];
  const nonEmptyFirst = first.map((c) => String(c ?? "").trim()).filter(Boolean);
  if (nonEmptyFirst.length === 0) return false;

  // All unique strings and none parse as pure numbers/dates while subsequent rows contain numbers/dates -> likely header
  const uniqueRatio = new Set(nonEmptyFirst).size / nonEmptyFirst.length;
  if (uniqueRatio < 0.8) return false;

  let firstNumericOrDate = 0;
  let bodyNumericOrDate = 0;
  let bodyCells = 0;

  for (const cell of nonEmptyFirst) {
    if (parseNumberText(cell).ok || parseDateText(cell).ok || parseBooleanText(cell).ok) {
      firstNumericOrDate += 1;
    }
  }
  const sampleLimit = Math.min(rows.length, 15);
  for (let r = 1; r < sampleLimit; r += 1) {
    for (const raw of rows[r] || []) {
      const cell = String(raw ?? "").trim();
      if (!cell) continue;
      bodyCells += 1;
      if (parseNumberText(cell).ok || parseDateText(cell).ok || parseBooleanText(cell).ok) {
        bodyNumericOrDate += 1;
      }
    }
  }

  if (firstNumericOrDate === 0 && bodyCells > 0 && bodyNumericOrDate > 0) {
    return true;
  }
  // If first row has no numbers/dates at all and has short label-like tokens
  if (firstNumericOrDate === 0 && nonEmptyFirst.every((s) => s.length <= 48)) {
    return true;
  }
  return false;
}

function splitDelimitedLineAware(line, delimiter, quoteChar, mergeConsecutive, trimWhitespace) {
  const cells = [];
  let current = "";
  let inQuotes = false;
  const delimLen = delimiter.length || 1;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quoteChar && ch === quoteChar) {
      if (inQuotes && line[i + 1] === quoteChar) {
        current += quoteChar;
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (!inQuotes && line.slice(i, i + delimLen) === delimiter) {
      cells.push(trimWhitespace ? current.trim() : current);
      current = "";
      i += delimLen - 1;
      if (mergeConsecutive) {
        while (line.slice(i + 1, i + 1 + delimLen) === delimiter) {
          i += delimLen;
        }
      }
      continue;
    }
    current += ch;
  }
  cells.push(trimWhitespace ? current.trim() : current);
  return cells;
}

export function parseDelimitedTableText(
  inputText,
  {
    delimiter = "",
    quoteChar = '"',
    mergeConsecutiveDelimiters = false,
    trimDelimiterWhitespace = false,
  } = {},
) {
  const clean = String(inputText ?? "").replace(/^\uFEFF/, "");
  if (!clean.trim()) {
    return { rows: [], delimiter: delimiter || "," };
  }

  // Use custom parser when mergeConsecutiveDelimiters is enabled (e.g. space-separated tables)
  if (mergeConsecutiveDelimiters) {
    const resolvedDelimiter = delimiter || " ";
    const lines = clean.replace(/\r\n|\r/g, "\n").split("\n");
    while (lines.length && lines[lines.length - 1] === "") lines.pop();
    const rows = lines.map((line) =>
      splitDelimitedLineAware(
        trimDelimiterWhitespace ? line.trim() : line,
        resolvedDelimiter,
        quoteChar,
        true,
        trimDelimiterWhitespace,
      ),
    );
    return { rows: normalizeRawRows(rows), delimiter: resolvedDelimiter };
  }

  const parsed = Papa.parse(clean, {
    delimiter: delimiter || "",
    quoteChar: quoteChar || '"',
    dynamicTyping: false,
    skipEmptyLines: false,
  });

  let rows = Array.isArray(parsed.data) ? parsed.data : [];
  while (rows.length && rows[rows.length - 1].every((c) => String(c ?? "") === "")) {
    rows.pop();
  }
  if (trimDelimiterWhitespace) {
    rows = rows.map((row) => row.map((c) => String(c ?? "").trim()));
  }

  const detectedDelimiter = parsed.meta?.delimiter || delimiter || ",";
  return { rows: normalizeRawRows(rows), delimiter: detectedDelimiter };
}

export function parseFixedWidthTableText(inputText, widthsSpec = "") {
  const clean = String(inputText ?? "").replace(/^\uFEFF/, "");
  const lines = clean.replace(/\r\n|\r/g, "\n").split("\n");
  while (lines.length && lines[lines.length - 1] === "") lines.pop();
  if (lines.length === 0) return { rows: [], widths: [] };

  let widths = String(widthsSpec || "")
    .split(/[;,\s]+/)
    .map((s) => parseInt(s, 10))
    .filter((n) => Number.isFinite(n) && n > 0);

  if (widths.length === 0) {
    // Infer sensible default widths from spaces runs across first 20 lines
    const maxLen = lines.slice(0, 20).reduce((m, l) => Math.max(m, l.length), 0);
    if (maxLen === 0) return { rows: [], widths: [] };
    const splitPoints = [];
    for (let pos = 1; pos < maxLen; pos += 1) {
      const allSpace = lines
        .slice(0, 20)
        .every((l) => pos >= l.length || l[pos] === " " || l[pos] === "\t");
      const prevAnyNonSpace = lines
        .slice(0, 20)
        .some((l) => pos - 1 < l.length && l[pos - 1] !== " " && l[pos - 1] !== "\t");
      if (allSpace && prevAnyNonSpace) splitPoints.push(pos);
    }
    let prev = 0;
    for (const p of splitPoints) {
      if (p - prev > 0) widths.push(p - prev);
      prev = p;
    }
    if (maxLen - prev > 0) widths.push(maxLen - prev);
    if (widths.length === 0) widths = [maxLen];
  }

  const rows = lines.map((line) => {
    const cells = [];
    let offset = 0;
    for (let i = 0; i < widths.length; i += 1) {
      const w = widths[i];
      const slice =
        i === widths.length - 1 ? line.slice(offset) : line.slice(offset, offset + w);
      cells.push(slice.trim());
      offset += w;
    }
    return cells;
  });

  return { rows: normalizeRawRows(rows), widths };
}

function decodeBasicHtmlEntities(str) {
  return String(str)
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

export function parseHtmlTableText(htmlString) {
  const src = String(htmlString ?? "");
  const tableMatch = src.match(/<table\b[^>]*>([\s\S]*?)<\/table>/i);
  const target = tableMatch ? tableMatch[1] : src;
  const rows = [];
  const trRegex = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
  let trMatch;
  while ((trMatch = trRegex.exec(target)) !== null) {
    const rowHtml = trMatch[1];
    const cells = [];
    const cellRegex = /<(?:td|th)\b[^>]*>([\s\S]*?)<\/(?:td|th)>/gi;
    let cellMatch;
    while ((cellMatch = cellRegex.exec(rowHtml)) !== null) {
      const text = decodeBasicHtmlEntities(
        cellMatch[1]
          .replace(/<br\s*\/?>/gi, "\n")
          .replace(/<[^>]+>/g, ""),
      ).trim();
      cells.push(text);
    }
    if (cells.length > 0) rows.push(cells);
  }
  return normalizeRawRows(rows);
}

export function parseSpreadsheetBuffer(buffer, requestedSheet = "") {
  let workbook;
  try {
    workbook = XLSX.read(buffer, {
      type: "array",
      cellFormula: false,
      cellHTML: false,
    });
  } catch {
    throw new Error("INVALID_SPREADSHEET");
  }
  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    throw new Error("EMPTY_SPREADSHEET");
  }
  const activeSheet =
    requestedSheet && workbook.Sheets[requestedSheet]
      ? requestedSheet
      : workbook.SheetNames[0];
  const sheet = workbook.Sheets[activeSheet];
  const rawRows = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    raw: false,
    defval: "",
    blankrows: true,
  });
  const rows = normalizeRawRows(rawRows);
  while (rows.length && rows[rows.length - 1].every((c) => c === "")) {
    rows.pop();
  }
  return {
    rows,
    sheetNames: [...workbook.SheetNames],
    activeSheet,
  };
}

export async function loadTableFromFile(file, side = "left", options = {}) {
  const name = file?.name || "table";
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const ext = name.split(".").pop()?.toLowerCase() || "";

  if (["xlsx", "xls", "xlsm", "xlsb", "ods"].includes(ext)) {
    const parsed = parseSpreadsheetBuffer(bytes, options.sheetName || "");
    return {
      table: {
        ...createEmptyRawTable(side),
        name,
        sourceKind: "file",
        formatType: "spreadsheet",
        sheetNames: parsed.sheetNames,
        activeSheet: parsed.activeSheet,
        rawRows: parsed.rows,
        detectedHasHeader: detectFirstLineHeader(parsed.rows),
        byteSize: bytes.byteLength,
      },
      rawBytes: bytes,
    };
  }

  const decoded = decodeTableBytes(bytes, options.encoding || "auto");
  const isHtml = ["html", "htm"].includes(ext) || /<table[\s>]/i.test(decoded.text.slice(0, 2048));

  if (isHtml) {
    const rows = parseHtmlTableText(decoded.text);
    return {
      table: {
        ...createEmptyRawTable(side),
        name,
        sourceKind: "file",
        formatType: "html",
        encoding: decoded.encoding,
        bom: decoded.bom,
        rawRows: rows,
        detectedHasHeader: detectFirstLineHeader(rows),
        byteSize: bytes.byteLength,
      },
      rawBytes: bytes,
    };
  }

  const formatType = options.formatType === "fixed" ? "fixed" : "delimited";
  if (formatType === "fixed") {
    const fixed = parseFixedWidthTableText(decoded.text, options.fixedWidths);
    return {
      table: {
        ...createEmptyRawTable(side),
        name,
        sourceKind: "file",
        formatType: "fixed",
        encoding: decoded.encoding,
        bom: decoded.bom,
        fixedWidths: fixed.widths.join(";"),
        rawRows: fixed.rows,
        detectedHasHeader: detectFirstLineHeader(fixed.rows),
        byteSize: bytes.byteLength,
      },
      rawBytes: bytes,
    };
  }

  const defaultDelim = ext === "tsv" || ext === "tab" ? "\t" : options.delimiter || "";
  const parsed = parseDelimitedTableText(decoded.text, {
    delimiter: defaultDelim,
    quoteChar: options.quoteChar || '"',
    mergeConsecutiveDelimiters: Boolean(options.mergeConsecutiveDelimiters),
    trimDelimiterWhitespace: Boolean(options.trimDelimiterWhitespace),
  });

  return {
    table: {
      ...createEmptyRawTable(side),
      name,
      sourceKind: "file",
      formatType: "delimited",
      encoding: decoded.encoding,
      bom: decoded.bom,
      delimiter: parsed.delimiter,
      quoteChar: options.quoteChar || '"',
      mergeConsecutiveDelimiters: Boolean(options.mergeConsecutiveDelimiters),
      trimDelimiterWhitespace: Boolean(options.trimDelimiterWhitespace),
      rawRows: parsed.rows,
      detectedHasHeader: detectFirstLineHeader(parsed.rows),
      byteSize: bytes.byteLength,
    },
    rawBytes: bytes,
  };
}

export function loadTableFromText(rawText, side = "left", options = {}) {
  const text = String(rawText ?? "");
  const isHtml = /<table[\s>]/i.test(text.slice(0, 2048)) && /<\/table>/i.test(text);
  const byteSize = new TextEncoder().encode(text).byteLength;

  if (isHtml) {
    const rows = parseHtmlTableText(text);
    return {
      ...createEmptyRawTable(side),
      name: options.name || (side === "left" ? "left_pasted.html" : "right_pasted.html"),
      sourceKind: "paste",
      formatType: "html",
      rawRows: rows,
      detectedHasHeader: detectFirstLineHeader(rows),
      byteSize,
    };
  }

  if (options.formatType === "fixed") {
    const fixed = parseFixedWidthTableText(text, options.fixedWidths);
    return {
      ...createEmptyRawTable(side),
      name: options.name || (side === "left" ? "left_pasted.txt" : "right_pasted.txt"),
      sourceKind: "paste",
      formatType: "fixed",
      fixedWidths: fixed.widths.join(";"),
      rawRows: fixed.rows,
      detectedHasHeader: detectFirstLineHeader(fixed.rows),
      byteSize,
    };
  }

  const parsed = parseDelimitedTableText(text, {
    delimiter: options.delimiter || "",
    quoteChar: options.quoteChar || '"',
    mergeConsecutiveDelimiters: Boolean(options.mergeConsecutiveDelimiters),
    trimDelimiterWhitespace: Boolean(options.trimDelimiterWhitespace),
  });

  return {
    ...createEmptyRawTable(side),
    name: options.name || (side === "left" ? "left_pasted.csv" : "right_pasted.csv"),
    sourceKind: "paste",
    formatType: "delimited",
    delimiter: parsed.delimiter,
    quoteChar: options.quoteChar || '"',
    mergeConsecutiveDelimiters: Boolean(options.mergeConsecutiveDelimiters),
    trimDelimiterWhitespace: Boolean(options.trimDelimiterWhitespace),
    rawRows: parsed.rows,
    detectedHasHeader: detectFirstLineHeader(parsed.rows),
    byteSize,
  };
}

export function serializeTableToDelimitedText(table, delimiterOverride = "") {
  const delimiter = delimiterOverride || table?.delimiter || ",";
  const rows = table?.rawRows || [];
  return Papa.unparse(rows, {
    delimiter,
    quotes: false,
    newline: "\r\n",
  });
}

export function serializeTableToDelimitedBytes(table, { delimiter, encoding, bom } = {}) {
  const text = serializeTableToDelimitedText(table, delimiter);
  return encodeTableText(
    text,
    encoding || table?.encoding || "utf-8",
    bom !== undefined ? bom : Boolean(table?.bom),
  );
}

export function serializeTableToXlsxBytes(table) {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(table?.rawRows || []);
  const sheetName = (table?.activeSheet || "Sheet1").slice(0, 31) || "Sheet1";
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  const out = XLSX.write(wb, { type: "array", bookType: "xlsx" });
  return new Uint8Array(out);
}

export function triggerTableDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/**
 * Generates HTML / CSV / JSON comparison reports.
 */
export function buildTableCompareReport({
  leftTable,
  rightTable,
  columns,
  rows,
  stats,
  format = "html",
  scope = "diff", // "all" | "diff" | "same"
  language = "zh",
}) {
  const isEn = language === "en";
  const leftHeaders = getTableHeaders(leftTable);
  const rightHeaders = getTableHeaders(rightTable);
  const visibleCols = columns.filter((c) => c.visible !== false);

  const filteredRows = rows.filter((row) => {
    if (scope === "all") return true;
    if (scope === "same") return row.effectiveStatus === "same";
    return row.effectiveStatus !== "same";
  });

  if (format === "json") {
    return JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        leftFile: leftTable?.name || "Left",
        rightFile: rightTable?.name || "Right",
        stats,
        columns: visibleCols.map((c, idx) => ({
          name: getColumnDisplayName(c, leftHeaders, rightHeaders),
          isKey: c.isKey,
          resolvedType: stats?.resolvedTypes?.[idx] || c.handling?.type || "text",
        })),
        rows: filteredRows.map((r) => ({
          status: r.effectiveStatus,
          rawStatus: r.status,
          leftRow: r.leftPhysicalRow,
          rightRow: r.rightPhysicalRow,
          cells: visibleCols.map((c, cIdx) => {
            const cellResult = r.cells[cIdx];
            return {
              column: getColumnDisplayName(c, leftHeaders, rightHeaders),
              left: cellResult?.leftValue ?? "",
              right: cellResult?.rightValue ?? "",
              status: cellResult?.effectiveStatus || r.effectiveStatus,
            };
          }),
        })),
      },
      null,
      2,
    );
  }

  if (format === "csv") {
    const headerRow = [
      isEn ? "Status" : "状态",
      isEn ? "Left Row" : "左行号",
      isEn ? "Right Row" : "右行号",
    ];
    visibleCols.forEach((c) => {
      const name = getColumnDisplayName(c, leftHeaders, rightHeaders);
      headerRow.push(`${name} (${isEn ? "Left" : "左"})`);
      headerRow.push(`${name} (${isEn ? "Right" : "右"})`);
    });
    const body = filteredRows.map((r) => {
      const line = [
        r.effectiveStatus,
        r.leftPhysicalRow ?? "",
        r.rightPhysicalRow ?? "",
      ];
      visibleCols.forEach((_, cIdx) => {
        const cellResult = r.cells[cIdx];
        line.push(cellResult?.leftValue ?? "");
        line.push(cellResult?.rightValue ?? "");
      });
      return line;
    });
    return Papa.unparse([headerRow, ...body], { newline: "\r\n" });
  }

  // Standalone HTML report
  const statusLabels = isEn
    ? {
        same: "Same",
        minor: "Minor",
        diff: "Diff",
        "left-only": "Left Only",
        "right-only": "Right Only",
      }
    : {
        same: "相同",
        minor: "次要差异",
        diff: "差异",
        "left-only": "仅左",
        "right-only": "仅右",
      };

  const thCells = visibleCols
    .map(
      (c) =>
        `<th>${escapeHtml(getColumnDisplayName(c, leftHeaders, rightHeaders))}${c.isKey ? " 🔑" : ""}</th>`,
    )
    .join("");

  const trHtml = filteredRows
    .map((r) => {
      const tds = visibleCols
        .map((_, cIdx) => {
          const cell = r.cells[cIdx];
          const cls = `cell-${cell?.effectiveStatus || r.effectiveStatus}`;
          if (r.status === "left-only") {
            return `<td class="${cls}"><div class="v-l">${escapeHtml(cell?.leftValue ?? "")}</div></td>`;
          }
          if (r.status === "right-only") {
            return `<td class="${cls}"><div class="v-r">${escapeHtml(cell?.rightValue ?? "")}</div></td>`;
          }
          if (cell?.effectiveStatus === "same") {
            return `<td class="${cls}"><div>${escapeHtml(cell?.leftValue ?? "")}</div></td>`;
          }
          return `<td class="${cls}"><div class="v-l">L: ${escapeHtml(cell?.leftValue ?? "")}</div><div class="v-r">R: ${escapeHtml(cell?.rightValue ?? "")}</div></td>`;
        })
        .join("");

      return `<tr class="row-${r.effectiveStatus}"><td><span class="badge badge-${r.effectiveStatus}">${escapeHtml(statusLabels[r.effectiveStatus] || r.effectiveStatus)}</span></td><td>${r.leftPhysicalRow ?? "-"}</td><td>${r.rightPhysicalRow ?? "-"}</td>${tds}</tr>`;
    })
    .join("\n");

  return `<!doctype html>
<html lang="${isEn ? "en" : "zh-CN"}">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(isEn ? "Table Compare Report" : "表格对比报告")}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 24px; color: #1e293b; background: #f8fafc; font-size: 13px; }
  h1 { font-size: 18px; margin: 0 0 8px; }
  .meta { color: #64748b; margin-bottom: 16px; }
  .stats { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 16px; }
  .stat { background: #fff; border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px 12px; }
  .table-wrap { overflow-x: auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; }
  table { border-collapse: collapse; width: 100%; }
  th, td { border: 1px solid #e2e8f0; padding: 6px 8px; text-align: left; vertical-align: top; }
  th { background: #f1f5f9; font-weight: 600; white-space: nowrap; }
  .row-diff { background: #fff5f5; }
  .row-minor { background: #f0f9ff; }
  .row-left-only { background: #eff6ff; }
  .row-right-only { background: #fffbeb; }
  .cell-diff { background: #fee2e2; }
  .cell-minor { background: #e0f2fe; }
  .v-l { color: #1d4ed8; }
  .v-r { color: #b91c1c; }
  .badge { display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 11px; font-weight: 600; }
  .badge-diff { background: #fee2e2; color: #b91c1c; }
  .badge-minor { background: #e0f2fe; color: #0369a1; }
  .badge-same { background: #f1f5f9; color: #475569; }
  .badge-left-only { background: #dbeafe; color: #1d4ed8; }
  .badge-right-only { background: #fef3c7; color: #b45309; }
</style>
</head>
<body>
  <h1>${escapeHtml(isEn ? "Table Compare Report" : "表格对比报告")}</h1>
  <div class="meta">${escapeHtml(leftTable?.name || "Left")} ↔ ${escapeHtml(rightTable?.name || "Right")} · ${escapeHtml(new Date().toLocaleString())}</div>
  <div class="stats">
    <div class="stat">${isEn ? "Total" : "总计"}: <b>${stats?.totalRows || 0}</b></div>
    <div class="stat">${isEn ? "Diff" : "差异"}: <b>${stats?.diffCount || 0}</b></div>
    <div class="stat">${isEn ? "Minor" : "次要"}: <b>${stats?.minorCount || 0}</b></div>
    <div class="stat">${isEn ? "Left Only" : "仅左"}: <b>${stats?.leftOnlyCount || 0}</b></div>
    <div class="stat">${isEn ? "Right Only" : "仅右"}: <b>${stats?.rightOnlyCount || 0}</b></div>
    <div class="stat">${isEn ? "Same" : "相同"}: <b>${stats?.sameCount || 0}</b></div>
  </div>
  <div class="table-wrap">
    <table>
      <thead><tr><th>${isEn ? "Status" : "状态"}</th><th>${isEn ? "L#" : "左行"}</th><th>${isEn ? "R#" : "右行"}</th>${thCells}</tr></thead>
      <tbody>${trHtml}</tbody>
    </table>
  </div>
</body>
</html>`;
}

export const SESSION_FORMAT_VERSION = 1;

export function serializeTableSession({ id, title, leftTable, rightTable, columns, settings }) {
  return JSON.stringify(
    {
      format: "utool-table-compare-session",
      version: SESSION_FORMAT_VERSION,
      id: id || `tbc_${Date.now()}`,
      title: String(title || `${leftTable?.name || "Left"} ↔ ${rightTable?.name || "Right"}`),
      savedAt: new Date().toISOString(),
      leftTable,
      rightTable,
      columns,
      settings,
    },
    null,
    2,
  );
}

export function parseTableSession(rawInput) {
  let obj;
  try {
    obj = typeof rawInput === "string" ? JSON.parse(rawInput) : rawInput;
  } catch {
    throw new Error("INVALID_SESSION_JSON");
  }
  if (
    !obj ||
    typeof obj !== "object" ||
    obj.format !== "utool-table-compare-session" ||
    obj.version !== SESSION_FORMAT_VERSION ||
    !obj.leftTable ||
    !Array.isArray(obj.leftTable.rawRows) ||
    !obj.rightTable ||
    !Array.isArray(obj.rightTable.rawRows) ||
    !Array.isArray(obj.columns)
  ) {
    throw new Error("INVALID_SESSION_SCHEMA");
  }
  return obj;
}
