import test from "node:test";
import assert from "node:assert/strict";
import {
  JSON_MERGE_LIMITS,
  JsonMergeError,
  jsonMergeMessage,
  mergeJsonDocuments,
} from "../src/lib/json-merge.js";
import { ALL_TOOLS, TOOL_BY_ID, TOOL_BY_SLUG } from "../src/lib/catalog.js";
import { REPLICA_TOOL_SEO } from "../src/lib/replica-tool-seo.js";

function documents(...values) {
  return values.map((value) => ({ content: JSON.stringify(value) }));
}

function expectCode(fn, code, documentIndex) {
  assert.throws(fn, (error) => {
    assert.ok(error instanceof JsonMergeError);
    assert.equal(error.code, code);
    if (documentIndex !== undefined) assert.equal(error.documentIndex, documentIndex);
    return true;
  });
}

test("JSON merge deeply combines objects in document order", () => {
  const result = mergeJsonDocuments(documents(
    { user: { name: "Ada", active: true }, retained: 1 },
    { user: { active: false, role: "admin" }, added: null },
    { user: { name: "Grace" }, retained: 2 },
  ));
  assert.deepEqual(JSON.parse(result.json), {
    user: { name: "Grace", active: false, role: "admin" },
    retained: 2,
    added: null,
  });
  assert.equal(result.documentCount, 3);
  assert.equal(result.conflictCount, 3);
  assert.deepEqual(result.conflicts.map((conflict) => conflict.path), ["$.user.active", "$.user.name", "$.retained"]);
});

test("array overwrite replaces the whole array and records its source", () => {
  const result = mergeJsonDocuments(documents(
    { tags: ["a", "b"], matrix: [[1, 2]] },
    { tags: ["c"], matrix: [[3]] },
  ));
  assert.deepEqual(JSON.parse(result.json), { tags: ["c"], matrix: [[3]] });
  assert.deepEqual(result.conflicts, [
    {
      path: "$.tags",
      previousSource: 1,
      incomingSource: 2,
      previousValue: '["a","b"]',
      incomingValue: '["c"]',
      resolution: "overwrite",
    },
    {
      path: "$.matrix",
      previousSource: 1,
      incomingSource: 2,
      previousValue: "[[1,2]]",
      incomingValue: "[[3]]",
      resolution: "overwrite",
    },
  ]);
});

test("array concat preserves order, duplicates and nested array boundaries", () => {
  const result = mergeJsonDocuments(documents(
    { tags: ["a", "a"], matrix: [[1, 2]] },
    { tags: ["b", "a"], matrix: [[3]] },
    { tags: [], matrix: [] },
  ), { arrayMode: "concat" });
  assert.deepEqual(JSON.parse(result.json), {
    tags: ["a", "a", "b", "a"],
    matrix: [[1, 2], [3]],
  });
  assert.equal(result.conflictCount, 2);
  assert.equal(result.duplicateCount, 0);
});

test("array dedupe ignores object key order but preserves types and first occurrence", () => {
  const result = mergeJsonDocuments(documents(
    { items: [{ id: 1, name: "A" }, [1, 2], 1, "1", null, true] },
    { items: [{ name: "A", id: 1 }, [1, 2], 1, "1", null, true, { id: 2 }] },
  ), { arrayMode: "dedupe" });
  assert.deepEqual(JSON.parse(result.json), {
    items: [{ id: 1, name: "A" }, [1, 2], 1, "1", null, true, { id: 2 }],
  });
  assert.equal(result.duplicateCount, 6);
  assert.equal(result.conflictCount, 1);
  assert.equal(result.conflicts[0].resolution, "dedupe");
});

test("dedupe also removes structural duplicates inside a single document", () => {
  const result = mergeJsonDocuments(documents(
    { items: [{ a: 1, b: 2 }, { b: 2, a: 1 }, [{ x: 1 }, { x: 1 }]] },
    { other: true },
  ), { arrayMode: "dedupe" });
  assert.deepEqual(JSON.parse(result.json), {
    items: [{ a: 1, b: 2 }, [{ x: 1 }]],
    other: true,
  });
  assert.equal(result.duplicateCount, 2);
});

