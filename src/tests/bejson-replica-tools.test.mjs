import test from "node:test";
import assert from "node:assert/strict";
import {
  convertPrivateKeyFormat,
  convertPublicKeyFormat,
  generateRsaKeyPair,
  inspectRsaKey,
  rsaDecrypt,
  rsaEncrypt,
  rsaSign,
  rsaVerify,
} from "../src/lib/rsa-tool.js";
import { propertiesToYaml, yamlToProperties } from "../src/lib/properties-yaml.js";
import {
  createSampleExifJpeg,
  detectImageFormat,
  parseImageExif,
  parseTiffExif,
  stripImageMetadata,
} from "../src/lib/image-exif.js";

function getErrorCode(fn) {
  try {
    fn();
  } catch (error) {
    return error.code || error.message;
  }
  return "OK";
}

async function getAsyncErrorCode(fn) {
  try {
    await fn();
  } catch (error) {
    return error.code || error.message;
  }
  return "OK";
}

// --- 1. RSA / RSA2 tests ---

test("rsa-tool generates keys, converts PKCS#1/PKCS#8 formats, and inspects metadata", async () => {
  const pair8 = await generateRsaKeyPair({ modulusBits: 1024, format: "pkcs8" });
  assert.match(pair8.publicKey, /-----BEGIN PUBLIC KEY-----/);
  assert.match(pair8.privateKey, /-----BEGIN PRIVATE KEY-----/);

  const pubInfo = inspectRsaKey(pair8.publicKey, "public", "pkcs1-v1_5");
  assert.equal(pubInfo.valid, true);
  assert.equal(pubInfo.format, "SPKI");
  assert.equal(pubInfo.modulusBits, 1024);
  assert.equal(pubInfo.maxChunkBytes, 117);

  const pkcs1Pub = convertPublicKeyFormat(pair8.publicKey, "pkcs1");
  const pkcs1Priv = convertPrivateKeyFormat(pair8.privateKey, "pkcs1");
  assert.match(pkcs1Pub, /-----BEGIN RSA PUBLIC KEY-----/);
  assert.match(pkcs1Priv, /-----BEGIN RSA PRIVATE KEY-----/);

  assert.equal(convertPublicKeyFormat(pkcs1Pub, "spki"), pair8.publicKey);
  assert.equal(convertPrivateKeyFormat(pkcs1Priv, "pkcs8"), pair8.privateKey);
});

test("rsa-tool encrypts and decrypts long UTF-8 payloads across PKCS#1 v1.5 and OAEP", async () => {
  const pair = await generateRsaKeyPair({ modulusBits: 2048, format: "pkcs8" });
  const pkcs1Pub = convertPublicKeyFormat(pair.publicKey, "pkcs1");
  const pkcs1Priv = convertPrivateKeyFormat(pair.privateKey, "pkcs1");

  const longMessage = "UTool RSA 中文分段加解密验证 🔐 — ".repeat(25);

  // PKCS#1 v1.5 (Base64) with cross-format PKCS#1 public & PKCS#8 private
  const encPkcs1 = await rsaEncrypt(longMessage, pkcs1Pub, {
    padding: "pkcs1-v1_5",
    outputEncoding: "base64",
  });
  assert.ok(encPkcs1.chunkCount > 1);
  const decPkcs1 = await rsaDecrypt(encPkcs1.ciphertext, pair.privateKey, {
    padding: "pkcs1-v1_5",
    inputEncoding: "base64",
  });
  assert.equal(decPkcs1.plaintext, longMessage);

  // RSA-OAEP SHA-256 (Hex) with SPKI public & PKCS#1 private
  const encOaep256 = await rsaEncrypt(longMessage, pair.publicKey, {
    padding: "oaep-sha256",
    outputEncoding: "hex",
  });
  assert.match(encOaep256.ciphertext, /^[0-9a-f]+$/);
  const decOaep256 = await rsaDecrypt(encOaep256.ciphertext, pkcs1Priv, {
    padding: "oaep-sha256",
    inputEncoding: "hex",
  });
  assert.equal(decOaep256.plaintext, longMessage);

  // RSA-OAEP SHA-1
  const encOaep1 = await rsaEncrypt("hello oaep sha1", pair.publicKey, {
    padding: "oaep-sha1",
  });
  const decOaep1 = await rsaDecrypt(encOaep1.ciphertext, pair.privateKey, {
    padding: "oaep-sha1",
  });
  assert.equal(decOaep1.plaintext, "hello oaep sha1");
});

