import test from "node:test";
import assert from "node:assert/strict";
import { transformYaml } from "../src/lib/yaml-tools.js";
import { transformCss } from "../src/lib/css-format.js";
import { transformHtml } from "../src/lib/html-format.js";
import { sourceError, sourceResult } from "../src/lib/source-transform.js";

test("YAML Core keeps dates, leading-zero identifiers and non-boolean words as strings", async () => {
  const input =
    'date: 2026-10-18\nid: "00123"\nenabled: true\nword: yes\nempty: null\n__proto__: safe\n';
  const result = await transformYaml(input, { action: "json" });
  assert.deepEqual(
    JSON.parse(result.output),
    JSON.parse(
      '{"date":"2026-10-18","id":"00123","enabled":true,"word":"yes","empty":null,"__proto__":"safe"}',
    ),
  );
  assert.equal({}.safe, undefined);
  assert.equal(result.extension, "json");
});

test("YAML formatting retains comments, aliases and long numeric source text", async () => {
  const input =
    "# Keep comment\na: &defaults { count: 9007199254740993, enabled: true }\nb: *defaults\n";
  const result = await transformYaml(input, { indent: "4", action: "format" });
  assert.match(result.output, /# Keep comment/);
  assert.match(result.output, /9007199254740993/);
  assert.match(result.output, /&defaults/);
  assert.match(result.output, /\*defaults/);
  assert.equal(
    (await transformYaml(result.output, { action: "validate" })).valid,
    true,
  );
  await assert.rejects(
    transformYaml(input, { action: "json" }),
    /JSON_INTEGER/,
  );
});

test("YAML reports duplicate-key positions, malformed syntax, multiple documents and version/tag boundaries", async () => {
  await assert.rejects(
    transformYaml("a: 1\na: 2\n", { action: "validate" }),
    (error) => error.line === 2 && error.column === 1,
  );
  await assert.rejects(transformYaml("a: [1, 2\n", { action: "validate" }));
  await assert.rejects(
    transformYaml("a: 1\n---\nb: 2", { action: "validate" }),
    /YAML_DOCUMENTS/,
  );
  await assert.rejects(
    transformYaml("%YAML 1.1\n---\na: yes", { action: "validate" }),
    /YAML_VERSION/,
  );
  await assert.rejects(
    transformYaml("a: !custom text", { action: "validate" }),
    /YAML_TAG/,
  );
  await assert.rejects(
    transformYaml("a: !!timestamp 2020-01-01", { action: "validate" }),
    /YAML_TAG/,
  );
  await assert.rejects(
    transformYaml("a: !!set { b: null }", { action: "validate" }),
    /YAML_TAG/,
  );
});

test("YAML JSON conversion rejects lossy representations instead of silently coercing", async () => {
  for (const input of [
    "id: 9007199254740993",
    "id: -9007199254740993",
    "id: 9007199254740993.0",
  ]) {
    await assert.rejects(
      transformYaml(input, { action: "json" }),
      /JSON_INTEGER/,
    );
  }
  for (const input of ["a: .nan", "a: .inf", "a: -.inf", "a: -0", "a: -0.0"]) {
    await assert.rejects(
      transformYaml(input, { action: "json" }),
      /JSON_NUMBER/,
    );
  }
  await assert.rejects(transformYaml("1: one", { action: "json" }), /JSON_KEY/);
  await assert.rejects(
    transformYaml("? [a, b]\n: value", { action: "json" }),
    /JSON_KEY/,
  );
  assert.equal(
    JSON.parse(
      (await transformYaml('id: "9007199254740993"', { action: "json" }))
        .output,
    ).id,
    "9007199254740993",
  );
});

test("YAML resolves ordinary aliases and rejects cycles, undefined aliases and excessive expansion", async () => {
  const result = await transformYaml("a: &a { n: 42 }\nb: *a", {
    action: "json",
  });
  assert.deepEqual(JSON.parse(result.output), { a: { n: 42 }, b: { n: 42 } });
  await assert.rejects(
    transformYaml("a: &a [*a]", { action: "json" }),
    /JSON_CYCLE/,
  );
  await assert.rejects(
    transformYaml("a: *undefined", { action: "validate" }),
    /YAML_ALIAS/,
  );
  const bomb =
    "a: &a [1,2,3,4,5,6,7,8,9,10]\nb: &b [*a,*a,*a,*a,*a,*a,*a,*a,*a,*a]\nc: [*b,*b,*b,*b,*b,*b,*b,*b,*b,*b]";
  await assert.rejects(
    transformYaml(bomb, { action: "json" }),
    /YAML_ALIAS|JSON_DEPTH/,
  );
});

test("CSS minification keeps fallbacks, calc spacing, custom properties, strings and URLs", async () => {
  const input =
    '/*! License */\n/* ordinary */\n:root { --empty: ; --tokens:  red  blue ; }\na { display: -webkit-box; display: flex; width: calc(100% - 2px); content: "a  b /* literal */"; background: url("https://example.com/a//b.png"); color: red !important; }';
  const result = await transformCss(input, { action: "minify" });
  assert.match(result.output, /^\/\*! License \*\//);
  assert.doesNotMatch(result.output, /ordinary/);
  assert.match(result.output, /--empty: ;/);
  assert.match(result.output, /--tokens:  red  blue ;/);
  assert.match(result.output, /display:-webkit-box;display:flex;/);
  assert.match(result.output, /calc\(100% - 2px\)/);
  assert.match(result.output, /"a  b \/\* literal \*\/"/);
  assert.match(result.output, /https:\/\/example.com\/a\/\/b.png/);
  assert.match(result.output, /color:red !important/);
  assert.ok(result.outputBytes < result.inputBytes);
});

test("CSS handles nested rules, media queries, comment-separated tokens and syntax errors", async () => {
  const input =
    "@media (width < 600px) { .a { color: red; &:hover { color: blue; } } }\n.b { margin: 1px/**/2px; }";
  const minified = await transformCss(input, { action: "minify" });
  assert.match(minified.output, /@media \(width < 600px\)/);
  assert.match(minified.output, /&:hover/);
  assert.match(minified.output, /margin:1px\/\*\*\/2px/);
  const formatted = await transformCss(minified.output, {
    action: "format",
    indent: "tab",
  });
  assert.match(formatted.output, /\n\t/);
  await assert.rejects(
    transformCss("a {\n color red;\n}"),
    (error) => error.line === 2,
  );
  await assert.rejects(
    transformCss('a { color: "unterminated; }', { action: "minify" }),
  );
});

test("HTML formats documents and fragments without executing scripts or changing inline separation", async () => {
  const source =
    "<!doctype html><html><body><p><span>A</span> <span>B</span></p><script>globalThis.__sourceToolExecuted = true;</script></body></html>";
  const result = await transformHtml(source, { action: "format", indent: "4" });
  assert.match(result.output, /<span>A<\/span> <span>B<\/span>/);
  assert.match(result.output, /globalThis\.__sourceToolExecuted = true;/);
  assert.equal(globalThis.__sourceToolExecuted, undefined);
  assert.equal(result.extension, "html");
  assert.match(
    (
      await transformHtml("<section><h1>Title</h1><p>Text</p></section>", {
        indent: "tab",
      })
    ).output,
    /\n\t<h1>/,
  );
  await assert.rejects(transformHtml("<div><span></div>"));
});

test("source limits, UTF-8 byte accounting and localized diagnostics are explicit", async () => {
  for (const transform of [transformYaml, transformHtml, transformCss]) {
    await assert.rejects(transform("   "), /EMPTY_INPUT/);
    await assert.rejects(transform("a".repeat(200001)), /SOURCE_TOO_LARGE/);
  }
  assert.equal(sourceResult("中文", "A", "txt", "format").inputBytes, 6);
  assert.throws(
    () => sourceResult("a", "a".repeat(2000001), "txt", "format"),
    /OUTPUT_TOO_LARGE/,
  );
  assert.match(
    sourceError(
      Object.assign(new Error("syntax error"), { line: 3, column: 4 }),
      "zh",
    ),
    /第 3 行，第 4 列/,
  );
  assert.match(
    sourceError(new Error("JSON_INTEGER"), "en"),
    /safe JSON precision/,
  );
});
