import test from "node:test";
import assert from "node:assert/strict";
import {
  ASCII_ART_MAX_LENGTH,
  ASCII_ART_MAX_LINES,
  findUnsupportedCharacters,
  normalizeAsciiInput,
  parseFigFont,
  renderAsciiArt,
} from "../src/lib/ascii-art.js";
import { ASCII_ART_FONTS } from "../src/lib/ascii-art-fonts.js";

const standard = parseFigFont(ASCII_ART_FONTS.Standard);
const slant = parseFigFont(ASCII_ART_FONTS.Slant);
const small = parseFigFont(ASCII_ART_FONTS.Small);
const doom = parseFigFont(ASCII_ART_FONTS.Doom);

test("parseFigFont reads the header and required characters", () => {
  assert.equal(standard.hardBlank, "$");
  assert.equal(standard.height, 6);
  assert.equal(standard.baseline, 5);
  assert.equal(standard.chars.size >= 102, true);
  assert.equal(standard.chars.has(32), true);
  assert.equal(standard.chars.has(126), true);
  assert.equal(standard.chars.has(196), true);
  assert.match(standard.comment, /Standard by Glenn Chappell/);
});

test("parseFigFont rejects invalid headers", () => {
  assert.throws(() => parseFigFont("not-a-font\n"));
  assert.throws(() => parseFigFont("flf2a$ 0 5 16 15 0\n"));
});

test("renderAsciiArt matches the reference output for Standard", () => {
  assert.equal(
    renderAsciiArt("AB", standard),
    "     _    ____\n    / \\  | __ )\n   / _ \\ |  _ \\\n  / ___ \\| |_) |\n /_/   \\_\\____/\n",
  );
  assert.equal(
    renderAsciiArt("Hi", standard),
    "  _   _ _\n | | | (_)\n | |_| | |\n |  _  | |\n |_| |_|_|\n",
  );
});

test("renderAsciiArt matches the reference output for other fonts", () => {
  assert.equal(
    renderAsciiArt("AB", slant),
    "    ___    ____\n   /   |  / __ )\n  / /| | / __  |\n / ___ |/ /_/ /\n/_/  |_/_____/\n",
  );
  assert.equal(
    renderAsciiArt("Hi", small),
    "  _  _ _\n | || (_)\n | __ | |\n |_||_|_|\n",
  );
  assert.equal(
    renderAsciiArt("Hi", doom),
    " _   _ _\n| | | (_)\n| |_| |_\n|  _  | |\n| | | | |\n\\_| |_/_|\n\n",
  );
});

test("hardblanks are rendered as spaces", () => {
  assert.equal(renderAsciiArt("A", standard).includes("$"), false);
});

test("renderAsciiArt stacks multiple lines without vertical smushing", () => {
  const output = renderAsciiArt("A\nB", standard);
  assert.equal(output.split("\n").length, standard.height * 2);
});

test("renderAsciiArt returns blank rows for empty input", () => {
  assert.equal(renderAsciiArt("", standard), "\n".repeat(standard.height - 1));
});

test("findUnsupportedCharacters reports characters outside the font", () => {
  assert.deepEqual(findUnsupportedCharacters("A中B文", standard), ["中", "文"]);
  assert.deepEqual(findUnsupportedCharacters("Hello 123!", standard), []);
  assert.deepEqual(findUnsupportedCharacters("a\tb\nc", standard), []);
});

test("normalizeAsciiInput normalizes tabs and line breaks", () => {
  const result = normalizeAsciiInput("a\tb\r\nc");
  assert.equal(result.text, "a b\nc");
  assert.equal(result.truncated, false);
  assert.equal(result.lineCount, 2);
});

test("normalizeAsciiInput truncates long input", () => {
  const long = "a".repeat(ASCII_ART_MAX_LENGTH + 20);
  const result = normalizeAsciiInput(long);
  assert.equal(result.truncated, true);
  assert.equal(Array.from(result.text).length, ASCII_ART_MAX_LENGTH);

  const manyLines = Array.from({ length: ASCII_ART_MAX_LINES + 3 }, () => "a").join("\n");
  const lines = normalizeAsciiInput(manyLines);
  assert.equal(lines.truncated, true);
  assert.equal(lines.text.split("\n").length, ASCII_ART_MAX_LINES);
});
