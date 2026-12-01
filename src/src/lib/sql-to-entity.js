/**
 * Pure-frontend SQL DDL parser and Entity / Model code generator.
 * Supports MySQL, PostgreSQL, and SQLite CREATE TABLE statements.
 */

export const SQL_ENTITY_LIMITS = {
  maxLength: 200_000,
  maxTables: 50,
  maxColumns: 500,
};

export class SqlEntityError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "SqlEntityError";
    this.code = code;
  }
}

const JAVA_KEYWORDS = new Set([
  "abstract", "assert", "boolean", "break", "byte", "case", "catch", "char",
  "class", "const", "continue", "default", "do", "double", "else", "enum",
  "extends", "final", "finally", "float", "for", "goto", "if", "implements",
  "import", "instanceof", "int", "interface", "long", "native", "new", "package",
  "private", "protected", "public", "return", "short", "static", "strictfp",
  "super", "switch", "synchronized", "this", "throw", "throws", "transient",
  "try", "void", "volatile", "while", "true", "false", "null", "record", "var",
]);

const GO_KEYWORDS = new Set([
  "break", "default", "func", "interface", "select", "case", "defer", "go",
  "map", "struct", "chan", "else", "goto", "package", "switch", "const",
  "fallthrough", "if", "range", "type", "continue", "for", "import", "return", "var",
]);

const TS_KEYWORDS = new Set([
  "break", "case", "catch", "class", "const", "continue", "debugger", "default",
  "delete", "do", "else", "enum", "export", "extends", "false", "finally", "for",
  "function", "if", "import", "in", "instanceof", "new", "null", "return",
  "super", "switch", "this", "throw", "true", "try", "typeof", "var", "void",
  "while", "with", "as", "implements", "interface", "let", "package", "private",
  "protected", "public", "static", "yield", "any", "boolean", "number", "string",
]);

const CSHARP_KEYWORDS = new Set([
  "abstract", "as", "base", "bool", "break", "byte", "case", "catch", "char",
  "checked", "class", "const", "continue", "decimal", "default", "delegate",
  "do", "double", "else", "enum", "event", "explicit", "extern", "false",
  "finally", "fixed", "float", "for", "foreach", "goto", "if", "implicit", "in",
  "int", "interface", "internal", "is", "lock", "long", "namespace", "new",
  "null", "object", "operator", "out", "override", "params", "private",
  "protected", "public", "readonly", "ref", "return", "sbyte", "sealed", "short",
  "sizeof", "stackalloc", "static", "string", "struct", "switch", "this",
  "throw", "true", "try", "typeof", "uint", "ulong", "unchecked", "unsafe",
  "ushort", "using", "virtual", "void", "volatile", "while",
]);

const PYTHON_KEYWORDS = new Set([
  "False", "None", "True", "and", "as", "assert", "async", "await", "break",
  "class", "continue", "def", "del", "elif", "else", "except", "finally", "for",
  "from", "global", "if", "import", "in", "is", "lambda", "nonlocal", "not",
  "or", "pass", "raise", "return", "try", "while", "with", "yield",
]);

function stripSqlComments(sql) {
  let out = "";
  let i = 0;
  let quote = null;

  while (i < sql.length) {
    const ch = sql[i];
    const next = sql[i + 1];

    if (quote) {
      out += ch;
      if (ch === "\\" && quote !== "`" && i + 1 < sql.length) {
        out += sql[i + 1];
        i += 2;
        continue;
      }
      if (ch === quote) {
        if (next === quote) {
          out += next;
          i += 2;
          continue;
        }
        quote = null;
      }
      i += 1;
      continue;
    }

    if (ch === "'" || ch === '"' || ch === "`") {
      quote = ch;
      out += ch;
      i += 1;
      continue;
    }

    if (ch === "-" && next === "-") {
      while (i < sql.length && sql[i] !== "\n") {
        i += 1;
      }
      continue;
    }

    if (ch === "#") {
      while (i < sql.length && sql[i] !== "\n") {
        i += 1;
      }
      continue;
    }

    if (ch === "/" && next === "*") {
      i += 2;
      while (i < sql.length && !(sql[i] === "*" && sql[i + 1] === "/")) {
        i += 1;
      }
      i += 2;
      out += " ";
      continue;
    }

    out += ch;
    i += 1;
  }

  return out;
}

