import assert from "node:assert/strict";
import { compareTexts } from "../src/lib/text-compare.js";
import { createTextDocument } from "../src/lib/text-compare-files.js";
import {
  comparisonStatus,
  comparisonError,
  comparisonWarning,
} from "../src/lib/text-compare-messages.js";

function status(a, b, options = {}) {
  const left = createTextDocument(a);
  const right = createTextDocument(b);
  return comparisonStatus({
    left,
    right,
    result: compareTexts(a, b),
    valid: true,
    language: "zh",
    ...options,
  });
}
assert.equal(status("", ""), "等待输入");
assert.equal(status("中文😀\n", "中文😀\n"), "两侧文本完全一致");
assert.equal(status("a", "a", { valid: false }), "等待对比");
assert.equal(status("a", "b", { busy: true }), "正在对比…");
assert.equal(status("a", "b", { cancelled: true }), "对比已取消");
assert.match(status("", "a"), /发现 1 个差异块/);
assert.equal(status("x", "x", { language: "en" }), "Both texts are identical");
const minor = compareTexts("hello", "HELLO", { caseSensitive: false });
assert.ok(minor.counts.minor > 0);
assert.equal(
  status("hello", "HELLO", { result: minor, ignoreMinor: true }),
  "按当前规则无差异 · 已忽略次要差异",
);
assert.match(status("hello", "HELLO", { result: minor }), /差异块/);
assert.equal(
  status("same\n", "same\n", { right: { text: "same\n", endings: ["\r\n"] } }),
  "按当前规则无差异",
);
assert.equal(
  status("a", "b", {
    result: { counts: { important: 0, minor: 0 }, sections: [] },
  }),
  "按当前规则无差异",
);
assert.match(
  comparisonError(Error("Invalid utf-8 input. Choose another encoding.")),
  /UTF-8.*实际使用的编码/,
);
assert.match(
  comparisonError(
    Error("Some characters cannot be represented in gbk. Choose Unicode."),
  ),
  /GBK.*UTF-8/,
);
assert.match(comparisonError(Error("Invalid session JSON")), /比较记录格式/);
assert.match(
  comparisonError(
    Error("Invalid regular expression: /[/: Unterminated character class"),
  ),
  /正则表达式无效/,
);
assert.match(
  comparisonError(
    { name: "NotAllowedError", message: "Denied" },
    "zh",
    "clipboard",
  ),
  /手动粘贴/,
);
assert.match(
  comparisonError(
    { name: "NotAllowedError", message: "Denied" },
    "en",
    "clipboard",
  ),
  /Paste into the editor/,
);
assert.match(comparisonError(Error("network"), "zh", "worker"), /重新对比/);
assert.match(
  comparisonError(Error("unexpected detail 123")),
  /详细信息：unexpected detail 123/,
);
assert.equal(
  comparisonError(Error("本机存储空间不足。")),
  "本机存储空间不足。",
);
assert.match(
  comparisonError(Error("Binary files are not supported by Text Compare.")),
  /不能作为文本读取/,
);
assert.match(
  comparisonWarning(
    "The exact edit-path budget was exceeded; remaining regions use unique-line anchors.",
  ),
  /简化对齐/,
);
console.log("Text comparison status and actionable error messages passed.");
