import test from "node:test";
import assert from "node:assert/strict";
import {
  PORT_ENTRIES,
  PORT_GROUPS,
  PORT_PROTOCOLS,
  filterPorts,
  findPort,
  getPortGroup,
  groupPorts,
  normalizePortQuery,
  portCopyText,
  portSearchText,
  portSupportsProtocol,
  sortPorts,
} from "../src/lib/port-reference.js";

const REQUIRED_PORTS = [
  20, 21, 22, 23, 25, 53, 67, 68, 80, 110, 123, 143, 161, 162, 443, 445, 465, 514, 587, 636,
  993, 995, 1433, 1521, 2049, 2375, 2376, 3306, 3389, 5432, 5672, 5900, 6379, 8080, 8443, 9200,
  11211, 27017,
];

test("port table is large, sorted and free of duplicates", () => {
  assert.ok(PORT_ENTRIES.length >= 60, `expected at least 60 entries, got ${PORT_ENTRIES.length}`);
  const ports = PORT_ENTRIES.map((entry) => entry.port);
  assert.equal(new Set(ports).size, ports.length);
  assert.deepEqual(ports, [...ports].sort((a, b) => a - b));
  for (const port of REQUIRED_PORTS) {
    assert.ok(findPort(port), `port ${port} is covered`);
  }
});

test("every entry carries port, protocol, service and bilingual descriptions", () => {
  for (const entry of PORT_ENTRIES) {
    assert.ok(Number.isInteger(entry.port) && entry.port > 0 && entry.port <= 65535, `${entry.port} range`);
    assert.ok(PORT_PROTOCOLS.includes(entry.protocol), `${entry.port} protocol`);
    assert.ok(entry.service && entry.zh && entry.zhDesc && entry.enDesc, `${entry.port} text`);
    assert.ok(getPortGroup(entry.groupId), `${entry.port} group`);
  }
});

test("groups are declared once and every group has entries", () => {
  const ids = PORT_GROUPS.map((group) => group.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const group of PORT_GROUPS) {
    assert.ok(group.zh && group.en, `group ${group.id} text`);
    assert.ok(
      PORT_ENTRIES.some((entry) => entry.groupId === group.id),
      `group ${group.id} has entries`,
    );
  }
  assert.equal(getPortGroup("web").zh, "网页与 HTTP");
  assert.equal(getPortGroup("nope"), null);
});

test("well known ports resolve with the expected service names", () => {
  assert.equal(findPort(22).service, "SSH");
  assert.equal(findPort(" 443 ").service, "HTTPS");
  assert.equal(findPort(3306).zh, "MySQL 数据库");
  assert.equal(findPort(53).protocol, "TCP+UDP");
  assert.equal(findPort("abc"), null);
  assert.equal(findPort(""), null);
  assert.equal(findPort(0), null);
  assert.equal(findPort(-1), null);
  assert.equal(findPort(99999), null);
});

test("normalizePortQuery lowercases and collapses whitespace", () => {
  assert.equal(normalizePortQuery("  SSH   22 "), "ssh 22");
  assert.equal(normalizePortQuery(null), "");
  assert.equal(normalizePortQuery(undefined), "");
});

test("portSearchText covers port, protocol, service and both descriptions", () => {
  const text = portSearchText(findPort(443));
  assert.ok(text.includes("443"));
  assert.ok(text.includes("tcp"));
  assert.ok(text.includes("https"));
  assert.ok(text.includes("加密 web 服务"));
  assert.equal(text, text.toLowerCase());
});

test("filterPorts searches by port, service, description and combined keywords", () => {
  assert.deepEqual(filterPorts({ query: "3306" }).map((entry) => entry.port), [3306]);
  // 说明里提到 SSH 的端口同样会命中。
  assert.deepEqual(filterPorts({ query: "ssh" }).map((entry) => entry.port).sort((a, b) => a - b), [22, 23, 6000]);
  assert.deepEqual(filterPorts({ query: "mysql" }).map((entry) => entry.port), [3306]);
  assert.deepEqual(filterPorts({ query: "未授权访问" }).map((entry) => entry.port).sort((a, b) => a - b), [6379, 11211, 27017]);
  // IMAP 的说明里也提到 993，因此按端口号搜索会同时命中。
  assert.deepEqual(filterPorts({ query: "993" }).map((entry) => entry.port), [143, 993]);
  // 多个关键词按“同时包含”匹配。
  assert.deepEqual(filterPorts({ query: "tcp 3306" }).map((entry) => entry.port), [3306]);
  assert.deepEqual(filterPorts({ query: "udp 161" }).map((entry) => entry.port), [161]);
  assert.equal(filterPorts({ query: "ssh 6000" }).length, 1);
  assert.equal(filterPorts({ query: "zzzz" }).length, 0);
  assert.equal(filterPorts().length, PORT_ENTRIES.length);
  assert.equal(filterPorts({ query: "" }).length, PORT_ENTRIES.length);
});

