import TurndownService from "turndown";

export const HTML_MARKDOWN_LIMIT = 200000;
export function convertHtmlToMarkdown(input, document) {
  if (!input.trim()) throw new Error("EMPTY_INPUT");
  if (input.length > HTML_MARKDOWN_LIMIT) throw new Error("HTML_TOO_LARGE");
  // Template contents have an inert owner document. Never attach input to the page.
  const template = document.createElement("template");
  template.innerHTML = input;
  const root = template.content.ownerDocument.createElement("div");
  root.appendChild(template.content);
  let count = 0;
  const stack = [[root, 0]];
  while (stack.length) {
    const [node, depth] = stack.pop();
    if (++count > 10000 || depth > 80) throw new Error("HTML_COMPLEX");
    for (const child of node.childNodes) stack.push([child, depth + 1]);
  }
  const warnings = new Set();
  Array.from(
    root.querySelectorAll(
      "script,style,iframe,object,embed,link,meta,base,title,template,noscript",
    ),
  ).forEach((node) => node.parentNode.removeChild(node));
  Array.from(root.querySelectorAll("a[href],img[src]")).forEach((node) => {
    const attr = node.nodeName === "A" ? "href" : "src";
    const url = node.getAttribute(attr).trim();
    const normalized = url.replace(/[\u0000-\u0020\u007f]/g, "");
    if (
      /^[a-z][a-z\d+.-]*:/i.test(normalized) &&
      !/^(https?:|mailto:|tel:)/i.test(normalized)
    ) {
      node.removeAttribute(attr);
      warnings.add("UNSAFE_URL");
    }
  });
  Array.from(root.querySelectorAll("table")).forEach((table) => {
    const rows = Array.from(table.rows);
    const width = rows[0]?.cells.length || 0;
    const complex =
      !width ||
      table.querySelector("table") ||
      rows.some(
        (row) =>
          row.cells.length !== width ||
          Array.from(row.cells).some(
            (cell) => cell.colSpan !== 1 || cell.rowSpan !== 1,
          ),
      );
    if (!complex) return;
    const replacement = root.ownerDocument.createElement("div");
    if (table.caption) {
      const caption = root.ownerDocument.createElement("p");
      caption.textContent = table.caption.textContent;
      replacement.appendChild(caption);
    }
    rows.forEach((row) => {
      const p = root.ownerDocument.createElement("p");
      p.textContent = Array.from(row.cells)
        .map((cell) => cell.textContent.trim())
        .join(" / ");
      replacement.appendChild(p);
    });
    table.parentNode?.replaceChild(replacement, table);
    warnings.add("COMPLEX_TABLE");
  });
  const service = new TurndownService({
    headingStyle: "atx",
    codeBlockStyle: "fenced",
    bulletListMarker: "-",
    emDelimiter: "*",
  });
  service.addRule("strikethrough", {
    filter: ["del", "s", "strike"],
    replacement: (content) => `~~${content}~~`,
  });
  service.addRule("plainTables", {
    filter: "table",
    replacement: (_, table) => {
      const rows = Array.from(table.rows).map((row) =>
        Array.from(row.cells).map((cell) => {
          const wrapper = root.ownerDocument.createElement("div");
          for (const child of cell.childNodes)
            wrapper.appendChild(child.cloneNode(true));
          return service
            .turndown(wrapper)
            .trim()
            .replace(/\r?\n/g, " ")
            .replace(/\|/g, "\\|");
        }),
      );
      const first = table.rows[0];
      const hasHeader =
        first.parentNode.nodeName === "THEAD" ||
        Array.from(first.cells).every((cell) => cell.nodeName === "TH");
      if (!hasHeader) rows.unshift(rows[0].map(() => ""));
      rows.splice(
        1,
        0,
        rows[0].map(() => "---"),
      );
      const caption = table.caption
        ? service.turndown(table.caption).trim() + "\n\n"
        : "";
      return `\n\n${caption}${rows.map((row) => `| ${row.join(" | ")} |`).join("\n")}\n\n`;
    },
  });
  const output = service.turndown(root);
  if (output.length > 2000000) throw new Error("HTML_OUTPUT_TOO_LARGE");
  return { output, warnings: [...warnings] };
}

export function htmlMarkdownMessage(code, language) {
  const messages = {
    EMPTY_INPUT: ["请先输入 HTML 内容。", "Enter some HTML first."],
    HTML_TOO_LARGE: [
      "HTML 最多 200,000 个字符，文件最大 1 MiB。",
      "HTML supports up to 200,000 characters; files must be at most 1 MiB.",
    ],
    HTML_COMPLEX: [
      "HTML 结构过于复杂：最多 10,000 个节点、80 层嵌套。请拆分后重试。",
      "HTML is too complex: up to 10,000 nodes and 80 nesting levels. Try a smaller section.",
    ],
    HTML_OUTPUT_TOO_LARGE: [
      "转换结果超过 2,000,000 字符，请拆分后重试。",
      "Output exceeds 2,000,000 characters. Try a smaller section.",
    ],
    HTML_FILE_ERROR: [
      "无法读取文件，请选择有效的 UTF-8 HTML 文件。",
      "Cannot read this file. Choose a valid UTF-8 HTML file.",
    ],
    COMPLEX_TABLE: [
      "合并单元格、不规则或嵌套表格已转为可读文本，未保留表格布局。",
      "Merged, irregular or nested tables were converted to readable text without their layout.",
    ],
    UNSAFE_URL: [
      "不支持的链接协议已移除，相关文字仍保留。",
      "Unsupported URL schemes were removed; related text is retained.",
    ],
    HTML_ERROR: [
      "转换失败，请减少 HTML 内容后重试。",
      "Conversion failed. Try a smaller HTML section.",
    ],
  };
  return messages[code]?.[language === "en" ? 1 : 0] || code;
}
