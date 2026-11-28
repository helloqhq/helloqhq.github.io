export const XML_JSON_LIMITS = Object.freeze({
  maxLength: 200_000,
  maxDepth: 40,
  maxNodes: 20_000,
});

const XML_NAME_PATTERN = /^[\p{L}_][\p{L}\p{N}\p{M}_.-]*(?::[\p{L}_][\p{L}\p{N}\p{M}_.-]*)?$/u;
const INVALID_XML_CHAR_PATTERN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uD800-\uDFFF\uFFFE\uFFFF]/u;

class XmlJsonError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
    this.name = "XmlJsonError";
  }
}

function fail(code) {
  throw new XmlJsonError(code);
}

function prepareInput(input) {
  const source = typeof input === "string" ? input : String(input ?? "");

  if (!source.trim()) {
    fail("EMPTY_INPUT");
  }
  if (source.length > XML_JSON_LIMITS.maxLength) {
    fail("INPUT_TOO_LARGE");
  }
  return source;
}

function enterNode(state, depth) {
  if (depth > XML_JSON_LIMITS.maxDepth) {
    fail("JSON_TOO_DEEP");
  }

  state.nodes += 1;
  if (state.nodes > XML_JSON_LIMITS.maxNodes) {
    fail("TOO_MANY_NODES");
  }
}

function assertXmlName(name) {
  if (!XML_NAME_PATTERN.test(name)) {
    fail("INVALID_XML_NAME");
  }
  return name;
}

function assertNamespace(name, namespaces) {
  const separator = name.indexOf(":");
  if (separator === -1) return;
  const prefix = name.slice(0, separator);
  if (prefix !== "xml" && !namespaces.has(prefix)) {
    fail("XML_NAMESPACE");
  }
}

function assertXmlText(value) {
  if (INVALID_XML_CHAR_PATTERN.test(value)) {
    fail("INVALID_XML_CHAR");
  }
  return value;
}

function escapeXmlText(value, escapeQuotes = false) {
  const escaped = assertXmlText(String(value))
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

  return escapeQuotes ? escaped.replaceAll('"', "&quot;") : escaped;
}

function escapeXmlAttribute(value) {
  return escapeXmlText(value, true);
}

function scalarText(value, code) {
  if (value === null || value === undefined) {
    return "";
  }
  if (typeof value === "object") {
    fail(code);
  }
  return String(value);
}

function renderJsonElement(name, value, depth, state, options, namespaces) {
  assertXmlName(name);
  if (value === null || typeof value !== "object" || (Array.isArray(value) && !value.length)) {
    assertNamespace(name, namespaces);
  }
  enterNode(state, depth);

  const indent = "  ".repeat(depth);

  if (Array.isArray(value)) {
    if (!value.length) {
      return `${indent}<${name} />`;
    }
    return value
      .map((item) => renderJsonElement(name, item, depth, state, options, namespaces))
      .join("\n");
  }

  if (value === null || value === undefined) {
    return `${indent}<${name} />`;
  }

  if (typeof value !== "object") {
    const text = escapeXmlText(value, options.escapeQuotes);
    return text ? `${indent}<${name}>${text}</${name}>` : `${indent}<${name} />`;
  }

  const attributes = [];
  const textParts = [];
  const children = [];
  const entries = Object.entries(value);
  const childNamespaces = new Set(namespaces);

  for (const [key, child] of entries) {
    if (!key.startsWith("-")) continue;
    const attributeName = assertXmlName(key.slice(1));
    if (attributeName === "xmlns") {
      childNamespaces.add("");
    } else if (attributeName.startsWith("xmlns:")) {
      const prefix = assertXmlName(attributeName.slice(6));
      if (prefix === "xmlns" || (prefix === "xml" && child !== "http://www.w3.org/XML/1998/namespace")) {
        fail("XML_NAMESPACE");
      }
      childNamespaces.add(prefix);
    }
  }

  assertNamespace(name, childNamespaces);

  for (const [key, child] of entries) {
    if (key.startsWith("-")) {
      const attributeName = assertXmlName(key.slice(1));
      if (attributeName !== "xmlns" && !attributeName.startsWith("xmlns:")) {
        assertNamespace(attributeName, childNamespaces);
      }
      enterNode(state, depth + 1);
      attributes.push(`${attributeName}="${escapeXmlAttribute(scalarText(child, "XML_ATTRIBUTE_VALUE"))}"`);
      continue;
    }

    if (key === "#text") {
      const parts = Array.isArray(child) ? child : [child];
      textParts.push(
        ...parts.map((part) => escapeXmlText(scalarText(part, "XML_TEXT_VALUE"), options.escapeQuotes)),
      );
      continue;
    }

    if (key.startsWith("#")) {
      fail("INVALID_JSON_KEY");
    }
    children.push([key, child]);
  }

  const attributeText = attributes.length ? ` ${attributes.join(" ")}` : "";
  const text = textParts.join("");
  const childXml = children
    .map(([key, child]) => renderJsonElement(key, child, depth + 1, state, options, childNamespaces))
    .join("\n");

  if (!text && !childXml) {
    return `${indent}<${name}${attributeText} />`;
  }
  if (!childXml) {
    return `${indent}<${name}${attributeText}>${text}</${name}>`;
  }
  if (!text) {
    return `${indent}<${name}${attributeText}>\n${childXml}\n${indent}</${name}>`;
  }

  return `${indent}<${name}${attributeText}>${text}\n${childXml}\n${indent}</${name}>`;
}

