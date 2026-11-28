import Papa from "papaparse";
import * as XLSX from "xlsx";

export const MAX_TABLE_BYTES = 10 * 1024 * 1024;
export function checkRows(rows) {
  const columns = rows.reduce((max, row) => Math.max(max, row.length), 0);
  if (rows.length > 10000 || columns > 200 || rows.length * columns > 200000) {
    throw new Error("TOO_LARGE");
  }
  return rows;
}

export function parseDelimited(input, delimiter = "") {
  if (!input.trim()) throw new Error("EMPTY_INPUT");
  if (new TextEncoder().encode(input).length > MAX_TABLE_BYTES)
    throw new Error("TOO_LARGE");
  const parsed = Papa.parse(input.replace(/^\uFEFF/, ""), {
    delimiter,
    dynamicTyping: false,
    skipEmptyLines: false,
  });
  // A one-column table cannot provide evidence for delimiter auto-detection.
  if (parsed.errors.some((error) => error.code !== "UndetectableDelimiter"))
    throw new Error("INVALID_CSV");
  const rows = parsed.data;
  while (rows.length && rows.at(-1).every((cell) => cell === "")) rows.pop();
  return checkRows(rows);
}

export function readWorkbook(buffer, sheetName) {
  if (buffer.byteLength > MAX_TABLE_BYTES) throw new Error("TOO_LARGE");
  let workbook;
  try {
    workbook = XLSX.read(buffer, {
      type: "array",
      sheetRows: 10001,
      cellFormula: false,
      cellHTML: false,
    });
  } catch {
    throw new Error("INVALID_FILE");
  }
  const name = sheetName || workbook.SheetNames[0];
  const sheet = workbook.Sheets[name];
  if (!sheet) throw new Error("INVALID_FILE");
  // Validate the original range before expanding a sparse worksheet to an array.
  const range = XLSX.utils.decode_range(
    sheet["!fullref"] || sheet["!ref"] || "A1",
  );
  if (
    range.e.r >= 10000 ||
    range.e.c >= 200 ||
    (range.e.r + 1) * (range.e.c + 1) > 200000
  )
    throw new Error("TOO_LARGE");
  const rows = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    raw: false,
    defval: "",
    blankrows: true,
    range: 0,
  });
  return {
    rows: checkRows(rows),
    sheetNames: workbook.SheetNames,
    sheetName: name,
  };
}

function inferValue(value) {
  const text = String(value);
  if (text === "true") return true;
  if (text === "false") return false;
  if (text === "null") return null;
  // Do not silently lose leading zeros, precision, or formatting.
  if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(text)) {
    const number = Number(text);
    if (
      Number.isFinite(number) &&
      Math.abs(number) <= Number.MAX_SAFE_INTEGER &&
      String(number) === text
    )
      return number;
  }
  return text;
}

export function rowsToJson(rows, { headerRow = 1, infer = false } = {}) {
  checkRows(rows);
  if (!Number.isInteger(headerRow) || headerRow < 1 || headerRow > rows.length)
    throw new Error("INVALID_HEADER");
  const headers = rows[headerRow - 1].map((value) => String(value).trim());
  if (!headers.length || headers.some((value) => !value))
    throw new Error("EMPTY_HEADER");
  if (new Set(headers).size !== headers.length)
    throw new Error("DUPLICATE_HEADER");
  const records = [];
  for (const row of rows.slice(headerRow)) {
    if (row.every((value) => String(value) === "")) continue;
    if (
      row.length > headers.length &&
      row.slice(headers.length).some((value) => String(value) !== "")
    )
      throw new Error("EXTRA_COLUMNS");
    // Object.fromEntries safely retains column names such as __proto__.
    records.push(
      Object.fromEntries(
        headers.map((key, index) => [
          key,
          infer ? inferValue(row[index] ?? "") : String(row[index] ?? ""),
        ]),
      ),
    );
  }
  return {
    output: JSON.stringify(records, null, 2),
    count: records.length,
    columns: headers.length,
  };
}
