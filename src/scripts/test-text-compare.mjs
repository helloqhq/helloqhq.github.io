import assert from "node:assert/strict";
import {
  compareTexts,
  comparisonForDisplay,
  copyRange,
  getVisibleRows,
} from "../src/lib/text-compare.js";

const split = (text) => (text === "" ? [] : text.split("\n"));
function conserved(left, right, result) {
  const texts = { left: split(left), right: split(right) };
  for (const [side, text] of [
    ["left", left],
    ["right", right],
  ]) {
    assert.deepEqual(
      result.rows.filter((r) => r[side] !== null).map((r) => r[side]),
      split(text).map((_, i) => i),
    );
  }
  for (const row of result.rows) {
    assert.ok(row.left !== null || row.right !== null);
    for (const [side, marks] of [
      ["left", row.leftMarks],
      ["right", row.rightMarks],
    ]) {
      const text = texts[side][row[side]] ?? "";
      for (const mark of marks)
        assert.ok(
          mark.from >= 0 && mark.to > mark.from && mark.to <= text.length,
        );
    }
  }
}

for (const algorithm of ["standard", "myers", "patience", "none"]) {
  for (const [left, right] of [
    ["", ""],
    ["", "\n"],
    ["a\nb\n", "a\nc\n"],
    ["A\nB\nA\nC", "B\nA\nC\nA"],
    ["😀中文\nx", "😁中文\ny"],
  ]) {
    const result = compareTexts(left, right, { algorithm });
    conserved(left, right, result);
    if (result.rows.length) {
      assert.equal(
        copyRange(left, right, result, 0, result.rows.length - 1, "left"),
        left,
      );
      assert.equal(
        copyRange(left, right, result, 0, result.rows.length - 1, "right"),
        right,
      );
    }
  }
}

// Deterministic fuzzing verifies no line is lost or duplicated through backtracking.
let seed = 1234567;
const random = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 2 ** 32;
};
for (let trial = 0; trial < 400; trial += 1) {
  const left = Array.from(
    { length: Math.floor(random() * 20) },
    () => `line ${Math.floor(random() * 8)}`,
  ).join("\n");
  const right = Array.from(
    { length: Math.floor(random() * 20) },
    () => `line ${Math.floor(random() * 8)}`,
  ).join("\n");
  for (const algorithm of ["standard", "myers", "patience"])
    conserved(left, right, compareTexts(left, right, { algorithm }));
}

// Myers must find a true shortest edit script for manageable inputs.
function lcs(left, right) {
  const a = split(left);
  const b = split(right);
  const table = Array.from(
    { length: a.length + 1 },
    () => new Uint16Array(b.length + 1),
  );
  for (let i = 1; i <= a.length; i += 1)
    for (let j = 1; j <= b.length; j += 1)
      table[i][j] =
        a[i - 1] === b[j - 1]
          ? table[i - 1][j - 1] + 1
          : Math.max(table[i - 1][j], table[i][j - 1]);
  return table[a.length][b.length];
}
for (let trial = 0; trial < 100; trial += 1) {
  const left = Array.from({ length: 12 }, () =>
    String(Math.floor(random() * 5)),
  ).join("\n");
  const right = Array.from({ length: 12 }, () =>
    String(Math.floor(random() * 5)),
  ).join("\n");
  const result = compareTexts(left, right, { algorithm: "myers" });
  assert.equal(result.counts.same, lcs(left, right));
}

