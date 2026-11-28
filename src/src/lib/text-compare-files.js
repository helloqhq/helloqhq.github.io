import iconv from "iconv-lite";
import { Buffer } from "buffer";

export const ENCODINGS = [
  { value: "utf-8", label: "UTF-8" },
  { value: "utf-16le", label: "UTF-16 LE" },
  { value: "utf-16be", label: "UTF-16 BE" },
  { value: "gb18030", label: "GB18030" },
  { value: "gbk", label: "GBK" },
  { value: "big5", label: "Big5" },
  { value: "windows-1252", label: "Windows-1252" },
  { value: "iso-8859-1", label: "ISO-8859-1" },
];

const encodingAliases = {
  utf8: "utf-8",
  utf16le: "utf-16le",
  utf16be: "utf-16be",
  cp1252: "windows-1252",
  latin1: "iso-8859-1",
  "utf-16": "utf-16le",
};
const normalizeEncoding = (value = "utf-8") => {
  const normalized = String(value).toLowerCase().replace(/_/g, "-");
  const encoding = encodingAliases[normalized] || normalized;
  if (!ENCODINGS.some((item) => item.value === encoding))
    throw new Error(`Unsupported encoding: ${value}`);
  return encoding;
};
const normalizeEnding = (value) =>
  ({ LF: "\n", CRLF: "\r\n", CR: "\r" })[String(value).toUpperCase()] || value;
const isEnding = (value) => ["\n", "\r\n", "\r"].includes(value);
const splitEndings = (text) => {
  const endings = [];
  const normalized = text.replace(/\r\n|\r|\n/g, (ending) => {
    endings.push(ending);
    return "\n";
  });
  return { text: normalized, endings };
};
const countNewlines = (text) => {
  let count = 0;
  for (let index = 0; index < text.length; index += 1)
    if (text.charCodeAt(index) === 10) count += 1;
  return count;
};

/** The editor sees LF text; endings records the original terminator for each LF. */
export function createTextDocument(rawText = "", metadata = {}) {
  const parsed = splitEndings(String(rawText));
  const endings =
    Array.isArray(metadata.endings) &&
    metadata.endings.length === parsed.endings.length &&
    metadata.endings.every(isEnding)
      ? [...metadata.endings]
      : parsed.endings;
  const frequencies = new Map();
  for (const ending of endings)
    frequencies.set(ending, (frequencies.get(ending) || 0) + 1);
  let defaultEnding = normalizeEnding(metadata.defaultEnding);
  if (!isEnding(defaultEnding))
    defaultEnding =
      [...frequencies].sort((a, b) => b[1] - a[1])[0]?.[0] || "\n";
  const encoding = normalizeEncoding(metadata.encoding || "utf-8");
  return {
    ...metadata,
    text: parsed.text,
    name: typeof metadata.name === "string" ? metadata.name : "",
    encoding,
    bom: Boolean(metadata.bom),
    endings,
    defaultEnding,
    originalText: metadata.originalText ?? parsed.text,
    originalEncoding: metadata.originalEncoding || encoding,
    originalBom: metadata.originalBom ?? Boolean(metadata.bom),
    originalEndings: metadata.originalEndings || [...endings],
    extracted: Boolean(metadata.extracted),
  };
}