function unquoteIdentifier(raw) {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return "";
  if (
    (trimmed.startsWith("`") && trimmed.endsWith("`")) ||
    (trimmed.startsWith('"') && trimmed.endsWith('"'))
  ) {
    return trimmed.slice(1, -1).replaceAll(trimmed[0] + trimmed[0], trimmed[0]);
  }
  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function unquoteString(raw) {
  if (!raw) return "";
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith("'") && trimmed.endsWith("'")) ||
    (trimmed.startsWith('"') && trimmed.endsWith('"'))
  ) {
    const q = trimmed[0];
    return trimmed
      .slice(1, -1)
      .replaceAll(q + q, q)
      .replace(/\\'/g, "'")
      .replace(/\\"/g, '"')
      .replace(/\\n/g, "\n")
      .replace(/\\r/g, "\r")
      .replace(/\\t/g, "\t")
      .replace(/\\\\/g, "\\");
  }
  return trimmed;
}

function splitTopLevelCommas(body) {
  const parts = [];
  let start = 0;
  let depth = 0;
  let quote = null;

  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i];
    if (quote) {
      if (ch === "\\" && quote !== "`" && i + 1 < body.length) {
        i += 1;
        continue;
      }
      if (ch === quote) {
        if (body[i + 1] === quote) {
          i += 1;
          continue;
        }
        quote = null;
      }
      continue;
    }

    if (ch === "'" || ch === '"' || ch === "`") {
      quote = ch;
    } else if (ch === "(") {
      depth += 1;
    } else if (ch === ")") {
      if (depth > 0) depth -= 1;
    } else if (ch === "," && depth === 0) {
      const part = body.slice(start, i).trim();
      if (part) parts.push(part);
      start = i + 1;
    }
  }

  const tail = body.slice(start).trim();
  if (tail) parts.push(tail);
  return parts;
}

function findMatchingParen(str, openIndex) {
  let depth = 0;
  let quote = null;
  for (let i = openIndex; i < str.length; i += 1) {
    const ch = str[i];
    if (quote) {
      if (ch === "\\" && quote !== "`" && i + 1 < str.length) {
        i += 1;
        continue;
      }
      if (ch === quote) {
        if (str[i + 1] === quote) {
          i += 1;
          continue;
        }
        quote = null;
      }
      continue;
    }
    if (ch === "'" || ch === '"' || ch === "`") {
      quote = ch;
    } else if (ch === "(") {
      depth += 1;
    } else if (ch === ")") {
      depth -= 1;
      if (depth === 0) {
        return i;
      }
    }
  }
  return -1;
}

function extractTrailingStatementEnd(str, startIndex) {
  let quote = null;
  for (let i = startIndex; i < str.length; i += 1) {
    const ch = str[i];
    if (quote) {
      if (ch === "\\" && quote !== "`" && i + 1 < str.length) {
        i += 1;
        continue;
      }
      if (ch === quote) {
        if (str[i + 1] === quote) {
          i += 1;
          continue;
        }
        quote = null;
      }
      continue;
    }
    if (ch === "'" || ch === '"' || ch === "`") {
      quote = ch;
    } else if (ch === ";") {
      return i;
    }
  }
  return str.length;
}

