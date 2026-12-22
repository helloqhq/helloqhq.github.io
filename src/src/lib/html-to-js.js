// Pure-frontend HTML <-> JS converter & Multi-language String Builder.

export const TARGET_FORMATS = [
  { id: "js-writeln", zh: "JavaScript · document.writeln()", en: "JavaScript · document.writeln()" },
  { id: "js-template", zh: "JavaScript · 模板字符串 (`...`)", en: "JavaScript · Template Literal (`...`)" },
  { id: "js-array", zh: "JavaScript · 数组 .join('\\n')", en: "JavaScript · Array .join('\\n')" },
  { id: "js-concat", zh: "JavaScript · 单引号拼接 (+)", en: "JavaScript · String Concat (+)" },
  { id: "php-echo", zh: "PHP · echo / 字符串拼接", en: "PHP · echo / Concat" },
  { id: "python-str", zh: "Python · 多行字符串拼接", en: "Python · Multiline String" },
  { id: "java-sb", zh: "Java · StringBuilder.append()", en: "Java · StringBuilder.append()" },
  { id: "go-raw", zh: "Go · Raw String / strings.Builder", en: "Go · Raw String / Builder" },
  { id: "sql-in", zh: "SQL · IN ('a', 'b', ...) 列表", en: "SQL · IN ('a', 'b', ...) Clause" },
];

function escapeSingle(s) {
  return s.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

function escapeDouble(s) {
  return s.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

function escapeTemplate(s) {
  return s.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");
}

export function convertHtmlToCode(input, format = "js-writeln", options = {}) {
  const raw = String(input ?? "");
  if (!raw) return "";

  const trimLines = Boolean(options.trimLines);
  const skipEmpty = Boolean(options.skipEmpty);
  const varName = String(options.varName || "html").trim() || "html";

  let lines = raw.split(/\r?\n/);
  if (trimLines) lines = lines.map((l) => l.trim());
  if (skipEmpty) lines = lines.filter((l) => l.length > 0);
  if (lines.length === 0) return "";

  switch (format) {
    case "js-writeln":
      return lines.map((l) => `document.writeln("${escapeDouble(l)}");`).join("\n");

    case "js-template":
      return `const ${varName} = \`\n${lines.map(escapeTemplate).join("\n")}\n\`;`;

    case "js-array":
      return (
        `const ${varName} = [\n` +
        lines.map((l) => `  '${escapeSingle(l)}'`).join(",\n") +
        `\n].join('\\n');`
      );

    case "js-concat":
      return (
        `const ${varName} =\n` +
        lines
          .map((l, idx) => `  '${escapeSingle(l)}${idx < lines.length - 1 ? "\\n" : ""}'${idx < lines.length - 1 ? " +" : ";"}`)
          .join("\n")
      );

    case "php-echo": {
      const phpVar = varName.startsWith("$") ? varName : `$${varName}`;
      return (
        `${phpVar} = '';\n` +
        lines.map((l) => `${phpVar} .= '${escapeSingle(l)}' . "\\n";`).join("\n")
      );
    }

    case "python-str":
      return (
        `${varName} = (\n` +
        lines
          .map((l, idx) => `    "${escapeDouble(l)}${idx < lines.length - 1 ? "\\n" : ""}"`)
          .join("\n") +
        `\n)`
      );

    case "java-sb":
      return (
        `StringBuilder ${varName} = new StringBuilder();\n` +
        lines.map((l) => `${varName}.append("${escapeDouble(l)}\\n");`).join("\n")
      );

    case "go-raw":
      if (!lines.some((l) => l.includes("`"))) {
        return `${varName} := \`\n${lines.join("\n")}\n\``;
      }
      return (
        `var ${varName} strings.Builder\n` +
        lines.map((l) => `${varName}.WriteString("${escapeDouble(l)}\\n")`).join("\n")
      );

    case "sql-in": {
      const quoted = lines.map((l) => `'${l.replace(/'/g, "''")}'`);
      return `IN (${quoted.join(", ")})`;
    }

    default:
      throw new Error("UNKNOWN_FORMAT");
  }
}

function unescapeJsString(str) {
  return str.replace(/\\(n|r|t|'|"|`|\\|\$\{)/g, (_, esc) => {
    if (esc === "n") return "\n";
    if (esc === "r") return "\r";
    if (esc === "t") return "\t";
    return esc;
  });
}

// Reverse: extract HTML / plain text back from JS document.writeln / array / template / concat code
export function convertJsToHtml(code) {
  const raw = String(code ?? "").trim();
  if (!raw) return "";

  // Case 1: document.write / document.writeln lines
  if (/document\.write(?:ln)?\s*\(/i.test(raw)) {
    const out = [];
    const re = /document\.write(?:ln)?\s*\(\s*(['"`])((?:\\.|(?!\1)[\s\S])*)\1\s*\)\s*;?/gi;
    let m;
    while ((m = re.exec(raw)) !== null) {
      out.push(unescapeJsString(m[2]));
    }
    if (out.length > 0) return out.join("\n");
  }

  // Case 2: Template literal `...`
  const tplMatch = raw.match(/`([\s\S]*)`/);
  if (tplMatch && !/['"]\s*\+\s*['"]/.test(raw) && !/\[\s*['"]/.test(raw)) {
    return unescapeJsString(tplMatch[1]).replace(/^\n/, "").replace(/\n$/, "");
  }

  // Case 3: Quoted string literals in array / concat / StringBuilder.append / WriteString
  const extracted = [];
  const strRe = /(['"])((?:\\.|(?!\1)[^\\\r\n])*)\1/g;
  let m;
  while ((m = strRe.exec(raw)) !== null) {
    // Skip .join('\n') separator itself
    const before = raw.slice(Math.max(0, m.index - 8), m.index);
    if (/\.join\s*\($/.test(before)) continue;
    extracted.push(unescapeJsString(m[2]));
  }

  if (extracted.length > 0) {
    const joined = extracted.join("\n");
    // Avoid doubling newlines if each literal already ended with \n
    return extracted.every((line, i) => i === extracted.length - 1 || line.endsWith("\n"))
      ? extracted.join("")
      : joined;
  }

  return raw;
}

export const SAMPLE_HTML_SNIPPET = `<div class="notice-card">
  <h3>系统公告</h3>
  <p>欢迎使用 <a href="https://utool.top">U途工具</a> 在线开发者工具箱！</p>
</div>`;
