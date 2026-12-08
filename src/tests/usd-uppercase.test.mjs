import test from "node:test";
import assert from "node:assert/strict";
import {
  convertUsdUppercase,
  normalizeUsdInput,
  usdMessage,
} from "../src/lib/usd-uppercase.js";

function capital(input, options) {
  const result = convertUsdUppercase(input, options);
  assert.equal(result.ok, true, `expected ok for ${input}: ${result.error}`);
  return result.output;
}

test("USD uppercase covers standard check examples", () => {
  assert.equal(capital("0"), "Zero and 00/100 Dollars");
  assert.equal(capital("0.00"), "Zero and 00/100 Dollars");
  assert.equal(capital("1"), "One and 00/100 Dollars");
  assert.equal(capital("10"), "Ten and 00/100 Dollars");
  assert.equal(capital("21"), "Twenty-One and 00/100 Dollars");
  assert.equal(capital("100"), "One Hundred and 00/100 Dollars");
  assert.equal(capital("123"), "One Hundred Twenty-Three and 00/100 Dollars");
  assert.equal(capital("101"), "One Hundred One and 00/100 Dollars");
  assert.equal(capital("115"), "One Hundred Fifteen and 00/100 Dollars");
  assert.equal(capital("1007.14"), "One Thousand Seven and 14/100 Dollars");
  assert.equal(capital("1234.56"), "One Thousand Two Hundred Thirty-Four and 56/100 Dollars");
  assert.equal(capital("0.5"), "Zero and 50/100 Dollars");
  assert.equal(capital(".05"), "Zero and 05/100 Dollars");
  assert.equal(capital("107000.53"), "One Hundred Seven Thousand and 53/100 Dollars");
  assert.equal(capital("1000000"), "One Million and 00/100 Dollars");
  assert.equal(capital("1000001.01"), "One Million One and 01/100 Dollars");
  assert.equal(capital("100100000"), "One Hundred Million One Hundred Thousand and 00/100 Dollars");
  assert.equal(
    capital("1234567890.99"),
    "One Billion Two Hundred Thirty-Four Million Five Hundred Sixty-Seven Thousand Eight Hundred Ninety and 99/100 Dollars",
  );
  assert.equal(
    capital("999,999,999,999.99"),
    "Nine Hundred Ninety-Nine Billion Nine Hundred Ninety-Nine Million Nine Hundred Ninety-Nine Thousand Nine Hundred Ninety-Nine and 99/100 Dollars",
  );
});

test("USD uppercase keeps and out of the integer part", () => {
  for (const amount of ["1234.56", "1007.14", "0", "107000.53", "999,999,999,999.99"]) {
    const result = convertUsdUppercase(amount);
    assert.equal(result.ok, true, amount);
    const [integerPart, rest] = result.output.split(" and ");
    assert.ok(rest, `expected a single and in ${result.output}`);
    assert.ok(!/ and /.test(integerPart), amount);
    assert.match(rest, /^\d{2}\/100(?: (?:US )?Dollars)?(?: Only)?$/, result.output);
  }
});

test("USD uppercase supports Only and currency word options", () => {
  assert.equal(capital("1234.56", { only: true }), "One Thousand Two Hundred Thirty-Four and 56/100 Dollars Only");
  assert.equal(capital("1234.56", { currency: "US Dollars" }), "One Thousand Two Hundred Thirty-Four and 56/100 US Dollars");
  assert.equal(capital("1234.56", { currency: "" }), "One Thousand Two Hundred Thirty-Four and 56/100");
  assert.equal(
    capital("1234.56", { only: true, currency: "US Dollars" }),
    "One Thousand Two Hundred Thirty-Four and 56/100 US Dollars Only",
  );
  assert.equal(capital("1234.56", { only: true, currency: "" }), "One Thousand Two Hundred Thirty-Four and 56/100 Only");
  assert.equal(capital("1234.56", { currency: "Euro" }), "One Thousand Two Hundred Thirty-Four and 56/100 Dollars");
  assert.equal(capital("1234.56", null), "One Thousand Two Hundred Thirty-Four and 56/100 Dollars");
});

test("USD uppercase normalizes currency symbols, separators, and full-width digits", () => {
  assert.equal(normalizeUsdInput("$1,234.50"), "1234.50");
  assert.equal(normalizeUsdInput("US$ 1,234.50"), "1234.50");
  assert.equal(normalizeUsdInput("USD 1,234.50"), "1234.50");
  assert.equal(normalizeUsdInput("１２３４．５６"), "1234.56");
  assert.equal(normalizeUsdInput("  $ 1 234.5 "), "1234.5");
  assert.equal(capital("$ 1,234.5"), "One Thousand Two Hundred Thirty-Four and 50/100 Dollars");
  assert.equal(capital("１，２３４．５６"), "One Thousand Two Hundred Thirty-Four and 56/100 Dollars");
  assert.equal(capital("00012"), "Twelve and 00/100 Dollars");
  assert.equal(capital(1234.56), "One Thousand Two Hundred Thirty-Four and 56/100 Dollars");
});

test("USD uppercase exposes structured fields", () => {
  const result = convertUsdUppercase("1,234.5");
  assert.equal(result.ok, true);
  assert.equal(result.normalized, "1234.5");
  assert.equal(result.integer, "1234");
  assert.equal(result.fraction, "50");
  assert.equal(result.integerWords, "One Thousand Two Hundred Thirty-Four");
  assert.equal(result.currency, "Dollars");
  assert.equal(result.formatted, "1,234.50");
  assert.equal(convertUsdUppercase("0").integerWords, "Zero");
  assert.equal(convertUsdUppercase("007.5").integer, "7");
});

test("USD uppercase rejects invalid amounts with specific codes", () => {
  for (const [input, code] of [
    ["", "EMPTY"],
    ["   ", "EMPTY"],
    ["$", "EMPTY"],
    [null, "EMPTY"],
    ["-5", "NEGATIVE"],
    ["-$1,234.56", "NEGATIVE"],
    ["－5", "NEGATIVE"],
    ["abc", "INVALID"],
    ["1.2.3", "INVALID"],
    ["1e5", "INVALID"],
    ["12%", "INVALID"],
    ["+5", "INVALID"],
    [".", "INVALID"],
    ["1,234.567", "DECIMALS"],
    ["1.234", "DECIMALS"],
    ["1000000000000", "TOO_LARGE"],
    ["1,000,000,000,000.00", "TOO_LARGE"],
  ]) {
    const result = convertUsdUppercase(input);
    assert.equal(result.ok, false, String(input));
    assert.equal(result.error, code, String(input));
    assert.equal(result.output, undefined, String(input));
    assert.ok(usdMessage(code, "zh"));
    assert.ok(usdMessage(code, "en"));
  }
});

test("USD messages fall back to the invalid hint", () => {
  assert.equal(usdMessage("UNKNOWN", "zh"), usdMessage("INVALID", "zh"));
  assert.equal(usdMessage("UNKNOWN", "en"), usdMessage("INVALID", "en"));
  assert.notEqual(usdMessage("EMPTY", "zh"), usdMessage("EMPTY", "en"));
});