test("type changes replace values while identical values do not create conflicts", () => {
  const result = mergeJsonDocuments(documents(
    { same: 1, changed: { nested: true }, empty: {} },
    { same: 1, changed: [1], empty: { added: 2 } },
  ));
  assert.deepEqual(JSON.parse(result.json), {
    same: 1,
    changed: [1],
    empty: { added: 2 },
  });
  assert.equal(result.conflictCount, 1);
  assert.equal(result.conflicts[0].path, "$.changed");
});

test("literal punctuation and Unicode keys have unambiguous conflict paths", () => {
  const result = mergeJsonDocuments(documents(
    { "a.b": 1, "中文": { "x[0]": "old" }, normal_key: 1 },
    { "a.b": 2, "中文": { "x[0]": "new" }, normal_key: 2 },
  ));
  assert.deepEqual(result.conflicts.map((conflict) => conflict.path), [
    '$["a.b"]',
    '$["中文"]["x[0]"]',
    "$.normal_key",
  ]);
});

test("merged output uses null-prototype objects without mutating source documents", () => {
  const input = documents(
    { nested: { left: 1 }, list: [{ id: 1 }] },
    { nested: { right: 2 }, list: [{ id: 2 }] },
  );
  const snapshot = structuredClone(input);
  const result = mergeJsonDocuments(input, { arrayMode: "concat" });
  assert.deepEqual(input, snapshot);
  assert.equal(Object.getPrototypeOf(result.value), null);
  assert.equal(Object.getPrototypeOf(result.value.nested), null);
  assert.equal(Object.getPrototypeOf(result.value.list[0]), null);
  assert.equal({}.polluted, undefined);
});

test("formatting can be disabled without changing the merged value", () => {
  const input = documents({ a: { b: 1 } }, { a: { c: 2 } });
  const pretty = mergeJsonDocuments(input);
  const compact = mergeJsonDocuments(input, { pretty: false });
  assert.match(pretty.json, /\n  "a"/);
  assert.equal(compact.json.includes("\n"), false);
  assert.deepEqual(compact.value, pretty.value);
});

test("document count, empty documents, malformed JSON and roots are validated", () => {
  expectCode(() => mergeJsonDocuments([]), "DOCUMENT_COUNT");
  expectCode(() => mergeJsonDocuments(documents({})), "DOCUMENT_COUNT");
  expectCode(() => mergeJsonDocuments(Array.from({ length: 21 }, () => ({ content: "{}" }))), "DOCUMENT_COUNT");
  expectCode(() => mergeJsonDocuments([{ content: " " }, { content: "{}" }]), "EMPTY_DOCUMENT", 1);
  expectCode(() => mergeJsonDocuments([{ content: "{}" }, { content: "{" }]), "INVALID_JSON", 2);
  expectCode(() => mergeJsonDocuments(documents({}, [])), "ROOT_NOT_OBJECT", 2);
  expectCode(() => mergeJsonDocuments(documents({}, null)), "ROOT_NOT_OBJECT", 2);
  expectCode(() => mergeJsonDocuments(documents({}, {}), { arrayMode: "unknown" }), "INVALID_ARRAY_MODE");
});

test("unsafe keys are rejected recursively before merge output is produced", () => {
  for (const key of ["__proto__", "prototype", "constructor"]) {
    const source = JSON.parse(`{"nested":[{"${key}":{"polluted":true}}]}`);
    expectCode(() => mergeJsonDocuments(documents({}, source)), "UNSAFE_KEY", 2);
    assert.equal({}.polluted, undefined);
  }
});

