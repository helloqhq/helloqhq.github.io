import test from "node:test";
import assert from "node:assert/strict";
import {
  convertRmbUppercase,
  normalizeAmountInput,
  rmbMessage,
} from "../src/lib/rmb-uppercase.js";

function capital(input, options) {
  const result = convertRmbUppercase(input, options);
  assert.equal(result.ok, true, `expected ok for ${input}: ${result.error}`);
  return result.output;
}

test("RMB uppercase covers standard accounting examples", () => {
  assert.equal(capital("0"), "人民币零元整");
  assert.equal(capital("1"), "人民币壹元整");
  assert.equal(capital("10"), "人民币壹拾元整");
  assert.equal(capital("100.5"), "人民币壹佰元伍角");
  assert.equal(capital("0.53"), "人民币伍角叁分");
  assert.equal(capital("0.05"), "人民币伍分");
  assert.equal(capital("1409.5"), "人民币壹仟肆佰零玖元伍角");
  assert.equal(capital("6007.14"), "人民币陆仟零柒元壹角肆分");
  assert.equal(capital("1680.32"), "人民币壹仟陆佰捌拾元叁角贰分");
  assert.equal(capital("107000.53"), "人民币壹拾万柒仟元伍角叁分");
  assert.equal(capital("100000000"), "人民币壹亿元整");
  assert.equal(capital("100000001.01"), "人民币壹亿零壹元零壹分");
  assert.equal(capital("100010000"), "人民币壹亿零壹万元整");
  assert.equal(capital("1000000000000"), "人民币壹万亿元整");
  assert.equal(
    capital("123456789012.99"),
    "人民币壹仟贰佰叁拾肆亿伍仟陆佰柒拾捌万玖仟零壹拾贰元玖角玖分",
  );
  assert.equal(capital("1234.56", { prefix: false }), "壹仟贰佰叁拾肆元伍角陆分");
});

test("RMB uppercase normalizes currency symbols, separators, and full-width digits", () => {
  assert.equal(normalizeAmountInput("￥1,234.50"), "1234.50");
  assert.equal(normalizeAmountInput("１２３．４５"), "123.45");
  assert.equal(capital("¥ 1,234.5"), "人民币壹仟贰佰叁拾肆元伍角");
  assert.equal(capital(".5"), "人民币伍角");
  assert.equal(capital("00012"), "人民币壹拾贰元整");
  const result = convertRmbUppercase("1234.5");
  assert.equal(result.formatted, "1,234.50");
});

test("RMB uppercase rejects invalid amounts with specific codes", () => {
  for (const [input, code] of [
    ["", "EMPTY"],
    ["-5", "NEGATIVE"],
    ["abc", "INVALID"],
    ["1.2.3", "INVALID"],
    ["1.234", "DECIMALS"],
    ["12345678901234567", "TOO_LARGE"],
  ]) {
    const result = convertRmbUppercase(input);
    assert.equal(result.ok, false, input);
    assert.equal(result.error, code, input);
    assert.ok(rmbMessage(code, "zh"));
    assert.ok(rmbMessage(code, "en"));
  }
});