import { checkGeneratorOutput, parseGeneratorJson } from "./generator-input.js";

function valueType(value) {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  if (typeof value === "number") return Number.isInteger(value) ? "integer" : "number";
  return typeof value;
}

function inferSchema(samples, options) {
  const groups = new Map();
  const hasNumber = samples.some((value) => valueType(value) === "number");
  for (const value of samples) {
    let type = valueType(value);
    if (hasNumber && type === "integer") type = "number";
    if (!groups.has(type)) groups.set(type, []);
    groups.get(type).push(value);
  }
  const variants = [];
  for (const [type, values] of groups) {
    const schema = { type };
    if (type === "object") {
      const fields = new Map();
      for (const object of values) {
        for (const [key, value] of Object.entries(object)) {
          if (!fields.has(key)) fields.set(key, []);
          fields.get(key).push(value);
        }
      }
      schema.properties = Object.fromEntries(
        [...fields].map(([key, fieldSamples]) => [key, inferSchema(fieldSamples, options)]),
      );
      if (options.required) {
        const required = [...fields].filter(([, fieldSamples]) => fieldSamples.length === values.length).map(([key]) => key);
        if (required.length) schema.required = required;
      }
      schema.additionalProperties = options.additionalProperties;
    } else if (type === "array") {
      schema.items = inferSchema(values.flat(), options);
    }
    variants.push(schema);
  }
  if (!variants.length) return {};
  return variants.length === 1 ? variants[0] : { anyOf: variants };
}

export function generateJsonSchema(input, { required = true, additionalProperties = true } = {}) {
  const value = parseGeneratorJson(input);
  const schema = {
    $schema: "http://json-schema.org/draft-07/schema#",
    ...inferSchema([value], { required, additionalProperties }),
  };
  return { output: checkGeneratorOutput(JSON.stringify(schema, null, 2)) };
}
