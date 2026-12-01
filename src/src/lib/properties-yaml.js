import { LineCounter, parseDocument, stringify } from "yaml";

export const PROPERTIES_YAML_LIMITS = {
  maxLength: 200_000,
  maxDepth: 40,
  maxNodes: 20_000,
  maxArrayIndex: 1000,
};

const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function createConvertError(code, message, extra = {}) {
  const error = new Error(message);
  error.code = code;
  Object.assign(error, extra);
  return error;
}

function assertSafeKey(key, line) {
  if (UNSAFE_KEYS.has(key)) {
    throw createConvertError(
      "UNSAFE_KEY",
      `Unsafe key "${key}" is not allowed${line ? ` (line ${line})` : ""}.`,
      { line },
    );
  }
}

function assertInputSize(input) {
  const source = String(input ?? "");
  if (!source.trim()) {
    throw createConvertError("EMPTY_INPUT", "Input content cannot be empty.");
  }
  if (source.length > PROPERTIES_YAML_LIMITS.maxLength) {
    throw createConvertError(
      "INPUT_TOO_LARGE",
      `Input exceeds ${PROPERTIES_YAML_LIMITS.maxLength.toLocaleString("en-US")} characters.`,
    );
  }
  return source.startsWith("\uFEFF") ? source.slice(1) : source;
}

function hasTrailingContinuationBackslash(line) {
  let count = 0;
  for (let i = line.length - 1; i >= 0 && line[i] === "\\"; i -= 1) {
    count += 1;
  }
  return count % 2 === 1;
}

function isPropertyWhitespace(char) {
  return char === " " || char === "\t" || char === "\f";
}

function unescapePropertyText(text, line) {
  let out = "";
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch !== "\\") {
      out += ch;
      continue;
    }
    i += 1;
    if (i >= text.length) {
      break;
    }
    const esc = text[i];
    switch (esc) {
      case "t":
        out += "\t";
        break;
      case "n":
        out += "\n";
        break;
      case "r":
        out += "\r";
        break;
      case "f":
        out += "\f";
        break;
      case "u": {
        const hex = text.slice(i + 1, i + 5);
        if (!/^[0-9a-fA-F]{4}$/.test(hex)) {
          throw createConvertError(
            "INVALID_UNICODE_ESCAPE",
            `Invalid Unicode escape "\\u${hex}" at line ${line}.`,
            { line },
          );
        }
        out += String.fromCharCode(Number.parseInt(hex, 16));
        i += 4;
        break;
      }
      default:
        out += esc;
        break;
    }
  }
  return out;
}

export function parseProperties(input) {
  const source = assertInputSize(input);
  const rawLines = source.split(/\r\n|\n|\r/);
  const entries = [];
  let commentLines = 0;

  let index = 0;
  while (index < rawLines.length) {
    const startLine = index + 1;
    let line = rawLines[index];
    let trimmedStart = 0;
    while (trimmedStart < line.length && isPropertyWhitespace(line[trimmedStart])) {
      trimmedStart += 1;
    }

    if (trimmedStart >= line.length) {
      index += 1;
      continue;
    }

    const firstChar = line[trimmedStart];
    if (firstChar === "#" || firstChar === "!") {
      commentLines += 1;
      index += 1;
      continue;
    }

    let logical = line.slice(trimmedStart);
    while (hasTrailingContinuationBackslash(logical) && index + 1 < rawLines.length) {
      logical = logical.slice(0, -1);
      index += 1;
      const nextRaw = rawLines[index];
      let nextStart = 0;
      while (nextStart < nextRaw.length && isPropertyWhitespace(nextRaw[nextStart])) {
        nextStart += 1;
      }
      logical += nextRaw.slice(nextStart);
    }

    // Split key and value
    let keyEnd = 0;
    let hasSep = false;
    let sepChar = "";
    while (keyEnd < logical.length) {
      const ch = logical[keyEnd];
      if (ch === "\\") {
        keyEnd += 2;
        continue;
      }
      if (ch === "=" || ch === ":" || isPropertyWhitespace(ch)) {
        hasSep = true;
        sepChar = ch;
        break;
      }
      keyEnd += 1;
    }

    const rawKey = logical.slice(0, keyEnd);
    let valStart = keyEnd;
    if (hasSep) {
      if (isPropertyWhitespace(sepChar)) {
        while (valStart < logical.length && isPropertyWhitespace(logical[valStart])) {
          valStart += 1;
        }
        if (valStart < logical.length && (logical[valStart] === "=" || logical[valStart] === ":")) {
          valStart += 1;
        }
      } else {
        valStart += 1;
      }
      while (valStart < logical.length && isPropertyWhitespace(logical[valStart])) {
        valStart += 1;
      }
    }

    const rawVal = logical.slice(valStart);
    const key = unescapePropertyText(rawKey, startLine);
    const value = unescapePropertyText(rawVal, startLine);
    entries.push({ key, value, line: startLine });
    index += 1;
  }

  if (entries.length === 0) {
    throw createConvertError(
      "EMPTY_PROPERTIES",
      "No valid key-value entries were found in the Properties input.",
    );
  }

  return { entries, commentLines };
}

