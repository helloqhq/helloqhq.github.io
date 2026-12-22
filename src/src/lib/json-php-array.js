// Pure-frontend bidirectional JSON <-> PHP Array literal converter.
// Includes a full recursive-descent PHP array literal parser.

function escapePhpSingleQuote(str) {
  return str.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

function escapePhpDoubleQuote(str) {
  return str
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\$/g, "\\$")
    .replace(/\n/g, "\\n")
    .replace(/\r/g, "\\r")
    .replace(/\t/g, "\\t");
}

function formatPhpString(str, quoteStyle = "single") {
  if (quoteStyle === "double") {
    return `"${escapePhpDoubleQuote(str)}"`;
  }
  // If string contains newlines/tabs, double quotes preserve escapes cleanly if desired,
  // otherwise standard single quotes.
  return `'${escapePhpSingleQuote(str)}'`;
}

export function jsonToPhpArray(jsonInput, options = {}) {
  const raw = typeof jsonInput === "string" ? jsonInput.trim() : "";
  const value = typeof jsonInput === "string" ? JSON.parse(raw) : jsonInput;

  const syntax = options.syntax === "long" ? "long" : "short"; // [...] vs array(...)
  const indentSpaces = options.indent === "tab" ? "\t" : " ".repeat(Number(options.indent ?? 4));
  const quoteStyle = options.quoteStyle === "double" ? "double" : "single";
  const trailingComma = options.trailingComma !== false;
  const compact = Boolean(options.compact);
  const varName = String(options.varName ?? "").trim();

  const openArr = syntax === "long" ? "array(" : "[";
  const closeArr = syntax === "long" ? ")" : "]";

  function render(val, depth) {
    if (val === null) return "null";
    if (typeof val === "boolean") return val ? "true" : "false";
    if (typeof val === "number") return Number.isFinite(val) ? String(val) : "null";
    if (typeof val === "string") return formatPhpString(val, quoteStyle);

    const pad = indentSpaces.repeat(depth);
    const childPad = indentSpaces.repeat(depth + 1);

    if (Array.isArray(val)) {
      if (val.length === 0) return `${openArr}${closeArr}`;
      if (compact) {
        return `${openArr}${val.map((item) => render(item, depth + 1)).join(", ")}${closeArr}`;
      }
      const lines = val.map((item, idx) => {
        const comma = idx < val.length - 1 || trailingComma ? "," : "";
        return `${childPad}${render(item, depth + 1)}${comma}`;
      });
      return `${openArr}\n${lines.join("\n")}\n${pad}${closeArr}`;
    }

    if (typeof val === "object") {
      const entries = Object.entries(val);
      if (entries.length === 0) return `${openArr}${closeArr}`;
      if (compact) {
        return `${openArr}${entries
          .map(([k, v]) => `${formatPhpString(k, quoteStyle)} => ${render(v, depth + 1)}`)
          .join(", ")}${closeArr}`;
      }
      const lines = entries.map(([k, v], idx) => {
        const comma = idx < entries.length - 1 || trailingComma ? "," : "";
        return `${childPad}${formatPhpString(k, quoteStyle)} => ${render(v, depth + 1)}${comma}`;
      });
      return `${openArr}\n${lines.join("\n")}\n${pad}${closeArr}`;
    }

    return "null";
  }

  const body = render(value, 0);
  if (varName) {
    const cleanVar = varName.startsWith("$") ? varName : `$${varName}`;
    return `${cleanVar} = ${body};`;
  }
  return body;
}

