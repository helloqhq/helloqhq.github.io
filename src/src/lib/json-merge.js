export const JSON_MERGE_LIMITS = Object.freeze({
  minDocuments: 2,
  maxDocuments: 20,
  inputChars: 200_000,
  totalInputChars: 2_000_000,
  depth: 40,
  nodesPerDocument: 20_000,
  totalNodes: 100_000,
  outputChars: 4_000_000,
  conflictPreview: 500,
});

const ARRAY_MODES = new Set(["overwrite", "concat", "dedupe"]);
const UNSAFE_KEYS = new Set(["__proto__", "prototype", "constructor"]);
const IDENTIFIER_KEY = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

export class JsonMergeError extends Error {
  constructor(code, details = {}) {
    super(code);
    this.name = "JsonMergeError";
    this.code = code;
    Object.assign(this, details);
  }
}

function fail(code, details) {
  throw new JsonMergeError(code, details);
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function appendPath(path, key) {
  return IDENTIFIER_KEY.test(key) ? `${path}.${key}` : `${path}[${JSON.stringify(key)}]`;
}

function structuralKey(value) {
  if (value === null) return "null";
  if (Array.isArray(value)) {
    return `[${value.map(structuralKey).join(",")}]`;
  }
  if (isObject(value)) {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${structuralKey(value[key])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

function jsonEqual(left, right) {
  if (left === right) return true;
  if (left === null || right === null || typeof left !== typeof right) return false;
  if (typeof left === "object") return structuralKey(left) === structuralKey(right);
  return false;
}

function previewValue(value) {
  const text = JSON.stringify(value);
  return text.length > 240 ? `${text.slice(0, 239)}…` : text;
}

function cloneValue(value, source, path, state) {
  state.sources.set(path, source);

  if (Array.isArray(value)) {
    const result = [];
    const seen = state.arrayMode === "dedupe" ? new Set() : null;
    for (const item of value) {
      const cloned = cloneValue(item, source, `${path}[${result.length}]`, state);
      if (!seen) {
        result.push(cloned);
        continue;
      }
      const key = structuralKey(cloned);
      if (seen.has(key)) {
        state.duplicateCount += 1;
      } else {
        seen.add(key);
        result.push(cloned);
      }
    }
    return result;
  }

  if (isObject(value)) {
    const result = Object.create(null);
    for (const [key, item] of Object.entries(value)) {
      result[key] = cloneValue(item, source, appendPath(path, key), state);
    }
    return result;
  }

  return value;
}

function recordConflict(path, previous, incoming, incomingSource, resolution, state) {
  state.conflictCount += 1;
  if (state.conflicts.length >= JSON_MERGE_LIMITS.conflictPreview) return;
  state.conflicts.push({
    path,
    previousSource: state.sources.get(path),
    incomingSource,
    previousValue: previewValue(previous),
    incomingValue: previewValue(incoming),
    resolution,
  });
}

function mergeArray(existing, incoming, path, source, state) {
  if (state.arrayMode === "overwrite") {
    if (jsonEqual(existing, incoming)) {
      state.sources.set(path, source);
      return existing;
    }
    recordConflict(path, existing, incoming, source, "overwrite", state);
    return cloneValue(incoming, source, path, state);
  }

  if (incoming.length > 0 && existing.length > 0) {
    const changed = state.arrayMode === "concat" || !jsonEqual(existing, incoming);
    if (changed) recordConflict(path, existing, incoming, source, state.arrayMode, state);
  }

  if (state.arrayMode === "concat") {
    for (const item of incoming) {
      existing.push(cloneValue(item, source, `${path}[${existing.length}]`, state));
    }
  } else {
    const seen = new Set(existing.map(structuralKey));
    for (const item of incoming) {
      const cloned = cloneValue(item, source, `${path}[${existing.length}]`, state);
      const key = structuralKey(cloned);
      if (seen.has(key)) {
        state.duplicateCount += 1;
      } else {
        seen.add(key);
        existing.push(cloned);
      }
    }
  }

  state.sources.set(path, source);
  return existing;
}

function mergeObject(target, incoming, path, source, state) {
  state.sources.set(path, source);

  for (const [key, incomingValue] of Object.entries(incoming)) {
    const childPath = appendPath(path, key);
    if (!Object.hasOwn(target, key)) {
      target[key] = cloneValue(incomingValue, source, childPath, state);
      continue;
    }

    const existingValue = target[key];
    if (isObject(existingValue) && isObject(incomingValue)) {
      mergeObject(existingValue, incomingValue, childPath, source, state);
      continue;
    }

    if (Array.isArray(existingValue) && Array.isArray(incomingValue)) {
      target[key] = mergeArray(existingValue, incomingValue, childPath, source, state);
      continue;
    }

    if (jsonEqual(existingValue, incomingValue)) {
      state.sources.set(childPath, source);
      continue;
    }

    recordConflict(childPath, existingValue, incomingValue, source, "overwrite", state);
    target[key] = cloneValue(incomingValue, source, childPath, state);
  }
}

function validateValue(value, depth, documentIndex, state, path) {
  if (depth > JSON_MERGE_LIMITS.depth) fail("DEPTH_LIMIT", { documentIndex });
  state.documentNodes += 1;
  state.totalNodes += 1;
  if (state.documentNodes > JSON_MERGE_LIMITS.nodesPerDocument) {
    fail("NODE_LIMIT", { documentIndex });
  }
  if (state.totalNodes > JSON_MERGE_LIMITS.totalNodes) fail("TOTAL_NODE_LIMIT");
  if (typeof value === "number" && !Number.isFinite(value)) {
    fail("INVALID_NUMBER", { documentIndex });
  }

  if (Array.isArray(value)) {
    value.forEach((item, index) => validateValue(item, depth + 1, documentIndex, state, `${path}[${index}]`));
    return;
  }

  if (isObject(value)) {
    for (const [key, item] of Object.entries(value)) {
      if (UNSAFE_KEYS.has(key)) fail("UNSAFE_KEY", { documentIndex, key });
      validateValue(item, depth + 1, documentIndex, state, appendPath(path, key));
    }
  }
}

function parseDocuments(documents) {
  if (!Array.isArray(documents) || documents.length < JSON_MERGE_LIMITS.minDocuments || documents.length > JSON_MERGE_LIMITS.maxDocuments) {
    fail("DOCUMENT_COUNT");
  }

  const parsed = [];
  let totalInputChars = 0;
  let totalNodes = 0;

  documents.forEach((document, index) => {
    const documentIndex = index + 1;
    const text = String(document?.content ?? "");
    if (!text.trim()) fail("EMPTY_DOCUMENT", { documentIndex });
    if (text.length > JSON_MERGE_LIMITS.inputChars) fail("INPUT_TOO_LARGE", { documentIndex });
    totalInputChars += text.length;
    if (totalInputChars > JSON_MERGE_LIMITS.totalInputChars) fail("TOTAL_INPUT_TOO_LARGE");

    let value;
    try {
      value = JSON.parse(text);
    } catch {
      fail("INVALID_JSON", { documentIndex });
    }
    if (!isObject(value)) fail("ROOT_NOT_OBJECT", { documentIndex });

    const validation = { documentNodes: 0, totalNodes };
    validateValue(value, 0, documentIndex, validation, "$");
    totalNodes = validation.totalNodes;
    parsed.push(value);
  });

  return { parsed, totalNodes };
}

function countNodes(value) {
  let count = 0;
  const stack = [value];
  while (stack.length > 0) {
    const current = stack.pop();
    count += 1;
    if (Array.isArray(current)) {
      for (const item of current) stack.push(item);
    } else if (isObject(current)) {
      for (const item of Object.values(current)) stack.push(item);
    }
  }
  return count;
}

export function mergeJsonDocuments(documents, { arrayMode = "overwrite", pretty = true } = {}) {
  if (!ARRAY_MODES.has(arrayMode)) fail("INVALID_ARRAY_MODE");
  const { parsed, totalNodes } = parseDocuments(documents);
  const value = Object.create(null);
  const state = {
    arrayMode,
    sources: new Map(),
    conflicts: [],
    conflictCount: 0,
    duplicateCount: 0,
  };

  parsed.forEach((document, index) => mergeObject(value, document, "$", index + 1, state));
  const json = JSON.stringify(value, null, pretty ? 2 : 0);
  if (json.length > JSON_MERGE_LIMITS.outputChars) fail("OUTPUT_TOO_LARGE");

  return {
    value,
    json,
    conflicts: state.conflicts,
    conflictCount: state.conflictCount,
    conflictsTruncated: state.conflictCount > state.conflicts.length,
    duplicateCount: state.duplicateCount,
    documentCount: documents.length,
    inputNodes: totalNodes,
    outputNodes: countNodes(value),
    arrayMode,
  };
}

export function jsonMergeMessage(code, language = "zh", details = {}) {
  const english = language === "en";
  const documentPrefix = details.documentIndex
    ? english
      ? `Document ${details.documentIndex}: `
      : `第 ${details.documentIndex} 个文档：`
    : "";
  const messages = {
    DOCUMENT_COUNT: ["请提供 2–20 个 JSON 对象文档。", "Provide between 2 and 20 JSON object documents."],
    EMPTY_DOCUMENT: ["内容为空，请先粘贴 JSON。", "The document is empty. Paste JSON first."],
    INPUT_TOO_LARGE: ["超过 200,000 个字符，请缩小文档后重试。", "The document exceeds 200,000 characters. Reduce its size and try again."],
    TOTAL_INPUT_TOO_LARGE: ["所有文档合计超过 2,000,000 个字符，请分批处理。", "All documents exceed 2,000,000 characters in total. Split them into smaller batches."],
    INVALID_JSON: ["JSON 格式无效，请检查括号、引号和逗号。", "Invalid JSON. Check braces, quotes and commas."],
    ROOT_NOT_OBJECT: ["顶层必须是 JSON 对象，不能是数组或单个值。", "The top-level JSON value must be an object, not an array or scalar."],
    UNSAFE_KEY: [
      details.key ? `包含不安全保留字段“${details.key}”，已停止合并。` : "包含不安全保留字段，已停止合并。",
      details.key ? `Contains the reserved unsafe key "${details.key}". Merge stopped.` : "Contains a reserved unsafe key. Merge stopped.",
    ],
    DEPTH_LIMIT: ["嵌套超过 40 层，请简化结构后重试。", "Nesting exceeds 40 levels. Simplify the structure and try again."],
    NODE_LIMIT: ["超过 20,000 个节点，请拆分文档后重试。", "The document exceeds 20,000 nodes. Split it and try again."],
    TOTAL_NODE_LIMIT: ["所有文档合计超过 100,000 个节点，请分批处理。", "All documents exceed 100,000 nodes in total. Split them into smaller batches."],
    INVALID_NUMBER: ["包含超出 JavaScript 表示范围的数字，请改为字符串或减小数值。", "Contains a number outside the JavaScript numeric range. Use a string or a smaller value."],
    INVALID_ARRAY_MODE: ["数组合并方式无效。", "The array merge mode is invalid."],
    OUTPUT_TOO_LARGE: ["合并结果超过 4,000,000 个字符，请减少输入后重试。", "The merged result exceeds 4,000,000 characters. Reduce the input and try again."],
  };
  const message = messages[code] || messages.INVALID_JSON;
  return documentPrefix + message[english ? 1 : 0];
}
