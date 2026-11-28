export const JSON_GENERATOR_LIMITS = {
  maxDepth: 8,
  maxBranch: 10,
  maxNodes: 5000,
  maxOutputChars: 500000,
};

const STRINGS = ["alpha", "beta", "sample", "hello", "random", "数据", "测试"];

function integerOption(value, min, max, code) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < min || number > max) {
    throw new Error(code);
  }
  return number;
}

function randomInt(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

export function generateJsonSample(options = {}, random = Math.random) {
  const root = options.root ?? "object";
  const style = options.style ?? "pretty";
  if (root !== "object" && root !== "array") throw new Error("GENERATOR_ROOT");
  if (style !== "pretty" && style !== "compact") throw new Error("GENERATOR_STYLE");
  const maxDepth = integerOption(options.depth ?? 4, 1, JSON_GENERATOR_LIMITS.maxDepth, "GENERATOR_DEPTH");
  const maxBranch = integerOption(options.branch ?? 4, 1, JSON_GENERATOR_LIMITS.maxBranch, "GENERATOR_BRANCH");

  let nodes = 0;
  const pick = (values) => values[Math.floor(random() * values.length)];

  function primitive() {
    nodes += 1;
    const kind = Math.floor(random() * 5);
    if (kind === 0) return randomInt(random, -100000, 100000);
    if (kind === 1) return Math.round((random() * 200000 - 100000) * 100) / 100;
    if (kind === 2) return random() >= 0.5;
    if (kind === 3) return null;
    return `${pick(STRINGS)}-${randomInt(random, 1, 999)}`;
  }

  function container(type, depth) {
    nodes += 1;
    const value = type === "object" ? {} : [];
    const count = randomInt(random, 1, maxBranch);
    for (let index = 0; index < count && nodes < JSON_GENERATOR_LIMITS.maxNodes; index += 1) {
      const canNest = depth < maxDepth && random() < 0.58;
      const child = canNest
        ? container(random() < 0.5 ? "object" : "array", depth + 1)
        : primitive();
      if (type === "object") value[`field${index + 1}`] = child;
      else value.push(child);
    }
    return value;
  }

  const value = container(root, 1);
  const output = JSON.stringify(value, null, style === "pretty" ? 2 : 0);
  if (output.length > JSON_GENERATOR_LIMITS.maxOutputChars) throw new Error("OUTPUT_TOO_LARGE");
  return {
    output,
    nodes,
    outputBytes: new TextEncoder().encode(output).length,
  };
}

export function jsonGeneratorError(code, language = "zh") {
  const messages = {
    GENERATOR_ROOT: ["根节点必须是对象或数组。", "The root must be an object or an array."],
    GENERATOR_DEPTH: ["最大深度必须是 1–8 的整数。", "Maximum depth must be an integer from 1 to 8."],
    GENERATOR_BRANCH: ["每个容器的最大元素数必须是 1–10 的整数。", "Maximum elements per container must be an integer from 1 to 10."],
    GENERATOR_STYLE: ["输出格式必须是美化或紧凑 JSON。", "Output style must be pretty or compact JSON."],
    OUTPUT_TOO_LARGE: ["生成结果超过 500,000 字符，请降低深度或分支数。", "The result exceeds 500,000 characters. Reduce depth or branch size."],
  };
  return messages[code]?.[language === "en" ? 1 : 0] || code;
}
