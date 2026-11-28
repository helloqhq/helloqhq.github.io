import assert from "node:assert/strict";
import { isIP } from "node:net";
import test from "node:test";
import {
  ipErrorMessage,
  validateIp,
  validateIpLines,
} from "../src/lib/ip-validation.js";

test("accepts strict IPv4, including private, loopback, and special-purpose addresses", () => {
  for (const address of [
    "0.0.0.0",
    "255.255.255.255",
    "127.0.0.1",
    "10.0.0.1",
    "192.168.1.1",
    "224.0.0.1",
    "192.0.2.1",
  ]) {
    assert.deepEqual(validateIp(address), {
      address,
      valid: true,
      type: "IPv4",
      error: null,
    });
  }
});

test("accepts IPv6 compression, noncanonical forms, and IPv4 tails", () => {
  for (const address of [
    "::",
    "::1",
    "2001:db8::",
    "2001:DB8::1",
    "fe80::1",
    "ff02::1",
    "0000:0000:0000:0000:0000:0000:0000:0001",
    "1:2:3:4:5:6:7:8",
    "1:2:3:4:5:6::8",
    "::192.0.2.1",
    "::ffff:192.0.2.1",
    "1:2:3:4:5:6:192.0.2.1",
    "1:2:3:4:5::192.0.2.1",
    "::ffff:0:192.0.2.1",
  ]) {
    assert.equal(validateIp(address).valid, true, address);
    assert.equal(validateIp(address).type, "IPv6", address);
  }
});

test("rejects malformed addresses with an explanatory error in both languages", () => {
  for (const address of [
    "",
    "example.com",
    "127.1",
    "1.2.3.4.5",
    "1..3.4",
    "1.2.3.",
    "256.1.2.3",
    "1.2.3.999",
    "192.168.001.1",
    "00.0.0.0",
    "01.2.3.4",
    "0x7f.0.0.1",
    "1.2.3.-1",
    "1.2.3.+1",
    "１.2.3.4",
    "1.2. 3.4",
    "1.2.3.4\t5",
    ":",
    ":::1",
    "1:::2",
    "2001::db8::1",
    "1:2:3:4:5:6:7",
    "1:2:3:4:5:6:7:8:9",
    "1:2:3:4:5:6:7:8::",
    "::1:2:3:4:5:6:7:8",
    "1:2:3:4:5:6:7:8:",
    ":1:2:3:4:5:6:7:8",
    "1:2:3:4:5:6:7:gg",
    "1:2:3:4:5:6:7:12345",
    "::ffff:192.0.2.256",
    "::ffff:192.0.02.1",
    "::ffff:192.0.2",
    "::ffff:192.0.2.1:1",
    "1:2:3:4:5:6::192.0.2.1",
    "1:2:3:4:5:192.0.2.1",
    "::ffff:192.0.2.1::",
    "::ffff:192.0.2.1\njunk",
  ]) {
    const result = validateIp(address);
    assert.equal(result.valid, false, address);
    assert.equal(result.type, null, address);
    assert.ok(ipErrorMessage(result.error, "zh"), address);
    assert.ok(ipErrorMessage(result.error, "en"), address);
  }
  assert.equal(validateIp("192.168.001.1").error, "ipv4LeadingZero");
  assert.equal(validateIp("256.1.2.3").error, "ipv4Range");
  assert.equal(validateIp("2001::db8::1").error, "ipv6Compression");
});

test("identifies out-of-scope extensions without silently extracting an IP", () => {
  for (const address of [
    "192.168.1.1/24",
    "::/0",
    "192.168.1.1:80",
    "[::1]",
    "[::1]:443",
    "fe80::1%eth0",
    "https://192.0.2.1/",
    "https://[::1]/",
  ]) {
    assert.equal(validateIp(address).error, "extended", address);
  }
});

test("batch results retain original whitespace, line numbers, and duplicates", () => {
  const results = validateIpLines(
    "\r\n 192.168.1.1 \r\n\t\n::1\r192.168.1.1\ninvalid",
  );
  assert.deepEqual(
    results.map(({ line, input, address, valid }) => ({
      line,
      input,
      address,
      valid,
    })),
    [
      { line: 2, input: " 192.168.1.1 ", address: "192.168.1.1", valid: true },
      { line: 4, input: "::1", address: "::1", valid: true },
      { line: 5, input: "192.168.1.1", address: "192.168.1.1", valid: true },
      { line: 6, input: "invalid", address: "invalid", valid: false },
    ],
  );
  assert.deepEqual(validateIpLines(" \r\n\t\n"), []);
  assert.equal(validateIp("\t ::1 \t").type, "IPv6");
});

test("agrees with Node's IP parser across 3,500 generated and mutated bare addresses", () => {
  for (let index = 0; index < 500; index += 1) {
    const ipv4 = [
      index % 256,
      (index * 7) % 256,
      (index * 19) % 256,
      (index * 31) % 256,
    ].join(".");
    const ipv6 = Array.from({ length: 8 }, (_, group) =>
      ((index * 79 + group * 997) % 65536).toString(16),
    ).join(":");
    for (const address of [
      ipv4,
      ipv6,
      `::ffff:${ipv4}`,
      `${index.toString(16)}::1`,
      `${ipv4}.1`,
      `${ipv6}:1`,
      `${index.toString(16)}::1::2`,
    ]) {
      const parsed = isIP(address);
      const result = validateIp(address);
      assert.equal(result.valid, parsed !== 0, address);
      assert.equal(result.type, parsed ? `IPv${parsed}` : null, address);
    }
  }
});