assert.equal(
  compareTexts(" A  b ", "a b", {
    caseSensitive: false,
    embeddedWhitespace: false,
  }).rows[0].status,
  "minor",
);
assert.equal(
  compareTexts("a\r", "a", { trailingWhitespace: true }).counts.important,
  1,
);
assert.equal(
  compareTexts(
    "x",
    "x",
    { compareEndings: true },
    { leftEndings: ["\r\n"], rightEndings: ["\n"] },
  ).counts.important,
  1,
);
assert.equal(
  compareTexts("x", "x", {}, { leftEndings: ["\r\n"], rightEndings: ["\n"] })
    .counts.minor,
  1,
);
assert.equal(
  compareTexts("one; // note", "one; // changed", { ignoreComments: true })
    .counts.minor,
  1,
);
assert.equal(
  compareTexts("/* a\nold */ x", "/* b\nnew */ x", { ignoreComments: true })
    .counts.minor,
  2,
);
assert.equal(
  compareTexts('const x = "old";', 'const x = "new";', { ignoreStrings: true })
    .counts.minor,
  1,
);
assert.equal(
  compareTexts(
    'const url = "http://a"; // old',
    'const url = "http://b"; // new',
    { ignoreComments: true },
  ).counts.important,
  1,
);
assert.equal(
  compareTexts(
    "x # old",
    "x # new",
    { ignoreComments: true, commentStyle: "auto" },
    { leftFormat: "test.py", rightFormat: "test.py" },
  ).counts.minor,
  1,
);
assert.equal(
  compareTexts(
    "x -- old",
    "x -- new",
    { ignoreComments: true, commentStyle: "auto" },
    { leftFormat: "sql", rightFormat: "sql" },
  ).counts.minor,
  1,
);
assert.equal(
  compareTexts(
    "<p>same</p><!-- old -->",
    "<p>same</p><!-- new -->",
    { ignoreComments: true, commentStyle: "auto" },
    { leftFormat: "html", rightFormat: "html" },
  ).counts.minor,
  1,
);
assert.equal(
  compareTexts("build 123", "build 456", { unimportant: [{ pattern: "\\d+" }] })
    .counts.minor,
  1,
);
assert.equal(
  compareTexts("a 123", "a 456", {
    grammar: [{ name: "number", pattern: "\\d+", important: false }],
  }).counts.minor,
  1,
);
assert.equal(
  compareTexts("a 123", "a 456", {
    algorithm: "none",
    grammar: [
      { pattern: "\\d+", important: true },
      { pattern: ".*", important: false },
    ],
  }).counts.important,
  1,
);
assert.equal(
  compareTexts("a 123", "a 456", {
    algorithm: "none",
    grammar: [
      { pattern: ".*", important: false },
      { pattern: "\\d+", important: true },
    ],
  }).counts.minor,
  1,
);
assert.equal(
  compareTexts("abc123", "abc456", {
    algorithm: "none",
    grammar: [{ pattern: "\\d+", important: true }],
    unimportant: [{ pattern: ".*" }],
  }).counts.important,
  1,
);
assert.equal(
  compareTexts("x // ID123", "x // ID456", {
    algorithm: "none",
    ignoreComments: true,
    grammar: [{ pattern: "ID\\d+", important: true }],
  }).counts.important,
  1,
);
assert.equal(
  compareTexts('"ID123"', '"ID456"', {
    algorithm: "none",
    ignoreStrings: true,
    grammar: [{ pattern: "ID\\d+", important: true }],
  }).counts.important,
  1,
);
assert.equal(
  compareTexts("abc123", "abc456", {
    algorithm: "none",
    grammar: [
      { pattern: "^abc", important: true },
      { pattern: "bc\\d+", important: false },
    ],
  }).counts.minor,
  1,
);
assert.equal(
  compareTexts("colour", "color", {
    replacements: [{ left: "colour", right: "color" }],
  }).counts.minor,
  1,
);
assert.equal(
  compareTexts("abcLEFT", "abcRIGHT", { columns: [{ from: 1, to: 3 }] }).counts
    .minor,
  1,
);
assert.equal(
  compareTexts("\tx", "    x", {
    columns: [{ from: 1, to: 5 }],
    leadingWhitespace: true,
  }).counts.minor,
  1,
);
assert.equal(
  compareTexts("a", "b", { orphanImportant: false, neverAlign: true }).counts
    .important,
  2,
);
assert.equal(
  compareTexts("", " ", { orphanImportant: true }).counts.important,
  1,
);
assert.equal(compareTexts("", " ", { orphanImportant: false }).counts.minor, 1);
assert.equal(
  compareTexts("", "number123", {
    orphanImportant: true,
    unimportant: [{ pattern: ".*" }],
  }).counts.important,
  1,
);
assert.equal(
  compareTexts("", "number123", {
    orphanImportant: false,
    unimportant: [{ pattern: ".*" }],
  }).counts.minor,
  1,
);
assert.equal(
  compareTexts("a\nb", "c\nd", { algorithm: "none" }).sections.length,
  1,
);
assert.equal(
  compareTexts("a\nb", "c\nd", { algorithm: "none", independentLines: true })
    .sections.length,
  2,
);
assert.equal(
  compareTexts("target old", "other\ntarget new", {
    skewTolerance: 0,
  }).rows.filter((r) => r.left !== null && r.right !== null).length,
  0,
);
assert.equal(
  compareTexts("target old", "other\ntarget new", {
    skewTolerance: 1,
  }).rows.filter((r) => r.left !== null && r.right !== null).length,
  1,
);
assert.equal(
  compareTexts("target old", "target new", { neverAlign: true }).rows.length,
  2,
);
assert.equal(
  compareTexts("target old", "target new", { closeness: 1 }).rows.length,
  2,
);

const anchorResult = compareTexts(
  "a\nb\nc",
  "x\ny\nz",
  {},
  { anchors: [{ left: 1, right: 1 }] },
);
assert.ok(anchorResult.rows.some((r) => r.left === 1 && r.right === 1));
assert.throws(
  () => compareTexts("a", "b", {}, { anchors: [{ left: 2, right: 1 }] }),
  /Alignment/,
);
const isolated = compareTexts(
  "one\ntwo",
  "one\ntwo",
  {},
  { isolated: [{ side: "left", from: 0, to: 0 }] },
);
assert.ok(isolated.rows.some((r) => r.left === 0 && r.right === null));
conserved("one\ntwo", "one\ntwo", isolated);
const ignored = compareTexts(
  "a",
  "b",
  { algorithm: "none" },
  { ignored: [{ side: "left", from: 0, to: 0 }] },
);
assert.equal(ignored.counts.minor, 1);

