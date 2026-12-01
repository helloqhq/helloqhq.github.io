import test from "node:test";
import assert from "node:assert/strict";
import { ALL_TOOLS, TOOL_BY_ID } from "../src/lib/catalog.js";
import { sqlToEntity } from "../src/lib/sql-to-entity.js";
import { phpSerialize, phpUnserialize } from "../src/lib/php-serialize.js";
import { hexToText, textToHex } from "../src/lib/hex-codec.js";
import {
  decodeBase58,
  decodeBase58Check,
  decodeBase62BigInt,
  decodeBase62Bytes,
  encodeBase58,
  encodeBase58Check,
  encodeBase62BigInt,
  encodeBase62Bytes,
} from "../src/lib/base58-codec.js";
import {
  buildBase64Templates,
  bytesToBase64,
  detectMimeFromBytes,
  parseBase64Input,
} from "../src/lib/file-base64.js";
import { hashBcrypt, inspectBcryptHash, verifyBcrypt } from "../src/lib/bcrypt-tool.js";
import { computeCrcBytes, computeCrcFromInput } from "../src/lib/crc-calculator.js";
import { parseUserAgent, parseUserAgentBatch } from "../src/lib/ua-parser.js";
import {
  buildBorderRadiusValue,
  buildBoxShadowValue,
  createFlexItem,
  FLEX_CONTAINER_DEFAULTS,
  generateFlexCss,
  generateFlexHtml,
  generateGlassShadowCss,
} from "../src/lib/css-generators.js";

const NEW_TOOL_IDS = [
  "sql-to-entity",
  "php-serialize",
  "hex-codec",
  "base58-codec",
  "file-base64",
  "bcrypt-tool",
  "crc-calculator",
  "ua-parser",
  "css-flex-generator",
  "css-shadow-glass",
];

// 1. SQL to Entity
test("sql-to-entity parses MySQL and PostgreSQL DDL and generates Java, Go, TS, C#, Python", () => {
  const mysqlDdl = `
    -- user table
    CREATE TABLE \`t_order_item\` (
      \`id\` bigint(20) unsigned NOT NULL AUTO_INCREMENT COMMENT '主键',
      \`order_no\` varchar(32) NOT NULL COMMENT '订单号',
      \`amount\` decimal(10, 2) NOT NULL COMMENT '金额',
      \`is_paid\` tinyint(1) DEFAULT 0,
      \`created_at\` datetime DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (\`id\`)
    ) COMMENT='订单明细';
  `;

  const javaMp = sqlToEntity(mysqlDdl, {
    target: "java",
    javaStyle: "mybatis-plus",
    stripPrefix: "t_",
    addSwagger: true,
  });
  assert.equal(javaMp.tableCount, 1);
  assert.equal(javaMp.columnCount, 5);
  assert.match(javaMp.code, /@TableName\("t_order_item"\)/);
  assert.match(javaMp.code, /public class OrderItem/);
  assert.match(javaMp.code, /@TableId\(value = "id", type = IdType\.AUTO\)/);
  assert.match(javaMp.code, /private BigDecimal amount;/);
  assert.match(javaMp.code, /private Boolean isPaid;/);
  assert.match(javaMp.code, /@Schema\(description = "订单号"\)/);

  const goRes = sqlToEntity(mysqlDdl, { target: "go", stripPrefix: "t_" });
  assert.match(goRes.code, /type OrderItem struct/);
  assert.match(goRes.code, /Id uint64 `json:"id" gorm:"column:id;primaryKey;autoIncrement;not null"`/);
  assert.match(goRes.code, /func \(OrderItem\) TableName\(\) string/);

  const tsRes = sqlToEntity(mysqlDdl, { target: "typescript", stripPrefix: "t_" });
  assert.match(tsRes.code, /export interface OrderItem/);
  assert.match(tsRes.code, /id: number \| string;/);
  assert.match(tsRes.code, /isPaid\?: boolean \| null;/);

  const csRes = sqlToEntity(mysqlDdl, { target: "csharp", stripPrefix: "t_" });
  assert.match(csRes.code, /public class OrderItem/);
  assert.match(csRes.code, /public decimal Amount/);
  assert.match(csRes.code, /public DateTime\? CreatedAt/);

  const pyRes = sqlToEntity(mysqlDdl, { target: "python", stripPrefix: "t_" });
  assert.match(pyRes.code, /class OrderItem:/);
  assert.match(pyRes.code, /amount: Decimal/);

  const pgDdl = `
    CREATE TABLE "public"."audit_log" (
      "id" bigserial PRIMARY KEY,
      "payload" jsonb NOT NULL
    );
    COMMENT ON COLUMN "public"."audit_log"."payload" IS '事件载荷';
  `;
  const pgRes = sqlToEntity(pgDdl, { target: "java", javaStyle: "jpa" });
  assert.match(pgRes.code, /@Entity/);
  assert.match(pgRes.code, /事件载荷/);

  assert.throws(() => sqlToEntity(""), { code: "EMPTY_INPUT" });
  assert.throws(() => sqlToEntity("SELECT * FROM users;"), { code: "NO_CREATE_TABLE" });
});