/** Change offsets use the old LF-normalized editor document, as in CodeMirror. */
export function updateTextDocument(document, newText, changes) {
  const next = splitEndings(String(newText));
  const oldText = document.text;
  if (next.text === oldText) return document;
  let edits = changes;
  if (!Array.isArray(edits) || !edits.length) {
    let from = 0;
    while (
      from < oldText.length &&
      from < next.text.length &&
      oldText[from] === next.text[from]
    )
      from += 1;
    let oldTo = oldText.length;
    let newTo = next.text.length;
    while (
      oldTo > from &&
      newTo > from &&
      oldText[oldTo - 1] === next.text[newTo - 1]
    ) {
      oldTo -= 1;
      newTo -= 1;
    }
    edits = [{ from, to: oldTo, insert: next.text.slice(from, newTo) }];
  }
  const endings = [...document.endings];
  let workingText = oldText;
  let previousFrom = oldText.length + 1;
  for (const edit of [...edits].sort((a, b) => b.from - a.from)) {
    if (
      !Number.isInteger(edit.from) ||
      !Number.isInteger(edit.to) ||
      edit.from < 0 ||
      edit.to < edit.from ||
      edit.to > oldText.length ||
      edit.to > previousFrom
    )
      throw new Error("Invalid or overlapping text changes");
    previousFrom = edit.from;
    const start = countNewlines(oldText.slice(0, edit.from));
    const removed = countNewlines(oldText.slice(edit.from, edit.to));
    const insert = splitEndings(String(edit.insert ?? ""));
    const insertedEndings = insert.endings.map((ending, index) =>
      ending !== "\n"
        ? ending
        : endings[start + index] && index < removed
          ? endings[start + index]
          : document.defaultEnding,
    );
    // Avoid spreading 100,000 newlines into splice's argument list.
    const replacement = endings
      .slice(0, start)
      .concat(insertedEndings, endings.slice(start + removed));
    endings.length = 0;
    for (const ending of replacement) endings.push(ending);
    workingText =
      workingText.slice(0, edit.from) +
      insert.text +
      workingText.slice(edit.to);
  }
  if (workingText !== next.text)
    throw new Error("Text changes do not produce the supplied document");
  return { ...document, text: next.text, endings };
}

function detectEncoding(bytes) {
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf)
    return { encoding: "utf-8", bom: true, offset: 3 };
  if (bytes[0] === 0xff && bytes[1] === 0xfe)
    return { encoding: "utf-16le", bom: true, offset: 2 };
  if (bytes[0] === 0xfe && bytes[1] === 0xff)
    return { encoding: "utf-16be", bom: true, offset: 2 };
  const sample = bytes.subarray(0, 4096);
  let evenZeros = 0;
  let oddZeros = 0;
  for (let i = 0; i < sample.length; i += 1)
    if (sample[i] === 0) {
      if (i % 2) oddZeros += 1;
      else evenZeros += 1;
    }
  if (
    sample.length > 3 &&
    oddZeros > sample.length / 5 &&
    evenZeros < sample.length / 20
  )
    return { encoding: "utf-16le", bom: false, offset: 0 };
  if (
    sample.length > 3 &&
    evenZeros > sample.length / 5 &&
    oddZeros < sample.length / 20
  )
    return { encoding: "utf-16be", bom: false, offset: 0 };
  return { encoding: "utf-8", bom: false, offset: 0 };
}

function decodeBytes(bytes, encoding) {
  if (encoding.startsWith("utf-")) {
    try {
      return new TextDecoder(encoding, { fatal: true, ignoreBOM: true }).decode(
        bytes,
      );
    } catch {
      throw new Error(
        `Invalid ${encoding} input. Choose the file's actual encoding before opening it.`,
      );
    }
  }
  const decoded = iconv.decode(
    Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength),
    encoding,
  );
  if (decoded.includes("\ufffd"))
    throw new Error(`Invalid ${encoding} input. Choose another encoding.`);
  return decoded;
}

function rejectBinary(text) {
  let controls = 0;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code === 0)
      throw new Error("Binary files are not supported by Text Compare.");
    if (code < 9 || (code > 13 && code < 32)) controls += 1;
  }
  if (controls > Math.max(2, text.length * 0.01))
    throw new Error(
      "This file contains binary data and cannot be compared as text.",
    );
}

