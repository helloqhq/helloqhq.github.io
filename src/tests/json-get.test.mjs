import test from "node:test";
import assert from "node:assert/strict";
import {
  JSON_GET_LIMITS,
  JsonGetError,
  getToJson,
  jsonGetMessage,
  jsonToGet,
} from "../src/lib/json-get.js";
import { ALL_TOOLS, TOOL_BY_ID, TOOL_BY_SLUG } from "../src/lib/catalog.js";
import { REPLICA_TOOL_SEO } from "../src/lib/replica-tool-seo.js";

function expectCode(fn, code) {
  assert.throws(fn, (error) => {
    assert.ok(error instanceof JsonGetError);
    assert.equal(error.code, code);
    return true;
  });
}

function parseResult(input, options) {
  return JSON.parse(getToJson(input, options).json);
}

test("jsonToGet flattens objects and arrays with standard URL encoding", () => {
  const result = jsonToGet(JSON.stringify({
    name: "U 途&工具",
    page: 1,
    active: true,
    empty: null,
    tags: ["json", "get"],
    filter: { status: "ok", limit: 10 },
  }));
  assert.equal(
    result.query,
    "name=U%20%E9%80%94%26%E5%B7%A5%E5%85%B7&page=1&active=true&empty=null&tags[0]=json&tags[1]=get&filter.status=ok&filter.limit=10",
  );
  assert.equal(result.paramCount, 8);
  assert.equal(result.skippedCount, 0);
});

test("jsonToGet raw mode preserves readable Unicode but escapes query delimiters", () => {
  const result = jsonToGet(JSON.stringify({
    name: "中文",
    q: "a&b=c+d?",
    "literal.key": 1,
  }), { encode: false });
  assert.equal(result.query, "name=中文&q=a%26b%3Dc%2Bd%3F&literal%2Ekey=1");
  expectCode(() => jsonToGet(JSON.stringify({ value: "\ud800" }), { encode: false }), "INVALID_UNICODE");
});

test("jsonToGet skips empty containers and reports them", () => {
  const result = jsonToGet(JSON.stringify({ a: {}, b: [], c: 1 }));
  assert.equal(result.query, "c=1");
  assert.equal(result.paramCount, 1);
  assert.equal(result.skippedCount, 2);
  assert.equal(jsonToGet("{}").query, "");
});

test("jsonToGet validates JSON roots, keys and complexity", () => {
  expectCode(() => jsonToGet(""), "EMPTY");
  expectCode(() => jsonToGet("{"), "INVALID_JSON");
  expectCode(() => jsonToGet("[]"), "ROOT_NOT_OBJECT");
  expectCode(() => jsonToGet("42"), "ROOT_NOT_OBJECT");
  expectCode(() => jsonToGet('{"":1}'), "EMPTY_KEY");
  expectCode(() => jsonToGet('{"__proto__":{"polluted":true}}'), "UNSAFE_KEY");
  expectCode(() => jsonToGet("x".repeat(JSON_GET_LIMITS.inputChars + 1)), "INPUT_TOO_LARGE");

  let deep = { value: 1 };
  for (let index = 0; index < JSON_GET_LIMITS.depth; index += 1) deep = { nested: deep };
  expectCode(() => jsonToGet(JSON.stringify(deep)), "DEPTH_LIMIT");

  const wide = Object.fromEntries(Array.from({ length: JSON_GET_LIMITS.params + 1 }, (_, index) => [String(index), 0]));
  expectCode(() => jsonToGet(JSON.stringify(wide)), "PARAM_LIMIT");
});

test("getToJson decodes values, accepts flags and preserves duplicates as arrays", () => {
  const result = getToJson("name=Tom+Li&symbol=%26%3D&dup=1&dup=2&flag");
  assert.deepEqual(JSON.parse(result.json), {
    name: "Tom Li",
    symbol: "&=",
    dup: ["1", "2"],
    flag: "",
  });
  assert.equal(result.paramCount, 5);
  assert.equal(result.duplicateCount, 1);
});

test("getToJson reconstructs dotted and bracketed nested structures", () => {
  const input = "filter.status=ok&filter.limit=10&tags[0]=json&tags[1]=get&items[0].id=1&items[0].name=A&items[1].id=2";
  assert.deepEqual(parseResult(input), {
    filter: { status: "ok", limit: "10" },
    tags: ["json", "get"],
    items: [{ id: "1", name: "A" }, { id: "2" }],
  });
});

test("getToJson supports bracket object keys and append arrays", () => {
  assert.deepEqual(parseResult("filter[status]=ok&tags[]=a&tags[]=b&matrix[0][0]=1&matrix[0][1]=2&matrix[1][0]=3"), {
    filter: { status: "ok" },
    tags: ["a", "b"],
    matrix: [["1", "2"], ["3"]],
  });
});

