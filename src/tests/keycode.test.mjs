import test from "node:test";
import assert from "node:assert/strict";
import {
  ALL_KEY_ROWS,
  KEY_REFERENCE_GROUPS,
  buildEventSnippet,
  buildKeyLabel,
  filterKeyRows,
  findReferenceMatches,
  getGroupName,
  normalizeKeyEvent,
} from "../src/lib/keycode.js";

function fakeEvent(overrides = {}) {
  return {
    key: "a",
    code: "KeyA",
    keyCode: 65,
    which: 65,
    shiftKey: false,
    ctrlKey: false,
    altKey: false,
    metaKey: false,
    repeat: false,
    location: 0,
    ...overrides,
  };
}

test("keycode reference table lists standard letters, digits, numpad and function keys", () => {
  const byId = Object.fromEntries(KEY_REFERENCE_GROUPS.map((group) => [group.id, group.rows]));
  assert.deepEqual(
    byId.letters.map((item) => [item.code, item.keyCode]),
    "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((letter, index) => [`Key${letter}`, 65 + index]),
  );
  assert.deepEqual(
    byId.digits.map((item) => [item.key, item.keyCode]),
    "0123456789".split("").map((digit, index) => [digit, 48 + index]),
  );
  assert.deepEqual(
    byId.numpad.map((item) => [item.code, item.keyCode]),
    "0123456789".split("").map((digit, index) => [`Numpad${digit}`, 96 + index]),
  );
  assert.deepEqual(
    byId.function.map((item) => [item.key, item.keyCode]),
    Array.from({ length: 12 }, (_, index) => [`F${index + 1}`, 112 + index]),
  );
  const control = Object.fromEntries(byId.control.map((item) => [item.code, item.keyCode]));
  assert.deepEqual(control, {
    Backspace: 8,
    Tab: 9,
    Enter: 13,
    Escape: 27,
    Space: 32,
    PageUp: 33,
    PageDown: 34,
    End: 35,
    Home: 36,
    ArrowLeft: 37,
    ArrowUp: 38,
    ArrowRight: 39,
    ArrowDown: 40,
    Insert: 45,
    Delete: 46,
  });
});

test("every reference row is complete and codes are unique", () => {
  assert.ok(ALL_KEY_ROWS.length > 100);
  const seen = new Set();
  for (const item of ALL_KEY_ROWS) {
    assert.ok(Number.isInteger(item.keyCode) && item.keyCode > 0, `${item.code} keyCode`);
    assert.ok(item.key.length > 0, `${item.code} key`);
    assert.ok(item.name.length > 0, `${item.code} name`);
    const identity = `${item.code}|${item.key}`;
    assert.ok(!seen.has(identity), `duplicate ${identity}`);
    seen.add(identity);
  }
  for (const group of KEY_REFERENCE_GROUPS) {
    assert.ok(group.zh && group.en, `group names for ${group.id}`);
    assert.equal(getGroupName(group), group.zh);
    assert.equal(getGroupName(group, "en"), group.en);
  }
});

test("normalizeKeyEvent derives printable character codes and ordered modifiers", () => {
  assert.equal(normalizeKeyEvent(fakeEvent()).charCode, 97);
  assert.equal(normalizeKeyEvent(fakeEvent({ key: "A", shiftKey: true })).charCode, 65);
  assert.equal(normalizeKeyEvent(fakeEvent({ key: "中" })).charCode, 20013);
  assert.equal(normalizeKeyEvent(fakeEvent({ key: "5", code: "Digit5", keyCode: 53, which: 53 })).charCode, 53);
  // 控制键、空格与退格字符不计入可打印字符编码。
  assert.equal(normalizeKeyEvent(fakeEvent({ key: "Enter", code: "Enter", keyCode: 13, which: 13 })).charCode, null);
  assert.equal(normalizeKeyEvent(fakeEvent({ key: " ", code: "Space", keyCode: 32, which: 32 })).charCode, null);
  assert.equal(normalizeKeyEvent(fakeEvent({ key: "\u007f", code: "", keyCode: 0, which: 0 })).charCode, null);

  const combo = normalizeKeyEvent(fakeEvent({ key: "K", ctrlKey: true, metaKey: true, shiftKey: true, altKey: true, repeat: true, location: 1 }));
  assert.deepEqual(combo.modifiers, ["Meta", "Ctrl", "Alt", "Shift"]);
  assert.equal(combo.repeat, true);
  assert.equal(combo.location, 1);
  assert.equal(combo.charCode, 75);

  const missing = normalizeKeyEvent({ key: "Unidentified" });
  assert.equal(missing.keyCode, null);
  assert.equal(missing.which, null);
  assert.equal(missing.code, "");
  assert.deepEqual(missing.modifiers, []);
});

