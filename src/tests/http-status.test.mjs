import test from "node:test";
import assert from "node:assert/strict";
import {
  HTTP_STATUS_CODES,
  HTTP_STATUS_GROUPS,
  filterStatusCodes,
  getStatusGroup,
  groupStatusCodes,
  normalizeStatusQuery,
  parseStatusCode,
  statusSearchText,
} from "../src/lib/http-status.js";

test("status code table covers every class and keeps codes unique", () => {
  const codes = HTTP_STATUS_CODES.map((entry) => entry.code);
  assert.equal(new Set(codes).size, codes.length);
  for (const group of HTTP_STATUS_GROUPS) {
    assert.ok(
      HTTP_STATUS_CODES.some((entry) => entry.groupId === group.id),
      `group ${group.id} has entries`,
    );
    assert.ok(group.zh && group.en && group.zhNote && group.enNote, `group ${group.id} text`);
  }
  for (const entry of HTTP_STATUS_CODES) {
    assert.ok(Number.isInteger(entry.code) && entry.code >= 100 && entry.code <= 599, `${entry.code} range`);
    assert.ok(entry.name && entry.zh && entry.zhDesc && entry.enDesc, `${entry.code} text`);
    assert.equal(typeof entry.standard, "boolean");
    if (!entry.standard) {
      assert.ok(entry.source, `${entry.code} non-standard codes declare a source`);
      // 英文页使用 sourceEn，中文来源必须同时提供英文写法。
      if (/[^\x20-\x7e]/.test(entry.source)) {
        assert.ok(entry.sourceEn, `${entry.code} Chinese source needs sourceEn`);
      }
    }
  }
});

test("well known codes resolve with the expected names", () => {
  assert.equal(parseStatusCode("404").name, "Not Found");
  assert.equal(parseStatusCode("301").zh, "永久移动");
  assert.equal(parseStatusCode(" 500 ").name, "Internal Server Error");
  assert.equal(parseStatusCode("42"), null);
  assert.equal(parseStatusCode("4040"), null);
  assert.equal(parseStatusCode("999"), null);
  assert.equal(parseStatusCode(""), null);
  assert.equal(parseStatusCode(404).code, 404);
});

test("non-standard codes are flagged and sourced", () => {
  const nonStandard = HTTP_STATUS_CODES.filter((entry) => !entry.standard);
  assert.ok(nonStandard.length > 5);
  const cloudflare = parseStatusCode("522");
  assert.equal(cloudflare.standard, false);
  assert.equal(cloudflare.source, "Cloudflare");
  assert.equal(parseStatusCode("200").standard, true);
  assert.equal(getStatusGroup("4xx").en, "4xx Client Error");
  assert.equal(getStatusGroup("9xx"), null);
});

test("normalizeStatusQuery lowercases and collapses whitespace", () => {
  assert.equal(normalizeStatusQuery("  Not   FOUND "), "not found");
  assert.equal(normalizeStatusQuery(null), "");
  assert.equal(normalizeStatusQuery(undefined), "");
});

test("statusSearchText includes code, names, descriptions and source", () => {
  const text = statusSearchText(parseStatusCode("522"));
  assert.ok(text.includes("522"));
  assert.ok(text.includes("cloudflare"));
  assert.ok(text.includes("连接超时"));
  assert.equal(text, text.toLowerCase());
});

test("filterStatusCodes searches, filters by class and hides non-standard codes", () => {
  // 410 的说明里也提到 404，因此按关键词搜索会同时命中。
  assert.deepEqual(filterStatusCodes({ query: "404" }).map((entry) => entry.code), [404, 410]);
  assert.deepEqual(
    filterStatusCodes({ query: "timeout" }).map((entry) => entry.code).sort((a, b) => a - b),
    [408, 504, 524, 598, 599],
  );
  // 多个关键词按“同时包含”匹配。
  assert.deepEqual(filterStatusCodes({ query: "gateway timeout" }).map((entry) => entry.code), [504]);
  assert.deepEqual(filterStatusCodes({ query: "未找到" }).map((entry) => entry.code), [404]);
  assert.equal(filterStatusCodes({ query: "zzzz" }).length, 0);

  assert.ok(filterStatusCodes({ groupId: "5xx" }).every((entry) => entry.groupId === "5xx"));
  assert.ok(filterStatusCodes({ includeNonStandard: false }).every((entry) => entry.standard));
  assert.equal(filterStatusCodes().length, HTTP_STATUS_CODES.length);
  assert.equal(filterStatusCodes({ groupId: "4xx", includeNonStandard: false, query: "cloudflare" }).length, 0);
});

test("groupStatusCodes keeps class order and drops empty classes", () => {
  const sections = groupStatusCodes(filterStatusCodes({ query: "timeout" }));
  assert.deepEqual(sections.map((section) => section.group.id), ["4xx", "5xx"]);
  assert.equal(sections[0].items[0].code, 408);
  assert.deepEqual(groupStatusCodes([]), []);
  assert.deepEqual(
    groupStatusCodes(HTTP_STATUS_CODES).map((section) => section.group.id),
    ["1xx", "2xx", "3xx", "4xx", "5xx"],
  );
});