test("getToJson accepts question marks, paths, full URLs and fragments", () => {
  const expected = { q: "a b", page: "2" };
  assert.deepEqual(parseResult("?q=a+b&page=2#section"), expected);
  assert.deepEqual(parseResult("/api/items?q=a+b&page=2#section"), expected);
  assert.deepEqual(parseResult("https://example.com/api/items?q=a+b&page=2#section"), expected);
});

test("getToJson can preserve flat parameter names", () => {
  const result = getToJson("filter[status]=ok&filter.status=raw&dup=1&dup=2", { nested: false });
  assert.deepEqual(JSON.parse(result.json), {
    "filter[status]": "ok",
    "filter.status": "raw",
    dup: ["1", "2"],
  });
});

test("literal dots and brackets in JSON keys round trip without becoming paths", () => {
  const source = {
    "a.b": "literal",
    a: { b: "nested" },
    "x[0]": "literal bracket",
    "中文.键": "值",
  };
  const encoded = jsonToGet(JSON.stringify(source));
  assert.match(encoded.query, /a%2Eb=literal/);
  assert.match(encoded.query, /x%5B0%5D=literal%20bracket/);
  assert.deepEqual(parseResult(encoded.query), source);
});

test("nested arrays of objects round trip with scalar values normalized to strings", () => {
  const source = {
    name: "demo",
    active: true,
    count: 2,
    empty: null,
    groups: [{ id: 1, tags: ["a", "b"] }, { id: 2, tags: [] }],
  };
  const encoded = jsonToGet(JSON.stringify(source));
  assert.deepEqual(parseResult(encoded.query), {
    name: "demo",
    active: "true",
    count: "2",
    empty: "null",
    groups: [{ id: "1", tags: ["a", "b"] }, { id: "2" }],
  });
});

test("getToJson rejects malformed encoding and unsafe or conflicting paths", () => {
  expectCode(() => getToJson("q=%E0%A4%A"), "INVALID_ENCODING");
  expectCode(() => getToJson("__proto__.polluted=true"), "UNSAFE_KEY");
  expectCode(() => getToJson("a=1&a.b=2"), "PATH_CONFLICT");
  expectCode(() => getToJson("a.b=1&a[0]=2"), "PATH_CONFLICT");
  expectCode(() => getToJson("tags[1]=b"), "SPARSE_ARRAY");
  expectCode(() => getToJson("a[0]b=1"), "INVALID_PATH");
  expectCode(() => getToJson("[0]=a"), "ROOT_ARRAY_PATH");
});

test("getToJson validates empty input, URL shape, depth and parameter count", () => {
  expectCode(() => getToJson(""), "EMPTY");
  expectCode(() => getToJson("&&"), "EMPTY");
  expectCode(() => getToJson("https://"), "INVALID_URL");
  expectCode(() => getToJson("=value"), "EMPTY_KEY");

  const deepKey = Array.from({ length: JSON_GET_LIMITS.depth + 1 }, (_, index) => `k${index}`).join(".");
  expectCode(() => getToJson(`${deepKey}=1`), "DEPTH_LIMIT");

  const wide = Array.from({ length: JSON_GET_LIMITS.params + 1 }, (_, index) => `${index}=`).join("&");
  expectCode(() => getToJson(wide), "PARAM_LIMIT");
});

test("json-get provides bilingual diagnostics", () => {
  assert.match(jsonGetMessage("INVALID_JSON", "zh"), /JSON/);
  assert.match(jsonGetMessage("INVALID_JSON", "en"), /Invalid JSON/);
  assert.match(jsonGetMessage("PATH_CONFLICT", "zh"), /无损/);
  assert.match(jsonGetMessage("PATH_CONFLICT", "en"), /without data loss/);
});

test("json-get is registered with bilingual SEO and valid related tools", () => {
  const tool = TOOL_BY_ID["json-get"];
  assert.equal(tool.slug, "json-get-converter");
  assert.equal(tool.categoryId, "data-json");
  assert.equal(tool.rendererId, "json-get");
  assert.equal(TOOL_BY_SLUG["json-get-converter"], tool);
  assert.equal(ALL_TOOLS.filter((item) => item.id === "json-get").length, 1);

  const seo = REPLICA_TOOL_SEO["json-get"];
  for (const language of ["zh", "en"]) {
    assert.ok(seo[language].metaTitle);
    assert.ok(seo[language].metaDescription);
    assert.equal(seo[language].faqSchema, false);
    for (const relatedId of seo[language].relatedToolIds) {
      assert.ok(TOOL_BY_ID[relatedId], `Missing related tool: ${relatedId}`);
    }
  }
});
