export const XPATH_DOCUMENT_LIMIT = 200_000;
export const XPATH_EXPRESSION_LIMIT = 4_000;
export const XPATH_RESULT_LIMIT = 200;

const RESULT_TYPES = {
  NUMBER: 1,
  STRING: 2,
  BOOLEAN: 3,
  UNORDERED_ITERATOR: 4,
  ORDERED_ITERATOR: 5,
  UNORDERED_SNAPSHOT: 6,
  ORDERED_SNAPSHOT: 7,
  ANY_NODE: 8,
  FIRST_NODE: 9,
};

const NODE_TYPES = {
  ELEMENT: 1,
  ATTRIBUTE: 2,
  TEXT: 3,
  CDATA: 4,
  DOCUMENT: 9,
};

function xpathError(code, message) {
  return Object.assign(new Error(message), { code });
}

function limitNodeValue(value, maximum = 12_000) {
  const text = String(value ?? "");
  return text.length > maximum
    ? { value: `${text.slice(0, maximum)}\n…`, truncated: true }
    : { value: text, truncated: false };
}

export function describeXPathNode(node) {
  let kind = "node";
  let name = node.nodeName;
  let rawValue = node.nodeValue;

  if (node.nodeType === NODE_TYPES.ELEMENT) {
    kind = "element";
    name = node.nodeName;
    rawValue = node.outerHTML;
  } else if (node.nodeType === NODE_TYPES.ATTRIBUTE) {
    kind = "attribute";
    name = `@${node.name || node.nodeName}`;
    rawValue = node.value;
  } else if (node.nodeType === NODE_TYPES.TEXT || node.nodeType === NODE_TYPES.CDATA) {
    kind = "text";
    name = "text()";
  } else if (node.nodeType === 8) {
    kind = "comment";
    name = "comment()";
  } else if (node.nodeType === 7) {
    kind = "instruction";
    name = `processing-instruction("${node.target}")`;
    rawValue = node.data;
  } else if (node.nodeType === NODE_TYPES.DOCUMENT) {
    kind = "document";
    name = "/document";
    rawValue = node.documentElement?.outerHTML || "";
  }

  const limited = limitNodeValue(rawValue);
  return { kind, name, ...limited };
}

export function normalizeXPathResult(result, limit = XPATH_RESULT_LIMIT) {
  if (!result) throw xpathError("XPATH_INVALID_RESULT", "No XPath result was returned.");

  if (result.resultType === RESULT_TYPES.NUMBER) {
    return { kind: "scalar", valueType: "number", value: result.numberValue };
  }
  if (result.resultType === RESULT_TYPES.STRING) {
    return { kind: "scalar", valueType: "string", value: result.stringValue };
  }
  if (result.resultType === RESULT_TYPES.BOOLEAN) {
    return { kind: "scalar", valueType: "boolean", value: result.booleanValue };
  }

  const nodes = [];
  let truncated = false;
  if (
    result.resultType === RESULT_TYPES.UNORDERED_ITERATOR ||
    result.resultType === RESULT_TYPES.ORDERED_ITERATOR
  ) {
    while (nodes.length < limit) {
      const node = result.iterateNext();
      if (!node) break;
      nodes.push(describeXPathNode(node));
    }
    if (nodes.length === limit && result.iterateNext()) truncated = true;
  } else if (
    result.resultType === RESULT_TYPES.UNORDERED_SNAPSHOT ||
    result.resultType === RESULT_TYPES.ORDERED_SNAPSHOT
  ) {
    truncated = result.snapshotLength > limit;
    const length = Math.min(result.snapshotLength, limit);
    for (let index = 0; index < length; index += 1) {
      nodes.push(describeXPathNode(result.snapshotItem(index)));
    }
  } else if (result.resultType === RESULT_TYPES.ANY_NODE || result.resultType === RESULT_TYPES.FIRST_NODE) {
    const node = result.singleNodeValue;
    if (node) nodes.push(describeXPathNode(node));
  } else {
    throw xpathError("XPATH_INVALID_RESULT", "Unsupported XPath result type.");
  }

  return { kind: "nodes", nodes, truncated };
}

export function formatXPathResult(result) {
  if (!result) return "";
  if (result.kind === "scalar") return String(result.value);
  return result.nodes
    .map((node, index) => `[${index + 1}] ${node.name}\n${node.value}`)
    .join("\n\n");
}

export function parseXPathDocument(source, mode = "xml") {
  if (!source.trim()) throw xpathError("XPATH_EMPTY_INPUT", "Paste an HTML or XML document first.");
  if (source.length > XPATH_DOCUMENT_LIMIT) {
    throw xpathError("XPATH_DOCUMENT_TOO_LARGE", "The document is too large.");
  }
  if (mode === "xml" && /<!DOCTYPE|<!ENTITY/i.test(source)) {
    throw xpathError("XPATH_DTD_UNSUPPORTED", "DTD and entity declarations are not supported.");
  }

  const type = mode === "html" ? "text/html" : "application/xml";
  const document = new DOMParser().parseFromString(source, type);
  if (mode === "xml" && document.getElementsByTagName("parsererror").length) {
    throw xpathError("XPATH_XML_PARSE", "The XML document is not well-formed.");
  }
  if (!document.documentElement) {
    throw xpathError("XPATH_DOCUMENT_PARSE", "The document could not be parsed.");
  }
  return document;
}

export function evaluateXPath(document, expression, contextExpression = "") {
  if (!expression.trim()) throw xpathError("XPATH_EMPTY_EXPRESSION", "Enter an XPath expression first.");
  if (expression.length > XPATH_EXPRESSION_LIMIT || contextExpression.length > XPATH_EXPRESSION_LIMIT) {
    throw xpathError("XPATH_EXPRESSION_TOO_LARGE", "The XPath expression is too long.");
  }

  let contextNode = document;
  if (contextExpression.trim()) {
    try {
      const contextResult = document.evaluate(contextExpression, document, null, 9, null);
      contextNode = contextResult.singleNodeValue;
      if (!contextNode) {
        throw xpathError("XPATH_CONTEXT_NOT_FOUND", "The context expression did not match a node.");
      }
    } catch (error) {
      if (typeof error.code === "string") throw error;
      throw xpathError("XPATH_CONTEXT_INVALID", error.message);
    }
  }

  try {
    const result = document.evaluate(expression, contextNode, null, 0, null);
    return normalizeXPathResult(result);
  } catch (error) {
    if (typeof error.code === "string") throw error;
    throw xpathError("XPATH_EXPRESSION_INVALID", error.message);
  }
}