test("findReferenceMatches resolves events by code, keyCode or printable key", () => {
  assert.deepEqual(
    findReferenceMatches(normalizeKeyEvent(fakeEvent({ key: "F5", code: "F5", keyCode: 116, which: 116 }))).map((item) => item.code),
    ["F5"],
  );
  assert.deepEqual(
    findReferenceMatches(normalizeKeyEvent(fakeEvent({ key: "2", code: "Digit2", keyCode: 50, which: 50 }))).map((item) => item.code),
    ["Digit2"],
  );
  assert.deepEqual(
    findReferenceMatches(normalizeKeyEvent(fakeEvent({ key: "2", code: "Numpad2", keyCode: 98, which: 98 }))).map((item) => item.code),
    ["Numpad2"],
  );
  // 只知道 keyCode 时，普通回车与小键盘回车都会列出。
  assert.deepEqual(
    findReferenceMatches(normalizeKeyEvent({ key: "Enter", keyCode: 13 })).map((item) => item.code).sort(),
    ["Enter", "NumpadEnter"],
  );
  assert.deepEqual(findReferenceMatches(normalizeKeyEvent({})), []);
  assert.deepEqual(
    findReferenceMatches(normalizeKeyEvent(fakeEvent({ key: "Q", code: "KeyQ", keyCode: 81, which: 81 }))).map((item) => item.name),
    ["Q"],
  );
});

test("buildKeyLabel and buildEventSnippet produce readable shortcuts and guarded conditions", () => {
  assert.equal(buildKeyLabel(normalizeKeyEvent(fakeEvent())), "a");
  assert.equal(buildKeyLabel(normalizeKeyEvent(fakeEvent({ key: " ", code: "Space", keyCode: 32, which: 32 }))), "Space");
  assert.equal(
    buildKeyLabel(normalizeKeyEvent(fakeEvent({ key: "s", ctrlKey: true, shiftKey: true }))),
    "Ctrl + Shift + s",
  );
  assert.equal(buildKeyLabel(normalizeKeyEvent({ keyCode: 42 })), "KeyCode 42");

  const snippet = buildEventSnippet(normalizeKeyEvent(fakeEvent({ key: "s", ctrlKey: true })));
  assert.match(snippet, /^if \(event\.code === "KeyA" && event\.key === "s" && !event\.shiftKey && event\.ctrlKey && !event\.altKey && !event\.metaKey\) \{$/m);
  assert.match(snippet, /if \(event\.keyCode === 65\) \{/);
  assert.match(snippet, /keyCode 已废弃/);

  const english = buildEventSnippet(normalizeKeyEvent(fakeEvent()), "en");
  assert.match(english, /keyCode is deprecated/);
  const noKeyCode = buildEventSnippet(normalizeKeyEvent({ key: "Unidentified" }), "en");
  assert.ok(!noKeyCode.includes("event.keyCode ==="));
  assert.match(noKeyCode, /event\.key === "Unidentified"/);
});

test("filterKeyRows searches by key, code, name or keyCode and drops empty groups", () => {
  assert.deepEqual(
    filterKeyRows({ query: "enter" }).flatMap((group) => group.rows.map((item) => item.code)),
    ["Enter", "NumpadEnter"],
  );
  assert.deepEqual(
    filterKeyRows({ query: "189" }).flatMap((group) => group.rows.map((item) => item.code)),
    ["Minus"],
  );
  assert.deepEqual(
    filterKeyRows({ query: "page" }).flatMap((group) => group.rows.map((item) => item.code)),
    ["PageUp", "PageDown"],
  );
  assert.equal(filterKeyRows({ query: "zzzz" }).length, 0);
  assert.deepEqual(
    filterKeyRows({ groupId: "function" }).map((group) => group.id),
    ["function"],
  );
  assert.equal(filterKeyRows().length, KEY_REFERENCE_GROUPS.length);
  assert.equal(filterKeyRows({ groupId: "letters", query: "KeyZ" })[0].rows.length, 1);
});