const unicode = compareTexts("😀foo猫", "😁foo狗", { algorithm: "none" });
assert.deepEqual(unicode.rows[0].leftMarks, [
  { from: 0, to: 2 },
  { from: 5, to: 6 },
]);
const insertion = compareTexts("a\nnew\nb", "a\nb");
const insertionRow = insertion.rows.findIndex((r) => r.left === 1);
assert.equal(
  copyRange("a\nnew\nb", "a\nb", insertion, insertionRow, insertionRow, "left"),
  "a\nnew\nb",
);
assert.equal(
  copyRange(
    "a\nnew\nb",
    "a\nb",
    insertion,
    insertionRow,
    insertionRow,
    "right",
  ),
  "a\nb",
);
const visible = compareTexts("a\nb\nc\nd\ne", "a\nb\nX\nd\ne", {
  algorithm: "none",
});
assert.deepEqual(
  getVisibleRows(visible, { filter: "differences", context: 1 }).map(
    (r) => r.index,
  ),
  [1, 2, 3],
);
assert.equal(
  getVisibleRows(ignored, { filter: "same", ignoreMinor: true }).length,
  1,
);
const sorted = compareTexts(
  "a10\na2\na1",
  "a1\na2\na10",
  {},
  { sortLines: true },
);
assert.equal(sorted.counts.same, 3);
assert.deepEqual(
  sorted.rows.map((r) => r.left),
  [2, 1, 0],
);
const movedLeft = [...Array(1000).fill("a"), ...Array(1000).fill("b")].join(
  "\n",
);
const movedRight = [...Array(1000).fill("b"), ...Array(1000).fill("a")].join(
  "\n",
);
const bounded = compareTexts(movedLeft, movedRight, { algorithm: "myers" });
conserved(movedLeft, movedRight, bounded);
assert.ok(
  bounded.warnings.length,
  "Expensive ambiguous edit paths must report their bounded fallback.",
);

// Test the browser-worker request envelope without starting a browser.
const messages = [];
globalThis.self = { postMessage: (message) => messages.push(message) };
await import("../src/tools/text-compare.worker.js");
self.onmessage({ data: { id: 7, left: "a", right: "a" } });
assert.equal(messages[0].id, 7);
assert.equal(messages[0].result.counts.same, 1);
self.onmessage({
  data: {
    id: 8,
    left: "a",
    right: "b",
    rules: { unimportant: [{ pattern: "[" }] },
  },
});
assert.equal(messages[1].id, 8);
assert.equal(typeof messages[1].error, "string");
delete globalThis.self;

const benchmarks = [];
const large = Array.from(
  { length: 100000 },
  (_, i) =>
    `record ${i}: abcdefghijklmnopqrstuvwxyz 0123456789 abcdefghijklmnopqrstuvwxyz 0123456789`,
).join("\n");
for (const [name, left, right, rules] of [
  ["100k identical", large, large, {}],
  [
    "100k one edit",
    large,
    large.replace("record 50000:", "record CHANGED:"),
    {},
  ],
  [
    "100k disjoint",
    Array(100000).fill("AAAAAAAAAA").join("\n"),
    Array(100000).fill("ZZZZZZZZZZ").join("\n"),
    { algorithm: "myers" },
  ],
  [
    "100k standard disjoint ~10MiB",
    Array.from({ length: 100000 }, (_, i) => `${"A".repeat(95)}${i}`).join(
      "\n",
    ),
    Array.from({ length: 100000 }, (_, i) => `${"Z".repeat(95)}${i}`).join(
      "\n",
    ),
    {},
  ],
  [
    "100k repeated shifted",
    `${"repeat\n".repeat(99999)}last`,
    `first\n${"repeat\n".repeat(99999).slice(0, -1)}`,
    { algorithm: "patience" },
  ],
  [
    "very long changed line",
    `a${"x".repeat(100000)}b`,
    `a${"y".repeat(100000)}b`,
    { algorithm: "none" },
  ],
]) {
  const result = compareTexts(left, right, rules);
  conserved(left, right, result);
  benchmarks.push({
    name,
    milliseconds: Math.round(result.duration),
    rows: result.rows.length,
    warnings: result.warnings,
  });
}
console.table(benchmarks);
console.log("Text compare core: all assertions passed.");

// Ignoring minor differences changes command boundaries as well as colors.
{
  const left = "head\n  whitespace   \nvalue=old\nleft-only\nfoot\n";
  const right = "head\nwhitespace\nvalue=new\nfoot\n";
  const raw = compareTexts(left, right);
  const view = comparisonForDisplay(raw, {
    ignoreMinor: true,
    leftText: left,
    rightText: right,
  });
  assert.equal(view.sections.length, 1);
  assert.equal(view.sections[0].from, 2);
  const copied = copyRange(
    left,
    right,
    view,
    view.sections[0].from,
    view.sections[0].to,
    "left",
  );
  assert.equal(copied, "head\nwhitespace\nvalue=old\nleft-only\nfoot\n");
  assert.equal(getVisibleRows(view, { filter: "all" }).length, 5);
  assert.equal(view.counts.same, 2);
}