export function jsonToXml(input, { escapeQuotes = false } = {}) {
  const source = prepareInput(input);
  let value;

  try {
    value = JSON.parse(source);
  } catch {
    fail("INVALID_JSON");
  }

  if (!value || typeof value !== "object" || Array.isArray(value)) {
    fail("JSON_ROOT");
  }

  const entries = Object.entries(value);
  if (entries.length !== 1 || (Array.isArray(entries[0][1]) && entries[0][1].length > 1)) {
    fail("XML_ROOT");
  }

  const state = { nodes: 0 };
  enterNode(state, 0);
  const [name, child] = entries[0];
  const body = renderJsonElement(name, child, 0, state, { escapeQuotes }, new Set(["xml"]));

  return `<?xml version="1.0" encoding="UTF-8"?>\n${body}`;
}

export function xmlElementToJsonValue(element, state = { nodes: 0 }, depth = 0) {
  enterNode(state, depth);

  const result = Object.create(null);
  const childValues = Object.create(null);
  const childCounts = new Map();
  const textParts = [];

  for (const attribute of Array.from(element.attributes || [])) {
    enterNode(state, depth + 1);
    result[`-${attribute.name}`] = String(attribute.value ?? "");
  }

  for (const node of Array.from(element.childNodes || [])) {
    if (node.nodeType === 1) {
      const child = xmlElementToJsonValue(node, state, depth + 1);
      const count = childCounts.get(node.nodeName) || 0;

      if (count === 0) {
        childValues[node.nodeName] = child;
      } else if (count === 1) {
        childValues[node.nodeName] = [childValues[node.nodeName], child];
      } else {
        childValues[node.nodeName].push(child);
      }
      childCounts.set(node.nodeName, count + 1);
      continue;
    }

    if (node.nodeType === 3 || node.nodeType === 4) {
      enterNode(state, depth + 1);
      const text = String(node.nodeValue ?? "").trim();
      if (text) {
        textParts.push(text);
      }
    }
  }

  if (!childCounts.size && !Object.keys(result).length) {
    if (!textParts.length) {
      return "";
    }
    return textParts.length === 1 ? textParts[0] : textParts;
  }

  if (textParts.length) {
    result["#text"] = textParts.length === 1 ? textParts[0] : textParts;
  }

  Object.assign(result, childValues);
  return result;
}

export function xmlToJson(input) {
  const source = assertXmlText(prepareInput(input));

  if (/<!DOCTYPE|<!ENTITY/i.test(source)) {
    fail("XML_UNSUPPORTED");
  }
  if (typeof DOMParser === "undefined") {
    fail("XML_PARSER_UNAVAILABLE");
  }

  const document = new DOMParser().parseFromString(source, "application/xml");
  if (document.querySelector("parsererror") || document.documentElement?.nodeName === "parsererror") {
    fail("INVALID_XML");
  }

  const root = document.documentElement;
  if (!root) {
    fail("INVALID_XML");
  }

  const result = Object.create(null);
  result[root.nodeName] = xmlElementToJsonValue(root);
  return JSON.stringify(result, null, 2);
}