test("filterPorts filters by protocol and group", () => {
  const tcp = filterPorts({ protocol: "TCP" });
  assert.ok(tcp.length > 0);
  assert.ok(tcp.every((entry) => entry.protocol === "TCP" || entry.protocol === "TCP+UDP"));
  // TCP+UDP 的条目同时出现在 TCP 与 UDP 结果里。
  assert.ok(tcp.some((entry) => entry.port === 53));
  assert.ok(filterPorts({ protocol: "UDP" }).some((entry) => entry.port === 53));
  assert.ok(filterPorts({ protocol: "UDP" }).every((entry) => entry.protocol !== "TCP"));

  const both = filterPorts({ protocol: "TCP+UDP" });
  assert.equal(both.length, PORT_ENTRIES.filter((entry) => entry.protocol === "TCP+UDP").length);
  assert.ok(both.every((entry) => entry.protocol === "TCP+UDP"));
  assert.equal(filterPorts({ protocol: "SCTP" }).length, 0);

  assert.deepEqual(filterPorts({ groupId: "web" }).map((entry) => entry.port), [80, 443, 3128, 8000, 8080, 8443]);
  assert.deepEqual(filterPorts({ groupId: "database", protocol: "UDP" }).map((entry) => entry.port), [11211]);
  assert.deepEqual(filterPorts({ groupId: "web", query: "8080" }).map((entry) => entry.port), [8080]);
  assert.equal(filterPorts({ groupId: "nope" }).length, 0);
});

test("portSupportsProtocol treats TCP+UDP entries as both protocols", () => {
  const dns = findPort(53);
  assert.equal(portSupportsProtocol(dns, "TCP"), true);
  assert.equal(portSupportsProtocol(dns, "UDP"), true);
  assert.equal(portSupportsProtocol(dns, "TCP+UDP"), true);
  assert.equal(portSupportsProtocol(dns, ""), true);
  assert.equal(portSupportsProtocol(findPort(80), "UDP"), false);
  assert.equal(portSupportsProtocol(findPort(161), "TCP"), false);
});

test("sortPorts sorts by port, service or protocol without mutating the input", () => {
  const source = [...PORT_ENTRIES].reverse();
  const byPort = sortPorts(source);
  assert.notEqual(byPort, source);
  assert.deepEqual(source[0].port, 27017);
  assert.equal(byPort[0].port, 20);
  assert.equal(byPort[byPort.length - 1].port, 27017);
  assert.equal(sortPorts(source, { order: "desc" })[0].port, 27017);
  assert.equal(sortPorts(PORT_ENTRIES, { by: "service" })[0].service, "AMQP");
  assert.equal(sortPorts(PORT_ENTRIES, { by: "protocol" })[0].protocol, "TCP");
  assert.equal(sortPorts(PORT_ENTRIES, { by: "protocol" }).at(-1).protocol, "UDP");
  assert.deepEqual(sortPorts([]), []);
});

test("groupPorts keeps the declared group order and drops empty groups", () => {
  const sections = groupPorts(PORT_ENTRIES);
  assert.deepEqual(sections.map((section) => section.group.id), PORT_GROUPS.map((group) => group.id));
  assert.equal(
    sections.reduce((sum, section) => sum + section.items.length, 0),
    PORT_ENTRIES.length,
  );
  const webOnly = groupPorts(filterPorts({ groupId: "web" }));
  assert.deepEqual(webOnly.map((section) => section.group.id), ["web"]);
  assert.deepEqual(groupPorts([]), []);
  assert.deepEqual(groupPorts(filterPorts({ query: "zzz" })), []);
});

test("portCopyText joins port, protocol and service", () => {
  assert.equal(portCopyText(findPort(443)), "443 TCP HTTPS");
  assert.equal(portCopyText(findPort(53)), "53 TCP+UDP DNS");
  assert.equal(portCopyText(findPort(27017)), "27017 TCP MongoDB");
});