function parsePropertyPath(key, line) {
  if (!key) {
    throw createConvertError("EMPTY_KEY", `Empty property key at line ${line}.`, { line });
  }
  const tokens = [];
  let cursor = 0;
  let buffer = "";

  while (cursor < key.length) {
    const ch = key[cursor];
    if (ch === ".") {
      if (buffer) {
        assertSafeKey(buffer, line);
        tokens.push({ type: "key", key: buffer });
        buffer = "";
      } else if (tokens.length === 0 || tokens[tokens.length - 1].type === "key") {
        throw createConvertError(
          "INVALID_PROPERTY_PATH",
          `Invalid dot syntax in key "${key}" at line ${line}.`,
          { line },
        );
      }
      cursor += 1;
      continue;
    }
    if (ch === "[") {
      if (buffer) {
        assertSafeKey(buffer, line);
        tokens.push({ type: "key", key: buffer });
        buffer = "";
      }
      const closeIdx = key.indexOf("]", cursor + 1);
      if (closeIdx === -1) {
        throw createConvertError(
          "INVALID_PROPERTY_PATH",
          `Unclosed "[" in key "${key}" at line ${line}.`,
          { line },
        );
      }
      const idxText = key.slice(cursor + 1, closeIdx);
      if (/^\d+$/.test(idxText)) {
        const idx = Number.parseInt(idxText, 10);
        if (idx > PROPERTIES_YAML_LIMITS.maxArrayIndex) {
          throw createConvertError(
            "ARRAY_INDEX_TOO_LARGE",
            `Array index [${idx}] exceeds ${PROPERTIES_YAML_LIMITS.maxArrayIndex} at line ${line}.`,
            { line },
          );
        }
        tokens.push({ type: "index", index: idx });
      } else if (idxText.length > 0) {
        assertSafeKey(idxText, line);
        tokens.push({ type: "key", key: idxText });
      } else {
        throw createConvertError(
          "INVALID_PROPERTY_PATH",
          `Empty "[]" in key "${key}" at line ${line}.`,
          { line },
        );
      }
      cursor = closeIdx + 1;
      continue;
    }
    buffer += ch;
    cursor += 1;
  }

  if (buffer) {
    assertSafeKey(buffer, line);
    tokens.push({ type: "key", key: buffer });
  }

  if (tokens.length > PROPERTIES_YAML_LIMITS.maxDepth) {
    throw createConvertError(
      "MAX_DEPTH_EXCEEDED",
      `Property nesting depth (${tokens.length}) exceeds ${PROPERTIES_YAML_LIMITS.maxDepth} at line ${line}.`,
      { line },
    );
  }

  return tokens;
}

function inferPropertyScalar(rawValue) {
  if (rawValue === "true") return true;
  if (rawValue === "false") return false;
  if (rawValue === "null" || rawValue === "~") return null;

  if (/^-?(0|[1-9]\d*)$/.test(rawValue)) {
    const num = Number(rawValue);
    if (Number.isSafeInteger(num) && !Object.is(num, -0)) {
      return num;
    }
    return rawValue;
  }

  if (/^-?(0|[1-9]\d*)\.\d+$/.test(rawValue)) {
    const num = Number(rawValue);
    if (Number.isFinite(num) && String(num) === rawValue) {
      return num;
    }
  }

  return rawValue;
}

function createContainer(nextToken) {
  return nextToken.type === "index" ? [] : Object.create(null);
}

function isPlainContainer(value) {
  return value !== null && typeof value === "object";
}