test("per-document character and node limits are enforced", () => {
  expectCode(() => mergeJsonDocuments([
    { content: `{"value":"${"x".repeat(JSON_MERGE_LIMITS.inputChars)}"}` },
    { content: "{}" },
  ]), "INPUT_TOO_LARGE", 1);

  const wide = Object.fromEntries(Array.from({ length: JSON_MERGE_LIMITS.nodesPerDocument }, (_, index) => [String(index), 0]));
  expectCode(() => mergeJsonDocuments(documents({}, wide)), "NODE_LIMIT", 2);
});

test("total input characters and nodes are limited across all documents", () => {
  const largeText = `{"value":"${"x".repeat(199_980)}"}`;
  expectCode(() => mergeJsonDocuments(Array.from({ length: 11 }, () => ({ content: largeText }))), "TOTAL_INPUT_TOO_LARGE");

  const chunk = Object.fromEntries(Array.from({ length: 16_500 }, (_, index) => [`k${index}`, 0]));
  expectCode(() => mergeJsonDocuments(Array.from({ length: 7 }, () => ({ content: JSON.stringify(chunk) }))), "TOTAL_NODE_LIMIT");
});

test("depth and non-finite parsed numbers are rejected with document context", () => {
  let deep = { value: 1 };
  for (let index = 0; index < JSON_MERGE_LIMITS.depth; index += 1) deep = { nested: deep };
  expectCode(() => mergeJsonDocuments(documents({}, deep)), "DEPTH_LIMIT", 2);
  expectCode(() => mergeJsonDocuments([{ content: "{}" }, { content: '{"value":1e400}' }]), "INVALID_NUMBER", 2);
});

test("conflict previews are bounded while the total remains accurate", () => {
  const left = Object.fromEntries(Array.from({ length: 501 }, (_, index) => [`key${index}`, index]));
  const right = Object.fromEntries(Array.from({ length: 501 }, (_, index) => [`key${index}`, index + 1]));
  const result = mergeJsonDocuments(documents(left, right));
  assert.equal(result.conflictCount, 501);
  assert.equal(result.conflicts.length, JSON_MERGE_LIMITS.conflictPreview);
  assert.equal(result.conflictsTruncated, true);
});

test("conflict previews truncate large values without retaining the full text", () => {
  const result = mergeJsonDocuments(documents({ value: "a".repeat(500) }, { value: "b".repeat(500) }));
  assert.equal(result.conflicts[0].previousValue.length, 240);
  assert.equal(result.conflicts[0].incomingValue.endsWith("…"), true);
});

test("JSON merge diagnostics are bilingual", () => {
  assert.match(jsonMergeMessage("INVALID_JSON", "zh", { documentIndex: 2 }), /^第 2 个文档/);
  assert.match(jsonMergeMessage("INVALID_JSON", "en", { documentIndex: 2 }), /^Document 2: Invalid JSON/);
  assert.match(jsonMergeMessage("UNSAFE_KEY", "zh", { key: "__proto__" }), /__proto__/);
  assert.match(jsonMergeMessage("PATH_CONFLICT", "en"), /Invalid JSON/);
});

test("json-merge is registered with bilingual SEO and valid related tools", () => {
  const tool = TOOL_BY_ID["json-merge"];
  assert.equal(tool.slug, "json-merge");
  assert.equal(tool.categoryId, "data-json");
  assert.equal(tool.rendererId, "json-merge");
  assert.equal(TOOL_BY_SLUG["json-merge"], tool);
  assert.equal(ALL_TOOLS.filter((item) => item.id === "json-merge").length, 1);

  const seo = REPLICA_TOOL_SEO["json-merge"];
  for (const language of ["zh", "en"]) {
    assert.ok(seo[language].metaTitle);
    assert.ok(seo[language].metaDescription);
    assert.equal(seo[language].faqSchema, false);
    for (const relatedId of seo[language].relatedToolIds) {
      assert.ok(TOOL_BY_ID[relatedId], `Missing related tool: ${relatedId}`);
    }
  }
});
