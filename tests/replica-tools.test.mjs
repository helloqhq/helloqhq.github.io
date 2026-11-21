import test from "node:test";
import assert from "node:assert/strict";
import { jsonToCSharp } from "../src/lib/json-csharp.js";
import { convertWidth, toFullwidth, toHalfwidth } from "../src/lib/fullwidth.js";
import { buildMorseTimeline, decodeMorse, encodeMorse } from "../src/lib/morse.js";

const code = (fn) => {
  try {
    fn();
  } catch (error) {
    return error.message;
  }
  return "OK";
};

test("json-csharp generates nested classes, lists and attributes", () => {
  const output = jsonToCSharp("Order", {
    orderId: 10086,
    totalAmount: 199.5,
    paid: true,
    remark: null,
    customer: { id: 7, name: "小林" },
    items: [{ sku: "A-01", count: 1 }, { sku: "B-02", count: 2, discount: 0.8 }],
  });
  assert.match(output, /using Newtonsoft\.Json;/);
  assert.match(output, /using System\.Collections\.Generic;/);
  assert.match(output, /public class Order/);
  assert.match(output, /public int OrderId \{ get; set; \}/);
  assert.match(output, /public double TotalAmount \{ get; set; \}/);
  assert.match(output, /public bool Paid \{ get; set; \}/);
  assert.match(output, /public object\? Remark \{ get; set; \}/);
  assert.match(output, /public Customer Customer \{ get; set; \}/);
  assert.match(output, /public List<Item> Items \{ get; set; \}/);
  assert.match(output, /public class Item/);
  assert.match(output, /public double\? Discount \{ get; set; \}/);
  assert.match(output, /\[JsonProperty\("orderId"\)\]/);
  assert.match(output, /\[JsonProperty\("totalAmount"\)\]/);
});

test("json-csharp merges array types, widens numerics and supports options", () => {
  const output = jsonToCSharp("Root", {
    values: [1, 2.5, null],
    big: [1, 9007199254],
    mixed: [1, "a"],
    empty: [],
    matrix: [[1, 2], [3]],
  }, { attributes: "system-text-json", nullable: true });
  assert.match(output, /using System\.Text\.Json\.Serialization;/);
  assert.match(output, /public List<double\?> Values/);
  assert.match(output, /public List<long> Big/);
  assert.match(output, /public List<object> Mixed/);
  assert.match(output, /public List<object> Empty/);
  assert.match(output, /public List<List<int>> Matrix/);
  const noNullable = jsonToCSharp("Root", { a: null, b: 1 }, { nullable: false, attributes: "none" });
  assert.ok(!noNullable.includes("?"));
  assert.ok(!noNullable.includes("JsonProperty"));
  const original = jsonToCSharp("Root", { user_name: "x", class: 1 }, { naming: "original", attributes: "none" });
  assert.match(original, /public string user_name/);
  assert.match(original, /public int @class/);
});

test("json-csharp handles root arrays, name collisions and limits", () => {
  const rootArray = jsonToCSharp("User", [{ id: 1 }, { id: 2, name: "a" }]);
  assert.match(rootArray, /deserialize as: List<User>/);
  assert.match(rootArray, /public string\? Name/);
  const collision = jsonToCSharp("Root", { item: { a: 1 }, items: [{ a: 1 }] });
  assert.match(collision, /public class Item2/);
  assert.match(code(() => jsonToCSharp("Root", 42)), /Root must be an object/);
  let deep = { a: 1 };
  for (let i = 0; i < 45; i += 1) deep = { nested: deep };
  assert.match(code(() => jsonToCSharp("Root", deep)), /40 levels/);
  const wide = { rows: Array.from({ length: 21000 }, (_, i) => i) };
  assert.match(code(() => jsonToCSharp("Root", wide)), /20,000 nodes/);
});

test("fullwidth converts ASCII and fullwidth forms both ways", () => {
  assert.equal(toFullwidth("ABC abc 123 !?"), "ＡＢＣ　ａｂｃ　１２３　！？");
  assert.equal(toFullwidth("Hello World!"), "Ｈｅｌｌｏ　Ｗｏｒｌｄ！");
  assert.equal(toHalfwidth("Ｈｅｌｌｏ　Ｗｏｒｌｄ！"), "Hello World!");
  assert.equal(toHalfwidth("ＡＢＣ１２３"), "ABC123");
  assert.equal(toFullwidth("你好，世界。"), "你好，世界。");
  assert.equal(toHalfwidth("你好，世界。"), "你好,世界。");
  assert.equal(toHalfwidth("。、"), "。、");
  assert.equal(toFullwidth("￥99"), "￥９９");
});

test("fullwidth respects scope filters and round trips", () => {
  assert.equal(toFullwidth("AB 12 !", ["letters"]), "ＡＢ 12 !");
  assert.equal(toFullwidth("AB 12 !", ["digits"]), "AB １２ !");
  assert.equal(toHalfwidth("ＡＢ １２ ！", ["letters"]), "AB １２ ！");
  assert.equal(toHalfwidth("ＡＢ １２ ！", ["space"]), "ＡＢ １２ ！");
  const sample = "Order ABC-123: $99.5 (tax included) 你好";
  assert.equal(convertWidth(convertWidth(sample, "to-full"), "to-half"), sample);
  assert.equal(convertWidth("", "to-full"), "");
});

test("morse encodes and decodes letters, digits and punctuation", () => {
  assert.equal(encodeMorse("SOS"), "... --- ...");
  assert.equal(encodeMorse("sos 2026"), "... --- ... / ..--- ----- ..--- -....");
  assert.equal(encodeMorse("Hi!", { wordSeparator: "spaces" }), ".... .. -.-.--");
  assert.equal(decodeMorse("... --- ..."), "SOS");
  assert.equal(decodeMorse(".... . .-.. .-.. --- / .-- --- .-. .-.. -.."), "HELLO WORLD");
  assert.equal(decodeMorse(".... ..   .-- --- .-. .-.. -.."), "HI WORLD");
  assert.equal(decodeMorse("·— ·—·"), "AR");
  assert.equal(decodeMorse("．．． －－－ ．．．"), "SOS");
  assert.equal(decodeMorse(encodeMorse("Hello, World! 2026")), "HELLO, WORLD! 2026");
});

test("morse reports or skips unsupported input per options", () => {
  assert.match(code(() => encodeMorse("你好")), /Unsupported character/);
  assert.equal(encodeMorse("A你B", { onUnsupported: "skip" }), ".- -...");
  assert.match(code(() => decodeMorse("........")), /Unknown Morse code/);
  assert.equal(decodeMorse("........", { onUnknown: "placeholder" }), "?");
  assert.equal(decodeMorse("   "), "");
});

test("morse timeline follows standard unit timing", () => {
  const { events, letters, duration, unit } = buildMorseTimeline(". - / .-", 12);
  assert.equal(unit, 100);
  assert.equal(events.length, 4);
  assert.deepEqual(events.map((event) => [event.symbol, event.start, event.duration]), [
    [".", 0, 100],
    ["-", 400, 300],
    [".", 1400, 100],
    ["-", 1600, 300],
  ]);
  assert.equal(letters.length, 3);
  assert.equal(duration, 1900);
  const empty = buildMorseTimeline("", 18);
  assert.equal(empty.events.length, 0);
  assert.equal(empty.duration, 0);
});