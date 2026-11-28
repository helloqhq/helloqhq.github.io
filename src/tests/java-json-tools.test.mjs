import test from "node:test";
import assert from "node:assert/strict";
import { formatJava } from "../src/lib/java-format.js";
import { generateJsonSample, JSON_GENERATOR_LIMITS } from "../src/lib/json-generator.js";
import { ALL_TOOLS } from "../src/lib/catalog.js";

function seededRandom(seed = 123456789) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function measureDepth(value) {
  if (!value || typeof value !== "object") return 0;
  const children = Array.isArray(value) ? value : Object.values(value);
  return 1 + Math.max(0, ...children.map(measureDepth));
}

function countNodes(value) {
  if (!value || typeof value !== "object") return 1;
  const children = Array.isArray(value) ? value : Object.values(value);
  return 1 + children.reduce((total, child) => total + countNodes(child), 0);
}

test("formats Java with spaces, tabs and UTF-8 size reporting", async () => {
  const source = 'class A{String text="你好";int x=1;void f(){System.out.println(text+x);}}';
  const spaces = await formatJava(source, { indent: "2" });
  assert.match(spaces.output, /class A \{/);
  assert.match(spaces.output, /\n  String text = "你好";/);
  assert.match(spaces.output, /println\(text \+ x\)/);
  assert.equal(spaces.extension, "java");
  assert.equal(spaces.inputBytes, new TextEncoder().encode(source).length);
  assert.equal(spaces.outputBytes, new TextEncoder().encode(spaces.output).length);
  const tabs = await formatJava(source, { indent: "tab" });
  assert.match(tabs.output, /\n\tString text/);
});

test("rejects empty, oversized and syntactically invalid Java", async () => {
  await assert.rejects(() => formatJava(""), /EMPTY_INPUT/);
  await assert.rejects(() => formatJava("x".repeat(200001)), /SOURCE_TOO_LARGE/);
  await assert.rejects(() => formatJava("class A {"), /Failed to parse/);
});

test("generates deterministic valid JSON for object and array roots", () => {
  for (const root of ["object", "array"]) {
    const result = generateJsonSample({ root, depth: 4, branch: 4, style: "pretty" }, seededRandom(42));
    const value = JSON.parse(result.output);
    assert.equal(Array.isArray(value), root === "array");
    assert.equal(result.nodes, countNodes(value));
    assert.ok(result.nodes <= JSON_GENERATOR_LIMITS.maxNodes);
    assert.ok(result.output.includes("\n"));
    assert.equal(result.outputBytes, new TextEncoder().encode(result.output).length);
    const repeated = generateJsonSample({ root, depth: 4, branch: 4, style: "pretty" }, seededRandom(42));
    assert.equal(repeated.output, result.output);
  }
});

test("honors depth, branch and compact output limits", () => {
  const flat = generateJsonSample({ root: "object", depth: 1, branch: 10, style: "compact" }, seededRandom(7));
  const flatValue = JSON.parse(flat.output);
  assert.equal(measureDepth(flatValue), 1);
  assert.ok(Object.keys(flatValue).length >= 1 && Object.keys(flatValue).length <= 10);
  assert.ok(!flat.output.includes("\n"));
  const nested = generateJsonSample({ root: "array", depth: 8, branch: 10, style: "compact" }, seededRandom(8));
  const nestedValue = JSON.parse(nested.output);
  assert.ok(measureDepth(nestedValue) <= 8);
  assert.equal(nested.nodes, countNodes(nestedValue));
  assert.ok(nested.nodes <= JSON_GENERATOR_LIMITS.maxNodes);
});

test("validates generator options", () => {
  const random = seededRandom(1);
  for (const [options, code] of [
    [{ root: "string" }, "GENERATOR_ROOT"],
    [{ depth: 0 }, "GENERATOR_DEPTH"],
    [{ depth: 9 }, "GENERATOR_DEPTH"],
    [{ depth: 1.5 }, "GENERATOR_DEPTH"],
    [{ branch: 11 }, "GENERATOR_BRANCH"],
    [{ branch: "" }, "GENERATOR_BRANCH"],
    [{ style: "yaml" }, "GENERATOR_STYLE"],
  ]) {
    assert.throws(() => generateJsonSample(options, random), new RegExp(code));
  }
});

test("registers independent tools with bilingual SEO and valid related links", () => {
  const ids = new Set(ALL_TOOLS.map((tool) => tool.id));
  for (const id of ["java-formatter", "json-generator"]) {
    const matches = ALL_TOOLS.filter((tool) => tool.id === id);
    assert.equal(matches.length, 1);
    const tool = matches[0];
    assert.equal(tool.rendererId, id);
    for (const language of ["zh", "en"]) {
      assert.ok(tool.seo[language].metaTitle);
      assert.ok(tool.seo[language].metaDescription);
      assert.ok(tool.seo[language].intro.length >= 2);
      assert.equal(tool.seo[language].faqSchema, false);
      for (const related of tool.seo[language].relatedToolIds) assert.ok(ids.has(related), related);
    }
  }
});
