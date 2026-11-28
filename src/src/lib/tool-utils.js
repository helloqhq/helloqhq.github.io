const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const MONGO_SPECIAL_TYPE = Symbol("mongoSpecialType");
const XML_NODE_TYPES = {
  element: 1,
  text: 3,
  cdata: 4,
  processingInstruction: 7,
  comment: 8,
};

export function copyText(value) {
  return navigator.clipboard.writeText(value);
}

export function downloadTextFile(filename, content, mime = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function downloadDataUrl(filename, dataUrl) {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  link.click();
}

export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsText(file);
  });
}

export function safeJsonParse(input) {
  return JSON.parse(input);
}

function createMongoSpecialValue(type, args = []) {
  return {
    [MONGO_SPECIAL_TYPE]: type,
    args,
  };
}

function getMongoSpecialType(value) {
  return value?.[MONGO_SPECIAL_TYPE] ?? null;
}

function isMongoIdentifierStart(char) {
  return /[A-Za-z_$]/.test(char);
}

function isMongoIdentifierPart(char) {
  return /[A-Za-z0-9_$]/.test(char);
}

function isMongoBareKey(key) {
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key);
}

function createMongoParseError(input, message, position) {
  const meta = positionToLineColumn(input, position);
  const error = new Error(`${message} (line ${meta.line}, column ${meta.column})`);
  error.position = position;
  error.line = meta.line;
  error.column = meta.column;
  return error;
}

function buildMongoConstructorValue(input, name, args, position) {
  const expectedArgError = (detail) =>
    createMongoParseError(input, `${name} ${detail}`, position);

  switch (name) {
    case "ObjectId":
    case "ISODate":
      if (args.length > 1) {
        throw expectedArgError("accepts at most one argument.");
      }
      return createMongoSpecialValue(name, args);
    case "NumberInt":
    case "NumberLong":
    case "NumberDouble":
    case "NumberDecimal":
    case "Decimal128":
      if (args.length !== 1) {
        throw expectedArgError("requires exactly one argument.");
      }
      return createMongoSpecialValue(name, args);
    case "BinData":
    case "Timestamp":
      if (args.length !== 2) {
        throw expectedArgError("requires exactly two arguments.");
      }
      return createMongoSpecialValue(name, args);
    case "MinKey":
    case "MaxKey":
      if (args.length !== 0) {
        throw expectedArgError("does not accept arguments.");
      }
      return createMongoSpecialValue(name, args);
    default:
      throw createMongoParseError(input, `Unsupported MongoDB constructor: ${name}`, position);
  }
}

export function safeMongoParse(input) {
  const source = String(input ?? "");
  let index = 0;

  function skipWhitespace() {
    while (index < source.length && /\s/.test(source[index])) {
      index += 1;
    }
  }

  function throwError(message, position = index) {
    throw createMongoParseError(source, message, position);
  }

  function parseString() {
    const quote = source[index];
    const start = index;
    let result = "";
    index += 1;

    while (index < source.length) {
      const char = source[index];
      index += 1;

      if (char === quote) {
        return result;
      }

      if (char === "\\") {
        if (index >= source.length) {
          throwError("Unterminated string literal.", start);
        }

        const escape = source[index];
        index += 1;

        switch (escape) {
          case '"':
          case "'":
          case "\\":
          case "/":
            result += escape;
            break;
          case "b":
            result += "\b";
            break;
          case "f":
            result += "\f";
            break;
          case "n":
            result += "\n";
            break;
          case "r":
            result += "\r";
            break;
          case "t":
            result += "\t";
            break;
          case "u": {
            const hex = source.slice(index, index + 4);
            if (!/^[0-9A-Fa-f]{4}$/.test(hex)) {
              throwError("Invalid unicode escape sequence.", index - 2);
            }
            result += String.fromCharCode(Number.parseInt(hex, 16));
            index += 4;
            break;
          }
          default:
            result += escape;
            break;
        }

        continue;
      }

      result += char;
    }

    throwError("Unterminated string literal.", start);
  }

  function parseNumber() {
    const match = source.slice(index).match(/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/);
    if (!match) {
      throwError("Invalid number literal.");
    }
    const raw = match[0];
    index += raw.length;
    return Number(raw);
  }

  function parseIdentifier() {
    if (!isMongoIdentifierStart(source[index] || "")) {
      throwError("Expected an identifier.");
    }

    const start = index;
    index += 1;

    while (index < source.length && isMongoIdentifierPart(source[index])) {
      index += 1;
    }

    return source.slice(start, index);
  }

  function parseArray() {
    const items = [];
    index += 1;
    skipWhitespace();

    if (source[index] === "]") {
      index += 1;
      return items;
    }

    while (index < source.length) {
      items.push(parseValue());
      skipWhitespace();

      if (source[index] === ",") {
        index += 1;
        skipWhitespace();
        if (source[index] === "]") {
          index += 1;
          return items;
        }
        continue;
      }

      if (source[index] === "]") {
        index += 1;
        return items;
      }

      throwError('Expected "," or "]" in array.');
    }

    throwError("Unterminated array literal.");
  }

  function parseObject() {
    const value = {};
    index += 1;
    skipWhitespace();

    if (source[index] === "}") {
      index += 1;
      return value;
    }

    while (index < source.length) {
      const key =
        source[index] === '"' || source[index] === "'" ? parseString() : parseIdentifier();

      skipWhitespace();
      if (source[index] !== ":") {
        throwError('Expected ":" after object key.');
      }
      index += 1;
      skipWhitespace();
      value[key] = parseValue();
      skipWhitespace();

      if (source[index] === ",") {
        index += 1;
        skipWhitespace();
        if (source[index] === "}") {
          index += 1;
          return value;
        }
        continue;
      }

      if (source[index] === "}") {
        index += 1;
        return value;
      }

      throwError('Expected "," or "}" in object.');
    }

    throwError("Unterminated object literal.");
  }

  function parseConstructor(name, position) {
    const args = [];
    index += 1;
    skipWhitespace();

    if (source[index] === ")") {
      index += 1;
      return buildMongoConstructorValue(source, name, args, position);
    }

    while (index < source.length) {
      skipWhitespace();
      const argStart = index;
      const value = parseValue();
      args.push({
        value,
        raw: source.slice(argStart, index).trim(),
      });
      skipWhitespace();

      if (source[index] === ",") {
        index += 1;
        skipWhitespace();
        continue;
      }

      if (source[index] === ")") {
        index += 1;
        return buildMongoConstructorValue(source, name, args, position);
      }

      throwError(`Expected "," or ")" after ${name} arguments.`);
    }

    throwError(`Unterminated ${name} constructor.`, position);
  }

  function parseIdentifierValue() {
    const position = index;
    const name = parseIdentifier();

    if (name === "true") {
      return true;
    }
    if (name === "false") {
      return false;
    }
    if (name === "null") {
      return null;
    }

    skipWhitespace();
    if (name === "new") {
      const constructorPosition = index;
      if (!isMongoIdentifierStart(source[index] || "")) {
        throwError("Expected MongoDB constructor after new.", constructorPosition);
      }

      const constructorName = parseIdentifier();
      skipWhitespace();
      if (source[index] !== "(") {
        throwError(`Expected "(" after ${constructorName}.`, constructorPosition);
      }

      return parseConstructor(constructorName, constructorPosition);
    }

    if (source[index] === "(") {
      return parseConstructor(name, position);
    }

    throwError(`Unsupported MongoDB token: ${name}`, position);
  }

  function parseValue() {
    skipWhitespace();

    if (index >= source.length) {
      throwError("Unexpected end of input.");
    }

    const char = source[index];

    if (char === "{") {
      return parseObject();
    }
    if (char === "[") {
      return parseArray();
    }
    if (char === '"' || char === "'") {
      return parseString();
    }
    if (char === "-" || /\d/.test(char)) {
      return parseNumber();
    }
    if (isMongoIdentifierStart(char)) {
      return parseIdentifierValue();
    }

    throwError(`Unexpected token "${char}".`);
  }

  const result = parseValue();
  skipWhitespace();

  if (index < source.length) {
    throwError(`Unexpected trailing token "${source[index]}".`);
  }

  return result;
}

function formatMongoArgument(argument) {
  if (!argument) {
    return "";
  }

  const { value, raw } = argument;
  const specialType = getMongoSpecialType(value);

  if (specialType || Array.isArray(value) || (value && typeof value === "object")) {
    return stringifyMongoValue(value, { spacing: 0, indentLevel: 0 });
  }

  if (typeof value === "string") {
    return JSON.stringify(value);
  }

  if (typeof value === "number" || typeof value === "boolean" || value === null) {
    return raw || String(value);
  }

  return raw;
}

function stringifyMongoValue(value, { spacing = 2, indentLevel = 0 } = {}) {
  const specialType = getMongoSpecialType(value);
  if (specialType) {
    const args = value.args?.map((argument) => formatMongoArgument(argument)) ?? [];
    return `${specialType}(${args.join(spacing <= 0 ? "," : ", ")})`;
  }

  if (Array.isArray(value)) {
    if (!value.length) {
      return "[]";
    }

    if (spacing <= 0) {
      return `[${value
        .map((item) => stringifyMongoValue(item, { spacing, indentLevel: indentLevel + 1 }))
        .join(",")}]`;
    }

    const indent = " ".repeat(spacing * indentLevel);
    const childIndent = " ".repeat(spacing * (indentLevel + 1));
    return `[\n${value
      .map(
        (item) =>
          `${childIndent}${stringifyMongoValue(item, { spacing, indentLevel: indentLevel + 1 })}`,
      )
      .join(",\n")}\n${indent}]`;
  }

  if (value && typeof value === "object") {
    const entries = Object.entries(value);
    if (!entries.length) {
      return "{}";
    }

    if (spacing <= 0) {
      return `{${entries
        .map(
          ([key, item]) =>
            `${isMongoBareKey(key) ? key : JSON.stringify(key)}:${stringifyMongoValue(item, {
              spacing,
              indentLevel: indentLevel + 1,
            })}`,
        )
        .join(",")}}`;
    }

    const indent = " ".repeat(spacing * indentLevel);
    const childIndent = " ".repeat(spacing * (indentLevel + 1));
    return `{\n${entries
      .map(
        ([key, item]) =>
          `${childIndent}${isMongoBareKey(key) ? key : JSON.stringify(key)}: ${stringifyMongoValue(
            item,
            {
              spacing,
              indentLevel: indentLevel + 1,
            },
          )}`,
      )
      .join(",\n")}\n${indent}}`;
  }

  return JSON.stringify(value);
}

export function formatMongoData(input, spacing = 2) {
  return stringifyMongoValue(safeMongoParse(input), { spacing, indentLevel: 0 });
}

