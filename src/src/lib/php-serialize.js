/**
 * Pure-frontend PHP serialize() / unserialize() parser and serializer.
 * Uses UTF-8 byte lengths matching PHP's native string serialization format.
 */

export const PHP_SERIALIZE_LIMITS = {
  maxLength: 200_000,
  maxDepth: 64,
  maxNodes: 50_000,
};

export class PhpSerializeError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "PhpSerializeError";
    this.code = code;
  }
}

const encoder = new TextEncoder();
const decoder = new TextDecoder("utf-8", { fatal: false });
const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function readUntil(bytes, pos, delimiterByte) {
  let end = pos;
  while (end < bytes.length && bytes[end] !== delimiterByte) {
    end += 1;
  }
  if (end >= bytes.length) {
    throw new PhpSerializeError(
      "UNEXPECTED_EOF",
      `Unexpected end of serialized data near byte offset ${pos}.`,
    );
  }
  return {
    text: decoder.decode(bytes.subarray(pos, end)),
    nextPos: end + 1,
  };
}

function expectByte(bytes, pos, expectedByte, label) {
  if (pos >= bytes.length || bytes[pos] !== expectedByte) {
    throw new PhpSerializeError(
      "SYNTAX_ERROR",
      `Expected '${label}' at byte offset ${pos}.`,
    );
  }
  return pos + 1;
}

function normalizePhpPropertyName(rawName) {
  // Protected: \0*\0prop ; Private: \0ClassName\0prop
  if (rawName.startsWith("\u0000*\u0000")) {
    return rawName.slice(3);
  }
  if (rawName.startsWith("\u0000")) {
    const secondNull = rawName.indexOf("\u0000", 1);
    if (secondNull !== -1) {
      return rawName.slice(secondNull + 1);
    }
  }
  return rawName;
}

function setSafeProp(obj, key, value) {
  if (UNSAFE_KEYS.has(key)) {
    Object.defineProperty(obj, key, {
      value,
      writable: true,
      enumerable: true,
      configurable: true,
    });
  } else {
    obj[key] = value;
  }
}