function tokenizeDefinition(def) {
  const tokens = [];
  let i = 0;
  while (i < def.length) {
    if (/\s/.test(def[i])) {
      i += 1;
      continue;
    }
    const ch = def[i];
    if (ch === "'" || ch === '"' || ch === "`" || ch === "[") {
      const endChar = ch === "[" ? "]" : ch;
      let j = i + 1;
      while (j < def.length) {
        if (def[j] === "\\" && ch !== "`" && ch !== "[" && j + 1 < def.length) {
          j += 2;
          continue;
        }
        if (def[j] === endChar) {
          if (def[j + 1] === endChar) {
            j += 2;
            continue;
          }
          j += 1;
          break;
        }
        j += 1;
      }
      tokens.push({ type: ch === "'" ? "string" : "ident", value: def.slice(i, j) });
      i = j;
      continue;
    }
    if (ch === "(") {
      const close = findMatchingParen(def, i);
      if (close === -1) {
        tokens.push({ type: "parens", value: def.slice(i) });
        break;
      }
      tokens.push({ type: "parens", value: def.slice(i + 1, close) });
      i = close + 1;
      continue;
    }
    let j = i;
    while (j < def.length && !/[\s(),'"`\[]/.test(def[j])) {
      j += 1;
    }
    tokens.push({ type: "word", value: def.slice(i, j) });
    i = j;
  }
  return tokens;
}

function parseTableLevelConstraints(items) {
  const primaryKeys = new Set();
  const columnDefs = [];

  for (const item of items) {
    const upper = item.trim().toUpperCase();
    const isConstraintPrefix =
      upper.startsWith("CONSTRAINT ") ||
      upper.startsWith("PRIMARY KEY") ||
      upper.startsWith("UNIQUE ") ||
      upper.startsWith("UNIQUE(") ||
      upper.startsWith("KEY ") ||
      upper.startsWith("KEY(") ||
      upper.startsWith("INDEX ") ||
      upper.startsWith("INDEX(") ||
      upper.startsWith("FULLTEXT ") ||
      upper.startsWith("SPATIAL ") ||
      upper.startsWith("FOREIGN KEY") ||
      upper.startsWith("CHECK ") ||
      upper.startsWith("CHECK(") ||
      upper.startsWith("EXCLUDE ");

    if (isConstraintPrefix) {
      const pkMatch = item.match(/PRIMARY\s+KEY\s*\(([^)]+)\)/i);
      if (pkMatch) {
        for (const col of pkMatch[1].split(",")) {
          const clean = unquoteIdentifier(col.replace(/\s+(ASC|DESC)\b/i, "").replace(/\(\d+\)/, ""));
          if (clean) primaryKeys.add(clean);
        }
      }
      continue;
    }
    columnDefs.push(item);
  }

  return { primaryKeys, columnDefs };
}

function parseColumnDef(item, primaryKeys) {
  const tokens = tokenizeDefinition(item);
  if (tokens.length < 2) return null;

  const columnName = unquoteIdentifier(tokens[0].value);
  if (!columnName) return null;

  let idx = 1;
  const typeParts = [];
  let typeArgs = "";

  // Collect SQL type words (e.g. "character varying", "double precision", "int unsigned")
  const STOP_TYPE_WORDS = new Set([
    "NOT", "NULL", "DEFAULT", "PRIMARY", "UNIQUE", "AUTO_INCREMENT", "AUTOINCREMENT",
    "COMMENT", "COLLATE", "CHARACTER", "CHARSET", "REFERENCES", "CHECK", "GENERATED",
    "ON", "AS", "CONSTRAINT", "IDENTITY", "WITH",
  ]);

  while (idx < tokens.length) {
    const tok = tokens[idx];
    if (tok.type === "parens") {
      typeArgs = tok.value.trim();
      idx += 1;
      break;
    }
    if (tok.type === "word") {
      const up = tok.value.toUpperCase();
      // Special multi-word types like CHARACTER VARYING, DOUBLE PRECISION
      if (up === "CHARACTER" && tokens[idx + 1]?.value.toUpperCase() === "VARYING") {
        typeParts.push("CHARACTER", "VARYING");
        idx += 2;
        continue;
      }
      if (STOP_TYPE_WORDS.has(up)) {
        break;
      }
      typeParts.push(tok.value);
      idx += 1;
      if (
        tokens[idx]?.type === "word" &&
        ["PRECISION", "VARYING", "UNSIGNED", "SIGNED", "ZEROFILL"].includes(
          tokens[idx].value.toUpperCase(),
        )
      ) {
        typeParts.push(tokens[idx].value);
        idx += 1;
      } else if (
        tokens[idx]?.type === "word" &&
        tokens[idx].value.toUpperCase() === "WITH" &&
        tokens[idx + 1]?.value.toUpperCase() === "TIME"
      ) {
        typeParts.push("WITH", "TIME", "ZONE");
        idx += 3;
      } else if (
        tokens[idx]?.type === "word" &&
        tokens[idx].value.toUpperCase() === "WITHOUT" &&
        tokens[idx + 1]?.value.toUpperCase() === "TIME"
      ) {
        typeParts.push("WITHOUT", "TIME", "ZONE");
        idx += 3;
      }
      if (tokens[idx]?.type !== "parens") {
        break;
      }
    } else {
      break;
    }
  }

  // Handle trailing UNSIGNED after parens: e.g. BIGINT(20) UNSIGNED
  let unsigned = false;
  if (tokens[idx]?.type === "word" && tokens[idx].value.toUpperCase() === "UNSIGNED") {
    unsigned = true;
    idx += 1;
  }
  for (const part of typeParts) {
    if (part.toUpperCase() === "UNSIGNED") unsigned = true;
  }

  let nullable = true;
  let isPrimaryKey = primaryKeys.has(columnName);
  let autoIncrement = false;
  let comment = "";
  let defaultValue = null;

  while (idx < tokens.length) {
    const tok = tokens[idx];
    const up = tok.type === "word" ? tok.value.toUpperCase() : "";
    if (up === "NOT" && tokens[idx + 1]?.value.toUpperCase() === "NULL") {
      nullable = false;
      idx += 2;
      continue;
    }
    if (up === "NULL") {
      nullable = true;
      idx += 1;
      continue;
    }
    if (up === "PRIMARY" && tokens[idx + 1]?.value.toUpperCase() === "KEY") {
      isPrimaryKey = true;
      nullable = false;
      idx += 2;
      continue;
    }
    if (up === "AUTO_INCREMENT" || up === "AUTOINCREMENT" || up === "IDENTITY") {
      autoIncrement = true;
      idx += 1;
      continue;
    }
    if (up === "COMMENT" && tokens[idx + 1]?.type === "string") {
      comment = unquoteString(tokens[idx + 1].value);
      idx += 2;
      continue;
    }
    if (up === "DEFAULT" && tokens[idx + 1]) {
      defaultValue =
        tokens[idx + 1].type === "string"
          ? unquoteString(tokens[idx + 1].value)
          : tokens[idx + 1].value;
      idx += 2;
      continue;
    }
    idx += 1;
  }

  const baseTypeRaw = typeParts
    .filter((w) => !["UNSIGNED", "SIGNED", "ZEROFILL"].includes(w.toUpperCase()))
    .join(" ");
  const baseType = baseTypeRaw.toLowerCase();

  if (baseType === "serial" || baseType === "bigserial" || baseType === "smallserial") {
    autoIncrement = true;
    nullable = false;
  }
  if (isPrimaryKey) {
    nullable = false;
  }

  return {
    name: columnName,
    sqlType: typeArgs ? `${baseTypeRaw}(${typeArgs})` : baseTypeRaw,
    baseType,
    typeArgs,
    unsigned,
    nullable,
    isPrimaryKey,
    autoIncrement,
    comment,
    defaultValue,
  };
}