export function minifyMongoData(input) {
  return formatMongoData(input, 0);
}

export function sortJsonValue(value) {
  if (Array.isArray(value)) {
    return value.map(sortJsonValue);
  }
  if (value && typeof value === "object") {
    return Object.keys(value)
      .sort((a, b) => a.localeCompare(b))
      .reduce((result, key) => {
        result[key] = sortJsonValue(value[key]);
        return result;
      }, {});
  }
  return value;
}

export function formatJson(input, spacing = 2) {
  return JSON.stringify(safeJsonParse(input), null, spacing);
}

export function minifyJson(input) {
  return JSON.stringify(safeJsonParse(input));
}

function truncateText(value, maxLength = 80) {
  const text = String(value);
  return text.length > maxLength ? `${text.slice(0, Math.max(0, maxLength - 3))}...` : text;
}

function getJsonValueType(value) {
  if (Array.isArray(value)) {
    return "array";
  }
  if (value === null) {
    return "null";
  }
  return typeof value;
}

function getJsonPathSegment(key) {
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key) ? `.${key}` : `[${JSON.stringify(key)}]`;
}

function positionToLineColumn(input, position) {
  const safePosition = Math.max(0, Math.min(Number(position) || 0, input.length));
  let line = 1;
  let column = 1;

  for (let index = 0; index < safePosition; index += 1) {
    if (input[index] === "\n") {
      line += 1;
      column = 1;
    } else {
      column += 1;
    }
  }

  return { line, column };
}

function lineColumnToOffset(input, lineNumber, columnNumber) {
  const safeLine = Math.max(1, Number(lineNumber) || 1);
  const safeColumn = Math.max(1, Number(columnNumber) || 1);
  let line = 1;
  let column = 1;

  for (let index = 0; index < input.length; index += 1) {
    if (line === safeLine && column === safeColumn) {
      return index;
    }

    if (input[index] === "\n") {
      line += 1;
      column = 1;
    } else {
      column += 1;
    }
  }

  return input.length;
}

function extractJsonErrorMeta(input, message) {
  const positionMatch = /position\s+(\d+)/i.exec(message);
  const lineColumnMatch = /line\s+(\d+)\s+column\s+(\d+)/i.exec(message);

  let position = positionMatch ? Number(positionMatch[1]) : null;
  let line = lineColumnMatch ? Number(lineColumnMatch[1]) : null;
  let column = lineColumnMatch ? Number(lineColumnMatch[2]) : null;

  if (position !== null && (line === null || column === null)) {
    const next = positionToLineColumn(input, position);
    line = next.line;
    column = next.column;
  }

  return {
    position,
    line,
    column,
  };
}

