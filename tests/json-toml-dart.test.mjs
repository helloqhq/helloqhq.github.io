import test from "node:test";
import assert from "node:assert/strict";
import { jsonToToml, tomlToJson } from "../src/lib/json-toml.js";
import { jsonToDart } from "../src/lib/json-dart.js";

const errorCode = (fn) => {
  try {
    fn();
  } catch (error) {
    return error.code;
  }
  return "OK";
};

test("json-toml round trips nested objects, arrays and arrays of tables", () => {
  const sample = {
    title: "UTool",
    enabled: true,
    port: 8080,
    ratio: 0.5,
    owner: { name: "Ada", active: true },
    tags: ["json", "toml"],
    servers: [
      { host: "192.168.1.10", port: 8080 },
      { host: "192.168.1.11", port: 8081 },
    ],
  };
  const toml = jsonToToml(JSON.stringify(sample));
  assert.match(toml, /\[owner\]/);
  assert.match(toml, /\[\[servers\]\]/);
  assert.deepEqual(JSON.parse(tomlToJson(toml)), sample);
});

test("toml-json parses comments, dotted keys, inline tables and dates", () => {
  const output = JSON.parse(tomlToJson(`# configuration
title = "TOML"
owner.name = "Ada"
owner.active = true
point = { x = 1, y = 2 }
when = 2026-11-26T08:30:00Z
`));
  assert.equal(output.title, "TOML");
  assert.deepEqual(output.owner, { name: "Ada", active: true });
  assert.deepEqual(output.point, { x: 1, y: 2 });
  assert.equal(output.when, "2026-11-26T08:30:00.000Z");
});

test("json-toml reports invalid input, nulls, root arrays and unsafe keys", () => {
  assert.equal(errorCode(() => jsonToToml("")), "EMPTY_INPUT");
  assert.equal(errorCode(() => jsonToToml("{bad")), "INVALID_JSON");
  assert.equal(errorCode(() => jsonToToml('{"value":null}')), "TOML_NULL");
  assert.equal(errorCode(() => jsonToToml("[1,2]")), "TOML_ROOT");
  assert.equal(errorCode(() => jsonToToml('{"value":9007199254740993}')), "INTEGER_RANGE");
  assert.equal(errorCode(() => jsonToToml('{"value":1e400}')), "NON_FINITE_NUMBER");
  assert.equal(errorCode(() => tomlToJson("title = ")), "INVALID_TOML");
  assert.equal(errorCode(() => tomlToJson('"__proto__" = 1')), "INVALID_TOML");
  assert.equal(errorCode(() => jsonToToml('{"__proto__":1}')), "UNSAFE_KEY");
  assert.equal(errorCode(() => jsonToToml('{"constructor":1}')), "UNSAFE_KEY");
});

test("json-toml rejects TOML values that JSON cannot represent", () => {
  assert.equal(errorCode(() => tomlToJson("value = inf")), "NON_FINITE_NUMBER");
  assert.equal(errorCode(() => tomlToJson("value = nan")), "NON_FINITE_NUMBER");
  assert.equal(errorCode(() => tomlToJson("value = 9007199254740993")), "INTEGER_RANGE");
});

test("toml-json preserves offset, local date, local time and local date-time values", () => {
  const output = JSON.parse(tomlToJson(`offset = 2026-11-26T08:30:00+08:00
local_date = 2026-11-26
local_time = 08:30:00
local_date_time = 2026-11-26T08:30:00
`));
  assert.equal(output.offset, "2026-11-26T08:30:00.000+08:00");
  assert.equal(output.local_date, "2026-11-26");
  assert.equal(output.local_time, "08:30:00.000");
  assert.equal(output.local_date_time, "2026-11-26T08:30:00.000");
});

test("json-toml enforces nesting limits", () => {
  let deep = { value: 1 };
  for (let index = 0; index < 45; index += 1) deep = { nested: deep };
  assert.equal(errorCode(() => jsonToToml(JSON.stringify(deep))), "JSON_TOO_DEEP");
});

test("json-dart generates nested classes, lists and nullable fields", () => {
  const output = jsonToDart("Order", {
    orderId: 10086,
    totalAmount: 199.5,
    paid: true,
    remark: null,
    customer: { id: 7, name: "小林" },
    items: [
      { sku: "A-01", count: 1 },
      { sku: "B-02", count: 2, discount: 0.8 },
    ],
  });
  assert.match(output, /class Order \{/);
  assert.match(output, /class Customer \{/);
  assert.match(output, /class Item \{/);
  assert.match(output, /int orderId;/);
  assert.match(output, /double totalAmount;/);
  assert.match(output, /bool paid;/);
  assert.match(output, /Object\? remark;/);
  assert.match(output, /Customer customer;/);
  assert.match(output, /List<Item> items;/);
  assert.match(output, /double\? discount;/);
  assert.match(output, /required this\.orderId,/);
  assert.match(output, /this\.remark,/);
});

test("json-dart merges array fields and widens numeric types", () => {
  const output = jsonToDart("Root", {
    values: [1, 2.5, null],
    mixed: [1, "a"],
    empty: [],
    rows: [{ id: 1 }, { id: 2, label: "B" }],
  });
  assert.match(output, /List<double\?> values;/);
  assert.match(output, /List<Object\?> mixed;/);
  assert.match(output, /List<Object\?> empty;/);
  assert.match(output, /String\? label;/);
});

test("json-dart supports root arrays, private fields and safe identifiers", () => {
  const rootArray = jsonToDart("User", [{ id: 1 }, { id: 2, name: "Ada" }]);
  assert.match(rootArray, /deserialize as List<User>/);
  assert.match(rootArray, /String\? name;/);
  const output = jsonToDart("Root", { userName: "Ada", class: 1 }, { privateFields: true });
  assert.match(output, /String _userName;/);
  assert.match(output, /int _classValue;/);
  assert.match(output, /required this\._userName,/);
  assert.match(jsonToDart("123 order", { id: 1 }), /class Root123Order \{/);
});

test("json-dart handles class name collisions and invalid roots", () => {
  const output = jsonToDart("Root", { item: { a: 1 }, items: [{ a: 1 }] });
  assert.match(output, /class Item \{/);
  assert.match(output, /class Item2 \{/);
  assert.equal(errorCode(() => jsonToDart("Root", 42)), "DART_ROOT");
  assert.equal(errorCode(() => jsonToDart("Root", { value: 1e400 })), "NON_FINITE_NUMBER");
  let deep = { a: 1 };
  for (let index = 0; index < 45; index += 1) deep = { nested: deep };
  assert.equal(errorCode(() => jsonToDart("Root", deep)), "JSON_TOO_DEEP");
});
