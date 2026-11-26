import { parse, stringify } from "smol-toml";

const UNSAFE_KEYS = new Set(["__proto__", "prototype", "constructor"]);

export const JSON_TOML_LIMITS = Object.freeze({
  maxLength: 200000,
  maxDepth: 40,
  maxNodes: 20000,
});

function conversionError(code, zh, en) {
  const error = new Error(`${zh} / ${en}`);
  error.code = code;
  return error;
}

function checkInput(input) {
  if (typeof input !== "string" || !input.trim()) {
    throw conversionError("EMPTY_INPUT", "请先输入需要转换的内容。", "Enter content before converting.");
  }
  if (input.length > JSON_TOML_LIMITS.maxLength) {
    throw conversionError(
      "INPUT_TOO_LARGE",
      `单次最多 ${JSON_TOML_LIMITS.maxLength.toLocaleString("en-US")} 字符，请分段转换。`,
      `Use at most ${JSON_TOML_LIMITS.maxLength.toLocaleString("en-US")} characters per conversion.`,
    );
  }
}

function inspectJsonValue(value, depth = 1, counter = { count: 0 }) {
  if (depth > JSON_TOML_LIMITS.maxDepth) {
    throw conversionError(
      "JSON_TOO_DEEP",
      `JSON 嵌套超过 ${JSON_TOML_LIMITS.maxDepth} 层，请简化结构。`,
      `JSON nesting exceeds ${JSON_TOML_LIMITS.maxDepth} levels.`,
    );
  }
  counter.count += 1;
  if (counter.count > JSON_TOML_LIMITS.maxNodes) {
    throw conversionError(
      "TOO_MANY_NODES",
      `JSON 节点超过 ${JSON_TOML_LIMITS.maxNodes.toLocaleString("en-US")} 个，请分批转换。`,
      `JSON exceeds ${JSON_TOML_LIMITS.maxNodes.toLocaleString("en-US")} nodes.`,
    );
  }
  if (value === null) {
    throw conversionError(
      "TOML_NULL",
      "TOML 不支持 null，请移除该字段或改用字符串。",
      "TOML has no null value. Remove the field or use a string instead.",
    );
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw conversionError(
        "NON_FINITE_NUMBER",
        "JSON 包含非有限数字，请移除或改用字符串。",
        "JSON contains a non-finite number. Remove it or use a string instead.",
      );
    }
    if (Number.isInteger(value) && !Number.isSafeInteger(value)) {
      throw conversionError(
        "INTEGER_RANGE",
        "JSON 整数超出安全范围，请改用字符串。",
        "The JSON integer is outside the safe number range. Use a string instead.",
      );
    }
  }
  if (Array.isArray(value)) {
    for (const item of value) inspectJsonValue(item, depth + 1, counter);
    return;
  }
  if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      if (UNSAFE_KEYS.has(key)) {
        throw conversionError(
          "UNSAFE_KEY",
          `JSON 包含不安全保留键“${key}”，已停止转换。`,
          `JSON contains the reserved unsafe key "${key}". Conversion stopped.`,
        );
      }
      inspectJsonValue(child, depth + 1, counter);
    }
  }
}

function normalizeTomlValue(value, depth = 1, counter = { count: 0 }) {
  if (depth > JSON_TOML_LIMITS.maxDepth) {
    throw conversionError(
      "TOML_TOO_DEEP",
      `TOML 嵌套超过 ${JSON_TOML_LIMITS.maxDepth} 层，请简化结构。`,
      `TOML nesting exceeds ${JSON_TOML_LIMITS.maxDepth} levels.`,
    );
  }
  counter.count += 1;
  if (counter.count > JSON_TOML_LIMITS.maxNodes) {
    throw conversionError(
      "TOO_MANY_NODES",
      `TOML 节点超过 ${JSON_TOML_LIMITS.maxNodes.toLocaleString("en-US")} 个，请分批转换。`,
      `TOML exceeds ${JSON_TOML_LIMITS.maxNodes.toLocaleString("en-US")} nodes.`,
    );
  }
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "number" && !Number.isFinite(value)) {
    throw conversionError(
      "NON_FINITE_NUMBER",
      "TOML 包含 inf 或 nan，JSON 无法表示，请改用字符串。",
      "TOML contains inf or nan, which JSON cannot represent. Use a string instead.",
    );
  }
  if (typeof value === "bigint") {
    if (value <= BigInt(Number.MAX_SAFE_INTEGER) && value >= BigInt(Number.MIN_SAFE_INTEGER)) {
      return Number(value);
    }
    throw conversionError(
      "INTEGER_RANGE",
      "TOML 整数超出 JSON 安全范围，请改用字符串。",
      "The TOML integer is outside JSON's safe number range. Use a string instead.",
    );
  }
  if (Array.isArray(value)) {
    return value.map((item) => normalizeTomlValue(item, depth + 1, counter));
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, child]) => [key, normalizeTomlValue(child, depth + 1, counter)]),
    );
  }
  return value;
}

export function jsonToToml(input) {
  checkInput(input);
  let value;
  try {
    value = JSON.parse(input);
  } catch {
    throw conversionError("INVALID_JSON", "JSON 格式无效，请检查引号、逗号和括号。", "Invalid JSON. Check quotes, commas and brackets.");
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw conversionError(
      "TOML_ROOT",
      "JSON 顶层必须是对象，例如 {\"root\": {\"name\": \"UTool\"}}。",
      'The top-level JSON value must be an object, for example {"root":{"name":"UTool"}}.',
    );
  }
  inspectJsonValue(value);
  try {
    return stringify(value);
  } catch {
    throw conversionError("TOML_CONVERSION", "当前 JSON 值无法转换为 TOML。", "This JSON value cannot be converted to TOML.");
  }
}

export function tomlToJson(input) {
  checkInput(input);
  let value;
  try {
    value = parse(input, { integersAsBigInt: "asNeeded", unsafeKeyBehaviour: "throw" });
  } catch {
    throw conversionError("INVALID_TOML", "TOML 格式无效，请检查键名、等号和值。", "Invalid TOML. Check keys, equals signs and values.");
  }
  const normalized = normalizeTomlValue(value);
  return `${JSON.stringify(normalized, null, 2)}\n`;
}
