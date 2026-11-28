import test from "node:test";
import assert from "node:assert/strict";
import { gunzipSync, gzipSync } from "node:zlib";
import {
  GZIP_LIMITS,
  GzipToolError,
  decodeBase64,
  encodeBase64,
  formatByteSize,
  gzipCompress,
  gzipDecompress,
  gzipMessage,
} from "../src/lib/gzip.js";

async function expectCode(promise, code) {
  await assert.rejects(promise, (error) => {
    assert.ok(error instanceof GzipToolError);
    assert.equal(error.code, code);
    return true;
  });
}

test("gzip compresses text to a valid Base64 Gzip stream", async () => {
  const text = "Hello, 世界！\n".repeat(100);
  const result = await gzipCompress(text);
  const bytes = decodeBase64(result.base64);
  assert.deepEqual(bytes, result.bytes);
  assert.equal(bytes[0], 0x1f);
  assert.equal(bytes[1], 0x8b);
  assert.equal(Buffer.from(bytes).toString("base64"), result.base64);
  assert.equal(gunzipSync(bytes).toString("utf8"), text);
  assert.equal(result.inputBytes, Buffer.byteLength(text));
  assert.equal(result.outputBytes, bytes.length);
  assert.ok(bytes.length < result.inputBytes);
});

test("gzip decompresses Node-generated data and round trips Unicode", async () => {
  const text = "中文、English、Emoji 😀🎉\n第二行\t结尾";
  const external = gzipSync(Buffer.from(text, "utf8")).toString("base64");
  const result = await gzipDecompress(external);
  assert.equal(result.text, text);
  assert.equal(result.inputBytes, Buffer.byteLength(external, "base64"));
  assert.equal(result.outputBytes, Buffer.byteLength(text));

  const compressed = await gzipCompress(text);
  const restored = await gzipDecompress(compressed.base64);
  assert.equal(restored.text, text);
});

test("Base64 accepts line wrapping and optional padding", async () => {
  const bytes = Uint8Array.from([0, 1, 2, 253, 254, 255]);
  const encoded = encodeBase64(bytes);
  assert.equal(Buffer.from(bytes).toString("base64"), encoded);
  assert.deepEqual(decodeBase64(encoded), bytes);
  assert.deepEqual(decodeBase64(`${encoded.slice(0, 4)}\n${encoded.slice(4)}`), bytes);
  assert.deepEqual(decodeBase64(encoded.replace(/=+$/, "")), bytes);
});

test("gzip rejects empty, malformed and damaged input", async () => {
  await expectCode(gzipDecompress(""), "EMPTY");
  for (const input of ["not base64!", "A", "AA=A", "====", "YQ="]) {
    await expectCode(gzipDecompress(input), "INVALID_BASE64");
  }
  await expectCode(gzipDecompress(Buffer.from("plain text").toString("base64")), "INVALID_GZIP");
  await expectCode(
    gzipDecompress(Buffer.from([0x1f, 0x8b, 0, 0, 0, 0, 0, 0, 0, 0]).toString("base64")),
    "INVALID_GZIP",
  );
});

test("gzip rejects compressed content that is not UTF-8 text", async () => {
  const external = gzipSync(Buffer.from([0xff, 0xfe, 0x80])).toString("base64");
  await expectCode(gzipDecompress(external), "INVALID_UTF8");
});

test("gzip enforces text, compressed and decompressed size limits", async () => {
  await expectCode(gzipCompress("😀".repeat(600000)), "INPUT_TOO_LARGE");
  const oversizedCompressed = Buffer.alloc(GZIP_LIMITS.compressedBytes + 1);
  oversizedCompressed[0] = 0x1f;
  oversizedCompressed[1] = 0x8b;
  await expectCode(gzipDecompress(oversizedCompressed.toString("base64")), "INPUT_TOO_LARGE");
  const oversizedOutput = Buffer.alloc(GZIP_LIMITS.decompressedBytes + 1, 97);
  await expectCode(gzipDecompress(gzipSync(oversizedOutput).toString("base64")), "OUTPUT_TOO_LARGE");
});

test("gzip provides bilingual errors and readable sizes", () => {
  assert.match(gzipMessage("INVALID_BASE64", "zh"), /Base64/);
  assert.match(gzipMessage("INVALID_BASE64", "en"), /Invalid Base64/);
  assert.equal(formatByteSize(512, "zh"), "512 字节");
  assert.equal(formatByteSize(512, "en"), "512 B");
  assert.equal(formatByteSize(1536, "en"), "1.50 KB");
  assert.equal(formatByteSize(10 * 1024 * 1024, "zh"), "10.0 MB");
});
