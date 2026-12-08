import test from "node:test";
import assert from "node:assert/strict";
import {
  SPECIAL_SYMBOLS,
  SYMBOL_CATEGORIES,
  filterSymbols,
  formatCodePoint,
  getSymbolCategory,
  groupSymbols,
  joinSymbolText,
  normalizeSymbolQuery,
  symbolSearchText,
} from "../src/lib/special-symbols.js";

const MIN_PER_CATEGORY = 12;
const MAX_PER_CATEGORY = 40;

test("every category is named in both languages and holds 12 to 40 symbols", () => {
  const ids = SYMBOL_CATEGORIES.map((category) => category.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(SYMBOL_CATEGORIES.length >= 9, `expected at least 9 categories, got ${SYMBOL_CATEGORIES.length}`);
  for (const category of SYMBOL_CATEGORIES) {
    assert.ok(category.zh && category.en && category.zhNote && category.enNote, `category ${category.id} text`);
    const items = SPECIAL_SYMBOLS.filter((entry) => entry.categoryId === category.id);
    assert.ok(
      items.length >= MIN_PER_CATEGORY && items.length <= MAX_PER_CATEGORY,
      `category ${category.id} holds ${items.length} symbols`,
    );
  }
});

test("every symbol is a unique, assigned single code point", () => {
  const chars = SPECIAL_SYMBOLS.map((entry) => entry.char);
  const codePoints = SPECIAL_SYMBOLS.map((entry) => entry.codePoint);
  assert.equal(new Set(chars).size, chars.length);
  assert.equal(new Set(codePoints).size, codePoints.length);
  for (const entry of SPECIAL_SYMBOLS) {
    assert.equal(Array.from(entry.char).length, 1, `${entry.code} is a single code point`);
    assert.equal(entry.char, String.fromCodePoint(entry.codePoint), `${entry.code} matches its code point`);
    assert.ok(/^\p{Assigned}$/u.test(entry.char), `${entry.code} is an assigned code point`);
    assert.ok(!/\s/.test(entry.char), `${entry.code} is not whitespace`);
    assert.ok(!/[\p{Cc}\p{Cs}\p{Co}]/u.test(entry.char), `${entry.code} is not a control or surrogate`);
    assert.ok(entry.zh && entry.en, `${entry.code} has names`);
    assert.equal(entry.code, formatCodePoint(entry.codePoint));
  }
});

test("spot check well known symbols", () => {
  const byCode = Object.fromEntries(SPECIAL_SYMBOLS.map((entry) => [entry.code, entry]));
  assert.equal(byCode["U+2192"].char, "→");
  assert.equal(byCode["U+2192"].categoryId, "arrows");
  assert.equal(byCode["U+2665"].char, "♥");
  assert.equal(byCode["U+2665"].categoryId, "hearts");
  assert.equal(byCode["U+20AC"].char, "€");
  assert.equal(byCode["U+2460"].char, "①");
  assert.equal(byCode["U+2460"].en, "circled digit 1");
  assert.equal(byCode["U+2648"].char, "♈");
  assert.equal(byCode["U+2500"].char, "─");
  assert.equal(byCode["U+2588"].char, "█");
  assert.equal(byCode["U+20BF"].char, "₿");
  assert.equal(byCode["U+2160"].char, "Ⅰ");
});

test("normalizeSymbolQuery lowercases and collapses whitespace", () => {
  assert.equal(normalizeSymbolQuery("  Heart   Suits "), "heart suits");
  assert.equal(normalizeSymbolQuery(null), "");
  assert.equal(normalizeSymbolQuery(undefined), "");
});

test("symbolSearchText covers the symbol, code point, names and category", () => {
  const entry = SPECIAL_SYMBOLS.find((item) => item.code === "U+2192");
  const text = symbolSearchText(entry);
  assert.ok(text.includes("→"));
  assert.ok(text.includes("u+2192"));
  assert.ok(text.includes("右箭头"));
  assert.ok(text.includes("rightwards arrow"));
  assert.ok(text.includes("arrows"));
  assert.equal(text, text.toLowerCase());
});

test("filterSymbols searches by symbol, name, category and code point", () => {
  assert.deepEqual(filterSymbols({ query: "→" }).map((entry) => entry.code), ["U+2192"]);
  assert.deepEqual(filterSymbols({ query: "u+2192" }).map((entry) => entry.code), ["U+2192"]);
  assert.deepEqual(filterSymbols({ query: "U+2192" }).map((entry) => entry.code), ["U+2192"]);
  // 名称按“包含”匹配，因此“左右箭头”“粗右箭头”也会命中。
  assert.deepEqual(filterSymbols({ query: "右箭头" }).map((entry) => entry.code), [
    "U+2192",
    "U+2194",
    "U+27A1",
  ]);
  // 分类名同样可以被搜索到。
  const arrows = filterSymbols({ query: "箭头" });
  assert.ok(arrows.length >= MIN_PER_CATEGORY);
  assert.ok(arrows.every((entry) => entry.categoryId === "arrows"));
  assert.ok(filterSymbols({ query: "zodiac" }).every((entry) => entry.categoryId === "zodiac"));
  // 多个关键词按“同时包含”匹配。
  assert.deepEqual(filterSymbols({ query: "arrow 2192" }).map((entry) => entry.code), ["U+2192"]);
  assert.equal(filterSymbols({ query: "arrow 9999" }).length, 0);
  assert.equal(filterSymbols({ query: "zzzz" }).length, 0);
  assert.equal(filterSymbols().length, SPECIAL_SYMBOLS.length);
});

test("filterSymbols filters by category", () => {
  const zodiac = filterSymbols({ categoryId: "zodiac" });
  assert.equal(zodiac.length, SPECIAL_SYMBOLS.filter((entry) => entry.categoryId === "zodiac").length);
  assert.ok(zodiac.every((entry) => entry.categoryId === "zodiac"));
  assert.deepEqual(filterSymbols({ categoryId: "arrows", query: "u+2190" }).map((entry) => entry.code), ["U+2190"]);
  assert.equal(filterSymbols({ categoryId: "arrows", query: "u+2665" }).length, 0);
  assert.equal(filterSymbols({ categoryId: "nope" }).length, 0);
});

test("groupSymbols keeps the declared category order and drops empty categories", () => {
  const sections = groupSymbols(SPECIAL_SYMBOLS);
  assert.deepEqual(
    sections.map((section) => section.category.id),
    SYMBOL_CATEGORIES.map((category) => category.id),
  );
  assert.equal(
    sections.reduce((sum, section) => sum + section.items.length, 0),
    SPECIAL_SYMBOLS.length,
  );
  assert.deepEqual(groupSymbols([]), []);
  assert.deepEqual(
    groupSymbols(filterSymbols({ query: "u+2192" })).map((section) => section.category.id),
    ["arrows"],
  );
  assert.deepEqual(groupSymbols(filterSymbols({ query: "zzzz" })), []);
});

test("getSymbolCategory resolves declared categories only", () => {
  assert.equal(getSymbolCategory("zodiac").zh, "星座");
  assert.equal(getSymbolCategory("zodiac").en, "Zodiac");
  assert.equal(getSymbolCategory("nope"), null);
});

test("joinSymbolText concatenates chars for copying", () => {
  const arrows = filterSymbols({ categoryId: "arrows" }).slice(0, 3);
  assert.equal(joinSymbolText(arrows), "← ↑ →");
  assert.equal(joinSymbolText(arrows, ""), "←↑→");
  assert.equal(joinSymbolText(arrows, "\n"), "←\n↑\n→");
  assert.equal(joinSymbolText(["a", "b"], "-"), "a-b");
  assert.equal(joinSymbolText([]), "");
});

test("formatCodePoint formats U+ notation", () => {
  assert.equal(formatCodePoint(0x2192), "U+2192");
  assert.equal(formatCodePoint(0x00d7), "U+00D7");
  assert.equal(formatCodePoint(0x1f600), "U+1F600");
});
