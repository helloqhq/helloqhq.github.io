import test from "node:test";
import assert from "node:assert/strict";
import {
  XML_JSON_LIMITS,
  jsonToXml,
  xmlElementToJsonValue,
  xmlToJson,
} from "../src/lib/xml-json.js";

const errorCode = (fn) => {
  try {
    fn();
  } catch (error) {
    return error.code;
  }
  return "OK";
};

const element = (name, childNodes = [], attributes = []) => ({
  nodeType: 1,
  nodeName: name,
  childNodes,
  attributes,
});

const text = (value) => ({ nodeType: 3, nodeValue: value });

test("converts JSON objects, arrays, attributes and scalars to XML", () => {
  const input = {
    root: {
      "-id": "7",
      name: 'A&B <tag> "q"',
      count: 2,
      active: true,
      empty: null,
      items: ["one", "two"],
      nested: { value: "中文" },
    },
  };

  assert.equal(
    jsonToXml(JSON.stringify(input)),
    `<?xml version="1.0" encoding="UTF-8"?>
<root id="7">
  <name>A&amp;B &lt;tag&gt; "q"</name>
  <count>2</count>
  <active>true</active>
  <empty />
  <items>one</items>
  <items>two</items>
  <nested>
    <value>中文</value>
  </nested>
</root>`,
  );
});

test("supports a single root array item, text and optional quote escaping", () => {
  const input = JSON.stringify({
    root: [{ "-id": "1", "#text": 'say "hi"' }],
  });

  assert.match(jsonToXml(input), /<root id="1">say "hi"<\/root>/);
  assert.match(jsonToXml(input, { escapeQuotes: true }), /<root id="1">say &quot;hi&quot;<\/root>/);
  assert.equal(jsonToXml('{"root":[]}'), '<?xml version="1.0" encoding="UTF-8"?>\n<root />');
});

test("rejects empty objects and inputs that would produce multiple XML roots", () => {
  assert.equal(errorCode(() => jsonToXml("{}")), "XML_ROOT");
  assert.equal(errorCode(() => jsonToXml('{"a":1,"b":2}')), "XML_ROOT");
  assert.equal(errorCode(() => jsonToXml('{"root":[{"id":1},{"id":2}]}')), "XML_ROOT");
});

test("rejects invalid XML characters and undeclared namespace prefixes", () => {
  assert.equal(errorCode(() => jsonToXml(JSON.stringify({ root: "\ud800" }))), "INVALID_XML_CHAR");
  assert.equal(errorCode(() => jsonToXml(JSON.stringify({ root: "\ufffe" }))), "INVALID_XML_CHAR");
  assert.match(jsonToXml(JSON.stringify({ root: "😀" })), /😀/);
  assert.equal(errorCode(() => jsonToXml('{"ns:root":1}')), "XML_NAMESPACE");
  assert.equal(errorCode(() => jsonToXml('{"root":{"-ns:id":"7"}}')), "XML_NAMESPACE");
  assert.equal(errorCode(() => jsonToXml('{"a:b:c":1}')), "INVALID_XML_NAME");
  assert.equal(
    errorCode(() => jsonToXml('{"root":{"-xmlns:xml":"wrong","xml:lang":"en"}}')),
    "XML_NAMESPACE",
  );

  const declared = jsonToXml(
    JSON.stringify({ root: { "ns:item": 1, "-ns:id": "7", "-xmlns:ns": "urn:test" } }),
  );
  assert.match(declared, /<root [^>]*xmlns:ns="urn:test"[^>]*>/);
  assert.match(declared, /<root [^>]*ns:id="7"[^>]*>/);
  assert.match(declared, /<ns:item>1<\/ns:item>/);
  assert.match(
    jsonToXml('{"ns:root":{"-xmlns:ns":"urn:test","ns:item":1}}'),
    /<ns:root xmlns:ns="urn:test">/,
  );
  const repeated = jsonToXml(
    '{"root":{"item":[{"-xmlns:ns":"urn:a","ns:value":"one"},{"-xmlns:ns":"urn:b","ns:value":"two"}]}}',
  );
  assert.match(repeated, /<item xmlns:ns="urn:a">[\s\S]*?<ns:value>one<\/ns:value>[\s\S]*?<\/item>/);
  assert.match(repeated, /<item xmlns:ns="urn:b">[\s\S]*?<ns:value>two<\/ns:value>[\s\S]*?<\/item>/);
  assert.equal(
    errorCode(() =>
      jsonToXml('{"root":{"a":{"-xmlns:ns":"urn:test","ns:item":1},"ns:b":2}}'),
    ),
    "XML_NAMESPACE",
  );
});

