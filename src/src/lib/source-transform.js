export const MAX_SOURCE_CHARS = 200000;
export const MAX_OUTPUT_CHARS = 2000000;

export function checkSource(input) {
  if (!input.trim()) throw new Error("EMPTY_INPUT");
  if (input.length > MAX_SOURCE_CHARS) throw new Error("SOURCE_TOO_LARGE");
}

export function formatOptions(indent) {
  return {
    tabWidth: indent === "4" ? 4 : 2,
    useTabs: indent === "tab",
    printWidth: 100,
    embeddedLanguageFormatting: "off",
  };
}

export function sourceResult(input, output, extension, action) {
  if (output.length > MAX_OUTPUT_CHARS) throw new Error("OUTPUT_TOO_LARGE");
  const encoder = new TextEncoder();
  return {
    output,
    extension,
    action,
    inputBytes: encoder.encode(input).length,
    outputBytes: encoder.encode(output).length,
  };
}

const ERRORS = {
  EMPTY_INPUT: ["请先输入内容。", "Enter some content first."],
  SOURCE_TOO_LARGE: [
    "单次最多处理 200,000 个字符。",
    "Limit: 200,000 characters per run.",
  ],
  OUTPUT_TOO_LARGE: [
    "结果超过 2,000,000 个字符，请减少输入或别名展开。",
    "Output exceeds 2,000,000 characters. Reduce input or alias expansion.",
  ],
  YAML_VERSION: [
    "仅支持 YAML 1.2 Core，请移除其他版本指令。",
    "Only YAML 1.2 Core is supported. Remove other version directives.",
  ],
  YAML_DOCUMENTS: [
    "首版仅支持单个 YAML 文档，请分开处理。",
    "Only one YAML document is supported. Process documents separately.",
  ],
  YAML_TAG: [
    "不支持自定义标签或 YAML 扩展类型。",
    "Custom tags and extended YAML types are not supported.",
  ],
  YAML_ALIAS: [
    "别名无法解析或展开过多，请检查锚点和别名。",
    "An alias is unresolved or expands too much. Check anchors and aliases.",
  ],
  JSON_CYCLE: [
    "YAML 含有循环引用，无法转换为 JSON。",
    "YAML contains a circular reference and cannot be converted to JSON.",
  ],
  JSON_KEY: [
    "JSON 对象的键必须是字符串；请给数字等键加引号。",
    "JSON object keys must be strings. Quote numeric and other keys.",
  ],
  JSON_INTEGER: [
    "整数超出 JSON 安全精度；请在 YAML 中加引号，将其保留为字符串。",
    "An integer exceeds safe JSON precision. Quote it in YAML to retain it as a string.",
  ],
  JSON_NUMBER: [
    "JSON 不支持 NaN、Infinity 或负零；请将其显式写为字符串。",
    "JSON cannot preserve NaN, Infinity or negative zero. Represent them explicitly as strings.",
  ],
  JSON_DEPTH: [
    "嵌套超过 100 层，或展开后超过 50,000 个值，请简化内容。",
    "Nesting exceeds 100 levels or expansion exceeds 50,000 values. Simplify the content.",
  ],
};

export function sourceError(error, language) {
  const en = language === "en";
  const message = ERRORS[error.message]?.[en ? 1 : 0];
  if (message) return message;
  const line = error.line ?? error.loc?.start?.line;
  const column = error.column ?? error.loc?.start?.column;
  const position = line
    ? en
      ? `Line ${line}, column ${column || 1}: `
      : `第 ${line} 行，第 ${column || 1} 列：`
    : "";
  const detail = String(error.reason || error.message || "").slice(0, 1200);
  return `${en ? "Could not process the input. " : "无法处理输入。"}${position}${detail}`;
}
