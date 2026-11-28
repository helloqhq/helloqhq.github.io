const MAX_DEPTH = 40;
const MAX_NODES = 20000;
const INT_MIN = -2147483648;
const INT_MAX = 2147483647;

const CSHARP_KEYWORDS = new Set([
  "abstract", "as", "base", "bool", "break", "byte", "case", "catch", "char",
  "checked", "class", "const", "continue", "decimal", "default", "delegate",
  "do", "double", "else", "enum", "event", "explicit", "extern", "false",
  "finally", "fixed", "float", "for", "foreach", "goto", "if", "implicit",
  "in", "int", "interface", "internal", "is", "lock", "long", "namespace",
  "new", "null", "object", "operator", "out", "override", "params", "private",
  "protected", "public", "readonly", "ref", "return", "sbyte", "sealed",
  "short", "sizeof", "stackalloc", "static", "string", "struct", "switch",
  "this", "throw", "true", "try", "typeof", "uint", "ulong", "unchecked",
  "unsafe", "ushort", "using", "virtual", "void", "volatile", "while",
]);

const NUMERIC_RANK = { int: 1, long: 2, double: 3 };

function createTypeNode() {
  return { kind: "unknown", nullable: false, fields: null, objectCount: 0, item: null };
}

function mergeKind(node, kind) {
  if (node.kind === "unknown" || node.kind === kind) {
    node.kind = kind;
    return;
  }
  if (NUMERIC_RANK[node.kind] && NUMERIC_RANK[kind]) {
    node.kind = NUMERIC_RANK[kind] > NUMERIC_RANK[node.kind] ? kind : node.kind;
    return;
  }
  node.kind = "mixed";
}

function feed(node, value, depth, counter) {
  if (depth > MAX_DEPTH) {
    throw new Error("JSON 嵌套超过 40 层 / JSON nesting exceeds 40 levels");
  }
  counter.count += 1;
  if (counter.count > MAX_NODES) {
    throw new Error("JSON 节点超过 20,000 个 / JSON exceeds 20,000 nodes");
  }
  if (value === null || value === undefined) {
    node.nullable = true;
    return;
  }
  if (Array.isArray(value)) {
    mergeKind(node, "array");
    node.item = node.item || createTypeNode();
    for (const element of value) {
      feed(node.item, element, depth + 1, counter);
    }
    return;
  }
  if (typeof value === "object") {
    mergeKind(node, "object");
    node.fields = node.fields || new Map();
    node.objectCount += 1;
    for (const [key, child] of Object.entries(value)) {
      let field = node.fields.get(key);
      if (!field) {
        field = { node: createTypeNode(), count: 0 };
        node.fields.set(key, field);
      }
      field.count += 1;
      feed(field.node, child, depth + 1, counter);
    }
    return;
  }
  if (typeof value === "boolean") {
    mergeKind(node, "bool");
    return;
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      mergeKind(node, "mixed");
      return;
    }
    mergeKind(node, Number.isInteger(value) ? (value >= INT_MIN && value <= INT_MAX ? "int" : "long") : "double");
    return;
  }
  mergeKind(node, "string");
}

function pascalCase(value) {
  const parts = String(value).split(/[^a-zA-Z0-9]+/).filter(Boolean);
  const name = parts.map((part) => part[0].toUpperCase() + part.slice(1)).join("");
  return name || "Property";
}

function safeIdentifier(value) {
  let name = String(value).replace(/[^a-zA-Z0-9_]/g, "_");
  if (!name || /^[0-9]/.test(name)) {
    name = `_${name}`;
  }
  return CSHARP_KEYWORDS.has(name) ? `@${name}` : name;
}

function uniqueName(base, used) {
  let name = base;
  let index = 2;
  while (used.has(name)) {
    name = `${base}${index}`;
    index += 1;
  }
  used.add(name);
  return name;
}

function singularHint(name) {
  if (/ies$/i.test(name)) return name.slice(0, -3) + "y";
  if (/ses$/i.test(name)) return name.slice(0, -2);
  if (/s$/i.test(name) && !/ss$/i.test(name)) return name.slice(0, -1);
  return name;
}

export function jsonToCSharp(rootName, value, options = {}) {
  const attributes = options.attributes || "newtonsoft";
  const nullable = options.nullable !== false;
  const naming = options.naming || "pascal";
  const root = createTypeNode();
  feed(root, value, 1, { count: 0 });
  if (root.kind !== "object" && root.kind !== "array") {
    throw new Error("根节点必须是对象或数组 / Root must be an object or an array");
  }

  const classes = [];
  const usedNames = new Set();
  let usesLists = false;
  let usesAttributes = false;

  function renderType(node, hint) {
    switch (node.kind) {
      case "bool": return "bool";
      case "int": return "int";
      case "long": return "long";
      case "double": return "double";
      case "string": return "string";
      case "array": {
        usesLists = true;
        let itemType = node.item ? renderType(node.item, singularHint(hint)) : "object";
        if (nullable && node.item?.nullable) itemType = `${itemType}?`;
        return `List<${itemType}>`;
      }
      case "object": {
        const className = uniqueName(pascalCase(hint), usedNames);
        const classDef = { name: className, lines: [] };
        classes.push(classDef);
        const usedProps = new Set();
        for (const [key, field] of node.fields) {
          let propName = naming === "original" ? safeIdentifier(key) : pascalCase(key);
          const bareProp = propName.replace(/^@/, "");
          if (usedProps.has(bareProp)) {
            let index = 2;
            while (usedProps.has(`${bareProp}${index}`)) index += 1;
            propName = `${bareProp}${index}`;
          }
          usedProps.add(propName.replace(/^@/, ""));
          const rawType = renderType(field.node, key);
          const optional = nullable && (field.node.nullable || field.count < node.objectCount);
          const propType = optional ? `${rawType}?` : rawType;
          if (attributes !== "none" && propName.replace(/^@/, "") !== key) {
            usesAttributes = true;
            const escapedKey = key.replaceAll("\\", "\\\\").replaceAll('"', '\\"');
            classDef.lines.push(attributes === "system-text-json"
              ? `    [JsonPropertyName("${escapedKey}")]`
              : `    [JsonProperty("${escapedKey}")]`);
          }
          classDef.lines.push(`    public ${propType} ${propName} { get; set; }`);
          classDef.lines.push("");
        }
        if (classDef.lines.at(-1) === "") classDef.lines.pop();
        return className;
      }
      default:
        return "object";
    }
  }

  let rootComment = "";
  if (root.kind === "array") {
    const itemType = renderType(root.item || createTypeNode(), rootName || "Root");
    rootComment = `// 根节点为数组，反序列化目标类型 / Root is an array, deserialize as: ${`List<${itemType}>`}\n`;
    if (root.item?.kind !== "object") {
      rootComment += `// 元素类型 / Element type: ${itemType}\n`;
    }
  } else {
    renderType(root, rootName || "Root");
  }

  const usings = ["using System;"];
  if (usesLists) usings.push("using System.Collections.Generic;");
  if (usesAttributes) {
    usings.push(attributes === "system-text-json"
      ? "using System.Text.Json.Serialization;"
      : "using Newtonsoft.Json;");
  }
  const body = classes
    .map((classDef) => `public class ${classDef.name}\n{\n${classDef.lines.join("\n")}\n}`)
    .join("\n\n");
  return `${usings.join("\n")}\n\n${rootComment}${body}`;
}