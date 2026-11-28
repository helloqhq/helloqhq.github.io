import test from "node:test";
import assert from "node:assert/strict";
import { convertCurl, parseCurl } from "../src/lib/curl-code.js";
import { generateJsonSql } from "../src/lib/json-sql.js";
import { generateJsonSchema } from "../src/lib/json-schema.js";

const code = (fn) => {
  try {
    fn();
  } catch (error) {
    return error.message;
  }
  return "OK";
};

test("parses quoted multi-line cURL with headers and body", () => {
  const request = parseCurl(`curl 'https://example.com/api?q=1' \\\n  -H 'Content-Type: application/json' \\\n  -H "X-Name: \\"A\\"" \\\n  --data-raw '{"a":1}'`);
  assert.equal(request.url, "https://example.com/api?q=1");
  assert.equal(request.method, "POST");
  assert.deepEqual(request.headers, [["Content-Type", "application/json"], ["X-Name", '"A"']]);
  assert.equal(request.body, '{"a":1}');
  assert.equal(request.follow, false);
});

test("handles -G, --json, --user, ANSI-C quotes and -L", () => {
  const get = parseCurl("curl -G example.com/s -d a=1 --data-urlencode 'b=x y'");
  assert.equal(get.url, "http://example.com/s?a=1&b=x%20y");
  assert.equal(get.method, "GET");
  assert.equal(get.body, null);
  const json = parseCurl("curl -L --json '{\"k\":true}' https://example.com");
  assert.equal(json.method, "POST");
  assert.ok(json.headers.some(([name, value]) => name === "Content-Type" && value === "application/json"));
  assert.equal(json.follow, true);
  const auth = parseCurl("curl -u 'user:pa:ss' https://example.com");
  assert.deepEqual(auth.headers[0], ["Authorization", `Basic ${Buffer.from("user:pa:ss").toString("base64")}`]);
  assert.equal(parseCurl("curl $'https://example.com/\\u4e2d' -d $'a\\nb'").body, "a\nb");
});

test("rejects unsafe or unsupported cURL input", () => {
  assert.equal(code(() => parseCurl("wget https://example.com")), "CURL_COMMAND");
  assert.equal(code(() => parseCurl("curl https://example.com; rm -rf /")), "CURL_SHELL");
  assert.equal(code(() => parseCurl("curl $URL")), "CURL_SHELL");
  assert.equal(code(() => parseCurl("curl 'https://example.com")), "CURL_QUOTES");
  assert.equal(code(() => parseCurl("curl -d @secret.txt https://example.com")), "CURL_FILE");
  assert.equal(code(() => parseCurl("curl -F a=b https://example.com")), "CURL_OPTION");
  assert.equal(code(() => parseCurl("curl file:///etc/passwd")), "CURL_URL");
  assert.equal(code(() => parseCurl("curl -X GET -d a=1 https://example.com")), "CURL_BODY");
  assert.equal(code(() => parseCurl("curl -H 'Bad Header: x' https://example.com")), "CURL_HEADER");
  assert.equal(code(() => convertCurl("   ")), "EMPTY_INPUT");
});