// ---------------------------------------------------------------------------
// Recursive-descent PHP Array Literal Parser -> JS Value (for JSON output)
// ---------------------------------------------------------------------------
export function parsePhpArray(input) {
  let src = String(input ?? "").trim();
  if (!src) throw new Error("EMPTY_INPUT");

  // Strip optional <?php ... ?> tags and leading assignment `$arr = ` or `return `
  src = src.replace(/^<\?php\b/i, "").replace(/\?>$/, "").trim();
  src = src.replace(/^(?:return\s+|\$[A-Za-z_\x80-\xff][A-Za-z0-9_\x80-\xff]*\s*=\s*)/i, "");
  src = src.replace(/;\s*$/, "").trim();

  let pos = 0;

  function skipWsAndComments() {
    while (pos < src.length) {
      const ch = src[pos];
      if (/\s/.test(ch)) {
        pos += 1;
        continue;
      }
      if (src.startsWith("//", pos)) {
        const nl = src.indexOf("\n", pos + 2);
        pos = nl === -1 ? src.length : nl + 1;
        continue;
      }
      if (ch === "#") {
        const nl = src.indexOf("\n", pos + 1);
        pos = nl === -1 ? src.length : nl + 1;
        continue;
      }
      if (src.startsWith("/*", pos)) {
        const end = src.indexOf("*/", pos + 2);
        if (end === -1) throw new Error("UNTERMINATED_COMMENT");
        pos = end + 2;
        continue;
      }
      break;
    }
  }

  function parseString(quote) {
    pos += 1; // skip opening quote
    let out = "";
    while (pos < src.length) {
      const ch = src[pos];
      if (ch === "\\") {
        pos += 1;
        if (pos >= src.length) throw new Error("UNTERMINATED_STRING");
        const esc = src[pos];
        if (quote === "'") {
          if (esc === "'" || esc === "\\") out += esc;
          else out += `\\${esc}`;
        } else {
          if (esc === "n") out += "\n";
          else if (esc === "r") out += "\r";
          else if (esc === "t") out += "\t";
          else if (esc === "\\") out += "\\";
          else if (esc === '"') out += '"';
          else if (esc === "$") out += "$";
          else if (esc === "u" && src[pos + 1] === "{") {
            const close = src.indexOf("}", pos + 2);
            if (close !== -1) {
              const cp = parseInt(src.slice(pos + 2, close), 16);
              if (Number.isFinite(cp)) {
                out += String.fromCodePoint(cp);
                pos = close;
              }
            }
          } else {
            out += esc;
          }
        }
        pos += 1;
        continue;
      }
      if (ch === quote) {
        pos += 1;
        return out;
      }
      out += ch;
      pos += 1;
    }
    throw new Error("UNTERMINATED_STRING");
  }

  function parseNumber() {
    const slice = src.slice(pos);
    const hexMatch = slice.match(/^([+-]?0[xX][0-9a-fA-F_]+)/);
    if (hexMatch) {
      pos += hexMatch[1].length;
      return parseInt(hexMatch[1].replaceAll("_", ""), 16);
    }
    const numMatch = slice.match(/^([+-]?(?:\d[\d_]*\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)/);
    if (numMatch) {
      pos += numMatch[1].length;
      return Number(numMatch[1].replaceAll("_", ""));
    }
    throw new Error(`INVALID_NUMBER_AT_${pos}`);
  }

  function parseArrayBody(closeChar) {
    const items = [];
    let isAssoc = false;
    let nextAutoIndex = 0;

    skipWsAndComments();
    while (pos < src.length && src[pos] !== closeChar) {
      const first = parseValue();
      skipWsAndComments();
      if (src.startsWith("=>", pos)) {
        pos += 2;
        isAssoc = true;
        const val = parseValue();
        items.push({ hasKey: true, key: first, value: val });
        if (typeof first === "number" && Number.isInteger(first) && first >= nextAutoIndex) {
          nextAutoIndex = first + 1;
        }
      } else {
        items.push({ hasKey: false, key: nextAutoIndex, value: first });
        nextAutoIndex += 1;
      }
      skipWsAndComments();
      if (src[pos] === ",") {
        pos += 1;
        skipWsAndComments();
      } else if (src[pos] !== closeChar) {
        throw new Error(`EXPECTED_COMMA_OR_CLOSE_AT_${pos}`);
      }
    }

    if (src[pos] !== closeChar) throw new Error("UNTERMINATED_ARRAY");
    pos += 1;

    if (!isAssoc) {
      return items.map((item) => item.value);
    }

    // Check if explicit integer keys happen to be exact 0..n-1 sequence? Keep as object when `=>` was explicitly used
    const obj = {};
    let autoIdx = 0;
    for (const item of items) {
      let keyStr;
      if (item.hasKey) {
        if (typeof item.key === "number" && Number.isInteger(item.key) && item.key >= autoIdx) {
          autoIdx = item.key + 1;
        }
        keyStr = item.key === null ? "" : typeof item.key === "boolean" ? (item.key ? "1" : "0") : String(item.key);
      } else {
        keyStr = String(autoIdx);
        autoIdx += 1;
      }
      obj[keyStr] = item.value;
    }
    return obj;
  }

  function parseValue() {
    skipWsAndComments();
    if (pos >= src.length) throw new Error("UNEXPECTED_EOF");
    const ch = src[pos];

    if (ch === "[") {
      pos += 1;
      return parseArrayBody("]");
    }
    if (/^array\s*\(/i.test(src.slice(pos))) {
      const m = src.slice(pos).match(/^array\s*\(/i);
      pos += m[0].length;
      return parseArrayBody(")");
    }
    if (ch === "'" || ch === '"') {
      return parseString(ch);
    }
    if (/[0-9+-]/.test(ch) || (ch === "." && /\d/.test(src[pos + 1] || ""))) {
      return parseNumber();
    }

    const ident = src.slice(pos).match(/^[A-Za-z_][A-Za-z0-9_]*/);
    if (ident) {
      pos += ident[0].length;
      const lower = ident[0].toLowerCase();
      if (lower === "true") return true;
      if (lower === "false") return false;
      if (lower === "null") return null;
      return ident[0];
    }

    throw new Error(`UNEXPECTED_TOKEN_AT_${pos}`);
  }

  const result = parseValue();
  skipWsAndComments();
  if (pos < src.length) {
    throw new Error(`TRAILING_CONTENT_AT_${pos}`);
  }
  return result;
}

export function phpArrayToJson(phpInput, spacing = 2) {
  const parsed = parsePhpArray(phpInput);
  return JSON.stringify(parsed, null, spacing);
}

export const SAMPLE_JSON_FOR_PHP = `{
  "service": "utool-api",
  "version": 2,
  "enabled": true,
  "tags": ["json", "php", "converter"],
  "database": {
    "host": "127.0.0.1",
    "port": 3306,
    "ssl": false,
    "prefix": null
  }
}`;

export const SAMPLE_PHP_ARRAY = `$config = [
    'service' => 'utool-api',
    'version' => 2,
    'enabled' => true,
    // Comment supported
    'tags' => array('json', 'php', 'converter'),
    'database' => [
        'host' => '127.0.0.1',
        'port' => 3306,
        'ssl' => false,
        'prefix' => null,
    ],
];`;