export function phpUnserialize(input, options = {}) {
  if (typeof input !== "string" || !input.trim()) {
    throw new PhpSerializeError("EMPTY_INPUT", "Please enter a PHP serialized string.");
  }
  if (input.length > PHP_SERIALIZE_LIMITS.maxLength) {
    throw new PhpSerializeError(
      "INPUT_TOO_LARGE",
      `Input exceeds ${PHP_SERIALIZE_LIMITS.maxLength.toLocaleString("en-US")} characters.`,
    );
  }

  const trimmed = input.trim();
  const bytes = encoder.encode(trimmed);
  let nodeCount = 0;

  function tickNode() {
    nodeCount += 1;
    if (nodeCount > PHP_SERIALIZE_LIMITS.maxNodes) {
      throw new PhpSerializeError(
        "TOO_MANY_NODES",
        `Exceeded maximum of ${PHP_SERIALIZE_LIMITS.maxNodes} serialized nodes.`,
      );
    }
  }

  function readLengthPrefixedString(pos) {
    const { text: lenStr, nextPos } = readUntil(bytes, pos, 0x3a); // ':'
    if (!/^\d+$/.test(lenStr)) {
      throw new PhpSerializeError("INVALID_LENGTH", `Invalid string byte length '${lenStr}' at offset ${pos}.`);
    }
    const byteLen = Number(lenStr);
    let cursor = expectByte(bytes, nextPos, 0x22, '"');
    if (cursor + byteLen > bytes.length) {
      throw new PhpSerializeError(
        "STRING_OUT_OF_BOUNDS",
        `Declared string length ${byteLen} exceeds remaining input at offset ${cursor}.`,
      );
    }
    const str = decoder.decode(bytes.subarray(cursor, cursor + byteLen));
    cursor += byteLen;
    cursor = expectByte(bytes, cursor, 0x22, '"');
    return { str, nextPos: cursor };
  }

  function parseValue(pos, depth) {
    if (depth > PHP_SERIALIZE_LIMITS.maxDepth) {
      throw new PhpSerializeError(
        "MAX_DEPTH",
        `Exceeded maximum nesting depth of ${PHP_SERIALIZE_LIMITS.maxDepth}.`,
      );
    }
    tickNode();
    if (pos >= bytes.length) {
      throw new PhpSerializeError("UNEXPECTED_EOF", `Unexpected end of input at byte offset ${pos}.`);
    }

    const typeByte = bytes[pos];
    const typeChar = String.fromCharCode(typeByte);

    if (typeChar === "N") {
      const nextPos = expectByte(bytes, pos + 1, 0x3b, ";");
      return { value: null, nextPos };
    }

    const colonPos = expectByte(bytes, pos + 1, 0x3a, ":");

    if (typeChar === "b") {
      const { text, nextPos } = readUntil(bytes, colonPos, 0x3b);
      if (text !== "0" && text !== "1") {
        throw new PhpSerializeError("INVALID_BOOL", `Invalid boolean value '${text}' at offset ${colonPos}.`);
      }
      return { value: text === "1", nextPos };
    }

    if (typeChar === "i") {
      const { text, nextPos } = readUntil(bytes, colonPos, 0x3b);
      if (!/^-?\d+$/.test(text)) {
        throw new PhpSerializeError("INVALID_INT", `Invalid integer '${text}' at offset ${colonPos}.`);
      }
      const num = Number(text);
      const value = Number.isSafeInteger(num) ? num : text;
      return { value, nextPos };
    }

    if (typeChar === "d") {
      const { text, nextPos } = readUntil(bytes, colonPos, 0x3b);
      if (text === "INF") return { value: "INF", nextPos };
      if (text === "-INF") return { value: "-INF", nextPos };
      if (text === "NAN") return { value: "NAN", nextPos };
      const num = Number(text);
      if (!Number.isFinite(num)) {
        throw new PhpSerializeError("INVALID_FLOAT", `Invalid float '${text}' at offset ${colonPos}.`);
      }
      return { value: num, nextPos };
    }

    if (typeChar === "s") {
      const { str, nextPos } = readLengthPrefixedString(colonPos);
      const afterSemi = expectByte(bytes, nextPos, 0x3b, ";");
      return { value: str, nextPos: afterSemi };
    }

    if (typeChar === "a") {
      const { text: countStr, nextPos: afterCount } = readUntil(bytes, colonPos, 0x3a);
      if (!/^\d+$/.test(countStr)) {
        throw new PhpSerializeError("INVALID_COUNT", `Invalid array count '${countStr}' at offset ${colonPos}.`);
      }
      const count = Number(countStr);
      let cursor = expectByte(bytes, afterCount, 0x7b, "{");
      const entries = [];
      let isSequentialList = options.preserveAssociative !== true;

      for (let i = 0; i < count; i += 1) {
        const keyRes = parseValue(cursor, depth + 1);
        const valRes = parseValue(keyRes.nextPos, depth + 1);
        cursor = valRes.nextPos;
        if (keyRes.value !== i) {
          isSequentialList = false;
        }
        entries.push([keyRes.value, valRes.value]);
      }

      cursor = expectByte(bytes, cursor, 0x7d, "}");
      if (isSequentialList) {
        return { value: entries.map(([, v]) => v), nextPos: cursor };
      }

      const obj = {};
      for (const [k, v] of entries) {
        setSafeProp(obj, String(k), v);
      }
      return { value: obj, nextPos: cursor };
    }

    if (typeChar === "O") {
      const { str: className, nextPos: afterClass } = readLengthPrefixedString(colonPos);
      const afterColon = expectByte(bytes, afterClass, 0x3a, ":");
      const { text: countStr, nextPos: afterCount } = readUntil(bytes, afterColon, 0x3a);
      if (!/^\d+$/.test(countStr)) {
        throw new PhpSerializeError("INVALID_COUNT", `Invalid object property count '${countStr}'.`);
      }
      const count = Number(countStr);
      let cursor = expectByte(bytes, afterCount, 0x7b, "{");
      const obj = {};
      if (options.preserveClassMetadata !== false) {
        obj.__phpClass = className;
      }

      for (let i = 0; i < count; i += 1) {
        const keyRes = parseValue(cursor, depth + 1);
        const valRes = parseValue(keyRes.nextPos, depth + 1);
        cursor = valRes.nextPos;
        const propName = normalizePhpPropertyName(String(keyRes.value));
        setSafeProp(obj, propName, valRes.value);
      }

      cursor = expectByte(bytes, cursor, 0x7d, "}");
      return { value: obj, nextPos: cursor };
    }

    if (typeChar === "C") {
      const { str: className, nextPos: afterClass } = readLengthPrefixedString(colonPos);
      const afterColon = expectByte(bytes, afterClass, 0x3a, ":");
      const { text: lenStr, nextPos: afterLen } = readUntil(bytes, afterColon, 0x3a);
      if (!/^\d+$/.test(lenStr)) {
        throw new PhpSerializeError("INVALID_LENGTH", `Invalid custom object byte length '${lenStr}'.`);
      }
      const byteLen = Number(lenStr);
      let cursor = expectByte(bytes, afterLen, 0x7b, "{");
      if (cursor + byteLen > bytes.length) {
        throw new PhpSerializeError("STRING_OUT_OF_BOUNDS", "Custom object data exceeds input bounds.");
      }
      const payload = decoder.decode(bytes.subarray(cursor, cursor + byteLen));
      cursor += byteLen;
      cursor = expectByte(bytes, cursor, 0x7d, "}");
      return {
        value: { __phpClass: className, __serializedData: payload },
        nextPos: cursor,
      };
    }

    throw new PhpSerializeError(
      "UNSUPPORTED_TYPE",
      `Unsupported PHP serialization type '${typeChar}' at byte offset ${pos}.`,
    );
  }

  const parsed = parseValue(0, 0);
  if (parsed.nextPos !== bytes.length) {
    throw new PhpSerializeError(
      "TRAILING_DATA",
      `Unexpected trailing data at byte offset ${parsed.nextPos}.`,
    );
  }

  return {
    value: parsed.value,
    nodeCount,
  };
}