// 2. PHP Serialize & Unserialize
test("php-serialize handles multibyte UTF-8 byte lengths, arrays, and objects bidirectionally", () => {
  const sample = {
    site: "U途工具",
    count: 42,
    price: 19.5,
    ok: true,
    empty: null,
    items: ["中文", "abc", false],
  };
  const serialized = phpSerialize(sample);
  assert.match(serialized, /s:10:"U途工具";/);
  assert.match(serialized, /s:6:"中文";/);

  const { value } = phpUnserialize(serialized);
  assert.deepEqual(value, sample);

  const phpObj = 'O:8:"UserInfo":2:{s:4:"name";s:6:"张三";s:11:"\u0000*\u0000internal";i:7;}';
  const objParsed = phpUnserialize(phpObj).value;
  assert.equal(objParsed.__phpClass, "UserInfo");
  assert.equal(objParsed.name, "张三");
  assert.equal(objParsed.internal, 7);

  assert.throws(() => phpUnserialize(""), { code: "EMPTY_INPUT" });
  assert.throws(() => phpUnserialize('s:99:"short";'), { code: "STRING_OUT_OF_BOUNDS" });
  assert.throws(() => phpUnserialize("x:1;"), { code: "UNSUPPORTED_TYPE" });
});

// 3. Hex Codec
test("hex-codec converts UTF-8, GBK, and Latin1 text to/from Hex accurately", () => {
  const utf8 = textToHex("Hello 中文", { charset: "utf-8", separator: " ", uppercase: true });
  assert.equal(utf8.byteCount, 12);
  assert.equal(utf8.hex, "48 65 6C 6C 6F 20 E4 B8 AD E6 96 87");
  assert.equal(hexToText("0x48, 0x65, 0x6c, 0x6c, 0x6f, 0x20, 0xe4, 0xb8, 0xad, 0xe6, 0x96, 0x87", { charset: "utf-8" }).text, "Hello 中文");

  const gbk = textToHex("中文", { charset: "gbk", separator: "", uppercase: true });
  assert.equal(gbk.hex, "D6D0CEC4");
  assert.equal(hexToText(gbk.hex, { charset: "gbk" }).text, "中文");

  assert.throws(() => hexToText("ABC"), { code: "ODD_HEX_LENGTH" });
  assert.throws(() => hexToText("ZZ"), { code: "INVALID_HEX_CHAR" });
});

// 4. Base58 & Base62 Codec
test("base58-codec preserves leading zero bytes, validates Base58Check, and encodes Base62 BigInt", async () => {
  const withZeros = new Uint8Array([0, 0, 1, 2, 3]);
  const b58 = encodeBase58(withZeros, "bitcoin");
  assert.ok(b58.startsWith("11"));
  assert.deepEqual(decodeBase58(b58, "bitcoin"), withZeros);

  const payload = new TextEncoder().encode("UTool-Base58Check");
  const checked = await encodeBase58Check(payload);
  const verified = await decodeBase58Check(checked);
  assert.deepEqual(verified, payload);

  const tampered = `${checked.slice(0, -1)}${checked.endsWith("1") ? "2" : "1"}`;
  await assert.rejects(() => decodeBase58Check(tampered), { code: "CHECKSUM_MISMATCH" });

  const b62 = encodeBase62Bytes(payload);
  assert.deepEqual(decodeBase62Bytes(b62), payload);

  const snowflake = "18446744073709551615";
  const shortId = encodeBase62BigInt(snowflake);
  assert.equal(shortId, "LygHa16AHYF");
  assert.equal(decodeBase62BigInt(shortId), snowflake);
});