test("generates Fetch, Python and Node code with escaped strings", () => {
  const input = "curl -X PUT https://example.com/a -H 'X-Q: \"q\"' -d 'x=\"1\"'";
  const fetchCode = convertCurl(input, { target: "fetch" }).output;
  assert.match(fetchCode, /await fetch\("https:\/\/example\.com\/a"/);
  assert.match(fetchCode, /"method": "PUT"|method: "PUT"/);
  assert.ok(fetchCode.includes('"x=\\"1\\""'));
  const python = convertCurl(input, { target: "python" }).output;
  assert.match(python, /^import requests/m);
  assert.match(python, /allow_redirects=False/);
  assert.ok(convertCurl(input, { target: "node" }).output.startsWith("// Node.js 18+"));
});

test("generates dialect-specific SQL with inferred types", () => {
  const input = JSON.stringify([{ id: 1, name: "O'Neil", score: 1.5, ok: true, meta: { a: 1 } }, { id: 2, score: 2, extra: null }]);
  const mysql = generateJsonSql(input, { table: "users", dialect: "mysql" });
  assert.equal(mysql.rows, 2);
  assert.equal(mysql.columns, 6);
  assert.match(mysql.output, /CREATE TABLE `users`/);
  assert.match(mysql.output, /`id` BIGINT/);
  assert.match(mysql.output, /`score` DOUBLE/);
  assert.match(mysql.output, /`ok` BOOLEAN/);
  assert.ok(mysql.output.includes("'O''Neil'"));
  assert.ok(mysql.output.includes(`'{"a":1}'`));
  assert.match(mysql.output, /\(2, NULL, 2, NULL, NULL, NULL\)/);
  const pg = generateJsonSql(input, { table: 'we"ird', dialect: "postgresql", mode: "create" });
  assert.match(pg.output, /CREATE TABLE "we""ird"/);
  assert.match(pg.output, /DOUBLE PRECISION/);
  assert.doesNotMatch(pg.output, /INSERT/);
  const sqlite = generateJsonSql('{"a":"x"}', { dialect: "sqlite", mode: "insert" });
  assert.equal(sqlite.output.trim(), 'INSERT INTO "example" ("a")\nVALUES\n  (\'x\');');
});

test("hex-encodes risky MySQL strings and rejects bad SQL input", () => {
  assert.match(generateJsonSql('{"p":"a\\\\b"}', { dialect: "mysql", mode: "insert" }).output, /CONVERT\(X'615c62' USING utf8mb4\)/);
  assert.equal(code(() => generateJsonSql("[1,2]")), "SQL_ROWS");
  assert.equal(code(() => generateJsonSql("[]")), "SQL_ROWS");
  assert.equal(code(() => generateJsonSql('{"a":1,"A":2}')), "SQL_COLUMNS");
  assert.equal(code(() => generateJsonSql('{"a":1}', { table: "" })), "SQL_IDENTIFIER");
  assert.equal(code(() => generateJsonSql('{"a":"\\u0000"}')), "SQL_NUL");
  assert.equal(code(() => generateJsonSql("{bad")), "INVALID_JSON");
  assert.equal(code(() => generateJsonSql('{"a":9007199254740993}')), "UNSAFE_NUMBER");
});

test("infers JSON Schema across samples", () => {
  const schema = JSON.parse(generateJsonSchema(JSON.stringify({ list: [{ id: 1, v: "a" }, { id: 2.5, w: null }], empty: [] })).output);
  assert.equal(schema.$schema, "http://json-schema.org/draft-07/schema#");
  assert.deepEqual(schema.required, ["list", "empty"]);
  const item = schema.properties.list.items;
  assert.equal(item.properties.id.type, "number");
  assert.deepEqual(item.required, ["id"]);
  assert.equal(item.properties.w.type, "null");
  assert.deepEqual(schema.properties.empty.items, {});
  const mixed = JSON.parse(generateJsonSchema('[1,"a"]', { required: false, additionalProperties: false }).output);
  assert.deepEqual(mixed.items.anyOf.map((entry) => entry.type), ["integer", "string"]);
  const closed = JSON.parse(generateJsonSchema('{"a":1}', { required: false, additionalProperties: false }).output);
  assert.equal(closed.additionalProperties, false);
  assert.equal(closed.required, undefined);
});

test("enforces JSON complexity limits", () => {
  assert.equal(code(() => generateJsonSchema("[".repeat(45) + "]".repeat(45))), "JSON_COMPLEX");
  assert.equal(code(() => generateJsonSchema(JSON.stringify(Array(20001).fill(0)))), "JSON_COMPLEX");
  assert.equal(code(() => generateJsonSchema("x".repeat(200001))), "INPUT_TOO_LARGE");
});