test("rsa-tool signs and verifies RSA2 (SHA-256) and RSA (SHA-1) and rejects tampering", async () => {
  const pair = await generateRsaKeyPair({ modulusBits: 2048, format: "pkcs1" });
  const payload = "app_id=2026&charset=utf-8&total_amount=99.00";

  const sigRsa2 = await rsaSign(payload, pair.privateKey, {
    hash: "SHA-256",
    outputEncoding: "base64",
  });
  const ok = await rsaVerify(payload, sigRsa2.signature, pair.publicKey, {
    hash: "SHA-256",
    inputEncoding: "base64",
  });
  assert.equal(ok.verified, true);

  const tampered = await rsaVerify(`${payload}0`, sigRsa2.signature, pair.publicKey, {
    hash: "SHA-256",
    inputEncoding: "base64",
  });
  assert.equal(tampered.verified, false);

  const sigSha1 = await rsaSign(payload, pair.privateKey, {
    hash: "SHA-1",
    outputEncoding: "hex",
  });
  const okSha1 = await rsaVerify(payload, sigSha1.signature, pair.publicKey, {
    hash: "SHA-1",
    inputEncoding: "hex",
  });
  assert.equal(okSha1.verified, true);
});

test("rsa-tool reports clear errors for invalid keys and mismatched inputs", async () => {
  const pair = await generateRsaKeyPair({ modulusBits: 1024, format: "pkcs8" });
  assert.equal(await getAsyncErrorCode(() => rsaEncrypt("", pair.publicKey)), "EMPTY_INPUT");
  assert.equal(
    await getAsyncErrorCode(() => rsaEncrypt("hi", pair.privateKey)),
    "KEY_KIND_MISMATCH",
  );
  assert.equal(
    await getAsyncErrorCode(() => rsaDecrypt("abcd", pair.privateKey)),
    "INVALID_CIPHERTEXT",
  );
  assert.equal(
    await getAsyncErrorCode(() => rsaEncrypt("hi", "not-a-valid-key")),
    "INVALID_BASE64",
  );
});

// --- 2. Properties <-> YAML tests ---

test("properties-yaml converts Properties to YAML with nesting, arrays, continuations, and type safety", () => {
  const input = `# Comment line
! Bang comment
spring.application.name = demo-app
server.port: 8080
server.ssl.enabled=false
order.code=00123
snowflake.id=9007199254740993
app.message=hello \\
  world\\nnext
app.title=\\u4e2d\\u6587
app.nodes[0].host=10.0.0.1
app.nodes[1].host=10.0.0.2
`;
  const { yaml, entryCount, commentLines } = propertiesToYaml(input, { indent: 2 });
  assert.equal(entryCount, 9);
  assert.equal(commentLines, 2);
  assert.match(yaml, /port: 8080/);
  assert.match(yaml, /enabled: false/);
  assert.match(yaml, /code: "00123"/);
  assert.match(yaml, /id: "9007199254740993"/);
  assert.match(yaml, /title: 中文/);
  assert.match(yaml, /host: 10\.0\.0\.2/);
});

test("properties-yaml converts YAML to Properties across bracket, dot, and comma array modes", () => {
  const yaml = `server:
  port: 8080
tags:
  - alpha
  - beta
nodes:
  - host: 127.0.0.1
    port: 3306
label: 测试
`;
  const bracket = yamlToProperties(yaml, { arrayMode: "bracket" });
  assert.match(bracket.properties, /tags\[0\]=alpha/);
  assert.match(bracket.properties, /nodes\[0\]\.host=127\.0\.0\.1/);

  const dot = yamlToProperties(yaml, { arrayMode: "dot", sortKeys: true, escapeUnicode: true });
  assert.match(dot.properties, /tags\.1=beta/);
  assert.match(dot.properties, /label=\\u6d4b\\u8bd5/);
  assert.ok(dot.properties.indexOf("label=") < dot.properties.indexOf("server.port="));

  const comma = yamlToProperties(yaml, { arrayMode: "comma" });
  assert.match(comma.properties, /tags=alpha,beta/);
  assert.match(comma.properties, /nodes\[0\]\.port=3306/);
});

test("properties-yaml rejects unsafe keys, conflicts, and multi-document YAML", () => {
  assert.equal(getErrorCode(() => propertiesToYaml("__proto__.polluted=1")), "UNSAFE_KEY");
  assert.equal(
    getErrorCode(() => propertiesToYaml("app.port=8080\napp.port.tls=true")),
    "KEY_CONFLICT",
  );
  assert.equal(
    getErrorCode(() => yamlToProperties("---\na: 1\n---\nb: 2")),
    "MULTIPLE_DOCS",
  );
  assert.equal(getErrorCode(() => yamlToProperties("just a scalar")), "YAML_ROOT");
});