function serializePhpString(str) {
  const byteLen = encoder.encode(str).length;
  return `s:${byteLen}:"${str}";`;
}

export function phpSerialize(value, options = {}) {
  let nodeCount = 0;
  const numericKeysAsInt = options.numericKeysAsInt !== false;

  function encodeNode(val, depth) {
    if (depth > PHP_SERIALIZE_LIMITS.maxDepth) {
      throw new PhpSerializeError(
        "MAX_DEPTH",
        `Exceeded maximum nesting depth of ${PHP_SERIALIZE_LIMITS.maxDepth}.`,
      );
    }
    nodeCount += 1;
    if (nodeCount > PHP_SERIALIZE_LIMITS.maxNodes) {
      throw new PhpSerializeError(
        "TOO_MANY_NODES",
        `Exceeded maximum of ${PHP_SERIALIZE_LIMITS.maxNodes} nodes.`,
      );
    }

    if (val === null || val === undefined) {
      return "N;";
    }
    if (typeof val === "boolean") {
      return `b:${val ? 1 : 0};`;
    }
    if (typeof val === "number") {
      if (!Number.isFinite(val)) {
        if (Number.isNaN(val)) return "d:NAN;";
        return val > 0 ? "d:INF;" : "d:-INF;";
      }
      if (Number.isInteger(val)) {
        return `i:${val};`;
      }
      return `d:${val};`;
    }
    if (typeof val === "string") {
      return serializePhpString(val);
    }
    if (Array.isArray(val)) {
      const body = val.map((item, idx) => `i:${idx};${encodeNode(item, depth + 1)}`).join("");
      return `a:${val.length}:{${body}}`;
    }
    if (typeof val === "object") {
      const keys = Object.keys(val);
      if (
        options.restorePhpObjects !== false &&
        typeof val.__phpClass === "string" &&
        val.__phpClass.length > 0
      ) {
        const propKeys = keys.filter((k) => k !== "__phpClass");
        const body = propKeys
          .map((k) => `${serializePhpString(k)}${encodeNode(val[k], depth + 1)}`)
          .join("");
        return `O:${encoder.encode(val.__phpClass).length}:"${val.__phpClass}":${propKeys.length}:{${body}}`;
      }

      const body = keys
        .map((k) => {
          const encodedKey =
            numericKeysAsInt && /^(0|[1-9]\d*)$/.test(k) ? `i:${k};` : serializePhpString(k);
          return `${encodedKey}${encodeNode(val[k], depth + 1)}`;
        })
        .join("");
      return `a:${keys.length}:{${body}}`;
    }

    throw new PhpSerializeError("UNSUPPORTED_VALUE", `Cannot serialize value of type ${typeof val}.`);
  }

  return encodeNode(value, 0);
}