function setPathValue(root, tokens, value, rawKey, line, nodeCounter) {
  let current = root;
  for (let i = 0; i < tokens.length - 1; i += 1) {
    const token = tokens[i];
    const nextToken = tokens[i + 1];

    if (token.type === "key") {
      if (Array.isArray(current)) {
        throw createConvertError(
          "KEY_CONFLICT",
          `Key "${rawKey}" expects an object but found an array at line ${line}.`,
          { line },
        );
      }
      const existing = current[token.key];
      if (existing === undefined) {
        nodeCounter.count += 1;
        if (nodeCounter.count > PROPERTIES_YAML_LIMITS.maxNodes) {
          throw createConvertError(
            "TOO_MANY_NODES",
            `Node count exceeds ${PROPERTIES_YAML_LIMITS.maxNodes.toLocaleString("en-US")}.`,
          );
        }
        current[token.key] = createContainer(nextToken);
      } else if (!isPlainContainer(existing)) {
        throw createConvertError(
          "KEY_CONFLICT",
          `Key conflict on "${rawKey}" at line ${line}: parent path already holds a scalar value.`,
          { line },
        );
      } else if (nextToken.type === "index" && !Array.isArray(existing)) {
        throw createConvertError(
          "KEY_CONFLICT",
          `Key conflict on "${rawKey}" at line ${line}: path mixes object keys and array indexes.`,
          { line },
        );
      } else if (nextToken.type === "key" && Array.isArray(existing)) {
        throw createConvertError(
          "KEY_CONFLICT",
          `Key conflict on "${rawKey}" at line ${line}: path mixes array indexes and object keys.`,
          { line },
        );
      }
      current = current[token.key];
    } else {
      if (!Array.isArray(current)) {
        throw createConvertError(
          "KEY_CONFLICT",
          `Key "${rawKey}" expects an array at line ${line}.`,
          { line },
        );
      }
      const existing = current[token.index];
      if (existing === undefined) {
        nodeCounter.count += 1;
        if (nodeCounter.count > PROPERTIES_YAML_LIMITS.maxNodes) {
          throw createConvertError(
            "TOO_MANY_NODES",
            `Node count exceeds ${PROPERTIES_YAML_LIMITS.maxNodes.toLocaleString("en-US")}.`,
          );
        }
        current[token.index] = createContainer(nextToken);
      } else if (!isPlainContainer(existing)) {
        throw createConvertError(
          "KEY_CONFLICT",
          `Key conflict on "${rawKey}" at line ${line}: array element already holds a scalar value.`,
          { line },
        );
      } else if (nextToken.type === "index" && !Array.isArray(existing)) {
        throw createConvertError(
          "KEY_CONFLICT",
          `Key conflict on "${rawKey}" at line ${line}.`,
          { line },
        );
      } else if (nextToken.type === "key" && Array.isArray(existing)) {
        throw createConvertError(
          "KEY_CONFLICT",
          `Key conflict on "${rawKey}" at line ${line}.`,
          { line },
        );
      }
      current = current[token.index];
    }
  }

  const last = tokens[tokens.length - 1];
  if (last.type === "key") {
    if (Array.isArray(current)) {
      throw createConvertError(
        "KEY_CONFLICT",
        `Key "${rawKey}" expects an object at line ${line}.`,
        { line },
      );
    }
    if (isPlainContainer(current[last.key])) {
      throw createConvertError(
        "KEY_CONFLICT",
        `Key conflict on "${rawKey}" at line ${line}: path already has nested children.`,
        { line },
      );
    }
    nodeCounter.count += 1;
    current[last.key] = value;
  } else {
    if (!Array.isArray(current)) {
      throw createConvertError(
        "KEY_CONFLICT",
        `Key "${rawKey}" expects an array at line ${line}.`,
        { line },
      );
    }
    if (isPlainContainer(current[last.index])) {
      throw createConvertError(
        "KEY_CONFLICT",
        `Key conflict on "${rawKey}" at line ${line}: array item already has nested children.`,
        { line },
      );
    }
    nodeCounter.count += 1;
    current[last.index] = value;
  }
}

