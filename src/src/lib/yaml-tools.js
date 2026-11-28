import {
  checkSource,
  formatOptions,
  sourceResult,
  MAX_OUTPUT_CHARS,
} from "./source-transform.js";

function jsonValue(
  value,
  ancestors = new Set(),
  budget = { count: 0 },
  depth = 0,
) {
  if (++budget.count > 50000 || depth > 100) throw new Error("JSON_DEPTH");
  if (typeof value === "bigint") {
    if (
      value > BigInt(Number.MAX_SAFE_INTEGER) ||
      value < BigInt(Number.MIN_SAFE_INTEGER)
    ) {
      throw new Error("JSON_INTEGER");
    }
    return Number(value);
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value) || Object.is(value, -0))
      throw new Error("JSON_NUMBER");
    if (Number.isInteger(value) && !Number.isSafeInteger(value))
      throw new Error("JSON_INTEGER");
  }
  if (!value || typeof value !== "object") return value;
  if (ancestors.has(value)) throw new Error("JSON_CYCLE");
  ancestors.add(value);
  let result;
  if (Array.isArray(value)) {
    result = value.map((entry) =>
      jsonValue(entry, ancestors, budget, depth + 1),
    );
  } else if (value instanceof Map) {
    result = Object.create(null);
    for (const [key, entry] of value) {
      if (typeof key !== "string") throw new Error("JSON_KEY");
      result[key] = jsonValue(entry, ancestors, budget, depth + 1);
    }
  } else {
    throw new Error("YAML_TAG");
  }
  ancestors.delete(value);
  return result;
}

export async function transformYaml(input, options = {}) {
  checkSource(input);
  const { parseDocument, LineCounter, visit, isScalar } = await import("yaml");
  const lineCounter = new LineCounter();
  const doc = parseDocument(input, {
    version: "1.2",
    schema: "core",
    uniqueKeys: true,
    intAsBigInt: true,
    resolveKnownTags: false,
    lineCounter,
    prettyErrors: false,
  });
  if (doc.directives.yaml.version !== "1.2") throw new Error("YAML_VERSION");
  const problem = doc.errors[0] || doc.warnings[0];
  if (problem) {
    if (problem.code === "MULTIPLE_DOCS") throw new Error("YAML_DOCUMENTS");
    if (problem.code === "TAG_RESOLVE_FAILED") throw new Error("YAML_TAG");
    const position = lineCounter.linePos(problem.pos[0]);
    throw Object.assign(new Error(problem.message), {
      line: position.line,
      column: position.col,
    });
  }
  let value;
  try {
    value = doc.toJS({ mapAsMap: true, maxAliasCount: 100 });
  } catch {
    throw new Error("YAML_ALIAS");
  }
  if (options.action === "validate") return { valid: true, action: "validate" };
  if (options.action === "json") {
    visit(doc, (_, node) => {
      if (isScalar(node) && node.value === 0n && node.source?.startsWith("-")) {
        throw new Error("JSON_NUMBER");
      }
    });
    // Maps retain key types; BigInt prevents integer precision loss before checking.
    const safe = jsonValue(value);
    const output = JSON.stringify(safe, null, options.indent === "4" ? 4 : 2);
    if (output.length > MAX_OUTPUT_CHARS) throw new Error("OUTPUT_TOO_LARGE");
    return sourceResult(input, output, "json", "json");
  }
  const [{ format }, yaml] = await Promise.all([
    import("prettier/standalone"),
    import("prettier/plugins/yaml"),
  ]);
  const output = await format(input, {
    ...formatOptions(options.indent),
    useTabs: false,
    parser: "yaml",
    plugins: [yaml.default],
  });
  return sourceResult(input, output, "yaml", "format");
}
