const MAX_DEPTH = 40;
const MAX_NODES = 20000;
const NUMERIC_RANK = { int: 1, double: 2 };
const DART_KEYWORDS = new Set([
  "abstract", "as", "assert", "async", "await", "base", "break", "case", "catch",
  "class", "const", "continue", "covariant", "default", "deferred", "do", "dynamic",
  "else", "enum", "export", "extends", "extension", "external", "factory", "false",
  "final", "finally", "for", "Function", "get", "hide", "if", "implements", "import",
  "in", "interface", "is", "late", "library", "mixin", "new", "null", "on", "operator",
  "part", "required", "rethrow", "return", "sealed", "set", "show", "static", "super",
  "switch", "sync", "this", "throw", "true", "try", "typedef", "var", "void", "when",
  "while", "with", "yield",
]);

function dartError(code, zh, en) {
  const error = new Error(`${zh} / ${en}`);
  error.code = code;
  return error;
}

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
    throw dartError("JSON_TOO_DEEP", "JSON 嵌套超过 40 层。", "JSON nesting exceeds 40 levels.");
  }
  counter.count += 1;
  if (counter.count > MAX_NODES) {
    throw dartError("TOO_MANY_NODES", "JSON 节点超过 20,000 个。", "JSON exceeds 20,000 nodes.");
  }
  if (value === null || value === undefined) {
    node.nullable = true;
    return;
  }
  if (Array.isArray(value)) {
    mergeKind(node, "array");
    node.item = node.item || createTypeNode();
    for (const element of value) feed(node.item, element, depth + 1, counter);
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
      throw dartError("NON_FINITE_NUMBER", "JSON 包含非有限数字，请改用字符串。", "JSON contains a non-finite number. Use a string instead.");
    }
    mergeKind(node, Number.isInteger(value) ? "int" : "double");
    return;
  }
  mergeKind(node, "string");
}

function pascalCase(value) {
  const parts = String(value).split(/[^a-zA-Z0-9]+/).filter(Boolean);
  const name = parts.map((part) => part[0].toUpperCase() + part.slice(1)).join("");
  return /^[0-9]/.test(name) ? `Root${name}` : name || "Root";
}

function fieldName(key, privateFields) {
  const pascal = pascalCase(key);
  let name = pascal[0].toLowerCase() + pascal.slice(1);
  if (/^[0-9]/.test(name)) name = `field${name}`;
  if (DART_KEYWORDS.has(name)) name = `${name}Value`;
  return privateFields && !name.startsWith("_") ? `_${name}` : name;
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

function nullableType(type) {
  return type.endsWith("?") ? type : `${type}?`;
}

export function jsonToDart(rootName, value, options = {}) {
  const privateFields = options.privateFields === true;
  const root = createTypeNode();
  feed(root, value, 1, { count: 0 });
  if (root.kind !== "object" && root.kind !== "array") {
    throw dartError(
      "DART_ROOT",
      "根节点必须是对象或数组。",
      "The root must be an object or an array.",
    );
  }

  const classes = [];
  const usedNames = new Set();

  function renderType(node, hint) {
    switch (node.kind) {
      case "bool":
        return "bool";
      case "int":
        return "int";
      case "double":
        return "double";
      case "string":
        return "String";
      case "array": {
        const itemType = node.item && node.item.kind !== "unknown"
          ? renderType(node.item, singularHint(hint))
          : "Object?";
        return `List<${node.item?.nullable ? nullableType(itemType) : itemType}>`;
      }
      case "object": {
        const className = uniqueName(pascalCase(hint), usedNames);
        const classDef = { name: className, lines: [] };
        classes.push(classDef);
        const usedFields = new Set();
        const constructorParams = [];
        for (const [key, field] of node.fields) {
          const baseName = fieldName(key, privateFields);
          let name = baseName;
          let index = 2;
          while (usedFields.has(name)) {
            name = `${baseName}${index}`;
            index += 1;
          }
          usedFields.add(name);
          const rawType = renderType(field.node, key);
          const optional = field.node.nullable || field.count < node.objectCount;
          const type = optional ? nullableType(rawType) : rawType;
          classDef.lines.push(`  ${type} ${name};`);
          constructorParams.push(`${optional ? "" : "required "}this.${name}`);
        }
        if (classDef.lines.length) classDef.lines.push("");
        if (constructorParams.length) {
          classDef.lines.push(`  ${className}({`);
          classDef.lines.push(...constructorParams.map((param) => `    ${param},`));
          classDef.lines.push("  });");
        } else {
          classDef.lines.push(`  ${className}();`);
        }
        return className;
      }
      default:
        return "Object?";
    }
  }

  let prefix = "";
  if (root.kind === "array") {
    const itemType = root.item && root.item.kind !== "unknown"
      ? renderType(root.item, rootName || "Root")
      : "Object?";
    prefix = `// Root JSON is an array; deserialize as List<${root.item?.nullable ? nullableType(itemType) : itemType}>.\n\n`;
  } else {
    renderType(root, rootName || "Root");
  }

  const body = classes
    .map((classDef) => `class ${classDef.name} {\n${classDef.lines.join("\n")}\n}`)
    .join("\n\n");
  return `${prefix}${body}`;
}
