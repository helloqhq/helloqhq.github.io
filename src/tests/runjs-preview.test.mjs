import test from "node:test";
import assert from "node:assert/strict";
import {
  buildRunJsPreview,
  isRunJsCodeWithinLimits,
  RUNJS_EDITOR_LIMIT,
  RUNJS_EXECUTION_TIMEOUT,
  RUNJS_TOTAL_LIMIT,
  serializeForInlineScript,
} from "../src/lib/runjs-preview.js";

test("RunJS builds an isolated preview with a restrictive resource policy", () => {
  const output = buildRunJsPreview({
    html: "<main>Preview</main>",
    css: "main { color: red; }",
    javascript: "console.log('ready');",
    runId: 7,
  });

  assert.match(output, /Content-Security-Policy/);
  assert.match(output, /default-src 'none'/);
  assert.match(output, /connect-src 'none'/);
  assert.match(output, /form-action 'none'/);
  assert.match(output, /frame-src 'none'/);
  assert.match(output, /worker-src 'none'/);
  assert.doesNotMatch(output, /allow-same-origin/);
  assert.match(output, /\)\(7\);/);
  assert.match(output, /<main>Preview<\/main>/);
  assert.match(output, /console\.log\('ready'\)/);
});

test("RunJS escapes HTML parser boundaries in CSS and JavaScript", () => {
  const output = buildRunJsPreview({
    html: "",
    css: 'a::after { content: "</style><script>alert(1)</script>"; }',
    javascript: 'const text = "</script><script>alert(2)</script>"; console.log(text);',
    runId: 2,
  });

  assert.doesNotMatch(output, /content: "<\/style>/);
  assert.equal(output.includes('const text = "</script>'), false);
  assert.match(output, /\\u003c\/style>/);
  assert.match(output, /\\u003c\/script>/);
  assert.equal(serializeForInlineScript("line\u2028separator"), '"line\\u2028separator"');
});

test("RunJS enforces per-editor and combined source limits", () => {
  assert.equal(
    isRunJsCodeWithinLimits({ html: "a".repeat(RUNJS_EDITOR_LIMIT), css: "", javascript: "" }),
    true,
  );
  assert.equal(
    isRunJsCodeWithinLimits({ html: "a".repeat(RUNJS_EDITOR_LIMIT + 1), css: "", javascript: "" }),
    false,
  );
  assert.equal(
    isRunJsCodeWithinLimits({
      html: "a".repeat(RUNJS_EDITOR_LIMIT),
      css: "b".repeat(RUNJS_EDITOR_LIMIT),
      javascript: "c".repeat(RUNJS_EDITOR_LIMIT),
    }),
    true,
  );
  assert.equal(
    isRunJsCodeWithinLimits({
      html: "a".repeat(RUNJS_EDITOR_LIMIT),
      css: "b".repeat(RUNJS_EDITOR_LIMIT),
      javascript: "c".repeat(RUNJS_EDITOR_LIMIT + 1),
    }),
    false,
  );
  assert.ok(RUNJS_TOTAL_LIMIT === RUNJS_EDITOR_LIMIT * 3);
  assert.equal(RUNJS_EXECUTION_TIMEOUT, 5_000);
});