// 5. File Base64 & Magic Bytes
test("file-base64 encodes/decodes bytes and identifies Magic Bytes signatures", () => {
  const pngHeader = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
  assert.deepEqual(detectMimeFromBytes(pngHeader), { mime: "image/png", ext: "png" });

  const b64 = bytesToBase64(pngHeader);
  const decoded = parseBase64Input(b64);
  assert.equal(decoded.mime, "image/png");
  assert.equal(decoded.ext, "png");
  assert.deepEqual(decoded.bytes, pngHeader);

  const pdfBytes = new TextEncoder().encode("%PDF-1.7\n");
  assert.deepEqual(detectMimeFromBytes(pdfBytes), { mime: "application/pdf", ext: "pdf" });

  const templates = buildBase64Templates(b64, "image/png", "logo.png");
  assert.ok(templates.dataUri.startsWith("data:image/png;base64,"));
  assert.match(templates.cssBackground, /background-image: url/);

  assert.throws(() => parseBase64Input("not valid base64!!!"), { code: "INVALID_BASE64" });
});

// 6. Bcrypt
test("bcrypt-tool verifies OpenBSD standard vectors and round-trips local hashes", () => {
  assert.equal(
    verifyBcrypt("abc", "$2a$06$If6bvum7DFjUnE9p2uDeDu0YHzrHM6tf.iqN8.yx.jNN1ILEf7h0i").matches,
    true,
  );
  assert.equal(
    verifyBcrypt("", "$2a$05$CCCCCCCCCCCCCCCCCCCCC.7uG0VCzI2bS7j6ymqJi9CdcdxiRTWNy").matches,
    true,
  );
  assert.equal(
    verifyBcrypt("U*U", "$2a$05$CCCCCCCCCCCCCCCCCCCCC.E5YPO9kmyuRGyh0XouQYb4YMJKvyOeW").matches,
    true,
  );

  const generated = hashBcrypt("UTool-密码-2026", { rounds: 5, version: "2b" });
  assert.match(generated.hash, /^\$2b\$05\$.{53}$/);
  assert.equal(verifyBcrypt("UTool-密码-2026", generated.hash).matches, true);
  assert.equal(verifyBcrypt("wrong-pass", generated.hash).matches, false);

  const info = inspectBcryptHash(generated.hash);
  assert.equal(info.rounds, 5);
  assert.equal(info.version, "$2b$");

  assert.throws(() => hashBcrypt("pw", { rounds: 20 }), { code: "INVALID_ROUNDS" });
  assert.throws(() => verifyBcrypt("pw", "bad-hash"), { code: "INVALID_HASH" });
});

// 7. CRC32 / CRC16
test("crc-calculator matches standard 123456789 test vectors across all 6 algorithms", () => {
  const { results, byteCount } = computeCrcFromInput("123456789", "text");
  assert.equal(byteCount, 9);
  const byId = Object.fromEntries(results.map((r) => [r.id, r.hexUpper]));
  assert.equal(byId.crc32, "CBF43926");
  assert.equal(byId.crc32c, "E3069283");
  assert.equal(byId["crc16-modbus"], "4B37");
  assert.equal(byId["crc16-ccitt-false"], "29B1");
  assert.equal(byId["crc16-xmodem"], "31C3");
  assert.equal(byId["crc16-ibm"], "BB3D");

  const hexRes = computeCrcFromInput("31 32 33 34 35 36 37 38 39", "hex");
  assert.equal(hexRes.results[0].hexUpper, "CBF43926");
  assert.equal(computeCrcBytes(new Uint8Array([0x01, 0x02]))[0].width, 32);
  assert.throws(() => computeCrcFromInput("ABC", "hex"), { code: "ODD_HEX" });
});