export function analyzeJsonInput(input) {
  const source = String(input ?? "");

  if (!source.trim()) {
    return {
      valid: false,
      parsed: null,
      error: null,
      message: "",
      position: null,
      line: null,
      column: null,
    };
  }

  try {
    return {
      valid: true,
      parsed: safeJsonParse(source),
      error: null,
      message: "",
      position: null,
      line: null,
      column: null,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const meta = extractJsonErrorMeta(source, message);

    return {
      valid: false,
      parsed: null,
      error,
      message,
      position: meta.position,
      line: meta.line,
      column: meta.column,
    };
  }
}

function getXmlDeclaration(input) {
  const source = String(input ?? "").trimStart();
  const match = source.match(/^<\?xml[\s\S]*?\?>/i);
  return match ? match[0] : "";
}

function getXmlParserError(document) {
  const parserError =
    document?.getElementsByTagName?.("parsererror")?.[0] ||
    document?.querySelector?.("parsererror");

  if (!parserError) {
    return "";
  }

  return String(parserError.textContent || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractXmlErrorMeta(input, message) {
  const patterns = [
    /line\s+(\d+)\s+at\s+column\s+(\d+)/i,
    /line\s+(\d+)\s*,\s*column\s+(\d+)/i,
    /line\s+(\d+)\s+column\s+(\d+)/i,
  ];

  let line = null;
  let column = null;

  for (const pattern of patterns) {
    const match = pattern.exec(message);
    if (match) {
      line = Number(match[1]);
      column = Number(match[2]);
      break;
    }
  }

  return {
    line,
    column,
    position: line && column ? lineColumnToOffset(input, line, column) : null,
  };
}

function createXmlError(message) {
  const detail = message || "Invalid XML input.";
  return new Error(detail);
}

function stripXmlWhitespaceNodes(node) {
  if (!node?.childNodes?.length) {
    return;
  }

  Array.from(node.childNodes).forEach((child) => {
    if (
      child.nodeType === XML_NODE_TYPES.text &&
      !String(child.nodeValue || "").trim()
    ) {
      child.parentNode?.removeChild(child);
      return;
    }

    stripXmlWhitespaceNodes(child);
  });
}

function serializeXmlDocument(document, declaration = "") {
  const serializer = new XMLSerializer();
  const body = serializer
    .serializeToString(document)
    .replace(/^\s*<\?xml[\s\S]*?\?>\s*/i, "")
    .trim();

  return declaration ? `${declaration}\n${body}` : body;
}

function prettyPrintXml(serialized, indentUnit = "  ") {
  const source = String(serialized ?? "").trim();
  if (!source) {
    return "";
  }

  const declarationMatch = source.match(/^(<\?xml[\s\S]*?\?>)\s*/i);
  const declaration = declarationMatch ? declarationMatch[1] : "";
  const body = declarationMatch ? source.slice(declarationMatch[0].length).trim() : source;
  const normalized = body
    .replace(/>\s*</g, "><")
    .replace(/(>)(<)(\/*)/g, "$1\n$2$3");

  const output = [];
  let depth = 0;

  normalized.split("\n").forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return;
    }

    if (/^<\//.test(trimmed)) {
      depth = Math.max(0, depth - 1);
    }

    output.push(`${indentUnit.repeat(depth)}${trimmed}`);

    if (
      /^<[^!?/][^>]*>$/.test(trimmed) &&
      !/\/>$/.test(trimmed) &&
      !trimmed.includes("</")
    ) {
      depth += 1;
    }
  });

  return declaration ? `${declaration}\n${output.join("\n")}` : output.join("\n");
}

function summarizeXmlValue(value, maxLength = 80) {
  const text = String(value ?? "")
    .replace(/\s+/g, " ")
    .trim();

  return truncateText(text, maxLength);
}

export function analyzeXmlInput(input) {
  const source = String(input ?? "");

  if (!source.trim()) {
    return {
      valid: false,
      parsed: null,
      error: null,
      message: "",
      position: null,
      line: null,
      column: null,
    };
  }

  const parser = new DOMParser();
  const document = parser.parseFromString(source, "application/xml");
  const errorMessage = getXmlParserError(document);

  if (!errorMessage) {
    return {
      valid: true,
      parsed: document,
      error: null,
      message: "",
      position: null,
      line: null,
      column: null,
    };
  }

  const meta = extractXmlErrorMeta(source, errorMessage);

  return {
    valid: false,
    parsed: null,
    error: createXmlError(errorMessage),
    message: errorMessage,
    position: meta.position,
    line: meta.line,
    column: meta.column,
  };
}

export function summarizeJsonNode(value, maxLength = 80) {
  const type = getJsonValueType(value);

  if (type === "object") {
    const keyCount = Object.keys(value).length;
    return {
      type,
      preview: `{${keyCount} keys}`,
      valueSnippet: truncateText(JSON.stringify(value), maxLength),
    };
  }

  if (type === "array") {
    return {
      type,
      preview: `[${value.length} items]`,
      valueSnippet: truncateText(JSON.stringify(value), maxLength),
    };
  }

  if (type === "string") {
    const text = JSON.stringify(value);
    return {
      type,
      preview: truncateText(text, maxLength),
      valueSnippet: truncateText(text, maxLength),
    };
  }

  const scalar = String(value);
  return {
    type,
    preview: truncateText(scalar, maxLength),
    valueSnippet: truncateText(scalar, maxLength),
  };
}

export function flattenJsonPaths(value) {
  const nodes = [];

  function visit(node, path, key, depth) {
    const summary = summarizeJsonNode(node);
    nodes.push({
      id: path,
      path,
      key,
      depth,
      type: summary.type,
      preview: summary.preview,
      valueSnippet: summary.valueSnippet,
      value: node,
    });

    if (Array.isArray(node)) {
      node.forEach((child, index) => {
        visit(child, `${path}[${index}]`, String(index), depth + 1);
      });
      return;
    }

    if (node && typeof node === "object") {
      Object.entries(node).forEach(([childKey, child]) => {
        visit(child, `${path}${getJsonPathSegment(childKey)}`, childKey, depth + 1);
      });
    }
  }

  visit(value, "$", "$", 0);
  return nodes;
}

const JSON_DIFF_MISSING = Symbol("json-diff-missing");

export function escapeJsonString(input) {
  return JSON.stringify(input);
}

export function unescapeJsonString(input) {
  return JSON.parse(input);
}

function xmlEscape(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function getXmlElementPathSegment(name, index, total) {
  return total > 1 ? `${name}[${index}]` : name;
}

function buildXmlElementPreview(element) {
  const attributes = Array.from(element.attributes || []);
  const childElements = Array.from(element.children || []);
  const directText = Array.from(element.childNodes || [])
    .filter((child) => child.nodeType === XML_NODE_TYPES.text && String(child.nodeValue || "").trim())
    .map((child) => String(child.nodeValue || "").trim())
    .join(" ");

  if (directText && !childElements.length) {
    return summarizeXmlValue(directText);
  }

  const parts = [];
  if (attributes.length) {
    parts.push(`${attributes.length} attrs`);
  }
  if (childElements.length) {
    parts.push(`${childElements.length} children`);
  }

  return parts.length ? parts.join(" · ") : "Empty element";
}

export function jsonToXml(value, rootName = "root") {
  function convert(node, name, depth = 0) {
    const indent = "  ".repeat(depth);

    if (Array.isArray(node)) {
      return node
        .map((item) => convert(item, name, depth))
        .filter(Boolean)
        .join("\n");
    }

    if (node && typeof node === "object") {
      const children = Object.entries(node)
        .map(([key, child]) => convert(child, key, depth + 1))
        .filter(Boolean)
        .join("\n");

      if (!children) {
        return `${indent}<${name}></${name}>`;
      }

      return `${indent}<${name}>\n${children}\n${indent}</${name}>`;
    }

    return `${indent}<${name}>${xmlEscape(node ?? "")}</${name}>`;
  }

  return `<?xml version="1.0" encoding="UTF-8"?>\n${convert(value, rootName)}`;
}

export function formatXml(input, indentUnit = "  ") {
  const analysis = analyzeXmlInput(input);
  if (!analysis.valid || !analysis.parsed) {
    throw analysis.error || createXmlError(analysis.message || "Invalid XML input.");
  }

  const nextDocument = analysis.parsed.cloneNode(true);
  stripXmlWhitespaceNodes(nextDocument);
  return prettyPrintXml(
    serializeXmlDocument(nextDocument, getXmlDeclaration(input)),
    indentUnit,
  );
}

export function minifyXml(input) {
  const analysis = analyzeXmlInput(input);
  if (!analysis.valid || !analysis.parsed) {
    throw analysis.error || createXmlError(analysis.message || "Invalid XML input.");
  }

  const nextDocument = analysis.parsed.cloneNode(true);
  stripXmlWhitespaceNodes(nextDocument);
  return serializeXmlDocument(nextDocument, getXmlDeclaration(input));
}

export function flattenXmlPaths(document) {
  const root = document?.documentElement;
  if (!root) {
    return [];
  }

  const serializer = new XMLSerializer();
  const nodes = [];

  function pushNode(node) {
    nodes.push({
      id: node.path,
      ...node,
    });
  }

  function visitElement(element, path, depth) {
    pushNode({
      path,
      key: element.tagName,
      depth,
      type: "element",
      preview: buildXmlElementPreview(element),
      valueSnippet: summarizeXmlValue(serializer.serializeToString(element)),
      value: prettyPrintXml(serializer.serializeToString(element)),
    });

    Array.from(element.attributes || []).forEach((attribute) => {
      pushNode({
        path: `${path}/@${attribute.name}`,
        key: attribute.name,
        depth: depth + 1,
        type: "attribute",
        preview: summarizeXmlValue(attribute.value),
        valueSnippet: summarizeXmlValue(attribute.value),
        value: `${attribute.name}="${attribute.value}"`,
      });
    });

    const childElements = Array.from(element.children || []);
    const siblingTotals = childElements.reduce((map, child) => {
      map.set(child.tagName, (map.get(child.tagName) || 0) + 1);
      return map;
    }, new Map());
    const siblingIndex = new Map();
    let textIndex = 0;
    let commentIndex = 0;

    Array.from(element.childNodes || []).forEach((child) => {
      if (child.nodeType === XML_NODE_TYPES.element) {
        const index = (siblingIndex.get(child.tagName) || 0) + 1;
        siblingIndex.set(child.tagName, index);
        visitElement(
          child,
          `${path}/${getXmlElementPathSegment(child.tagName, index, siblingTotals.get(child.tagName) || 1)}`,
          depth + 1,
        );
        return;
      }

      if (child.nodeType === XML_NODE_TYPES.text) {
        const text = String(child.nodeValue || "").trim();
        if (!text) {
          return;
        }
        textIndex += 1;
        pushNode({
          path: `${path}/text()[${textIndex}]`,
          key: "#text",
          depth: depth + 1,
          type: "text",
          preview: summarizeXmlValue(text),
          valueSnippet: summarizeXmlValue(text),
          value: text,
        });
        return;
      }

      if (child.nodeType === XML_NODE_TYPES.cdata) {
        textIndex += 1;
        const text = String(child.nodeValue || "");
        pushNode({
          path: `${path}/cdata()[${textIndex}]`,
          key: "#cdata",
          depth: depth + 1,
          type: "cdata",
          preview: summarizeXmlValue(text),
          valueSnippet: summarizeXmlValue(text),
          value: `<![CDATA[${text}]]>`,
        });
        return;
      }

      if (child.nodeType === XML_NODE_TYPES.comment) {
        commentIndex += 1;
        const text = String(child.nodeValue || "");
        pushNode({
          path: `${path}/comment()[${commentIndex}]`,
          key: "#comment",
          depth: depth + 1,
          type: "comment",
          preview: summarizeXmlValue(text),
          valueSnippet: summarizeXmlValue(text),
          value: `<!--${text}-->`,
        });
        return;
      }

      if (child.nodeType === XML_NODE_TYPES.processingInstruction) {
        pushNode({
          path: `${path}/processing-instruction()`,
          key: child.nodeName,
          depth: depth + 1,
          type: "instruction",
          preview: summarizeXmlValue(child.nodeValue || ""),
          valueSnippet: summarizeXmlValue(child.nodeValue || ""),
          value: `<?${child.nodeName} ${child.nodeValue || ""}?>`,
        });
      }
    });
  }

  visitElement(root, `/${root.tagName}`, 0);
  return nodes;
}

export function jsonToCsv(value) {
  const rows = Array.isArray(value) ? value : [value];
  const normalized = rows.filter(
    (item) => item && typeof item === "object" && !Array.isArray(item),
  );
  if (!normalized.length) {
    throw new Error("CSV conversion expects an object or array of objects.");
  }
  const headers = Array.from(
    new Set(normalized.flatMap((row) => Object.keys(row))),
  );
  const csvRows = [
    headers.join(","),
    ...normalized.map((row) =>
      headers
        .map((header) => {
          const valueAtKey = row[header];
          const cell =
            valueAtKey === undefined || valueAtKey === null
              ? ""
              : typeof valueAtKey === "object"
                ? JSON.stringify(valueAtKey)
                : String(valueAtKey);
          return `"${cell.replaceAll('"', '""')}"`;
        })
        .join(","),
    ),
  ];
  return csvRows.join("\n");
}

export function jsonToYaml(value, indent = 0) {
  const pad = " ".repeat(indent);
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (item && typeof item === "object") {
          return `${pad}-\n${jsonToYaml(item, indent + 2)}`;
        }
        return `${pad}- ${serializeYamlScalar(item)}`;
      })
      .join("\n");
  }
  if (value && typeof value === "object") {
    return Object.entries(value)
      .map(([key, child]) => {
        if (child && typeof child === "object") {
          return `${pad}${key}:\n${jsonToYaml(child, indent + 2)}`;
        }
        return `${pad}${key}: ${serializeYamlScalar(child)}`;
      })
      .join("\n");
  }
  return `${pad}${serializeYamlScalar(value)}`;
}

function serializeYamlScalar(value) {
  if (value === null || value === undefined) {
    return "null";
  }
  if (typeof value === "string") {
    if (!value || /[:#\-\n]/.test(value)) {
      return JSON.stringify(value);
    }
    return value;
  }
  if (typeof value === "boolean") {
    return value ? "true" : "false";
  }
  return String(value);
}

function inferType(value) {
  if (Array.isArray(value)) {
    return value.length ? `${inferType(value[0])}[]` : "Object[]";
  }
  if (value === null || value === undefined) {
    return "string";
  }
  if (typeof value === "string") {
    return "string";
  }
  if (typeof value === "number") {
    return Number.isInteger(value) ? "int" : "double";
  }
  if (typeof value === "boolean") {
    return "boolean";
  }
  return "Object";
}

function inferTypeScriptType(value) {
  if (Array.isArray(value)) {
    return value.length ? `${inferTypeScriptType(value[0])}[]` : "unknown[]";
  }
  if (value === null || value === undefined) {
    return "unknown";
  }
  if (typeof value === "object") {
    return "{\n" +
      Object.entries(value)
        .map(([key, child]) => `  ${key}: ${inferTypeScriptType(child)};`)
        .join("\n") +
      "\n}";
  }
  return typeof value;
}

export function jsonToJava(name, value) {
  const className = sanitizeTypeName(name || "RootData");
  const body = Object.entries(value)
    .map(([key, child]) => `  private ${inferType(child)} ${key};`)
    .join("\n");
  return `public class ${className} {\n${body}\n}`;
}

export function jsonToTypeScript(name, value) {
  const typeName = sanitizeTypeName(name || "RootData");
  return `export interface ${typeName} ${inferTypeScriptType(value)}`;
}

export function jsonToPython(name, value) {
  const className = sanitizeTypeName(name || "RootData");
  const body = Object.entries(value)
    .map(([key, child]) => `    ${key}: ${inferPythonType(child)}`)
    .join("\n");
  return `from dataclasses import dataclass\n\n@dataclass\nclass ${className}:\n${body || "    pass"}`;
}

function inferPythonType(value) {
  if (Array.isArray(value)) {
    return value.length ? `list[${inferPythonType(value[0])}]` : "list";
  }
  if (value === null || value === undefined) {
    return "str | None";
  }
  if (typeof value === "object") {
    return "dict";
  }
  if (typeof value === "number") {
    return Number.isInteger(value) ? "int" : "float";
  }
  if (typeof value === "boolean") {
    return "bool";
  }
  return "str";
}

export function jsonToGo(name, value) {
  const structName = sanitizeTypeName(name || "RootData");
  const body = Object.entries(value)
    .map(([key, child]) => {
      const fieldName = sanitizeTypeName(key);
      return `  ${fieldName} ${inferGoType(child)} \`json:"${key}"\``;
    })
    .join("\n");
  return `type ${structName} struct {\n${body}\n}`;
}

function inferGoType(value) {
  if (Array.isArray(value)) {
    return value.length ? `[]${inferGoType(value[0])}` : "[]interface{}";
  }
  if (value === null || value === undefined) {
    return "interface{}";
  }
  if (typeof value === "object") {
    return "map[string]interface{}";
  }
  if (typeof value === "number") {
    return Number.isInteger(value) ? "int" : "float64";
  }
  if (typeof value === "boolean") {
    return "bool";
  }
  return "string";
}

function sanitizeTypeName(value) {
  return String(value)
    .replace(/[^a-zA-Z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .map((part) => part[0]?.toUpperCase() + part.slice(1))
    .join("") || "GeneratedType";
}

export function encodeBase32(input) {
  const bytes = new TextEncoder().encode(input);
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  while (output.length % 8 !== 0) {
    output += "=";
  }
  return output;
}

export function decodeBase32(input) {
  const clean = input.toUpperCase().replaceAll("=", "");
  let bits = 0;
  let value = 0;
  const bytes = [];
  for (const char of clean) {
    const index = BASE32_ALPHABET.indexOf(char);
    if (index < 0) {
      throw new Error("Invalid Base32 string.");
    }
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new TextDecoder().decode(new Uint8Array(bytes));
}

function formatUnicodeEscape(codePoint) {
  if (codePoint <= 0xffff) {
    return `\\u${codePoint.toString(16).padStart(4, "0")}`;
  }

  const normalized = codePoint - 0x10000;
  const high = 0xd800 + (normalized >> 10);
  const low = 0xdc00 + (normalized & 0x3ff);
  return `\\u${high.toString(16).padStart(4, "0")}\\u${low.toString(16).padStart(4, "0")}`;
}

export function textToUnicode(input, { preserveAscii = false } = {}) {
  return Array.from(input)
    .map((char) => {
      const codePoint = char.codePointAt(0);

      if (preserveAscii && codePoint <= 0x7f) {
        return char;
      }

      return formatUnicodeEscape(codePoint);
    })
    .join("");
}

export function unicodeToText(input) {
  return input
    .replace(/\\u\{([0-9a-fA-F]{1,6})\}/g, (match, code) => {
      const codePoint = parseInt(code, 16);
      if (codePoint > 0x10ffff) {
        return match;
      }
      return String.fromCodePoint(codePoint);
    })
    .replace(
      /\\u(d[89abAB][0-9a-fA-F]{2})\\u(d[cdefCDEF][0-9a-fA-F]{2})/g,
      (_, high, low) => {
        const highCode = parseInt(high, 16);
        const lowCode = parseInt(low, 16);
        const codePoint = (highCode - 0xd800) * 0x400 + (lowCode - 0xdc00) + 0x10000;
        return String.fromCodePoint(codePoint);
      },
    )
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, code) =>
      String.fromCharCode(parseInt(code, 16)),
    );
}

export function encodeHtmlEntities(input) {
  const textarea = document.createElement("textarea");
  textarea.textContent = input;
  return textarea.innerHTML;
}

export function decodeHtmlEntities(input) {
  const textarea = document.createElement("textarea");
  textarea.innerHTML = input;
  return textarea.value;
}

function isJsonPrimitive(value) {
  return value === null || typeof value !== "object";
}

function hasOwn(object, key) {
  return Object.prototype.hasOwnProperty.call(object, key);
}

function appendJsonPath(base, segment) {
  if (typeof segment === "number") {
    return `${base}[${segment}]`;
  }
  return base ? `${base}.${segment}` : segment;
}

function createJsonDiffRow(status, path, leftValue, rightValue) {
  return {
    id: `${path || "$"}:${status}`,
    status,
    path: path || "$",
    leftValue,
    rightValue,
  };
}

function hasSameKeys(leftKeys, rightKeys) {
  if (leftKeys.length !== rightKeys.length) {
    return false;
  }
  const rightKeySet = new Set(rightKeys);
  return leftKeys.every((key) => rightKeySet.has(key));
}

function collectJsonDiffRows(leftValue, rightValue, path, rows, { orderSensitiveObjects }) {
  if (leftValue === JSON_DIFF_MISSING) {
    rows.push(createJsonDiffRow("added", path, JSON_DIFF_MISSING, rightValue));
    return;
  }

  if (rightValue === JSON_DIFF_MISSING) {
    rows.push(createJsonDiffRow("deleted", path, leftValue, JSON_DIFF_MISSING));
    return;
  }

  const leftIsArray = Array.isArray(leftValue);
  const rightIsArray = Array.isArray(rightValue);

  if (leftIsArray !== rightIsArray) {
    rows.push(createJsonDiffRow("modified", path, leftValue, rightValue));
    return;
  }

  if (isJsonPrimitive(leftValue) || isJsonPrimitive(rightValue)) {
    rows.push(
      createJsonDiffRow(
        Object.is(leftValue, rightValue) ? "same" : "modified",
        path,
        leftValue,
        rightValue,
      ),
    );
    return;
  }

  if (leftIsArray && rightIsArray) {
    if (!leftValue.length && !rightValue.length) {
      rows.push(createJsonDiffRow("same", path, leftValue, rightValue));
      return;
    }

    const maxLength = Math.max(leftValue.length, rightValue.length);
    for (let index = 0; index < maxLength; index += 1) {
      collectJsonDiffRows(
        index < leftValue.length ? leftValue[index] : JSON_DIFF_MISSING,
        index < rightValue.length ? rightValue[index] : JSON_DIFF_MISSING,
        appendJsonPath(path, index),
        rows,
        { orderSensitiveObjects },
      );
    }
    return;
  }

  const leftKeys = Object.keys(leftValue);
  const rightKeys = Object.keys(rightValue);
  const hasSameKeyOrder = leftKeys.every((key, index) => key === rightKeys[index]);

  if (
    orderSensitiveObjects &&
    hasSameKeys(leftKeys, rightKeys) &&
    !hasSameKeyOrder &&
    JSON.stringify(sortJsonValue(leftValue)) === JSON.stringify(sortJsonValue(rightValue))
  ) {
    rows.push(createJsonDiffRow("modified", path, leftValue, rightValue));
    return;
  }

  const nextKeys = leftKeys.concat(rightKeys.filter((key) => !hasOwn(leftValue, key)));

  if (!nextKeys.length) {
    rows.push(createJsonDiffRow("same", path, leftValue, rightValue));
    return;
  }

  nextKeys.forEach((key) => {
    collectJsonDiffRows(
      hasOwn(leftValue, key) ? leftValue[key] : JSON_DIFF_MISSING,
      hasOwn(rightValue, key) ? rightValue[key] : JSON_DIFF_MISSING,
      appendJsonPath(path, key),
      rows,
      { orderSensitiveObjects },
    );
  });
}

export function diffJsonValues(leftValue, rightValue, { sortKeys = false } = {}) {
  const normalizedLeft = sortKeys ? sortJsonValue(leftValue) : leftValue;
  const normalizedRight = sortKeys ? sortJsonValue(rightValue) : rightValue;
  const rows = [];

  collectJsonDiffRows(normalizedLeft, normalizedRight, "", rows, {
    orderSensitiveObjects: !sortKeys,
  });

  const counts = rows.reduce(
    (summary, row) => {
      summary[row.status] += 1;
      return summary;
    },
    {
      added: 0,
      deleted: 0,
      modified: 0,
      same: 0,
    },
  );

  return {
    rows,
    counts: {
      ...counts,
      total: rows.length,
    },
  };
}

export function formatJsonDiffValue(value) {
  if (value === JSON_DIFF_MISSING || value === undefined) {
    return "-";
  }
  if (typeof value === "string") {
    return value;
  }
  return JSON.stringify(value);
}

function normalizeTextDiffLines(input) {
  return input ? input.split(/\r?\n/) : [];
}

function prepareTextDiffLines(input, sortLines) {
  const lines = normalizeTextDiffLines(input).map((value, index) => ({
    value,
    lineNumber: index + 1,
  }));

  if (!sortLines) {
    return lines;
  }

  return [...lines].sort(
    (a, b) =>
      a.value.localeCompare(b.value, undefined, {
        numeric: true,
        sensitivity: "base",
      }) || a.lineNumber - b.lineNumber,
  );
}

function pushTextDiffRange(status, entries, start, end, operations) {
  for (let index = start; index < end; index += 1) {
    operations.push({
      status,
      left: status === "deleted" ? entries[index] : null,
      right: status === "added" ? entries[index] : null,
    });
  }
}

function pushTextDiffSuffix(suffix, operations) {
  for (let index = suffix.length - 1; index >= 0; index -= 1) {
    operations.push(suffix[index]);
  }
}

function buildTextLcsScores(leftLines, leftStart, leftEnd, rightLines, rightStart, rightEnd) {
  const rightLength = rightEnd - rightStart;
  let previous = new Int32Array(rightLength + 1);
  let current = new Int32Array(rightLength + 1);

  for (let leftIndex = leftStart; leftIndex < leftEnd; leftIndex += 1) {
    for (let rightOffset = 0; rightOffset < rightLength; rightOffset += 1) {
      current[rightOffset + 1] =
        leftLines[leftIndex].value === rightLines[rightStart + rightOffset].value
          ? previous[rightOffset] + 1
          : Math.max(previous[rightOffset + 1], current[rightOffset]);
    }

    [previous, current] = [current, previous];
    current.fill(0);
  }

  return previous;
}

function buildReverseTextLcsScores(
  leftLines,
  leftStart,
  leftEnd,
  rightLines,
  rightStart,
  rightEnd,
) {
  const rightLength = rightEnd - rightStart;
  let previous = new Int32Array(rightLength + 1);
  let current = new Int32Array(rightLength + 1);

  for (let leftIndex = leftEnd - 1; leftIndex >= leftStart; leftIndex -= 1) {
    for (let rightOffset = rightLength - 1; rightOffset >= 0; rightOffset -= 1) {
      current[rightOffset] =
        leftLines[leftIndex].value === rightLines[rightStart + rightOffset].value
          ? previous[rightOffset + 1] + 1
          : Math.max(previous[rightOffset], current[rightOffset + 1]);
    }

    [previous, current] = [current, previous];
    current.fill(0);
  }

  return previous;
}

function alignSingleLeftTextDiff(leftEntry, rightLines, rightStart, rightEnd, operations) {
  for (let rightIndex = rightStart; rightIndex < rightEnd; rightIndex += 1) {
    if (leftEntry.value !== rightLines[rightIndex].value) {
      continue;
    }

    pushTextDiffRange("added", rightLines, rightStart, rightIndex, operations);
    operations.push({
      status: "same",
      left: leftEntry,
      right: rightLines[rightIndex],
    });
    pushTextDiffRange("added", rightLines, rightIndex + 1, rightEnd, operations);
    return;
  }

  operations.push({
    status: "deleted",
    left: leftEntry,
    right: null,
  });
  pushTextDiffRange("added", rightLines, rightStart, rightEnd, operations);
}

function alignSingleRightTextDiff(leftLines, leftStart, leftEnd, rightEntry, operations) {
  for (let leftIndex = leftStart; leftIndex < leftEnd; leftIndex += 1) {
    if (leftLines[leftIndex].value !== rightEntry.value) {
      continue;
    }

    pushTextDiffRange("deleted", leftLines, leftStart, leftIndex, operations);
    operations.push({
      status: "same",
      left: leftLines[leftIndex],
      right: rightEntry,
    });
    pushTextDiffRange("deleted", leftLines, leftIndex + 1, leftEnd, operations);
    return;
  }

  pushTextDiffRange("deleted", leftLines, leftStart, leftEnd, operations);
  operations.push({
    status: "added",
    left: null,
    right: rightEntry,
  });
}

function collectTextDiffOperations(
  leftLines,
  leftStart,
  leftEnd,
  rightLines,
  rightStart,
  rightEnd,
  operations,
) {
  while (
    leftStart < leftEnd &&
    rightStart < rightEnd &&
    leftLines[leftStart].value === rightLines[rightStart].value
  ) {
    operations.push({
      status: "same",
      left: leftLines[leftStart],
      right: rightLines[rightStart],
    });
    leftStart += 1;
    rightStart += 1;
  }

  const suffix = [];

  while (
    leftStart < leftEnd &&
    rightStart < rightEnd &&
    leftLines[leftEnd - 1].value === rightLines[rightEnd - 1].value
  ) {
    suffix.push({
      status: "same",
      left: leftLines[leftEnd - 1],
      right: rightLines[rightEnd - 1],
    });
    leftEnd -= 1;
    rightEnd -= 1;
  }

  if (leftStart === leftEnd) {
    pushTextDiffRange("added", rightLines, rightStart, rightEnd, operations);
    pushTextDiffSuffix(suffix, operations);
    return;
  }

  if (rightStart === rightEnd) {
    pushTextDiffRange("deleted", leftLines, leftStart, leftEnd, operations);
    pushTextDiffSuffix(suffix, operations);
    return;
  }

  if (leftEnd - leftStart === 1) {
    alignSingleLeftTextDiff(leftLines[leftStart], rightLines, rightStart, rightEnd, operations);
    pushTextDiffSuffix(suffix, operations);
    return;
  }

  if (rightEnd - rightStart === 1) {
    alignSingleRightTextDiff(leftLines, leftStart, leftEnd, rightLines[rightStart], operations);
    pushTextDiffSuffix(suffix, operations);
    return;
  }

  // Hirschberg keeps the exact line alignment while avoiding a full N*M matrix.
  const leftMiddle = leftStart + Math.floor((leftEnd - leftStart) / 2);
  const leftScores = buildTextLcsScores(
    leftLines,
    leftStart,
    leftMiddle,
    rightLines,
    rightStart,
    rightEnd,
  );
  const rightScores = buildReverseTextLcsScores(
    leftLines,
    leftMiddle,
    leftEnd,
    rightLines,
    rightStart,
    rightEnd,
  );

  let bestRightOffset = 0;
  let bestScore = -1;
  const rightLength = rightEnd - rightStart;

  for (let rightOffset = 0; rightOffset <= rightLength; rightOffset += 1) {
    const score = leftScores[rightOffset] + rightScores[rightOffset];

    if (score > bestScore) {
      bestScore = score;
      bestRightOffset = rightOffset;
    }
  }

  const rightMiddle = rightStart + bestRightOffset;

  collectTextDiffOperations(
    leftLines,
    leftStart,
    leftMiddle,
    rightLines,
    rightStart,
    rightMiddle,
    operations,
  );
  collectTextDiffOperations(
    leftLines,
    leftMiddle,
    leftEnd,
    rightLines,
    rightMiddle,
    rightEnd,
    operations,
  );
  pushTextDiffSuffix(suffix, operations);
}

function buildTextDiffOperations(leftLines, rightLines) {
  const operations = [];

  collectTextDiffOperations(
    leftLines,
    0,
    leftLines.length,
    rightLines,
    0,
    rightLines.length,
    operations,
  );

  return operations;
}

export function diffTexts(left, right, { sortLines = false } = {}) {
  const leftLines = prepareTextDiffLines(left, sortLines);
  const rightLines = prepareTextDiffLines(right, sortLines);
  const operations = buildTextDiffOperations(leftLines, rightLines);
  const rows = [];
  const counts = {
    added: 0,
    deleted: 0,
    modified: 0,
    same: 0,
    total: 0,
  };

  function pushRow(status, leftEntry, rightEntry) {
    counts[status] += 1;
    counts.total += 1;

    rows.push({
      id: `${status}-${counts.total}-${leftEntry?.lineNumber ?? "x"}-${rightEntry?.lineNumber ?? "x"}`,
      index: counts.total,
      status,
      changed: status !== "same",
      leftLine: leftEntry?.lineNumber ?? null,
      rightLine: rightEntry?.lineNumber ?? null,
      left: leftEntry?.value ?? null,
      right: rightEntry?.value ?? null,
    });
  }

  for (const operation of operations) {
    pushRow(operation.status, operation.left, operation.right);
  }

  return {
    rows,
    counts,
    changes: counts.added + counts.deleted,
  };
}

export function shuffleText(input) {
  return Array.from(input)
    .sort(() => Math.random() - 0.5)
    .join("");
}

function normalizeDedupeLine(line, { trimLines, ignoreCase }) {
  const preparedLine = trimLines ? line.trim() : line;
  return ignoreCase ? preparedLine.toLocaleLowerCase() : preparedLine;
}

export function deduplicateTextLines(
  input,
  { trimLines = false, ignoreCase = false, removeEmpty = false } = {},
) {
  const lines = input ? input.split(/\r?\n/) : [];
  const seen = new Map();
  const outputLines = [];
  const duplicateLines = [];
  let removedEmptyLines = 0;

  for (const [index, line] of lines.entries()) {
    const outputLine = trimLines ? line.trim() : line;
    const dedupeKey = normalizeDedupeLine(line, { trimLines, ignoreCase });

    if (removeEmpty && !outputLine.trim()) {
      removedEmptyLines += 1;
      continue;
    }

    const existing = seen.get(dedupeKey);
    if (!existing) {
      seen.set(dedupeKey, {
        count: 1,
        firstLineNumber: index + 1,
        value: outputLine,
      });
      outputLines.push(outputLine);
      continue;
    }

    existing.count += 1;
    duplicateLines.push(outputLine);
  }

  const duplicateGroups = Array.from(seen.values())
    .filter((entry) => entry.count > 1)
    .sort((left, right) => right.count - left.count || left.firstLineNumber - right.firstLineNumber)
    .map((entry) => ({
      count: entry.count,
      firstLineNumber: entry.firstLineNumber,
      removed: entry.count - 1,
      value: entry.value,
    }));

  return {
    output: outputLines.join("\n"),
    duplicateGroups,
    duplicateText: duplicateLines.join("\n"),
    stats: {
      duplicateGroups: duplicateGroups.length,
      duplicateLines: duplicateLines.length,
      inputLines: lines.length,
      outputLines: outputLines.length,
      removedEmptyLines,
      removedLines: duplicateLines.length + removedEmptyLines,
    },
  };
}

export function processTextLines(input, mode) {
  const lines = input.split(/\r?\n/);
  if (mode === "trim-empty") {
    return lines.filter((line) => line.trim()).join("\n");
  }
  if (mode === "dedupe") {
    return deduplicateTextLines(input).output;
  }
  if (mode === "number") {
    return lines.map((line, index) => `${index + 1}. ${line}`).join("\n");
  }
  if (mode === "trim") {
    return lines.map((line) => line.trim()).join("\n");
  }
  return input;
}

export function sortTextLines(input, descending = false) {
  const sorted = input.split(/\r?\n/).sort((a, b) => a.localeCompare(b));
  return (descending ? sorted.reverse() : sorted).join("\n");
}

export function textStats(input) {
  const trimmed = input.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const lines = input ? input.split(/\r?\n/).length : 0;
  const paragraphs = trimmed ? trimmed.split(/\n\s*\n/).length : 0;
  return {
    chars: input.length,
    charsNoSpaces: input.replace(/\s/g, "").length,
    words,
    lines,
    paragraphs,
  };
}

function splitWords(input) {
  return input
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

export function convertCase(input, mode) {
  const words = splitWords(input);
  if (!words.length) {
    return input;
  }
  const lower = words.map((word) => word.toLowerCase());
  if (mode === "upper") {
    return input.toUpperCase();
  }
  if (mode === "lower") {
    return input.toLowerCase();
  }
  if (mode === "camel") {
    return lower[0] + lower.slice(1).map(capitalize).join("");
  }
  if (mode === "pascal") {
    return lower.map(capitalize).join("");
  }
  if (mode === "snake") {
    return lower.join("_");
  }
  if (mode === "kebab") {
    return lower.join("-");
  }
  if (mode === "title") {
    return lower.map(capitalize).join(" ");
  }
  return input;
}

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export const INVISIBLE_CHAR_GROUPS = [
  {
    id: "space",
    chars: [" "],
    symbol: "␣",
    plainSymbol: "␣",
    code: "U+0020",
  },
  {
    id: "tab",
    chars: ["\t"],
    symbol: "→",
    plainSymbol: "→",
    code: "U+0009",
  },
  {
    id: "newline",
    chars: ["\n"],
    symbol: "↵",
    plainSymbol: "↵",
    code: "U+000A",
    preserveLineBreak: true,
  },
  {
    id: "carriage-return",
    chars: ["\r"],
    symbol: "⏎",
    plainSymbol: "⏎",
    code: "U+000D",
  },
  {
    id: "nbsp",
    chars: ["\u00A0"],
    symbol: "⍽",
    plainSymbol: "⍽",
    code: "U+00A0",
  },
  {
    id: "fullwidth-space",
    chars: ["\u3000"],
    symbol: "　",
    plainSymbol: "□",
    code: "U+3000",
  },
  {
    id: "zero-width-space",
    chars: ["\u200B"],
    symbol: "Z",
    plainSymbol: "Z",
    code: "U+200B",
  },
  {
    id: "zero-width-non-joiner",
    chars: ["\u200C"],
    symbol: "N",
    plainSymbol: "N",
    code: "U+200C",
  },
  {
    id: "zero-width-joiner",
    chars: ["\u200D"],
    symbol: "J",
    plainSymbol: "J",
    code: "U+200D",
  },
  {
    id: "bom",
    chars: ["\uFEFF"],
    symbol: "B",
    plainSymbol: "B",
    code: "U+FEFF",
  },
];

const INVISIBLE_CHAR_LOOKUP = new Map(
  INVISIBLE_CHAR_GROUPS.flatMap((group) =>
    group.chars.map((char) => [char, group]),
  ),
);

export function analyzeInvisibleChars(input) {
  const counts = Object.fromEntries(INVISIBLE_CHAR_GROUPS.map(({ id }) => [id, 0]));
  let total = 0;

  for (const char of Array.from(input)) {
    const group = INVISIBLE_CHAR_LOOKUP.get(char);
    if (!group) {
      continue;
    }

    counts[group.id] += 1;
    total += 1;
  }

  return {
    counts,
    total,
    distinct: Object.values(counts).filter(Boolean).length,
  };
}

export function cleanInvisibleChars(input) {
  return input
    .replace(/[\u200B\u200C\u200D\uFEFF]/g, "")
    .replace(/[\u00A0\u3000]/g, " ");
}

export function normalizeInvisibleWhitespace(input) {
  return input
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[\u200B\u200C\u200D\uFEFF]/g, "")
    .replace(/[\u00A0\u3000]/g, " ")
    .replace(/\t/g, "    ");
}

export function visualizeInvisibleChars(input) {
  return Array.from(input)
    .map((char) => {
      const group = INVISIBLE_CHAR_LOOKUP.get(char);
      if (!group) {
        return char;
      }
      if (group.preserveLineBreak) {
        return `${group.plainSymbol}\n`;
      }
      return group.plainSymbol;
    })
    .join("");
}

export function textToAscii(input) {
  return Array.from(input)
    .map((char) => char.charCodeAt(0))
    .join(" ");
}

export function asciiToText(input) {
  return input
    .trim()
    .split(/[\s,]+/)
    .filter(Boolean)
    .map((value) => String.fromCharCode(Number(value)))
    .join("");
}

export function parseMarkdown(markdown) {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const html = [];
  let listType = null;
  let inCode = false;
  let codeLanguage = "";
  let codeLines = [];
  let tableRows = [];

  const flushList = () => {
    if (listType) {
      html.push(`</${listType}>`);
      listType = null;
    }
  };

  const flushCode = () => {
    if (inCode) {
      const className = codeLanguage
        ? ` class="language-${escapeAttribute(slugifyLanguage(codeLanguage))}"`
        : "";
      html.push(`<pre><code${className}>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
      inCode = false;
      codeLanguage = "";
      codeLines = [];
    }
  };

  const flushTable = () => {
    if (!tableRows.length) {
      return;
    }

    const [headerRow, ...bodyRows] = tableRows;
    const headerHtml = headerRow.map((cell) => `<th>${inlineMarkdown(cell)}</th>`).join("");
    const bodyHtml = bodyRows.length
      ? `<tbody>${bodyRows
          .map(
            (row) =>
              `<tr>${row.map((cell) => `<td>${inlineMarkdown(cell)}</td>`).join("")}</tr>`,
          )
          .join("")}</tbody>`
      : "";

    html.push(`<table><thead><tr>${headerHtml}</tr></thead>${bodyHtml}</table>`);
    tableRows = [];
  };

  const flushStructuredBlocks = () => {
    flushList();
    flushTable();
  };

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const nextLine = lines[index + 1] ?? "";

    if (/^\s*```/.test(line)) {
      flushStructuredBlocks();
      if (inCode) {
        flushCode();
      } else {
        inCode = true;
        codeLanguage = line.replace(/^\s*```/, "").trim();
        codeLines = [];
      }
      continue;
    }

    if (inCode) {
      codeLines.push(line);
      continue;
    }

    if (tableRows.length && isTableRow(line)) {
      tableRows.push(parseTableCells(line));
      continue;
    }

    if (tableRows.length) {
      flushTable();
    }

    if (!line.trim()) {
      flushStructuredBlocks();
      continue;
    }

    if (isTableHeader(line, nextLine)) {
      flushList();
      tableRows.push(parseTableCells(line));
      index += 1;
      continue;
    }

    if (/^\s*#{1,6}\s+/.test(line)) {
      flushStructuredBlocks();
      const headingMatch = line.match(/^\s*(#{1,6})\s+(.*)$/);
      const level = Math.min(headingMatch[1].length, 6);
      html.push(`<h${level}>${inlineMarkdown(headingMatch[2])}</h${level}>`);
      continue;
    }

    if (/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(line)) {
      flushStructuredBlocks();
      html.push("<hr />");
      continue;
    }

    if (/^\s*>\s+/.test(line)) {
      flushStructuredBlocks();
      html.push(`<blockquote><p>${inlineMarkdown(line.replace(/^\s*>\s+/, ""))}</p></blockquote>`);
      continue;
    }

    if (/^\s*[-*+]\s+/.test(line) || /^\s*\d+\.\s+/.test(line)) {
      const isOrdered = /^\s*\d+\.\s+/.test(line);
      const nextListType = isOrdered ? "ol" : "ul";
      const listContent = line.replace(/^\s*(?:[-*+]|\d+\.)\s+/, "");
      const taskMatch = listContent.match(/^\[( |x|X)\]\s+(.*)$/);

      if (listType !== nextListType) {
        flushList();
        html.push(`<${nextListType}>`);
        listType = nextListType;
      }

      if (taskMatch) {
        const checked = taskMatch[1].toLowerCase() === "x";
        html.push(
          `<li class="task-list-item"><span class="task-list-item__check${
            checked ? " task-list-item__check--checked" : ""
          }" aria-hidden="true">${checked ? "✓" : ""}</span><span>${inlineMarkdown(
            taskMatch[2],
          )}</span></li>`,
        );
      } else {
        html.push(`<li>${inlineMarkdown(listContent)}</li>`);
      }
      continue;
    }

    flushStructuredBlocks();
    html.push(`<p>${inlineMarkdown(line.trim())}</p>`);
  }

  flushCode();
  flushStructuredBlocks();
  return html.join("");
}

function inlineMarkdown(line) {
  const richTokens = [];

  const tokenize = (markup) => {
    const token = `@@TOKEN_${richTokens.length}@@`;
    richTokens.push(markup);
    return token;
  };

  let html = line
    .replace(/`([^`]+)`/g, (_, code) =>
      tokenize(`<code class="inline-code">${escapeHtml(code)}</code>`),
    )
    .replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, (_, alt, url) => {
      const safeUrl = sanitizeUrl(url);
      if (!safeUrl) {
        return escapeHtml(alt);
      }
      return tokenize(
        `<img src="${safeUrl}" alt="${escapeAttribute(alt)}" loading="lazy" />`,
      );
    })
    .replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, (_, label, url) => {
      const safeUrl = sanitizeUrl(url);
      const external = /^https?:/i.test(url.trim());
      return tokenize(
        `<a href="${safeUrl || "#"}"${external ? ' target="_blank" rel="noreferrer"' : ""}>${escapeHtml(
          label,
        )}</a>`,
      );
    });

  html = escapeHtml(html)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/__(.+?)__/g, "<strong>$1</strong>")
    .replace(/~~(.+?)~~/g, "<del>$1</del>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/_([^_]+)_/g, "<em>$1</em>");

  richTokens.forEach((token, index) => {
    html = html.replace(`@@TOKEN_${index}@@`, token);
  });

  return html;
}

function escapeHtml(input) {
  return input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function escapeAttribute(input) {
  return escapeHtml(input).replaceAll('"', "&quot;");
}

function sanitizeUrl(url) {
  const normalized = url.trim();

  if (!normalized) {
    return "";
  }

  if (/^data:image\//i.test(normalized)) {
    return escapeAttribute(normalized);
  }

  if (/^(https?:|mailto:|tel:|\/|#|\.\/|\.\.\/)/i.test(normalized)) {
    return escapeAttribute(normalized);
  }

  return "";
}

function slugifyLanguage(language) {
  return language.toLowerCase().replace(/[^a-z0-9_-]+/g, "-");
}

function isTableHeader(line, nextLine) {
  return isTableRow(line) && isTableDivider(nextLine);
}

function isTableRow(line) {
  const trimmed = line.trim();
  return trimmed.includes("|") && !/^\s*```/.test(trimmed);
}

function isTableDivider(line) {
  return /^\s*\|?(?:\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?\s*$/.test(line);
}

function parseTableCells(line) {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

export function toTimestamp(input) {
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) {
    throw new Error("Invalid date.");
  }
  return date.getTime();
}

export function fromTimestamp(input, unit = "ms") {
  const value = Number(input);
  if (Number.isNaN(value)) {
    throw new Error("Invalid timestamp.");
  }
  const date = new Date(unit === "s" ? value * 1000 : value);
  return date.toLocaleString();
}

const BASE_DIGITS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const BASE_PREFIXES = {
  2: /^0b/i,
  8: /^0o/i,
  16: /^0x/i,
};

function normalizeBase(base) {
  const parsed = Number(base);
  if (!Number.isInteger(parsed) || parsed < 2 || parsed > 36) {
    throw new Error("Base must be between 2 and 36.");
  }
  return parsed;
}

function normalizeBaseDigits(input, base) {
  const trimmed = String(input ?? "").trim();
  if (!trimmed) {
    throw new Error("Enter a number.");
  }

  const negative = trimmed.startsWith("-");
  let digits = trimmed.replace(/^[+-]/, "");

  if (BASE_PREFIXES[base]) {
    digits = digits.replace(BASE_PREFIXES[base], "");
  }

  digits = digits.replaceAll("_", "").replace(/\s+/g, "");
  if (!digits) {
    throw new Error("Enter a number.");
  }

  return {
    negative,
    digits: digits.toUpperCase(),
  };
}

export function parseBaseInteger(input, base) {
  const normalizedBase = normalizeBase(base);
  const { negative, digits } = normalizeBaseDigits(input, normalizedBase);
  const baseValue = BigInt(normalizedBase);
  let parsed = 0n;

  for (const char of digits) {
    const digit = BASE_DIGITS.indexOf(char);
    if (digit < 0 || digit >= normalizedBase) {
      throw new Error("Invalid number for selected base.");
    }
    parsed = (parsed * baseValue) + BigInt(digit);
  }

  return negative ? -parsed : parsed;
}

export function formatBaseInteger(value, base) {
  const normalizedBase = normalizeBase(base);
  const negative = value < 0n;
  const baseValue = BigInt(normalizedBase);
  let current = negative ? -value : value;

  if (current === 0n) {
    return "0";
  }

  let output = "";
  while (current > 0n) {
    output = `${BASE_DIGITS[Number(current % baseValue)]}${output}`;
    current /= baseValue;
  }

  return negative ? `-${output}` : output;
}

export function convertBase(value, fromBase, toBase) {
  return formatBaseInteger(parseBaseInteger(value, fromBase), toBase);
}

export function storageConversions(value, unit) {
  const units = ["B", "KB", "MB", "GB", "TB"];
  const index = units.indexOf(unit);
  const bytes = Number(value) * 1024 ** index;
  return units.map((current, currentIndex) => ({
    unit: current,
    value: formatNumber(bytes / 1024 ** currentIndex),
  }));
}

export function formatNumber(value) {
  if (!Number.isFinite(Number(value))) {
    return "0";
  }
  return Number(value).toLocaleString(undefined, {
    maximumFractionDigits: 6,
  });
}

const PASSWORD_CHARACTER_GROUPS = {
  uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lowercase: "abcdefghijklmnopqrstuvwxyz",
  numbers: "0123456789",
  symbols: "!@#$%^&*()_+-=[]{}|;:,.<>?",
};

function secureRandomInt(max) {
  if (!Number.isInteger(max) || max <= 0) {
    throw new Error("Random range must be a positive integer.");
  }

  const cryptoApi = globalThis.crypto;
  if (cryptoApi?.getRandomValues) {
    const buffer = new Uint32Array(1);
    const limit = Math.floor(0x100000000 / max) * max;
    let value = 0;
    do {
      cryptoApi.getRandomValues(buffer);
      value = buffer[0];
    } while (value >= limit);
    return value % max;
  }

  return Math.floor(Math.random() * max);
}

function shuffleCharacters(value) {
  const characters = Array.from(value);
  for (let index = characters.length - 1; index > 0; index -= 1) {
    const nextIndex = secureRandomInt(index + 1);
    [characters[index], characters[nextIndex]] = [characters[nextIndex], characters[index]];
  }
  return characters.join("");
}

export function getPasswordCharacterPools(options = {}) {
  return Object.entries(PASSWORD_CHARACTER_GROUPS)
    .filter(([key]) => options[key])
    .map(([key, chars]) => ({ key, chars }));
}

export function getPasswordCharsetSize(options = {}) {
  return getPasswordCharacterPools(options).reduce((total, pool) => total + pool.chars.length, 0);
}

export function estimatePasswordEntropy(length, options = {}) {
  const safeLength = Math.max(0, Math.floor(Number(length) || 0));
  const charsetSize = getPasswordCharsetSize(options);
  if (!safeLength || !charsetSize) {
    return 0;
  }
  return safeLength * Math.log2(charsetSize);
}

export function generatePassword({
  length = 16,
  uppercase = true,
  lowercase = true,
  numbers = true,
  symbols = true,
}) {
  const pools = getPasswordCharacterPools({
    uppercase,
    lowercase,
    numbers,
    symbols,
  });

  if (!pools.length) {
    throw new Error("Select at least one character group.");
  }

  const safeLength = Math.floor(Number(length) || 0);
  if (safeLength < pools.length) {
    throw new Error(`Length must be at least ${pools.length}.`);
  }

  const mergedChars = pools.map((pool) => pool.chars).join("");
  const passwordCharacters = pools.map((pool) => pool.chars[secureRandomInt(pool.chars.length)]);

  while (passwordCharacters.length < safeLength) {
    passwordCharacters.push(mergedChars[secureRandomInt(mergedChars.length)]);
  }

  return shuffleCharacters(passwordCharacters.join(""));
}

export function randomIPv4() {
  return Array.from({ length: 4 }, () => Math.floor(Math.random() * 256)).join(".");
}

export function randomIPv6() {
  return Array.from({ length: 8 }, () =>
    Math.floor(Math.random() * 65536).toString(16).padStart(4, "0"),
  ).join(":");
}

export function randomMacAddress() {
  return Array.from({ length: 6 }, () =>
    Math.floor(Math.random() * 256).toString(16).padStart(2, "0"),
  ).join(":");
}

export function parseUrlDetails(input) {
  const url = new URL(input);
  const queryEntries = Array.from(url.searchParams.entries());
  return {
    href: url.href,
    protocol: url.protocol,
    host: url.host,
    hostname: url.hostname,
    port: url.port || "(default)",
    pathname: url.pathname,
    hash: url.hash || "(none)",
    query: queryEntries.length
      ? queryEntries.map(([key, value]) => `${key} = ${value}`).join("\n")
      : "(none)",
  };
}

function decodeQueryComponent(value) {
  const normalized = String(value).replace(/\+/g, " ");
  try {
    return {
      value: decodeURIComponent(normalized),
      error: "",
    };
  } catch {
    return {
      value: normalized,
      error: "Invalid percent-encoding",
    };
  }
}

function extractQueryString(input) {
  const source = String(input ?? "").trim();
  if (!source) {
    throw new Error("Enter a URL or GET query string.");
  }

  if (source.startsWith("?")) {
    return {
      sourceType: "query",
      query: source.slice(1).split("#")[0],
    };
  }

  const questionIndex = source.indexOf("?");
  const equalsIndex = source.indexOf("=");
  const looksLikeUrl =
    /^[a-z][a-z\d+.-]*:\/\//i.test(source) ||
    source.startsWith("//") ||
    source.startsWith("/") ||
    (questionIndex >= 0 && (equalsIndex < 0 || questionIndex < equalsIndex));

  if (looksLikeUrl) {
    try {
      const url = new URL(source, "https://utool.local");
      return {
        sourceType: "url",
        query: url.search.startsWith("?") ? url.search.slice(1) : url.search,
      };
    } catch {
      const hashIndex = source.indexOf("#", questionIndex + 1);
      return {
        sourceType: "url",
        query: source.slice(questionIndex + 1, hashIndex >= 0 ? hashIndex : undefined),
      };
    }
  }

  const withoutHash = source.split("#")[0];
  return {
    sourceType: "query",
    query: withoutHash.startsWith("?") ? withoutHash.slice(1) : withoutHash,
  };
}

function encodeQueryComponent(value) {
  return encodeURIComponent(value).replace(/%20/g, "+");
}

export function formatUrlQueryInput(input) {
  const { sourceType, query } = extractQueryString(input);
  const segments = query.split("&").filter((segment) => segment.length > 0);

  if (!segments.length) {
    throw new Error("No GET parameters were found.");
  }

  const params = segments.map((segment, index) => {
    const separator = segment.indexOf("=");
    const rawName = separator >= 0 ? segment.slice(0, separator) : segment;
    const rawValue = separator >= 0 ? segment.slice(separator + 1) : "";
    const decodedName = decodeQueryComponent(rawName);
    const decodedValue = decodeQueryComponent(rawValue);

    return {
      index: index + 1,
      name: decodedName.value,
      value: decodedValue.value,
      rawName,
      rawValue,
      hasValue: separator >= 0,
      decodedName: decodedName.value !== rawName ? decodedName.value : "",
      decodedValue: decodedValue.value !== rawValue ? decodedValue.value : "",
      decodeError: decodedName.error || decodedValue.error,
    };
  });

  const uniqueNames = new Set(params.map((item) => item.name));
  const duplicateCount = params.length - uniqueNames.size;
  const decodedCount = params.filter((item) => item.decodedName || item.decodedValue).length;
  const compact = params
    .map((item) => {
      const name = encodeQueryComponent(item.name);
      return item.hasValue ? `${name}=${encodeQueryComponent(item.value)}` : name;
    })
    .join("&");

  return {
    type: "url-query",
    sourceType,
    count: params.length,
    uniqueCount: uniqueNames.size,
    duplicateCount,
    decodedCount,
    errorCount: params.filter((item) => item.decodeError).length,
    params,
    pretty: JSON.stringify(
      {
        type: "url-query",
        sourceType,
        count: params.length,
        uniqueCount: uniqueNames.size,
        duplicateCount,
        params: params.map(({ decodeError, ...item }) => ({
          ...item,
          decodeError: decodeError || undefined,
        })),
      },
      null,
      2,
    ),
    compact,
  };
}

const SET_COOKIE_ATTRIBUTES = new Set([
  "expires",
  "max-age",
  "domain",
  "path",
  "secure",
  "httponly",
  "samesite",
  "partitioned",
  "priority",
]);

const SET_COOKIE_ATTRIBUTE_NAMES = {
  expires: "Expires",
  "max-age": "Max-Age",
  domain: "Domain",
  path: "Path",
  secure: "Secure",
  httponly: "HttpOnly",
  samesite: "SameSite",
  partitioned: "Partitioned",
  priority: "Priority",
};

const HEADER_NAME_OVERRIDES = {
  "accept-ch": "Accept-CH",
  "accept-encoding": "Accept-Encoding",
  "accept-language": "Accept-Language",
  "cache-control": "Cache-Control",
  "content-disposition": "Content-Disposition",
  "content-encoding": "Content-Encoding",
  "content-language": "Content-Language",
  "content-length": "Content-Length",
  "content-md5": "Content-MD5",
  "content-range": "Content-Range",
  "content-security-policy": "Content-Security-Policy",
  "content-type": "Content-Type",
  dnt: "DNT",
  etag: "ETag",
  "last-modified": "Last-Modified",
  "sec-ch-ua": "Sec-CH-UA",
  "sec-ch-ua-mobile": "Sec-CH-UA-Mobile",
  "sec-ch-ua-platform": "Sec-CH-UA-Platform",
  "sec-fetch-dest": "Sec-Fetch-Dest",
  "sec-fetch-mode": "Sec-Fetch-Mode",
  "sec-fetch-site": "Sec-Fetch-Site",
  "sec-fetch-user": "Sec-Fetch-User",
  te: "TE",
  "user-agent": "User-Agent",
  "www-authenticate": "WWW-Authenticate",
  "x-content-type-options": "X-Content-Type-Options",
  "x-forwarded-for": "X-Forwarded-For",
  "x-forwarded-host": "X-Forwarded-Host",
  "x-forwarded-proto": "X-Forwarded-Proto",
  "x-frame-options": "X-Frame-Options",
  "x-real-ip": "X-Real-IP",
  "x-request-id": "X-Request-ID",
  "x-trace-id": "X-Trace-ID",
  "x-xss-protection": "X-XSS-Protection",
};

function stripHeaderPrefix(input, headerName) {
  return String(input).replace(new RegExp(`^\\s*${headerName}\\s*:\\s*`, "i"), "");
}

function splitCookieSegments(input) {
  const segments = [];
  let current = "";
  let quote = "";

  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];

    if ((char === '"' || char === "'") && input[index - 1] !== "\\") {
      quote = quote === char ? "" : !quote ? char : quote;
      current += char;
      continue;
    }

    if (char === ";" && !quote) {
      if (current.trim()) {
        segments.push(current.trim());
      }
      current = "";
      continue;
    }

    current += char;
  }

  if (current.trim()) {
    segments.push(current.trim());
  }

  return segments;
}

function normalizeSetCookieAttributeName(name) {
  return SET_COOKIE_ATTRIBUTE_NAMES[name.toLowerCase()] || name;
}

function normalizeHeaderName(name) {
  const trimmed = String(name).trim();
  if (!trimmed) {
    return trimmed;
  }

  if (trimmed.startsWith(":")) {
    return trimmed.toLowerCase();
  }

  const lower = trimmed.toLowerCase();
  if (HEADER_NAME_OVERRIDES[lower]) {
    return HEADER_NAME_OVERRIDES[lower];
  }

  return lower
    .split("-")
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : part))
    .join("-");
}

function buildCookieEntry(name, value) {
  const entry = {
    name,
    value,
  };

  try {
    const decodedValue = decodeURIComponent(value);
    if (decodedValue !== value) {
      entry.decodedValue = decodedValue;
    }
  } catch {
    // Keep the raw value when it is not valid percent-encoded content.
  }

  return entry;
}

function parseCookiePair(segment) {
  const separator = segment.indexOf("=");
  const name = (separator >= 0 ? segment.slice(0, separator) : segment).trim();
  const value = separator >= 0 ? segment.slice(separator + 1).trim() : "";

  if (!name) {
    return null;
  }

  return buildCookieEntry(name, value);
}

function looksLikeSetCookieLine(line) {
  if (/^\s*set-cookie\s*:/i.test(line)) {
    return true;
  }

  const content = stripHeaderPrefix(line, "set-cookie");
  const segments = splitCookieSegments(content);
  if (segments.length < 2) {
    return false;
  }

  return segments
    .slice(1)
    .some((segment) => SET_COOKIE_ATTRIBUTES.has(segment.split("=")[0].trim().toLowerCase()));
}

function parseSetCookieLine(line) {
  const content = stripHeaderPrefix(line, "set-cookie");
  const segments = splitCookieSegments(content);
  const cookie = parseCookiePair(segments[0] || "");

  if (!cookie) {
    throw new Error("Invalid Set-Cookie header.");
  }

  const attributeList = segments.slice(1).reduce((result, segment) => {
    if (!segment) {
      return result;
    }

    const separator = segment.indexOf("=");
    const rawName = (separator >= 0 ? segment.slice(0, separator) : segment).trim();
    if (!rawName) {
      return result;
    }

    result.push({
      name: normalizeSetCookieAttributeName(rawName),
      value: separator >= 0 ? segment.slice(separator + 1).trim() : true,
    });
    return result;
  }, []);

  return {
    ...cookie,
    attributes: Object.fromEntries(attributeList.map((item) => [item.name, item.value])),
    attributeList,
  };
}

function looksLikeHttpStartLine(line) {
  const value = String(line).trim();
  return /^HTTP\/\d(?:\.\d)?\s+\d{3}\b/i.test(value) || /^[A-Z]+ \S+ HTTP\/\d(?:\.\d)?$/i.test(value);
}

function splitHeaderLine(line) {
  const source = String(line).trimEnd();
  const separator = source.startsWith(":") ? source.indexOf(":", 1) : source.indexOf(":");
  if (separator < 0) {
    return null;
  }

  const name = source.slice(0, separator).trim();
  if (!name) {
    return null;
  }

  return {
    name,
    value: source.slice(separator + 1).trim(),
  };
}

function buildHeaderEntry(name, value) {
  const entry = {
    name: normalizeHeaderName(name),
    value: String(value).trim(),
  };

  if (/%[0-9a-f]{2}/i.test(entry.value)) {
    try {
      const decodedValue = decodeURIComponent(entry.value);
      if (decodedValue !== entry.value) {
        entry.decodedValue = decodedValue;
      }
    } catch {
      // Keep the raw header value when it cannot be safely decoded.
    }
  }

  return entry;
}

export function formatCookieInput(input) {
  const lines = String(input)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (!lines.length) {
    throw new Error("Enter a Cookie or Set-Cookie header.");
  }

  const hasCookieHeader = lines.some((line) => /^\s*cookie\s*:/i.test(line));
  const hasSetCookieHeader = lines.some((line) => /^\s*set-cookie\s*:/i.test(line));

  if (hasCookieHeader && hasSetCookieHeader) {
    throw new Error("Format Cookie and Set-Cookie inputs separately.");
  }

  const mode = lines.some((line) => looksLikeSetCookieLine(line)) ? "set-cookie" : "cookie-header";

  if (mode === "set-cookie") {
    const cookies = lines.map(parseSetCookieLine);
    const attributeCount = cookies.reduce((sum, item) => sum + item.attributeList.length, 0);
    return {
      mode,
      count: cookies.length,
      lineCount: lines.length,
      attributeCount,
      decodedCount: cookies.filter((item) => item.decodedValue).length,
      cookies,
      pretty: JSON.stringify(
        {
          type: mode,
          count: cookies.length,
          cookies: cookies.map(({ attributeList, ...item }) => item),
        },
        null,
        2,
      ),
      compact: cookies
        .map((item) =>
          [
            `Set-Cookie: ${item.name}=${item.value}`,
            ...item.attributeList.map((attribute) =>
              attribute.value === true ? attribute.name : `${attribute.name}=${attribute.value}`,
            ),
          ].join("; "),
        )
        .join("\n"),
    };
  }

  const cookies = splitCookieSegments(lines.map((line) => stripHeaderPrefix(line, "cookie")).join("; "))
    .map(parseCookiePair)
    .filter(Boolean);

  if (!cookies.length) {
    throw new Error("No valid Cookie pairs were found.");
  }

  return {
    mode,
    count: cookies.length,
    lineCount: lines.length,
    attributeCount: 0,
    decodedCount: cookies.filter((item) => item.decodedValue).length,
    cookies,
    pretty: JSON.stringify(
      {
        type: mode,
        count: cookies.length,
        cookies,
      },
      null,
      2,
    ),
    compact: `Cookie: ${cookies.map((item) => `${item.name}=${item.value}`).join("; ")}`,
  };
}

export function formatHeaderInput(input) {
  const rawLines = String(input).split(/\r?\n/);
  let startLine = "";
  let startLineType = "none";
  let lineCount = 0;
  const parsedHeaders = [];
  let currentHeader = null;

  for (const rawLine of rawLines) {
    if (!rawLine.trim()) {
      continue;
    }

    lineCount += 1;

    if (!startLine && !parsedHeaders.length && looksLikeHttpStartLine(rawLine)) {
      startLine = rawLine.trim();
      startLineType = /^HTTP\//i.test(startLine) ? "response" : "request";
      continue;
    }

    if (/^[ \t]+/.test(rawLine) && currentHeader) {
      currentHeader.value = `${currentHeader.value} ${rawLine.trim()}`.trim();
      continue;
    }

    const header = splitHeaderLine(rawLine);
    if (!header) {
      throw new Error("Each header line must contain a ':' separator.");
    }

    currentHeader = {
      name: header.name,
      value: header.value,
    };
    parsedHeaders.push(currentHeader);
  }

  if (!parsedHeaders.length) {
    throw new Error("Enter one or more HTTP header lines.");
  }

  const headers = parsedHeaders.map((item) => buildHeaderEntry(item.name, item.value));
  const uniqueNames = new Set(headers.map((item) => item.name));
  const duplicateCount = headers.length - uniqueNames.size;
  const grouped = headers.reduce((result, item) => {
    const existing = result[item.name];
    if (existing === undefined) {
      result[item.name] = item.value;
      return result;
    }

    if (Array.isArray(existing)) {
      existing.push(item.value);
      return result;
    }

    result[item.name] = [existing, item.value];
    return result;
  }, {});

  return {
    type: "http-headers",
    count: headers.length,
    uniqueCount: uniqueNames.size,
    duplicateCount,
    decodedCount: headers.filter((item) => item.decodedValue).length,
    lineCount,
    startLine,
    startLineType,
    headers,
    grouped,
    pretty: JSON.stringify(
      {
        type: "http-headers",
        startLine: startLine || undefined,
        count: headers.length,
        uniqueCount: uniqueNames.size,
        headers,
        grouped,
      },
      null,
      2,
    ),
    compact: [startLine, ...headers.map((item) => `${item.name}: ${item.value}`)]
      .filter(Boolean)
      .join("\n"),
  };
}

export function gcd(a, b) {
  let x = Math.abs(Number(a));
  let y = Math.abs(Number(b));
  while (y) {
    [x, y] = [y, x % y];
  }
  return x;
}

export function lcm(a, b) {
  const x = Math.abs(Number(a));
  const y = Math.abs(Number(b));
  return x && y ? (x * y) / gcd(x, y) : 0;
}

export function grayFromBinary(binary) {
  const value = parseInt(binary, 2);
  if (Number.isNaN(value)) {
    throw new Error("Invalid binary input.");
  }
  return (value ^ (value >> 1)).toString(2);
}

export function binaryFromGray(gray) {
  let value = parseInt(gray, 2);
  if (Number.isNaN(value)) {
    throw new Error("Invalid Gray code.");
  }
  let mask = value >> 1;
  while (mask !== 0) {
    value ^= mask;
    mask >>= 1;
  }
  return value.toString(2);
}

export function calculateComplement(value, bits = 8) {
  const parsed = Number(value);
  const binary = (parsed >>> 0).toString(2).slice(-bits).padStart(bits, "0");
  const ones = binary
    .split("")
    .map((bit) => (bit === "0" ? "1" : "0"))
    .join("");
  const twos = (parseInt(ones, 2) + 1).toString(2).slice(-bits).padStart(bits, "0");
  return { binary, ones, twos };
}

export function scientificNotation(input) {
  const value = Number(input);
  if (Number.isNaN(value)) {
    throw new Error("Invalid number.");
  }
  return value.toExponential(6);
}

export function parseScientific(input) {
  const value = Number(input);
  if (Number.isNaN(value)) {
    throw new Error("Invalid scientific notation.");
  }
  return formatNumber(value);
}

export function evaluateExpression(expr) {
  if (!/^[0-9a-fA-FxobOB+\-*/%().\s<>&|^~]+$/.test(expr)) {
    throw new Error("Expression contains unsupported characters.");
  }
  return Function(`"use strict"; return (${expr});`)();
}

export function generatePrimes(limit) {
  const max = Number(limit);
  if (!Number.isInteger(max) || max < 2) {
    return [];
  }
  const sieve = Array(max + 1).fill(true);
  sieve[0] = false;
  sieve[1] = false;
  for (let i = 2; i * i <= max; i += 1) {
    if (sieve[i]) {
      for (let j = i * i; j <= max; j += i) {
        sieve[j] = false;
      }
    }
  }
  return sieve.flatMap((isPrime, value) => (isPrime ? [value] : []));
}

export function fibonacciSequence(count) {
  const total = Number(count);
  if (!Number.isInteger(total) || total <= 0) {
    return [];
  }
  const result = [];
  let a = 0;
  let b = 1;
  for (let i = 0; i < total; i += 1) {
    result.push(a);
    [a, b] = [b, a + b];
  }
  return result;
}

export function variance(numbers) {
  const list = numbers.map(Number).filter((value) => !Number.isNaN(value));
  if (!list.length) {
    throw new Error("Enter at least one number.");
  }
  const mean = list.reduce((sum, value) => sum + value, 0) / list.length;
  const value = list.reduce((sum, item) => sum + (item - mean) ** 2, 0) / list.length;
  return {
    mean,
    variance: value,
    stdDev: Math.sqrt(value),
  };
}

export function randomNumbers({ count, min, max, unique }) {
  const total = Number(count);
  const start = Number(min);
  const end = Number(max);
  if (!Number.isInteger(total) || total <= 0) {
    throw new Error("Count must be a positive integer.");
  }
  if (end < start) {
    throw new Error("Max must be greater than or equal to min.");
  }
  const result = [];
  const set = new Set();
  while (result.length < total) {
    const value = Math.floor(Math.random() * (end - start + 1)) + start;
    if (unique) {
      if (set.has(value)) {
        if (set.size >= end - start + 1) {
          break;
        }
        continue;
      }
      set.add(value);
    }
    result.push(value);
  }
  return result;
}

export function browserInfo() {
  return {
    userAgent: navigator.userAgent,
    language: navigator.language,
    platform: navigator.platform,
    online: navigator.onLine ? "Online" : "Offline",
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    screen: `${window.screen.width} × ${window.screen.height}`,
    viewport: `${window.innerWidth} × ${window.innerHeight}`,
  };
}