test("converts XML-like nodes to the bejson attribute, text and array mapping", () => {
  const root = element(
    "root",
    [
      text("\n  "),
      element("user", [text("A&B")], [{ name: "active", value: "true" }]),
      element("user", [text("小林")]),
      element("empty"),
      element("mixed", [text("hello"), element("bold", [text("world")]), text("!")]),
      element("cdata", [{ nodeType: 4, nodeValue: "a < b" }]),
    ],
    [{ name: "id", value: "7" }],
  );

  assert.deepEqual(JSON.parse(JSON.stringify(xmlElementToJsonValue(root))), {
    "-id": "7",
    user: [
      { "-active": "true", "#text": "A&B" },
      "小林",
    ],
    empty: "",
    mixed: { "#text": ["hello", "!"], bold: "world" },
    cdata: "a < b",
  });
});

test("rejects invalid JSON, unsafe values and unsupported XML declarations", () => {
  assert.equal(errorCode(() => jsonToXml("  ")), "EMPTY_INPUT");
  assert.equal(errorCode(() => jsonToXml("x".repeat(XML_JSON_LIMITS.maxLength + 1))), "INPUT_TOO_LARGE");
  assert.equal(errorCode(() => jsonToXml("{bad")), "INVALID_JSON");
  assert.equal(errorCode(() => jsonToXml("[]")), "JSON_ROOT");
  assert.equal(errorCode(() => jsonToXml('{"bad key":1}')), "INVALID_XML_NAME");
  assert.equal(errorCode(() => jsonToXml('{"root":"\\u0000"}')), "INVALID_XML_CHAR");
  assert.equal(errorCode(() => jsonToXml('{"root":{"-id":{"value":1}}}')), "XML_ATTRIBUTE_VALUE");
  assert.equal(errorCode(() => jsonToXml('{"root":{"#text":{"value":1}}}')), "XML_TEXT_VALUE");
  assert.equal(errorCode(() => jsonToXml('{"root":{"#cdata":"x"}}')), "INVALID_JSON_KEY");
  assert.equal(
    errorCode(() => xmlToJson('<!DOCTYPE root [<!ENTITY x "y">]><root>&x;</root>')),
    "XML_UNSUPPORTED",
  );
});

test("enforces nesting and node limits", () => {
  const deep = { value: 1 };
  let cursor = deep;
  for (let index = 0; index < XML_JSON_LIMITS.maxDepth + 2; index += 1) {
    cursor.nested = {};
    cursor = cursor.nested;
  }

  assert.equal(errorCode(() => jsonToXml(JSON.stringify({ root: deep }))), "JSON_TOO_DEEP");
  assert.equal(
    errorCode(() => jsonToXml(JSON.stringify({ root: { items: Array(XML_JSON_LIMITS.maxNodes + 1).fill(0) } }))),
    "TOO_MANY_NODES",
  );

  let nested = text("leaf");
  for (let index = 0; index < XML_JSON_LIMITS.maxDepth + 1; index += 1) {
    nested = element("node", [nested]);
  }
  assert.equal(errorCode(() => xmlElementToJsonValue(nested)), "JSON_TOO_DEEP");
});