// 8. UA Parser
test("ua-parser accurately detects browsers, engines, OS, devices, bots, and batches", () => {
  const chromeMac = parseUserAgent(
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36",
  );
  assert.equal(chromeMac.browser.name, "Chrome");
  assert.equal(chromeMac.browser.major, "134");
  assert.equal(chromeMac.engine.name, "Blink");
  assert.equal(chromeMac.os.name, "macOS");
  assert.equal(chromeMac.device.type, "Desktop");

  const wechat = parseUserAgent(
    "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36 MicroMessenger/8.0.50",
  );
  assert.equal(wechat.browser.name, "WeChat (MicroMessenger)");
  assert.equal(wechat.os.name, "Android");
  assert.equal(wechat.isMobile, true);

  const bot = parseUserAgent("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)");
  assert.equal(bot.isBot, true);
  assert.equal(bot.device.type, "Bot / Crawler");

  const batch = parseUserAgentBatch("curl/8.6.0\nMozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1");
  assert.equal(batch.length, 2);
  assert.equal(batch[0].browser.name, "curl");
  assert.equal(batch[1].os.name, "iOS");
});

// 9 & 10. CSS Generators
test("css-generators produces valid Flexbox, Glassmorphism, Box-Shadow, and Border-Radius CSS", () => {
  const items = [createFlexItem(1), { ...createFlexItem(2), flexGrow: 1, alignSelf: "center" }];
  const flexCss = generateFlexCss({ ...FLEX_CONTAINER_DEFAULTS, justifyContent: "space-between", gap: 16 }, items);
  assert.match(flexCss, /display: flex;/);
  assert.match(flexCss, /justify-content: space-between;/);
  assert.match(flexCss, /gap: 16px;/);
  assert.match(flexCss, /\.flex-container > \.item-2/);
  assert.match(flexCss, /align-self: center;/);
  assert.match(generateFlexHtml(items), /class="flex-item item-2"/);

  const radiusVal = buildBorderRadiusValue({ linked: false, unit: "px", topLeft: 12, topRight: 24, bottomRight: 12, bottomLeft: 24 });
  assert.equal(radiusVal, "12px 24px 12px 24px");

  const shadowVal = buildBoxShadowValue([{ offsetX: 0, offsetY: 8, blur: 24, spread: 0, color: "#000000", opacity: 0.2, inset: true }]);
  assert.equal(shadowVal, "inset 0px 8px 24px 0px rgba(0, 0, 0, 0.2)");

  const glassCss = generateGlassShadowCss({
    mode: "glass",
    glass: { blur: 16, opacity: 0.25, saturate: 180, tintColor: "#ffffff", borderColor: "#ffffff", borderOpacity: 0.3 },
    shadows: [{ offsetX: 0, offsetY: 12, blur: 32, spread: 0, color: "#0f172a", opacity: 0.25, inset: false }],
    radius: { linked: true, unit: "px", topLeft: 16 },
  });
  assert.match(glassCss, /backdrop-filter: blur\(16px\) saturate\(180%\);/);
  assert.match(glassCss, /border-radius: 16px;/);
  assert.match(glassCss, /box-shadow:/);
});

// Catalog & SEO Integrity
test("all 10 new BeJSON replica tools are registered uniquely with valid bilingual SEO", () => {
  const ids = new Set();
  const slugs = new Set();
  for (const tool of ALL_TOOLS) {
    assert.ok(!ids.has(tool.id), `Duplicate tool id: ${tool.id}`);
    assert.ok(!slugs.has(tool.slug), `Duplicate tool slug: ${tool.slug}`);
    ids.add(tool.id);
    slugs.add(tool.slug);
  }

  for (const id of NEW_TOOL_IDS) {
    const tool = TOOL_BY_ID[id];
    assert.ok(tool, `Missing tool ${id}`);
    assert.equal(tool.rendererId, id);
    for (const lang of ["zh", "en"]) {
      const seo = tool.seo[lang];
      assert.ok(seo.metaTitle, `Missing metaTitle for ${id}.${lang}`);
      assert.ok(seo.metaDescription, `Missing metaDescription for ${id}.${lang}`);
      assert.ok(seo.intro.length > 0, `Missing intro for ${id}.${lang}`);
      assert.ok(seo.useCases.length > 0, `Missing useCases for ${id}.${lang}`);
      assert.ok(seo.steps.length > 0, `Missing steps for ${id}.${lang}`);
      assert.equal(seo.faqSchema, false);
      for (const related of seo.relatedToolIds) {
        assert.ok(ids.has(related), `Broken relatedToolId '${related}' on ${id}.${lang}`);
      }
    }
  }
});
