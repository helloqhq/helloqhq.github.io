export const JSON_GET_LIMITS = Object.freeze({
  inputChars: 200_000,
  depth: 40,
  params: 20_000,
});

const UNSAFE_KEYS = new Set(["__proto__", "prototype", "constructor"]);
const APPEND = Symbol("append");
const RAW_ESCAPE_PATTERN = /[%&=+#?\[\]\u0000-\u001f\u007f]/g;

export class JsonGetError extends Error {
  constructor(code) {
    super(code);
    this.name = "JsonGetError";
    this.code = code;
  }
}

function fail(code) {
  throw new JsonGetError(code);
}

function requireInput(input) {
  const text = String(input ?? "");
  if (!text.trim()) fail("EMPTY");
  if (text.length > JSON_GET_LIMITS.inputChars) fail("INPUT_TOO_LARGE");
  return text;
}

function encodeQueryValue(value, encode) {
  try {
    const encoded = encodeURIComponent(value);
    return encode
      ? encoded
      : value.replace(RAW_ESCAPE_PATTERN, (char) => encodeURIComponent(char));
  } catch {
    fail("INVALID_UNICODE");
  }
}

function encodeKeySegment(key, encode) {
  return encodeQueryValue(key, encode).replaceAll(".", "%2E");
}

function scalarToString(value) {
  return value === null ? "null" : String(value);
}

export function jsonToGet(input, { encode = true } = {}) {
  const text = requireInput(input);
  let root;
  try {
    root = JSON.parse(text);
  } catch {
    fail("INVALID_JSON");
  }
  if (!root || Array.isArray(root) || typeof root !== "object") {
    fail("ROOT_NOT_OBJECT");
  }

  const params = [];
  let skippedCount = 0;

  function visit(value, path, depth) {
    if (depth > JSON_GET_LIMITS.depth) fail("DEPTH_LIMIT");

    if (Array.isArray(value)) {
      if (value.length === 0) {
        skippedCount += 1;
        return;
      }
      value.forEach((item, index) => visit(item, `${path}[${index}]`, depth + 1));
      return;
    }

    if (value && typeof value === "object") {
      const entries = Object.entries(value);
      if (entries.length === 0) {
        skippedCount += 1;
        return;
      }
      for (const [key, item] of entries) {
        validateKey(key);
        const segment = encodeKeySegment(key, encode);
        visit(item, path ? `${path}.${segment}` : segment, depth + 1);
      }
      return;
    }

    if (params.length >= JSON_GET_LIMITS.params) fail("PARAM_LIMIT");
    params.push(`${path}=${encodeQueryValue(scalarToString(value), encode)}`);
  }

  visit(root, "", 0);
  return {
    query: params.join("&"),
    paramCount: params.length,
    skippedCount,
  };
}

function extractQuery(input) {
  const text = requireInput(input).split("#", 1)[0];
  if (text.startsWith("?")) return text.slice(1);

  if (/^[a-z][a-z\d+.-]*:\/\//i.test(text) || text.startsWith("//")) {
    try {
      return new URL(text, "https://local.invalid").search.slice(1);
    } catch {
      fail("INVALID_URL");
    }
  }

  if (text.startsWith("/") && text.includes("?")) {
    return text.slice(text.indexOf("?") + 1);
  }
  return text;
}

function decodeQueryComponent(value) {
  try {
    return decodeURIComponent(value.replaceAll("+", " "));
  } catch {
    fail("INVALID_ENCODING");
  }
}

function validateKey(key) {
  if (!key) fail("EMPTY_KEY");
  if (UNSAFE_KEYS.has(key)) fail("UNSAFE_KEY");
  return key;
}

function parsePath(rawKey) {
  if (!rawKey) fail("EMPTY_KEY");
  const segments = [];
  let index = 0;

  function readKey() {
    const start = index;
    while (index < rawKey.length && !".[]".includes(rawKey[index])) index += 1;
    if (index === start) fail("INVALID_PATH");
    segments.push(validateKey(decodeQueryComponent(rawKey.slice(start, index))));
  }

  readKey();
  while (index < rawKey.length) {
    if (rawKey[index] === ".") {
      index += 1;
      readKey();
      continue;
    }
    if (rawKey[index] !== "[") fail("INVALID_PATH");
    index += 1;
    const start = index;
    while (index < rawKey.length && rawKey[index] !== "]") index += 1;
    if (index >= rawKey.length) fail("INVALID_PATH");
    const content = rawKey.slice(start, index);
    index += 1;

    if (!content) {
      segments.push(APPEND);
    } else if (/^(0|[1-9]\d*)$/.test(content)) {
      const arrayIndex = Number(content);
      if (!Number.isSafeInteger(arrayIndex) || arrayIndex >= JSON_GET_LIMITS.params) {
        fail("INVALID_PATH");
      }
      segments.push(arrayIndex);
    } else {
      segments.push(validateKey(decodeQueryComponent(content)));
    }
  }

  if (segments.length > JSON_GET_LIMITS.depth) fail("DEPTH_LIMIT");
  return segments;
}

function isArraySegment(segment) {
  return segment === APPEND || typeof segment === "number";
}

function createContainer(nextSegment, structuralArrays) {
  if (isArraySegment(nextSegment)) {
    const array = [];
    structuralArrays.add(array);
    return array;
  }
  return Object.create(null);
}

function isCompatibleContainer(value, nextSegment, structuralArrays) {
  if (isArraySegment(nextSegment)) {
    return Array.isArray(value) && structuralArrays.has(value);
  }
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function setLeaf(container, key, value, state) {
  if (!Object.hasOwn(container, key)) {
    container[key] = value;
    return;
  }

  const existing = container[key];
  if (state.structuralArrays.has(existing)) fail("PATH_CONFLICT");
  if (Array.isArray(existing)) {
    existing.push(value);
  } else {
    container[key] = [existing, value];
  }
  state.duplicateCount += 1;
}

function assignPath(container, segments, value, state, offset = 0) {
  const segment = segments[offset];
  const last = offset === segments.length - 1;

  if (typeof segment === "number" && !Array.isArray(container)) {
    fail("PATH_CONFLICT");
  }
  if (typeof segment === "string" && Array.isArray(container)) {
    fail("PATH_CONFLICT");
  }

  if (segment === APPEND) {
    if (!Array.isArray(container) || !state.structuralArrays.has(container)) {
      fail("PATH_CONFLICT");
    }
    if (last) {
      if (container.length >= JSON_GET_LIMITS.params) fail("PARAM_LIMIT");
      container.push(value);
      return;
    }
    const child = createContainer(segments[offset + 1], state.structuralArrays);
    container.push(child);
    assignPath(child, segments, value, state, offset + 1);
    return;
  }

  if (Array.isArray(container) && segment > container.length) fail("SPARSE_ARRAY");

  if (last) {
    setLeaf(container, segment, value, state);
    return;
  }

  let child = Object.hasOwn(container, segment) ? container[segment] : undefined;
  if (child === undefined) {
    child = createContainer(segments[offset + 1], state.structuralArrays);
    container[segment] = child;
  } else if (!isCompatibleContainer(child, segments[offset + 1], state.structuralArrays)) {
    fail("PATH_CONFLICT");
  }

  assignPath(child, segments, value, state, offset + 1);
}

export function getToJson(input, { nested = true } = {}) {
  const query = extractQuery(input);
  if (!query) fail("EMPTY");
  const pairs = query.split("&").filter(Boolean);
  if (pairs.length === 0) fail("EMPTY");
  if (pairs.length > JSON_GET_LIMITS.params) fail("PARAM_LIMIT");

  const root = Object.create(null);
  const state = {
    structuralArrays: new WeakSet(),
    duplicateCount: 0,
  };

  for (const pair of pairs) {
    const separator = pair.indexOf("=");
    const rawKey = separator === -1 ? pair : pair.slice(0, separator);
    const rawValue = separator === -1 ? "" : pair.slice(separator + 1);
    const value = decodeQueryComponent(rawValue);
    if (nested && rawKey.startsWith("[")) fail("ROOT_ARRAY_PATH");
    const segments = nested
      ? parsePath(rawKey)
      : [validateKey(decodeQueryComponent(rawKey))];
    if (typeof segments[0] === "number" || segments[0] === APPEND) {
      fail("ROOT_ARRAY_PATH");
    }
    assignPath(root, segments, value, state);
  }

  return {
    json: JSON.stringify(root, null, 2),
    paramCount: pairs.length,
    duplicateCount: state.duplicateCount,
  };
}

export function jsonGetMessage(code, language = "zh") {
  const messages = {
    EMPTY: ["请先输入 JSON 或 GET 请求参数。", "Enter JSON or GET query parameters first."],
    INPUT_TOO_LARGE: [
      `输入超过 ${JSON_GET_LIMITS.inputChars.toLocaleString("zh-CN")} 个字符，请分段处理。`,
      `Input exceeds ${JSON_GET_LIMITS.inputChars.toLocaleString("en-US")} characters. Split it into smaller parts.`,
    ],
    INVALID_JSON: ["JSON 格式无效，请检查括号、引号和逗号。", "Invalid JSON. Check braces, quotes and commas."],
    ROOT_NOT_OBJECT: ["JSON 顶层必须是对象，不能是数组或单个值。", "The top-level JSON value must be an object, not an array or scalar."],
    DEPTH_LIMIT: [
      `嵌套超过 ${JSON_GET_LIMITS.depth} 层，请简化结构后重试。`,
      `Nesting exceeds ${JSON_GET_LIMITS.depth} levels. Simplify the structure and try again.`,
    ],
    PARAM_LIMIT: [
      `参数超过 ${JSON_GET_LIMITS.params.toLocaleString("zh-CN")} 个，请分段处理。`,
      `The input exceeds ${JSON_GET_LIMITS.params.toLocaleString("en-US")} parameters. Split it into smaller parts.`,
    ],
    EMPTY_KEY: ["参数名不能为空。", "Parameter names cannot be empty."],
    INVALID_UNICODE: ["内容包含无法编码的 Unicode 字符。", "The content contains a Unicode character that cannot be encoded."],
    INVALID_URL: ["完整 URL 格式无效，请检查后重试。", "The full URL is invalid. Check it and try again."],
    INVALID_ENCODING: ["URL 编码无效，请检查 % 转义是否完整。", "Invalid URL encoding. Check that percent escapes are complete."],
    INVALID_PATH: ["参数路径格式无效，请检查点号与方括号。", "Invalid parameter path. Check dots and square brackets."],
    UNSAFE_KEY: ["参数名包含不安全保留字段，已停止转换。", "The parameter name contains a reserved unsafe field. Conversion stopped."],
    PATH_CONFLICT: ["参数路径同时被用作值、对象和数组，无法无损转换。", "A parameter path is used as both a value and a container, so it cannot be converted without data loss."],
    SPARSE_ARRAY: ["数组索引必须从 0 开始连续填写，不能跳号。", "Array indexes must start at 0 and be continuous; gaps are not supported."],
    ROOT_ARRAY_PATH: ["GET 参数的根路径不能是数组。", "The root GET parameter path cannot be an array."],
  };
  const message = messages[code] || messages.INVALID_JSON;
  return message[language === "en" ? 1 : 0];
}