async function extractDocument(bytes, name, metadata) {
  if (/\.pdf$/i.test(name)) {
    const [pdfjs, workerUrl] = await Promise.all([
      import("pdfjs-dist/build/pdf.min.mjs"),
      import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
    ]);
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrl.default;
    const task = pdfjs.getDocument({ data: bytes.slice() });
    let pdf;
    try {
      pdf = await task.promise;
      const pages = [];
      for (let i = 1; i <= pdf.numPages; i += 1) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        let text = "";
        let lastY = null;
        for (const item of content.items) {
          if (!("str" in item)) continue;
          const y = item.transform?.[5];
          if (lastY !== null && y !== lastY && !text.endsWith("\n"))
            text += "\n";
          else if (text && !text.endsWith("\n") && !text.endsWith(" "))
            text += " ";
          text += item.str;
          if (item.hasEOL) text += "\n";
          lastY = y;
        }
        pages.push(text);
      }
      const extractedText = pages.join("\n\n");
      if (!extractedText.trim())
        throw new Error(
          "This PDF has no extractable text. Scanned/image-only PDFs require OCR and are not supported.",
        );
      return createTextDocument(extractedText, {
        ...metadata,
        name,
        extracted: true,
        sourceFormat: "pdf",
        encoding: "utf-8",
        bom: false,
      });
    } finally {
      if (pdf) await pdf.destroy();
      else await task.destroy();
    }
  }
  const imported = await import("mammoth/mammoth.browser.js");
  const mammoth = imported.default || imported;
  const arrayBuffer = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  );
  const extracted = await mammoth.extractRawText({ arrayBuffer });
  return createTextDocument(extracted.value, {
    ...metadata,
    name,
    extracted: true,
    sourceFormat: "docx",
    extractionWarnings: extracted.messages.map((item) => item.message),
    encoding: "utf-8",
    bom: false,
  });
}

export async function readCompareFile(file, encoding = "auto", archiveEntry) {
  let bytes = new Uint8Array(await file.arrayBuffer());
  let name = file.name || "untitled.txt";
  const metadata = {
    file,
    sourceSize: bytes.byteLength,
    lastModified: file.lastModified || null,
  };
  if (/\.zip$/i.test(name)) {
    const imported = await import("jszip");
    const zip = await (imported.default || imported).loadAsync(bytes);
    const entries = Object.values(zip.files)
      .filter((entry) => !entry.dir)
      .map((entry) => ({
        name: entry.name,
        size: entry._data?.uncompressedSize ?? null,
      }));
    if (!archiveEntry) return { entries, file };
    const entry = zip.file(archiveEntry);
    if (!entry) throw new Error("The selected ZIP entry does not exist.");
    bytes = await entry.async("uint8array");
    name = archiveEntry;
    metadata.archiveName = file.name;
    metadata.archiveEntry = archiveEntry;
    metadata.sourceSize = bytes.byteLength;
  }
  if (/\.(pdf|docx)$/i.test(name))
    return extractDocument(bytes, name, metadata);
  if (
    /\.(doc|xls|xlsx|ppt|pptx|exe|dll|so|dylib|png|jpe?g|gif|webp|ico|mp[34]|wav|ogg|7z|rar|gz|zip)$/i.test(
      name,
    )
  )
    throw new Error(
      "This binary format is not supported. Open a text/source file, ZIP entry, PDF, or DOCX.",
    );
  const detected = detectEncoding(bytes);
  const selected =
    encoding === "auto" ? detected.encoding : normalizeEncoding(encoding);
  if (detected.bom && selected !== detected.encoding)
    throw new Error(
      `The file BOM identifies ${detected.encoding}; select that encoding to open it safely.`,
    );
  const text = decodeBytes(bytes.subarray(detected.offset), selected);
  rejectBinary(text);
  return createTextDocument(text, {
    ...metadata,
    name,
    encoding: selected,
    bom: detected.bom,
    originalBytes: bytes,
  });
}

export async function encodeTextDocument(document, options = {}) {
  const encoding = normalizeEncoding(options.encoding || document.encoding);
  const bom = options.bom ?? document.bom;
  const ending =
    options.ending === "preserve" || !options.ending
      ? null
      : normalizeEnding(options.ending);
  if (ending && !isEnding(ending)) throw new Error("Unsupported line ending");
  if (bom && !encoding.startsWith("utf-"))
    throw new Error("A BOM can only be used with Unicode encodings.");
  if (
    !ending &&
    document.originalBytes &&
    document.text === document.originalText &&
    encoding === document.originalEncoding &&
    bom === document.originalBom &&
    JSON.stringify(document.endings) ===
      JSON.stringify(document.originalEndings)
  )
    return new Uint8Array(document.originalBytes).slice();
  let index = 0;
  const raw = document.text.replace(
    /\n/g,
    () => ending || document.endings[index++] || document.defaultEnding || "\n",
  );
  const encoded = iconv.encode(raw, encoding, { addBOM: false });
  if (iconv.decode(encoded, encoding, { stripBOM: false }) !== raw)
    throw new Error(
      `Some characters cannot be represented in ${encoding}. Choose a Unicode encoding to save without data loss.`,
    );
  const prefix = bom
    ? {
        "utf-8": [0xef, 0xbb, 0xbf],
        "utf-16le": [0xff, 0xfe],
        "utf-16be": [0xfe, 0xff],
      }[encoding] || []
    : [];
  const output = new Uint8Array(prefix.length + encoded.length);
  output.set(prefix);
  output.set(encoded, prefix.length);
  return output;
}

