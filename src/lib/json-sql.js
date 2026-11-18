import { checkGeneratorOutput, parseGeneratorJson } from "./generator-input.js";

function identifier(value, dialect) {
  if (!value || /[\u0000-\u001f\u007f]/.test(value) ||
    (dialect === "mysql" && [...value].length > 64) ||
    (dialect === "postgresql" && new TextEncoder().encode(value).length > 63)) {
    throw new Error("SQL_IDENTIFIER");
  }
  const quote = dialect === "mysql" ? "`" : '"';
  return quote + value.replaceAll(quote, quote + quote) + quote;
}

function columnType(values) {
  const types = new Set(values.filter((v) => v !== null).map((value) => {
    if (typeof value === "number") return Number.isInteger(value) ? "integer" : "number";
    return typeof value === "boolean" ? "boolean" : "text";
  }));
  if (types.size === 0) return "text";
  if ([...types].every((type) => type === "integer" || type === "number")) {
    return types.has("number") ? "number" : "integer";
  }
  return types.size === 1 ? [...types][0] : "text";
}

function sqlString(text, dialect) {
  if (text.includes("\0")) throw new Error("SQL_NUL");
  // Hex literals keep backslashes literal under either MySQL SQL mode.
  if (dialect === "mysql" && /[\\\u0001-\u001f\u007f]/.test(text)) {
    const hex = [...new TextEncoder().encode(text)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
    return `CONVERT(X'${hex}' USING utf8mb4)`;
  }
  return `'${text.replaceAll("'", "''")}'`;
}

function literal(value, type, dialect) {
  if (value === null || value === undefined) return "NULL";
  if (type === "boolean") return value ? "TRUE" : "FALSE";
  if (type === "number" || type === "integer") return String(value);
  return sqlString(typeof value === "string" ? value : JSON.stringify(value), dialect);
}

const SQL_TYPES = {
  mysql: { text: "LONGTEXT", integer: "BIGINT", number: "DOUBLE", boolean: "BOOLEAN" },
  postgresql: { text: "TEXT", integer: "BIGINT", number: "DOUBLE PRECISION", boolean: "BOOLEAN" },
  sqlite: { text: "TEXT", integer: "INTEGER", number: "REAL", boolean: "BOOLEAN" },
};

export function generateJsonSql(input, { table = "example", dialect = "mysql", mode = "both" } = {}) {
  const parsed = parseGeneratorJson(input);
  const rows = Array.isArray(parsed) ? parsed : [parsed];
  if (!rows.length || rows.length > 1000 || rows.some((row) => !row || typeof row !== "object" || Array.isArray(row))) {
    throw new Error("SQL_ROWS");
  }
  const columns = [...new Set(rows.flatMap(Object.keys))];
  if (!columns.length || columns.length > 200 || new Set(columns.map((name) => name.toLowerCase())).size !== columns.length) {
    throw new Error("SQL_COLUMNS");
  }
  const tableName = identifier(table.trim(), dialect);
  const names = columns.map((name) => identifier(name, dialect));
  const types = columns.map((key) => columnType(rows.map((row) => Object.hasOwn(row, key) ? row[key] : null)));
  const parts = [];
  if (mode !== "insert") {
    const definitions = names.map((name, index) => `  ${name} ${SQL_TYPES[dialect][types[index]]}`);
    parts.push(`CREATE TABLE ${tableName} (\n${definitions.join(",\n")}\n);`);
  }
  if (mode !== "create") {
    const values = rows.map((row) => `  (${columns.map((key, index) => literal(Object.hasOwn(row, key) ? row[key] : null, types[index], dialect)).join(", ")})`);
    parts.push(`INSERT INTO ${tableName} (${names.join(", ")})\nVALUES\n${values.join(",\n")};`);
  }
  return { output: checkGeneratorOutput(parts.join("\n\n")), rows: rows.length, columns: columns.length };
}