// --- 3. Image EXIF tests ---

test("image-exif parses built-in sample JPEG EXIF & GPS and strips metadata losslessly", () => {
  const sampleJpeg = createSampleExifJpeg();
  assert.equal(detectImageFormat(sampleJpeg), "jpeg");

  const parsed = parseImageExif(sampleJpeg);
  assert.equal(parsed.format, "jpeg");
  assert.equal(parsed.width, 1);
  assert.equal(parsed.height, 1);
  assert.equal(parsed.hasExif, true);
  assert.equal(parsed.summary.camera, "UTool Optics UTool Demo Cam X1");
  assert.equal(parsed.summary.aperture, "f/1.8");
  assert.equal(parsed.summary.shutter, "1/250 s");
  assert.equal(parsed.summary.iso, "100");
  assert.equal(parsed.summary.focalLength, "35 mm");
  assert.ok(parsed.summary.gps);
  assert.ok(Math.abs(parsed.summary.gps.latitude - 31.2304) < 0.001);
  assert.ok(Math.abs(parsed.summary.gps.longitude - 121.4737) < 0.001);

  const stripped = stripImageMetadata(sampleJpeg);
  assert.equal(stripped.lossless, true);
  assert.ok(stripped.removedSegments.includes("EXIF (APP1)"));
  assert.ok(stripped.cleanedSize < stripped.originalSize);
  assert.equal(stripped.cleanedBytes[0], 0xff);
  assert.equal(stripped.cleanedBytes[1], 0xd8);
  assert.equal(stripped.cleanedBytes[stripped.cleanedBytes.length - 2], 0xff);
  assert.equal(stripped.cleanedBytes[stripped.cleanedBytes.length - 1], 0xd9);

  const after = parseImageExif(stripped.cleanedBytes);
  assert.equal(after.hasExif, false);
  assert.equal(after.tags.length, 0);
  assert.equal(after.summary.gps, null);
  assert.equal(after.width, 1);
  assert.equal(after.height, 1);
});

test("image-exif handles Little-Endian TIFF and strips WebP EXIF chunk + VP8X flag", () => {
  // Minimal Little-Endian TIFF with Model = "LE-CAM"
  const tiff = new Uint8Array([
    0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00,
    0x01, 0x00,
    0x10, 0x01, 0x02, 0x00, 0x07, 0x00, 0x00, 0x00, 0x1a, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00,
    0x4c, 0x45, 0x2d, 0x43, 0x41, 0x4d, 0x00,
  ]);
  const tiffResult = parseTiffExif(tiff);
  assert.equal(tiffResult.byteOrder, "Little-Endian (II)");
  assert.equal(tiffResult.tags[0].displayValue, "LE-CAM");

  // Build WebP with VP8X (EXIF flag 0x08 set) + EXIF chunk
  const vp8xPayload = new Uint8Array([0x08, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const makeChunk = (fourCC, payload) => {
    const pad = payload.length % 2;
    const out = new Uint8Array(8 + payload.length + pad);
    for (let i = 0; i < 4; i += 1) out[i] = fourCC.charCodeAt(i);
    const view = new DataView(out.buffer);
    view.setUint32(4, payload.length, true);
    out.set(payload, 8);
    return out;
  };
  const c1 = makeChunk("VP8X", vp8xPayload);
  const c2 = makeChunk("EXIF", tiff);
  const webp = new Uint8Array(12 + c1.length + c2.length);
  webp.set([0x52, 0x49, 0x46, 0x46], 0);
  new DataView(webp.buffer).setUint32(4, 4 + c1.length + c2.length, true);
  webp.set([0x57, 0x45, 0x42, 0x50], 8);
  webp.set(c1, 12);
  webp.set(c2, 12 + c1.length);

  const webpParsed = parseImageExif(webp);
  assert.equal(webpParsed.format, "webp");
  assert.equal(webpParsed.hasExif, true);
  assert.equal(webpParsed.summary.camera, "LE-CAM");

  const strippedWebp = stripImageMetadata(webp);
  assert.deepEqual(strippedWebp.removedSegments, ["EXIF"]);
  // VP8X EXIF flag cleared
  assert.equal(strippedWebp.cleanedBytes[20] & 0x0c, 0);
  const webpAfter = parseImageExif(strippedWebp.cleanedBytes);
  assert.equal(webpAfter.hasExif, false);
});
