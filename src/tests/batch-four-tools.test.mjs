import test from "node:test";
import assert from "node:assert/strict";
import QRCode from "qrcode";
import domino from "@mixmark-io/domino";
import { calculateSubnet } from "../src/lib/subnet.js";
import { decodeQr } from "../src/lib/qr-reader.js";
import { convertHtmlToMarkdown } from "../src/lib/html-markdown.js";

test("IPv4 subnet boundaries cover ordinary, zero, signed-bit and maximum addresses", () => {
  assert.deepEqual(calculateSubnet("192.168.1.42", "24"), {
    address: "192.168.1.42",
    prefix: 24,
    cidr: "192.168.1.0/24",
    mask: "255.255.255.0",
    wildcard: "0.0.0.255",
    network: "192.168.1.0",
    last: "192.168.1.255",
    broadcast: "192.168.1.255",
    firstHost: "192.168.1.1",
    lastHost: "192.168.1.254",
    total: 256,
    usable: 254,
  });
  const zero = calculateSubnet("255.255.255.255", "/0");
  assert.equal(zero.cidr, "0.0.0.0/0");
  assert.equal(zero.total, 4294967296);
  assert.equal(zero.usable, 4294967294);
  assert.equal(zero.lastHost, "255.255.255.254");
  assert.equal(calculateSubnet("200.1.2.3", "255.0.0.0").network, "200.0.0.0");
  assert.equal(calculateSubnet("0.0.0.0", "0.0.0.0").prefix, 0);
});

test("/31 point-to-point endpoints and /32 single hosts do not invent broadcast addresses", () => {
  const pair = calculateSubnet("255.255.255.255", "31");
  assert.equal(pair.firstHost, "255.255.255.254");
  assert.equal(pair.lastHost, "255.255.255.255");
  assert.equal(pair.usable, 2);
  assert.equal(pair.broadcast, null);
  const host = calculateSubnet("0.0.0.0", "255.255.255.255");
  assert.equal(host.usable, 1);
  assert.equal(host.firstHost, "0.0.0.0");
  assert.equal(host.lastHost, "0.0.0.0");
  assert.equal(host.broadcast, null);
});

test("subnet validation rejects extended IPs, leading zeros and non-contiguous masks", () => {
  for (const ip of [
    "",
    "192.168.01.1",
    "256.1.1.1",
    "192.168.1.1/24",
    "::1",
    "1.2.3.4:80",
  ])
    assert.throws(() => calculateSubnet(ip, "24"), /INVALID_IPV4/);
  for (const prefix of ["", "33", "-1", "01", "//24", "24/24"])
    assert.throws(() => calculateSubnet("1.2.3.4", prefix), /INVALID_PREFIX/);
  for (const mask of ["1.5", "255.0.255.0", "0.0.0.1", "255.255.255.256"])
    assert.throws(() => calculateSubnet("1.2.3.4", mask), /INVALID_MASK/);
  for (let prefix = 0; prefix <= 32; prefix++) {
    const first = calculateSubnet("172.23.45.67", String(prefix));
    assert.deepEqual(calculateSubnet("172.23.45.67", first.mask), first);
  }
});

function qrPixels(text, invert = false) {
  const qr = QRCode.create(text, { errorCorrectionLevel: "M" });
  const size = (qr.modules.size + 8) * 5;
  const data = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const row = Math.floor(y / 5) - 4,
        col = Math.floor(x / 5) - 4;
      const dark =
        row >= 0 &&
        col >= 0 &&
        row < qr.modules.size &&
        col < qr.modules.size &&
        qr.modules.get(row, col);
      const value = !!dark === invert ? 255 : 0;
      data.set([value, value, value, 255], (y * size + x) * 4);
    }
  return { data, size };
}
test("QR decoder reads independently generated Unicode, URLs and inverted codes", () => {
  for (const text of [
    "https://utool.top/?a=1&b=2",
    "你好，在线工具箱\n第二行",
    "javascript:alert(1)",
  ])
    for (const invert of [false, true]) {
      const { data, size } = qrPixels(text, invert);
      assert.equal(decodeQr(data, size, size).output, text);
    }
  assert.throws(
    () => decodeQr(new Uint8ClampedArray(400), 10, 10),
    /QR_NOT_FOUND/,
  );
  assert.throws(
    () => decodeQr(new Uint8ClampedArray(4), 20, 20),
    /INVALID_PIXELS/,
  );
});

const convert = (input) =>
  convertHtmlToMarkdown(input, domino.createDocument(""));
test("HTML conversion preserves headings, lists, quotes, links and fenced code as Markdown", () => {
  const { output, warnings } = convert(
    '<h1>Hello 世界</h1><p><strong>Bold</strong> and <em>italic</em>, <a href="https://utool.top/">UTool</a>.</p><ul><li>One</li><li>Two</li></ul><blockquote><p>Quote</p></blockquote><pre><code class="language-js">const a = 1;\n</code></pre>',
  );
  assert.match(output, /^# Hello 世界/);
  assert.match(output, /\*\*Bold\*\* and \*italic\*/);
  assert.match(output, /\[UTool\]\(https:\/\/utool.top\/\)/);
  assert.match(output, /-\s+One/);
  assert.match(output, /> Quote/);
  assert.match(output, /```js\nconst a = 1;\n```/);
  assert.deepEqual(warnings, []);
});

test("HTML tables preserve rows, escape pipe characters and handle missing headers and merged cells", () => {
  assert.equal(
    convert(
      "<table><tr><th>A</th><th>B</th></tr><tr><td>x|y</td><td><strong>z</strong></td></tr></table>",
    ).output,
    "| A | B |\n| --- | --- |\n| x\\|y | **z** |",
  );
  assert.equal(
    convert("<table><tr><td>x</td><td>y</td></tr></table>").output,
    "|  |  |\n| --- | --- |\n| x | y |",
  );
  const merged = convert(
    '<table><tr><td colspan="2">Keep me</td></tr><tr><td>A</td><td>B</td></tr></table>',
  );
  assert.match(merged.output, /Keep me/);
  assert.match(merged.output, /A \/ B/);
  assert.deepEqual(merged.warnings, ["COMPLEX_TABLE"]);
  assert.equal(convert("<table></table>").output, "");
});

test("HTML conversion removes active content and unsafe URL schemes while retaining reference text", () => {
  const result = convert(
    '<script>globalThis.__ran = true;</script><style>p{color:red}</style><iframe src="https://example.invalid/"></iframe><p><a href="java&#10;script:alert(1)">Readable link</a><img src="https://example.invalid/image.png" alt="Remote image"><img src="data:text/html,bad" alt="Unsafe image"></p>',
  );
  assert.equal(globalThis.__ran, undefined);
  assert.match(result.output, /Readable link/);
  assert.match(
    result.output,
    /!\[Remote image\]\(https:\/\/example.invalid\/image.png\)/,
  );
  assert.doesNotMatch(
    result.output,
    /javascript:|data:|globalThis|color:red|<iframe/,
  );
  assert.deepEqual(result.warnings, ["UNSAFE_URL"]);
});

test("HTML conversion rejects excessive input, depth and nodes instead of freezing or truncating", () => {
  assert.throws(() => convert("   "), /EMPTY_INPUT/);
  assert.throws(() => convert("a".repeat(200001)), /HTML_TOO_LARGE/);
  assert.throws(
    () => convert("<div>".repeat(81) + "x" + "</div>".repeat(81)),
    /HTML_COMPLEX/,
  );
  assert.throws(() => convert("<i>x</i>".repeat(5001)), /HTML_COMPLEX/);
});