function normalizeTreeForYaml(node) {
  if (Array.isArray(node)) {
    const normalized = [];
    for (let i = 0; i < node.length; i += 1) {
      normalized.push(node[i] === undefined ? null : normalizeTreeForYaml(node[i]));
    }
    return normalized;
  }
  if (node !== null && typeof node === "object") {
    const obj = {};
    for (const [k, v] of Object.entries(node)) {
      obj[k] = normalizeTreeForYaml(v);
    }
    return obj;
  }
  return node;
}

export function propertiesToYaml(input, options = {}) {
  const indent = options.indent === 4 ? 4 : 2;
  const inferTypes = options.inferTypes !== false;
  const { entries, commentLines } = parseProperties(input);

  const root = Object.create(null);
  const nodeCounter = { count: 0 };
  let maxDepth = 1;

  for (const entry of entries) {
    const tokens = parsePropertyPath(entry.key, entry.line);
    if (tokens.length > maxDepth) {
      maxDepth = tokens.length;
    }
    const scalar = inferTypes ? inferPropertyScalar(entry.value) : entry.value;
    setPathValue(root, tokens, scalar, entry.key, entry.line, nodeCounter);
  }

  const normalized = normalizeTreeForYaml(root);
  const yaml = stringify(normalized, {
    indent,
    lineWidth: 0,
    simpleKeys: false,
  });

  if (yaml.length > PROPERTIES_YAML_LIMITS.maxLength * 5) {
    throw createConvertError("OUTPUT_TOO_LARGE", "Generated YAML exceeds maximum output length.");
  }

  return {
    yaml,
    entryCount: entries.length,
    commentLines,
    maxDepth,
  };
}

function encodeUnicodeEscapes(text) {
  let out = "";
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code > 0x7f) {
      out += `\\u${code.toString(16).padStart(4, "0")}`;
    } else {
      out += text[i];
    }
  }
  return out;
}

function escapePropertyKey(key, escapeUnicode) {
  let out = "";
  for (let i = 0; i < key.length; i += 1) {
    const ch = key[i];
    if (ch === "\\") {
      out += "\\\\";
    } else if (ch === "\n") {
      out += "\\n";
    } else if (ch === "\r") {
      out += "\\r";
    } else if (ch === "\t") {
      out += "\\t";
    } else if (ch === "\f") {
      out += "\\f";
    } else if (ch === "=" || ch === ":" || ch === " " || (i === 0 && (ch === "#" || ch === "!"))) {
      out += `\\${ch}`;
    } else {
      out += ch;
    }
  }
  return escapeUnicode ? encodeUnicodeEscapes(out) : out;
}

function escapePropertyValue(raw, escapeUnicode) {
  let out = "";
  let leading = true;
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (leading && (ch === " " || ch === "\t" || ch === "\f")) {
      out += ch === " " ? "\\ " : ch === "\t" ? "\\t" : "\\f";
      continue;
    }
    leading = false;
    if (ch === "\\") {
      out += "\\\\";
    } else if (ch === "\n") {
      out += "\\n";
    } else if (ch === "\r") {
      out += "\\r";
    } else if (ch === "\t") {
      out += "\\t";
    } else if (ch === "\f") {
      out += "\\f";
    } else {
      out += ch;
    }
  }
  return escapeUnicode ? encodeUnicodeEscapes(out) : out;
}

function formatScalarForProperties(value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "bigint") return value.toString();
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw createConvertError("NON_FINITE_NUMBER", "YAML Inf / NaN values cannot be serialized cleanly.");
    }
    return Object.is(value, -0) ? "0" : String(value);
  }
  if (typeof value === "boolean") return value ? "true" : "false";
  return String(value);
}

function isScalarValue(value) {
  return (
    value === null ||
    value === undefined ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "bigint" ||
    typeof value === "boolean"
  );
}