export function downloadBytes(
  filename,
  bytes,
  mime = "application/octet-stream",
) {
  const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const escapeHtml = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );
const safeName = (value, fallback) =>
  String(value || fallback).replace(/[\r\n\t]/g, " ");

export function buildCompareReport(
  { left, right, result, rules = {} },
  format = "html",
) {
  const leftText = typeof left === "string" ? left : left?.text || "";
  const rightText = typeof right === "string" ? right : right?.text || "";
  const leftLines = leftText.split("\n");
  const rightLines = rightText.split("\n");
  const leftName = safeName(left?.name, "left.txt");
  const rightName = safeName(right?.name, "right.txt");
  const rows = result?.rows || [];
  if (format === "patch") {
    // One whole-file unified hunk is intentionally conservative: ignored differences
    // and alignment heuristics must never make the patch omit a real edit.
    const a =
      leftText === ""
        ? []
        : leftLines.slice(0, leftText.endsWith("\n") ? -1 : undefined);
    const b =
      rightText === ""
        ? []
        : rightLines.slice(0, rightText.endsWith("\n") ? -1 : undefined);
    if (leftText === rightText) return "";
    const patch = [
      `--- a/${leftName}`,
      `+++ b/${rightName}`,
      `@@ -${a.length ? 1 : 0},${a.length} +${b.length ? 1 : 0},${b.length} @@`,
    ];
    for (let i = 0; i < a.length; i += 1) {
      patch.push(`-${a[i]}`);
      if (i === a.length - 1 && !leftText.endsWith("\n"))
        patch.push("\\ No newline at end of file");
    }
    for (let i = 0; i < b.length; i += 1) {
      patch.push(`+${b[i]}`);
      if (i === b.length - 1 && !rightText.endsWith("\n"))
        patch.push("\\ No newline at end of file");
    }
    return `${patch.join("\n")}\n`;
  }
  if (format === "text") {
    const output = [
      `Text comparison: ${leftName} ↔ ${rightName}`,
      `Rules: ${JSON.stringify(rules)}`,
      "Left line\tRight line\tStatus\tLeft text\tRight text",
    ];
    for (const row of rows)
      output.push(
        `${row.left == null ? "" : row.left + 1}\t${row.right == null ? "" : row.right + 1}\t${row.status}\t${row.left == null ? "" : leftLines[row.left] || ""}\t${row.right == null ? "" : rightLines[row.right] || ""}`,
      );
    return output.join("\n");
  }
  if (format !== "html") throw new Error("Unsupported report format");
  const body = rows
    .map(
      (row) =>
        `<tr class="${["same", "minor", "important"].includes(row.status) ? row.status : "important"}"><td>${row.left == null ? "" : row.left + 1}</td><td><pre>${escapeHtml(row.left == null ? "" : leftLines[row.left])}</pre></td><td>${row.right == null ? "" : row.right + 1}</td><td><pre>${escapeHtml(row.right == null ? "" : rightLines[row.right])}</pre></td><td>${escapeHtml(row.status)}</td></tr>`,
    )
    .join("");
  return `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><title>Text comparison report</title><style>body{font:14px system-ui;margin:24px;color:#18202b}table{border-collapse:collapse;width:100%;table-layout:fixed}td,th{border:1px solid #ccd2da;padding:6px;text-align:left;vertical-align:top}td:first-child,td:nth-child(3){width:50px;color:#687386}pre{white-space:pre-wrap;overflow-wrap:anywhere;margin:0}.important{background:#fff0ee}.minor{background:#eaf2ff}details{margin:16px 0}</style></head><body><h1>Text comparison</h1><p>${escapeHtml(leftName)} ↔ ${escapeHtml(rightName)}</p><details><summary>Comparison rules</summary><pre>${escapeHtml(JSON.stringify(rules, null, 2))}</pre></details><table><thead><tr><th>Line</th><th>${escapeHtml(leftName)}</th><th>Line</th><th>${escapeHtml(rightName)}</th><th>Status</th></tr></thead><tbody>${body}</tbody></table></body></html>`;
}