function parsePgComments(cleanedSql) {
  const tableComments = new Map();
  const columnComments = new Map();

  const tableRegex = /COMMENT\s+ON\s+TABLE\s+([^\s]+)\s+IS\s+('(?:''|\\'|[^'])*')/gi;
  let m;
  while ((m = tableRegex.exec(cleanedSql)) !== null) {
    const rawTable = m[1].split(".").map(unquoteIdentifier).pop();
    tableComments.set(rawTable.toLowerCase(), unquoteString(m[2]));
  }

  const colRegex = /COMMENT\s+ON\s+COLUMN\s+([^\s]+)\s+IS\s+('(?:''|\\'|[^'])*')/gi;
  while ((m = colRegex.exec(cleanedSql)) !== null) {
    const parts = m[1].split(".").map(unquoteIdentifier);
    if (parts.length >= 2) {
      const colName = parts[parts.length - 1].toLowerCase();
      const tblName = parts[parts.length - 2].toLowerCase();
      columnComments.set(`${tblName}.${colName}`, unquoteString(m[2]));
    }
  }

  return { tableComments, columnComments };
}

export function parseSqlDdl(sqlInput) {
  if (typeof sqlInput !== "string" || !sqlInput.trim()) {
    throw new SqlEntityError("EMPTY_INPUT", "Please enter SQL CREATE TABLE DDL.");
  }
  if (sqlInput.length > SQL_ENTITY_LIMITS.maxLength) {
    throw new SqlEntityError(
      "INPUT_TOO_LARGE",
      `SQL input exceeds ${SQL_ENTITY_LIMITS.maxLength.toLocaleString("en-US")} characters.`,
    );
  }

  const cleaned = stripSqlComments(sqlInput);
  const { tableComments, columnComments } = parsePgComments(cleaned);

  const createRegex =
    /CREATE\s+(?:TEMPORARY\s+|TEMP\s+)?TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([^(;\s]+)\s*\(/gi;
  const tables = [];
  let totalColumns = 0;
  let match;

  while ((match = createRegex.exec(cleaned)) !== null) {
    if (tables.length >= SQL_ENTITY_LIMITS.maxTables) {
      throw new SqlEntityError(
        "TOO_MANY_TABLES",
        `Exceeded maximum of ${SQL_ENTITY_LIMITS.maxTables} tables per conversion.`,
      );
    }

    const rawTableIdentifier = match[1];
    const tableName = rawTableIdentifier.split(".").map(unquoteIdentifier).pop();
    const openParenIdx = match.index + match[0].length - 1;
    const closeParenIdx = findMatchingParen(cleaned, openParenIdx);
    if (closeParenIdx === -1) {
      continue;
    }

    const body = cleaned.slice(openParenIdx + 1, closeParenIdx);
    const trailingEnd = extractTrailingStatementEnd(cleaned, closeParenIdx + 1);
    const trailing = cleaned.slice(closeParenIdx + 1, trailingEnd);

    const tblCommentMatch = trailing.match(/COMMENT\s*=?\s*('(?:''|\\'|[^'])*')/i);
    const tableComment =
      (tblCommentMatch ? unquoteString(tblCommentMatch[1]) : "") ||
      tableComments.get(tableName.toLowerCase()) ||
      "";

    const items = splitTopLevelCommas(body);
    const { primaryKeys, columnDefs } = parseTableLevelConstraints(items);
    const columns = [];

    for (const def of columnDefs) {
      const col = parseColumnDef(def, primaryKeys);
      if (!col) continue;
      totalColumns += 1;
      if (totalColumns > SQL_ENTITY_LIMITS.maxColumns) {
        throw new SqlEntityError(
          "TOO_MANY_COLUMNS",
          `Exceeded maximum of ${SQL_ENTITY_LIMITS.maxColumns} columns across tables.`,
        );
      }
      if (!col.comment) {
        col.comment =
          columnComments.get(`${tableName.toLowerCase()}.${col.name.toLowerCase()}`) || "";
      }
      columns.push(col);
    }

    if (columns.length > 0) {
      tables.push({
        name: tableName,
        comment: tableComment,
        columns,
      });
    }

    createRegex.lastIndex = trailingEnd;
  }

  if (tables.length === 0) {
    throw new SqlEntityError(
      "NO_CREATE_TABLE",
      "No valid CREATE TABLE definitions found in the SQL input.",
    );
  }

  return tables;
}

function splitWords(name) {
  return String(name || "")
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean);
}

function toCamelCase(name) {
  const parts = splitWords(name);
  if (!parts.length) return "field";
  const lower = parts.map((p) => p.toLowerCase());
  const raw = lower[0] + lower.slice(1).map((p) => p[0].toUpperCase() + p.slice(1)).join("");
  return /^\d/.test(raw) ? `_${raw}` : raw;
}

function toPascalCase(name) {
  const parts = splitWords(name);
  if (!parts.length) return "Entity";
  const raw = parts.map((p) => p[0].toUpperCase() + p.slice(1).toLowerCase()).join("");
  return /^\d/.test(raw) ? `Entity${raw}` : raw;
}

function toSnakeCase(name) {
  const parts = splitWords(name);
  return parts.length ? parts.map((p) => p.toLowerCase()).join("_") : "field";
}

function stripTablePrefix(tableName, prefixConfig) {
  if (!prefixConfig) return tableName;
  const prefixes = String(prefixConfig)
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  for (const prefix of prefixes) {
    if (tableName.toLowerCase().startsWith(prefix.toLowerCase()) && tableName.length > prefix.length) {
      return tableName.slice(prefix.length);
    }
  }
  return tableName;
}

function escapeKeyword(ident, keywords, suffix = "_") {
  return keywords.has(ident) ? `${ident}${suffix}` : ident;
}

function classifySqlType(col) {
  const t = col.baseType;
  const args = col.typeArgs;

  if (/\b(tinyint)\b/.test(t) && args === "1") return "bool";
  if (/\b(bool|boolean|bit)\b/.test(t)) return "bool";
  if (/\b(bigint|bigserial|int8)\b/.test(t)) return "int64";
  if (/\b(int|integer|mediumint|smallint|tinyint|serial|smallserial|int2|int4)\b/.test(t)) {
    return col.unsigned && /\b(int|integer)\b/.test(t) ? "int64" : "int32";
  }
  if (/\b(decimal|numeric|money)\b/.test(t)) return "decimal";
  if (/\b(double|float8|real|float4)\b/.test(t)) return "float64";
  if (/\b(float)\b/.test(t)) return "float32";
  if (/\b(date)\b/.test(t) && !t.includes("datetime")) return "date";
  if (/\b(time)\b/.test(t) && !t.includes("timestamp") && !t.includes("datetime")) return "time";
  if (/\b(datetime|timestamp|timestamptz)\b/.test(t)) return "datetime";
  if (/\b(blob|bytea|binary|varbinary)\b/.test(t)) return "bytes";
  if (/\b(json|jsonb)\b/.test(t)) return "json";
  return "string";
}

function generateJavaEntity(table, options) {
  const className = toPascalCase(stripTablePrefix(table.name, options.stripPrefix));
  const style = options.javaStyle || "lombok";
  const pkg = (options.packageName || "com.example.entity").trim();
  const useLocalDateTime = options.useLocalDateTime !== false;

  const imports = new Set();
  if (style === "lombok") imports.add("import lombok.Data;");
  if (style === "jpa") {
    imports.add("import jakarta.persistence.*;");
  }
  if (style === "mybatis-plus") {
    imports.add("import lombok.Data;");
    imports.add("import com.baomidou.mybatisplus.annotation.IdType;");
    imports.add("import com.baomidou.mybatisplus.annotation.TableField;");
    imports.add("import com.baomidou.mybatisplus.annotation.TableId;");
    imports.add("import com.baomidou.mybatisplus.annotation.TableName;");
  }
  if (options.addSwagger) {
    imports.add("import io.swagger.v3.oas.annotations.media.Schema;");
  }

  const fields = table.columns.map((col) => {
    const kind = classifySqlType(col);
    let javaType = "String";
    if (kind === "bool") javaType = "Boolean";
    else if (kind === "int32") javaType = "Integer";
    else if (kind === "int64") javaType = "Long";
    else if (kind === "float32") javaType = "Float";
    else if (kind === "float64") javaType = "Double";
    else if (kind === "decimal") {
      javaType = "BigDecimal";
      imports.add("import java.math.BigDecimal;");
    } else if (kind === "date") {
      javaType = useLocalDateTime ? "LocalDate" : "Date";
      imports.add(useLocalDateTime ? "import java.time.LocalDate;" : "import java.util.Date;");
    } else if (kind === "time") {
      javaType = useLocalDateTime ? "LocalTime" : "Date";
      imports.add(useLocalDateTime ? "import java.time.LocalTime;" : "import java.util.Date;");
    } else if (kind === "datetime") {
      javaType = useLocalDateTime ? "LocalDateTime" : "Date";
      imports.add(useLocalDateTime ? "import java.time.LocalDateTime;" : "import java.util.Date;");
    } else if (kind === "bytes") {
      javaType = "byte[]";
    }

    const fieldName = escapeKeyword(toCamelCase(col.name), JAVA_KEYWORDS);
    return { col, javaType, fieldName };
  });

  const lines = [];
  if (pkg) {
    lines.push(`package ${pkg};`, "");
  }
  if (imports.size > 0) {
    lines.push(...Array.from(imports).sort(), "");
  }

  if (table.comment) {
    lines.push("/**", ` * ${table.comment}`, " */");
  }
  if (options.addSwagger && table.comment) {
    lines.push(`@Schema(description = "${table.comment.replace(/"/g, '\\"')}")`);
  }
  if (style === "lombok" || style === "mybatis-plus") {
    lines.push("@Data");
  }
  if (style === "jpa") {
    lines.push("@Entity", `@Table(name = "${table.name}")`);
  }
  if (style === "mybatis-plus") {
    lines.push(`@TableName("${table.name}")`);
  }
  lines.push(`public class ${className} {`, "");

  for (const { col, javaType, fieldName } of fields) {
    if (col.comment) {
      lines.push("    /**", `     * ${col.comment}`, "     */");
    }
    if (options.addSwagger && col.comment) {
      lines.push(`    @Schema(description = "${col.comment.replace(/"/g, '\\"')}")`);
    }
    if (style === "jpa") {
      if (col.isPrimaryKey) {
        lines.push("    @Id");
        if (col.autoIncrement) {
          lines.push("    @GeneratedValue(strategy = GenerationType.IDENTITY)");
        }
      }
      lines.push(`    @Column(name = "${col.name}"${col.nullable ? "" : ", nullable = false"})`);
    }
    if (style === "mybatis-plus") {
      if (col.isPrimaryKey) {
        lines.push(
          `    @TableId(value = "${col.name}"${col.autoIncrement ? ", type = IdType.AUTO" : ""})`,
        );
      } else {
        lines.push(`    @TableField("${col.name}")`);
      }
    }
    lines.push(`    private ${javaType} ${fieldName};`, "");
  }

  if (style === "pojo" || style === "jpa") {
    for (const { javaType, fieldName } of fields) {
      const cap = fieldName[0].toUpperCase() + fieldName.slice(1);
      lines.push(
        `    public ${javaType} get${cap}() {`,
        `        return ${fieldName};`,
        "    }",
        "",
        `    public void set${cap}(${javaType} ${fieldName}) {`,
        `        this.${fieldName} = ${fieldName};`,
        "    }",
        "",
      );
    }
  }

  lines.push("}");
  return lines.join("\n").replace(/\n{3,}/g, "\n\n");
}

function generateGoStruct(table, options) {
  const structName = toPascalCase(stripTablePrefix(table.name, options.stripPrefix));
  const needsTime = table.columns.some((col) =>
    ["date", "time", "datetime"].includes(classifySqlType(col)),
  );
  const lines = ["package entity", ""];
  if (needsTime) {
    lines.push('import "time"', "");
  }
  if (table.comment) {
    lines.push(`// ${structName} ${table.comment}`);
  }
  lines.push(`type ${structName} struct {`);

  for (const col of table.columns) {
    const kind = classifySqlType(col);
    let goType = "string";
    if (kind === "bool") goType = "bool";
    else if (kind === "int32") goType = col.unsigned ? "uint32" : "int";
    else if (kind === "int64") goType = col.unsigned ? "uint64" : "int64";
    else if (kind === "float32") goType = "float32";
    else if (kind === "float64" || kind === "decimal") goType = "float64";
    else if (kind === "date" || kind === "time" || kind === "datetime") goType = "time.Time";
    else if (kind === "bytes") goType = "[]byte";

    if (col.nullable && goType !== "[]byte") {
      goType = `*${goType}`;
    }

    const fieldName = escapeKeyword(toPascalCase(col.name), GO_KEYWORDS);
    const jsonName = toCamelCase(col.name);
    const tags = [`json:"${jsonName}"`];
    if (options.goGormTag !== false) {
      const gormParts = [`column:${col.name}`];
      if (col.isPrimaryKey) gormParts.push("primaryKey");
      if (col.autoIncrement) gormParts.push("autoIncrement");
      if (!col.nullable) gormParts.push("not null");
      tags.push(`gorm:"${gormParts.join(";")}"`);
    }
    const commentSuffix = col.comment ? ` // ${col.comment}` : "";
    lines.push(`\t${fieldName} ${goType} \`${tags.join(" ")}\`${commentSuffix}`);
  }

  lines.push("}", "", `func (${structName}) TableName() string {`, `\treturn "${table.name}"`, "}");
  return lines.join("\n");
}

function generateTypeScriptInterface(table, options) {
  const ifaceName = toPascalCase(stripTablePrefix(table.name, options.stripPrefix));
  const lines = [];
  if (table.comment) {
    lines.push("/**", ` * ${table.comment}`, " */");
  }
  lines.push(`export interface ${ifaceName} {`);

  for (const col of table.columns) {
    const kind = classifySqlType(col);
    let tsType = "string";
    if (kind === "bool") tsType = "boolean";
    else if (["int32", "float32", "float64"].includes(kind)) tsType = "number";
    else if (kind === "int64") tsType = "number | string";
    else if (kind === "decimal") tsType = "string";
    else if (kind === "json") tsType = "Record<string, unknown> | unknown[]";
    else if (kind === "bytes") tsType = "Uint8Array";

    if (col.comment) {
      lines.push(`  /** ${col.comment} */`);
    }
    const propName = escapeKeyword(toCamelCase(col.name), TS_KEYWORDS);
    const nullableSuffix = col.nullable ? " | null" : "";
    lines.push(`  ${propName}${col.nullable ? "?" : ""}: ${tsType}${nullableSuffix};`);
  }

  lines.push("}");
  return lines.join("\n");
}

function generateCSharpClass(table, options) {
  const className = toPascalCase(stripTablePrefix(table.name, options.stripPrefix));
  const lines = ["using System;", "using System.ComponentModel.DataAnnotations;", "using System.ComponentModel.DataAnnotations.Schema;", "", `[Table("${table.name}")]`, `public class ${className}`, "{"];

  for (const col of table.columns) {
    const kind = classifySqlType(col);
    let csType = "string";
    if (kind === "bool") {
      csType = "bool";
    } else if (kind === "int32") {
      csType = "int";
    } else if (kind === "int64") {
      csType = "long";
    } else if (kind === "float32") {
      csType = "float";
    } else if (kind === "float64") {
      csType = "double";
    } else if (kind === "decimal") {
      csType = "decimal";
    } else if (kind === "date" || kind === "datetime") {
      csType = "DateTime";
    } else if (kind === "time") {
      csType = "TimeSpan";
    } else if (kind === "bytes") {
      csType = "byte[]";
    }

    if (col.comment) {
      lines.push("    /// <summary>", `    /// ${col.comment}`, "    /// </summary>");
    }
    if (col.isPrimaryKey) {
      lines.push("    [Key]");
    }
    lines.push(`    [Column("${col.name}")]`);
    const propName = escapeKeyword(toPascalCase(col.name), CSHARP_KEYWORDS, "_");
    const nullableSuffix = col.nullable ? "?" : "";
    lines.push(`    public ${csType}${nullableSuffix} ${propName} { get; set; }`, "");
  }

  lines.push("}");
  return lines.join("\n").replace(/\n{3,}/g, "\n\n");
}

function generatePythonDataclass(table, options) {
  const className = toPascalCase(stripTablePrefix(table.name, options.stripPrefix));
  const imports = new Set(["from dataclasses import dataclass"]);
  let needsOptional = false;
  let needsAny = false;

  const fields = table.columns.map((col) => {
    const kind = classifySqlType(col);
    let pyType = "str";
    if (kind === "bool") pyType = "bool";
    else if (kind === "int32" || kind === "int64") pyType = "int";
    else if (kind === "float32" || kind === "float64") pyType = "float";
    else if (kind === "decimal") {
      pyType = "Decimal";
      imports.add("from decimal import Decimal");
    } else if (kind === "date") {
      pyType = "date";
      imports.add("from datetime import date");
    } else if (kind === "time") {
      pyType = "time";
      imports.add("from datetime import time");
    } else if (kind === "datetime") {
      pyType = "datetime";
      imports.add("from datetime import datetime");
    } else if (kind === "bytes") {
      pyType = "bytes";
    } else if (kind === "json") {
      pyType = "Any";
      needsAny = true;
    }

    if (col.nullable) {
      needsOptional = true;
    }
    const fieldName = escapeKeyword(toSnakeCase(col.name), PYTHON_KEYWORDS);
    return { col, pyType, fieldName };
  });

  if (needsOptional || needsAny) {
    const typingItems = [];
    if (needsAny) typingItems.push("Any");
    if (needsOptional) typingItems.push("Optional");
    imports.add(`from typing import ${typingItems.join(", ")}`);
  }

  const lines = [...Array.from(imports).sort(), "", "", "@dataclass", `class ${className}:`];
  if (table.comment) {
    lines.push(`    """${table.comment}"""`, "");
  }

  for (const { col, pyType, fieldName } of fields) {
    const typeAnnot = col.nullable ? `Optional[${pyType}]` : pyType;
    const defaultAssign = col.nullable ? " = None" : "";
    const commentSuffix = col.comment ? `  # ${col.comment}` : "";
    lines.push(`    ${fieldName}: ${typeAnnot}${defaultAssign}${commentSuffix}`);
  }

  return lines.join("\n");
}

export function sqlToEntity(sqlInput, options = {}) {
  const tables = parseSqlDdl(sqlInput);
  const target = options.target || "java";

  const blocks = tables.map((table) => {
    if (target === "java") return generateJavaEntity(table, options);
    if (target === "go") return generateGoStruct(table, options);
    if (target === "typescript") return generateTypeScriptInterface(table, options);
    if (target === "csharp") return generateCSharpClass(table, options);
    if (target === "python") return generatePythonDataclass(table, options);
    throw new SqlEntityError("UNSUPPORTED_TARGET", `Unsupported target language: ${target}`);
  });

  const separator = target === "java" ? "\n\n// ---\n\n" : "\n\n";
  const columnCount = tables.reduce((acc, tbl) => acc + tbl.columns.length, 0);

  return {
    code: blocks.join(separator),
    tables,
    tableCount: tables.length,
    columnCount,
  };
}
