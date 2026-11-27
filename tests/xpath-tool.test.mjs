import test from "node:test";
import assert from "node:assert/strict";
import {
  describeXPathNode,
  evaluateXPath,
  formatXPathResult,
  normalizeXPathResult,
  parseXPathDocument,
  XPATH_DOCUMENT_LIMIT,
  XPATH_EXPRESSION_LIMIT,
  XPATH_RESULT_LIMIT,
} from "../src/lib/xpath-tool.js";

const element = {
  nodeType: 1,
  nodeName: "book",
  outerHTML: '<book id="bk101"><title>Guide</title></book>',
};
const text = { nodeType: 3, nodeName: "#text", nodeValue: "Guide" };
const attribute = { nodeType: 2, nodeName: "id", name: "id", value: "bk101" };

test("XPath describes element, attribute and text nodes without evaluating HTML", () => {
  assert.deepEqual(describeXPathNode(element), {
    kind: "element",
    name: "book",
    value: '<book id="bk101"><title>Guide</title></book>',
    truncated: false,
  });
  assert.deepEqual(describeXPathNode(attribute), {
    kind: "attribute",
    name: "@id",
    value: "bk101",
    truncated: false,
  });
  assert.deepEqual(describeXPathNode(text), {
    kind: "text",
    name: "text()",
    value: "Guide",
    truncated: false,
  });
});

test("XPath normalizes number, string and boolean scalar results", () => {
  assert.deepEqual(normalizeXPathResult({ resultType: 1, numberValue: 3 }), {
    kind: "scalar",
    valueType: "number",
    value: 3,
  });
  assert.deepEqual(normalizeXPathResult({ resultType: 2, stringValue: "Guide" }), {
    kind: "scalar",
    valueType: "string",
    value: "Guide",
  });
  assert.deepEqual(normalizeXPathResult({ resultType: 3, booleanValue: false }), {
    kind: "scalar",
    valueType: "boolean",
    value: false,
  });
});

test("XPath iterates node sets in document order and reports result limits", () => {
  const nodes = [element, text, attribute];
  let index = 0;
  const result = normalizeXPathResult({
    resultType: 5,
    iterateNext: () => nodes[index++] || null,
  });
  assert.equal(result.kind, "nodes");
  assert.equal(result.nodes.length, 3);
  assert.equal(result.truncated, false);
  assert.match(formatXPathResult(result), /\[1\] book/);
  assert.match(formatXPathResult(result), /\[2\] text\(\)/);
  assert.match(formatXPathResult(result), /@id/);

  index = 0;
  const limited = normalizeXPathResult(
    {
      resultType: 4,
      iterateNext: () => {
        const node = index < 4 ? element : null;
        index += 1;
        return node;
      },
    },
    3,
  );
  assert.equal(limited.nodes.length, 3);
  assert.equal(limited.truncated, true);
});

test("XPath handles snapshots, single nodes and oversized node text", () => {
  const snapshot = normalizeXPathResult({
    resultType: 6,
    snapshotLength: 4,
    snapshotItem: (index) => [element, text, attribute, element][index],
  }, 2);
  assert.equal(snapshot.nodes.length, 2);
  assert.equal(snapshot.truncated, true);

  assert.equal(
    normalizeXPathResult({ resultType: 9, singleNodeValue: element }).nodes.length,
    1,
  );
  assert.equal(
    normalizeXPathResult({ resultType: 9, singleNodeValue: null }).nodes.length,
    0,
  );

  const large = describeXPathNode({ ...text, nodeValue: "x".repeat(20_000) });
  assert.equal(large.truncated, true);
  assert.ok(large.value.length < 20_000);
});

test("XPath validates document boundaries before invoking a browser parser", () => {
  assert.throws(() => parseXPathDocument("   ", "xml"), { code: "XPATH_EMPTY_INPUT" });
  assert.throws(
    () => parseXPathDocument("a".repeat(XPATH_DOCUMENT_LIMIT + 1), "xml"),
    { code: "XPATH_DOCUMENT_TOO_LARGE" },
  );
  assert.throws(
    () => parseXPathDocument('<!DOCTYPE root [<!ENTITY x "boom">]><root>&x;</root>', "xml"),
    { code: "XPATH_DTD_UNSUPPORTED" },
  );
});

test("XPath resolves an optional context before evaluating the main expression", () => {
  const calls = [];
  const contextNode = { nodeName: "catalog" };
  const document = {
    evaluate(expression, context, resolver, resultType) {
      calls.push({ expression, context, resolver, resultType });
      if (expression === "//catalog") return { singleNodeValue: contextNode };
      return { resultType: 1, numberValue: 3 };
    },
  };

  assert.deepEqual(evaluateXPath(document, "count(book)", "//catalog"), {
    kind: "scalar",
    valueType: "number",
    value: 3,
  });
  assert.equal(calls[0].context, document);
  assert.equal(calls[0].resultType, 9);
  assert.equal(calls[1].context, contextNode);
  assert.equal(calls[1].resultType, 0);

  assert.throws(() => evaluateXPath(document, ""), { code: "XPATH_EMPTY_EXPRESSION" });
  assert.throws(
    () => evaluateXPath(document, "a".repeat(XPATH_EXPRESSION_LIMIT + 1)),
    { code: "XPATH_EXPRESSION_TOO_LARGE" },
  );
});

test("XPath reports missing contexts and invalid expressions explicitly", () => {
  assert.throws(
    () =>
      evaluateXPath(
        { evaluate: () => ({ singleNodeValue: null }) },
        "book",
        "//missing",
      ),
    { code: "XPATH_CONTEXT_NOT_FOUND" },
  );
  assert.throws(
    () =>
      evaluateXPath(
        { evaluate: () => { throw new Error("not a legal expression"); } },
        "//*[",
      ),
    { code: "XPATH_EXPRESSION_INVALID" },
  );
});