const SESSION_TYPE = "text-compare-session";
const isRecord = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const safeData = (value, depth = 0) => {
  if (depth > 20) throw new Error("Session data is nested too deeply");
  if (value === null || typeof value === "string" || typeof value === "boolean")
    return value;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (Array.isArray(value))
    return value.map((item) => safeData(item, depth + 1));
  if (!isRecord(value)) throw new Error("Session contains unsupported data");
  const result = {};
  for (const [key, item] of Object.entries(value)) {
    if (["__proto__", "constructor", "prototype"].includes(key))
      throw new Error("Invalid session property");
    result[key] = safeData(item, depth + 1);
  }
  return result;
};

function serializeDocument(document) {
  if (!isRecord(document) || typeof document.text !== "string")
    throw new Error("Session requires two text documents");
  if (document.format !== undefined && typeof document.format !== "string")
    throw new Error("Invalid session document format");
  return {
    text: document.text,
    name: document.name || "",
    encoding: normalizeEncoding(document.encoding),
    bom: Boolean(document.bom),
    endings: [...(document.endings || [])],
    defaultEnding: document.defaultEnding || "\n",
    extracted: Boolean(document.extracted),
    sourceFormat: document.sourceFormat || null,
    archiveName: document.archiveName || null,
    archiveEntry: document.archiveEntry || null,
    format: document.format ?? "",
  };
}

export function serializeCompareSession(session) {
  const output = {
    version: 1,
    type: SESSION_TYPE,
    name: String(session.name || ""),
    savedAt: new Date().toISOString(),
    left: serializeDocument(session.left),
    right: serializeDocument(session.right),
  };
  for (const key of [
    "rules",
    "settings",
    "layout",
    "formats",
    "readOnly",
    "bookmarks",
    "anchors",
    "alignments",
    "isolated",
    "ignored",
  ])
    if (session[key] !== undefined) output[key] = safeData(session[key]);
  // Parse our output as well, so invalid editor state cannot produce an unusable save.
  const json = JSON.stringify(output);
  parseCompareSession(json);
  return json;
}

function invalidField(path) {
  throw new Error(`Invalid session ${path}`);
}
function requireRecord(value, path) {
  if (!isRecord(value)) invalidField(path);
}
function requireArray(value, path) {
  if (!Array.isArray(value)) invalidField(path);
}
function requireString(value, path) {
  if (typeof value !== "string") invalidField(path);
}
function optionalBoolean(record, key, path) {
  if (record[key] !== undefined && typeof record[key] !== "boolean")
    invalidField(`${path}.${key}`);
}
function optionalString(record, key, path) {
  if (record[key] !== undefined) requireString(record[key], `${path}.${key}`);
}
function optionalEnum(record, key, values, path) {
  if (record[key] !== undefined && !values.includes(record[key]))
    invalidField(`${path}.${key}`);
}
function numberInRange(value, min, max, integer, path) {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < min ||
    value > max ||
    (integer && !Number.isSafeInteger(value))
  )
    invalidField(path);
}
function optionalNumber(record, key, min, max, integer, path) {
  if (record[key] !== undefined)
    numberInRange(record[key], min, max, integer, `${path}.${key}`);
}
function validatePattern(item, field, path) {
  requireString(item[field], `${path}.${field}`);
  optionalString(item, "flags", path);
  const flags = item.flags || "";
  if (/[^dgimsuvy]/.test(flags) || new Set(flags).size !== flags.length)
    invalidField(`${path}.flags`);
  try {
    new RegExp(item[field], flags);
  } catch {
    invalidField(`${path}.${field}`);
  }
}