function flattenYamlValue(value, prefix, arrayMode, rows, ancestors, budget, depth) {
  if (depth > PROPERTIES_YAML_LIMITS.maxDepth) {
    throw createConvertError(
      "MAX_DEPTH_EXCEEDED",
      `YAML nesting depth exceeds ${PROPERTIES_YAML_LIMITS.maxDepth}.`,
    );
  }
  budget.count += 1;
  if (budget.count > PROPERTIES_YAML_LIMITS.maxNodes) {
    throw createConvertError(
      "TOO_MANY_NODES",
      `Node count exceeds ${PROPERTIES_YAML_LIMITS.maxNodes.toLocaleString("en-US")}.`,
    );
  }

  if (isScalarValue(value)) {
    if (!prefix) {
      throw createConvertError(
        "YAML_ROOT",
        "YAML root must be a mapping (key-value object) or sequence to convert to Properties.",
      );
    }
    rows.push([prefix, formatScalarForProperties(value)]);
    return;
  }

  if (ancestors.has(value)) {
    throw createConvertError("YAML_CYCLE", "Circular YAML aliases are not supported.");
  }
  ancestors.add(value);

  if (Array.isArray(value)) {
    if (value.length === 0) {
      if (prefix) {
        rows.push([prefix, ""]);
      }
      ancestors.delete(value);
      return;
    }

    if (arrayMode === "comma" && prefix && value.every(isScalarValue)) {
      rows.push([prefix, value.map(formatScalarForProperties).join(",")]);
      ancestors.delete(value);
      return;
    }

    for (let i = 0; i < value.length; i += 1) {
      const nextPrefix =
        arrayMode === "dot"
          ? prefix
            ? `${prefix}.${i}`
            : String(i)
          : prefix
            ? `${prefix}[${i}]`
            : `[${i}]`;
      flattenYamlValue(value[i], nextPrefix, arrayMode, rows, ancestors, budget, depth + 1);
    }
    ancestors.delete(value);
    return;
  }

  if (value instanceof Map) {
    if (value.size === 0 && prefix) {
      rows.push([prefix, ""]);
      ancestors.delete(value);
      return;
    }
    for (const [k, v] of value.entries()) {
      if (typeof k !== "string" && typeof k !== "number" && typeof k !== "boolean") {
        throw createConvertError("UNSUPPORTED_YAML_KEY", "YAML mapping keys must be scalar values.");
      }
      const keyStr = String(k);
      assertSafeKey(keyStr);
      const nextPrefix = prefix ? `${prefix}.${keyStr}` : keyStr;
      flattenYamlValue(v, nextPrefix, arrayMode, rows, ancestors, budget, depth + 1);
    }
    ancestors.delete(value);
    return;
  }

  throw createConvertError("UNSUPPORTED_YAML_TYPE", "Unsupported YAML node type.");
}

export function yamlToProperties(input, options = {}) {
  const source = assertInputSize(input);
  const arrayMode = ["bracket", "dot", "comma"].includes(options.arrayMode)
    ? options.arrayMode
    : "bracket";
  const sortKeys = Boolean(options.sortKeys);
  const escapeUnicode = Boolean(options.escapeUnicode);

  const lineCounter = new LineCounter();
  const doc = parseDocument(source, {
    version: "1.2",
    schema: "core",
    uniqueKeys: true,
    intAsBigInt: true,
    lineCounter,
    prettyErrors: false,
  });

  const problem = doc.errors[0] || doc.warnings[0];
  if (problem) {
    if (problem.code === "MULTIPLE_DOCS") {
      throw createConvertError(
        "MULTIPLE_DOCS",
        "Multiple YAML documents (---) are not supported in a single Properties output.",
      );
    }
    const pos = problem.pos ? lineCounter.linePos(problem.pos[0]) : null;
    throw createConvertError(
      "INVALID_YAML",
      pos ? `${problem.message} (line ${pos.line}, column ${pos.col})` : problem.message,
      pos ? { line: pos.line, column: pos.col } : {},
    );
  }

  let parsed;
  try {
    parsed = doc.toJS({ mapAsMap: true, maxAliasCount: 100 });
  } catch {
    throw createConvertError("YAML_ALIAS_ERROR", "YAML alias expansion failed or exceeded limit.");
  }

  if (parsed === null || parsed === undefined) {
    throw createConvertError("EMPTY_INPUT", "YAML document is empty.");
  }

  const rows = [];
  flattenYamlValue(parsed, "", arrayMode, rows, new Set(), { count: 0 }, 0);

  if (rows.length === 0) {
    throw createConvertError("EMPTY_YAML", "No properties could be extracted from the YAML document.");
  }

  if (sortKeys) {
    rows.sort((a, b) => a[0].localeCompare(b[0]));
  }

  const lines = rows.map(
    ([key, val]) => `${escapePropertyKey(key, escapeUnicode)}=${escapePropertyValue(val, escapeUnicode)}`,
  );

  return {
    properties: `${lines.join("\n")}\n`,
    entryCount: rows.length,
  };
}