function validateRules(rules) {
  requireRecord(rules, "rules");
  optionalEnum(
    rules,
    "algorithm",
    ["standard", "myers", "patience", "none"],
    "rules",
  );
  optionalEnum(
    rules,
    "commentStyle",
    ["auto", "c", "sql", "hash", "html", "all", "none"],
    "rules",
  );
  for (const key of [
    "leadingWhitespace",
    "embeddedWhitespace",
    "trailingWhitespace",
    "caseSensitive",
    "orphanImportant",
    "compareEndings",
    "ignoreComments",
    "ignoreStrings",
    "neverAlign",
    "independentLines",
  ])
    optionalBoolean(rules, key, "rules");
  optionalNumber(rules, "tabSize", 1, 16, true, "rules");
  optionalNumber(rules, "skewTolerance", 1, 100000, true, "rules");
  optionalNumber(rules, "closeness", 0, 1, false, "rules");
  for (const key of ["grammar", "unimportant", "replacements", "columns"]) {
    if (rules[key] === undefined || (key === "columns" && rules[key] === null))
      continue;
    requireArray(rules[key], `rules.${key}`);
    rules[key].forEach((item, index) => {
      const path = `rules.${key}[${index}]`;
      requireRecord(item, path);
      if (key === "columns") {
        numberInRange(
          item.from,
          1,
          Number.MAX_SAFE_INTEGER,
          true,
          `${path}.from`,
        );
        numberInRange(
          item.to,
          item.from,
          Number.MAX_SAFE_INTEGER,
          true,
          `${path}.to`,
        );
        optionalBoolean(item, "important", path);
      } else if (key === "replacements") {
        requireString(item.left, `${path}.left`);
        requireString(item.right, `${path}.right`);
        optionalBoolean(item, "regex", path);
        // Flags must be valid even while regex is disabled: toggling the rule on
        // later must not turn previously accepted session data into an exception.
        validatePattern(
          { pattern: item.regex ? item.left : "", flags: item.flags },
          "pattern",
          path,
        );
        if (item.regex) validatePattern(item, "right", path);
      } else {
        validatePattern(item, "pattern", path);
        optionalString(item, "name", path);
        optionalBoolean(item, "important", path);
      }
    });
  }
}

function validateSettings(settings, path = "settings") {
  requireRecord(settings, path);
  optionalEnum(settings, "layout", ["auto", "horizontal", "vertical"], path);
  optionalEnum(settings, "details", ["text", "hex", "alignment", "none"], path);
  optionalEnum(
    settings,
    "filter",
    ["all", "differences", "same", "none"],
    path,
  );
  for (const key of [
    "lineNumbers",
    "whitespace",
    "syntax",
    "wrap",
    "spaces",
    "fullEdit",
    "ruler",
    "thumbnail",
    "fileInfo",
    "toolbar",
    "sync",
    "showContext",
    "ignoreMinor",
    "webpages",
  ])
    optionalBoolean(settings, key, path);
  optionalNumber(settings, "fontSize", 10, 32, false, path);
  optionalNumber(settings, "tabSize", 1, 16, true, path);
  optionalNumber(settings, "context", 0, 100, true, path);
}

const FORMAT_SYNTAXES = [
  "text",
  "javascript",
  "typescript",
  "python",
  "json",
  "html",
  "css",
  "xml",
  "sql",
  "php",
  "markdown",
  "yaml",
  "c",
  "cpp",
  "java",
  "csharp",
  "kotlin",
  "go",
  "rust",
  "shell",
];
function validateSessionState(data) {
  if (data.rules !== undefined) validateRules(data.rules);
  if (data.settings !== undefined) validateSettings(data.settings);
  if (data.layout !== undefined) validateSettings(data.layout, "layout");
  if (data.formats !== undefined) {
    requireArray(data.formats, "formats");
    data.formats.forEach((format, index) => {
      const path = `formats[${index}]`;
      requireRecord(format, path);
      requireString(format.name, `${path}.name`);
      requireString(format.mask, `${path}.mask`);
      if (!FORMAT_SYNTAXES.includes(format.syntax))
        invalidField(`${path}.syntax`);
      numberInRange(format.tabSize, 1, 16, true, `${path}.tabSize`);
    });
  }
  if (data.readOnly !== undefined) {
    requireRecord(data.readOnly, "readOnly");
    for (const side of ["left", "right"])
      if (typeof data.readOnly[side] !== "boolean")
        invalidField(`readOnly.${side}`);
  }
  const lineCounts = {};
  for (const side of ["left", "right"])
    lineCounts[side] =
      data[side].text === "" ? 0 : countNewlines(data[side].text) + 1;
  const validLine = (value, side, path) =>
    numberInRange(value, 0, lineCounts[side] - 1, true, path);
  for (const key of [
    "bookmarks",
    "anchors",
    "alignments",
    "isolated",
    "ignored",
  ]) {
    if (data[key] === undefined) continue;
    requireArray(data[key], key);
    const numbers = new Set();
    let previousAnchor = null;
    data[key].forEach((item, index) => {
      const path = `${key}[${index}]`;
      requireRecord(item, path);
      if (key === "anchors" || key === "alignments") {
        validLine(item.left, "left", `${path}.left`);
        validLine(item.right, "right", `${path}.right`);
        if (
          previousAnchor &&
          (item.left <= previousAnchor.left ||
            item.right <= previousAnchor.right)
        )
          invalidField(`${path}: anchors must increase on both sides`);
        previousAnchor = item;
      } else {
        if (!["left", "right"].includes(item.side))
          invalidField(`${path}.side`);
        if (key === "bookmarks") {
          validLine(item.line, item.side, `${path}.line`);
          numberInRange(item.number, 0, 9, true, `${path}.number`);
          if (numbers.has(item.number))
            invalidField(`${path}.number: duplicate bookmark`);
          numbers.add(item.number);
        } else {
          validLine(item.from, item.side, `${path}.from`);
          validLine(item.to, item.side, `${path}.to`);
          if (item.to < item.from) invalidField(`${path}: range is reversed`);
        }
      }
    });
  }
}

export function parseCompareSession(json) {
  let data;
  try {
    data = typeof json === "string" ? JSON.parse(json) : json;
  } catch {
    throw new Error("Invalid session JSON");
  }
  if (!isRecord(data) || data.version !== 1 || data.type !== SESSION_TYPE)
    throw new Error("Unsupported text comparison session format or version");
  data = safeData(data);
  for (const side of ["left", "right"]) {
    const doc = data[side];
    if (
      !isRecord(doc) ||
      typeof doc.text !== "string" ||
      typeof doc.name !== "string" ||
      typeof doc.bom !== "boolean" ||
      typeof doc.extracted !== "boolean" ||
      /\r/.test(doc.text)
    )
      throw new Error(`Invalid ${side} session document`);
    optionalString(doc, "format", side);
    for (const key of ["sourceFormat", "archiveName", "archiveEntry"])
      if (doc[key] !== undefined && doc[key] !== null)
        requireString(doc[key], `${side}.${key}`);
    normalizeEncoding(doc.encoding);
    if (
      !Array.isArray(doc.endings) ||
      doc.endings.length !== countNewlines(doc.text) ||
      !doc.endings.every(isEnding) ||
      !isEnding(doc.defaultEnding)
    )
      throw new Error(`Invalid ${side} session line endings`);
    if (doc.bom && !doc.encoding.startsWith("utf-"))
      throw new Error(`Invalid ${side} session BOM`);
    data[side] = createTextDocument(doc.text, doc);
  }
  validateSessionState(data);
  if (data.name !== undefined && typeof data.name !== "string")
    throw new Error("Invalid session name");
  if (
    data.savedAt !== undefined &&
    (typeof data.savedAt !== "string" ||
      !Number.isFinite(Date.parse(data.savedAt)))
  )
    throw new Error("Invalid session save date");
  return data;
}
