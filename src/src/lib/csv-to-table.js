// Pure-frontend CSV / TSV / Delimited text to HTML, Markdown, LaTeX & ASCII table converter.

export function detectDelimiter(text) {
  const sampleLines = String(text ?? "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 8);
  if (sampleLines.length === 0) return ",";

  const candidates = ["\t", ",", ";", "|"];
  let best = ",";
  let bestScore = -1;

  for (const delim of candidates) {
    const counts = sampleLines.map((line) => {
      let inQuotes = false;
      let count = 0;
      for (let i = 0; i < line.length; i += 1) {
        if (line[i] === '"') inQuotes = !inQuotes;
        else if (!inQuotes && line[i] === delim) count += 1;
      }
      return count;
    });
    const min = Math.min(...counts);
    const max = Math.max(...counts);
    const total = counts.reduce((a, b) => a + b, 0);
    if (total === 0) continue;
    // Reward consistent delimiter counts across rows
    const consistency = min === max ? 2 : 1;
    const score = total * consistency;
    if (score > bestScore) {
      bestScore = score;
      best = delim;
    }
  }
  return best;
}

export function parseDelimitedText(input, delimiterOption = "auto") {
  const raw = String(input ?? "").replace(/^\uFEFF/, "");
  if (!raw.trim()) {
    return { delimiter: ",", rows: [], columnCount: 0 };
  }

  const delimiter = delimiterOption === "auto" ? detectDelimiter(raw) : delimiterOption;
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (inQuotes) {
      if (ch === '"') {
        if (raw[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"' && cell.length === 0) {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell);
      cell = "";
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && raw[i + 1] === "\n") i += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  // Drop trailing completely empty rows
  while (rows.length > 0 && rows[rows.length - 1].every((c) => c.trim() === "")) {
    rows.pop();
  }

  const columnCount = rows.reduce((max, r) => Math.max(max, r.length), 0);
  const normalized = rows.map((r) => {
    const copy = r.map((c) => c.trim());
    while (copy.length < columnCount) copy.push("");
    return copy;
  });

  return { delimiter, rows: normalized, columnCount };
}

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function buildHtmlTable(rows, options = {}) {
  if (!rows || rows.length === 0) return "";
  const firstRowHeader = options.firstRowHeader !== false;
  const includeStyles = Boolean(options.includeStyles);
  const tableClass = String(options.tableClass ?? "").trim();
  const compact = Boolean(options.compact);
  const align = options.align || "left";

  const alignAttr = align !== "left" ? ` style="text-align:${align}"` : "";
  const clsAttr = tableClass ? ` class="${escapeHtml(tableClass)}"` : "";
  const nl = compact ? "" : "\n";
  const i1 = compact ? "" : "  ";
  const i2 = compact ? "" : "    ";
  const i3 = compact ? "" : "      ";

  const parts = [];
  if (includeStyles) {
    parts.push(
      `<style>${nl}` +
        `${i1}.csv-table{width:100%;border-collapse:collapse;font-size:14px}${nl}` +
        `${i1}.csv-table th,.csv-table td{border:1px solid #d0d7de;padding:8px 12px;text-align:${align}}${nl}` +
        `${i1}.csv-table thead th{background:#f6f8fa;font-weight:600}${nl}` +
        `${i1}.csv-table tbody tr:nth-child(even){background:#fafbfc}${nl}` +
        `</style>${nl}`,
    );
  }

  const finalCls = includeStyles && !tableClass ? ' class="csv-table"' : clsAttr;
  parts.push(`<table${finalCls}>`);

  if (firstRowHeader && rows.length > 0) {
    const header = rows[0];
    parts.push(`${nl}${i1}<thead>${nl}${i2}<tr>`);
    for (const h of header) {
      parts.push(`${nl}${i3}<th${alignAttr}>${escapeHtml(h)}</th>`);
    }
    parts.push(`${nl}${i2}</tr>${nl}${i1}</thead>`);
  }

  const bodyRows = firstRowHeader ? rows.slice(1) : rows;
  parts.push(`${nl}${i1}<tbody>`);
  for (const r of bodyRows) {
    parts.push(`${nl}${i2}<tr>`);
    for (const cell of r) {
      parts.push(`${nl}${i3}<td${alignAttr}>${escapeHtml(cell)}</td>`);
    }
    parts.push(`${nl}${i2}</tr>`);
  }
  parts.push(`${nl}${i1}</tbody>${nl}</table>`);
  return parts.join("");
}

export function buildMarkdownTable(rows, options = {}) {
  if (!rows || rows.length === 0) return "";
  const firstRowHeader = options.firstRowHeader !== false;
  const align = options.align || "left";
  const colCount = rows[0].length;

  const esc = (cell) => String(cell ?? "").replaceAll("|", "\\|").replace(/\r?\n/g, "<br>");
  const header = firstRowHeader ? rows[0] : Array.from({ length: colCount }, (_, i) => `Col ${i + 1}`);
  const body = firstRowHeader ? rows.slice(1) : rows;

  const sepCell = align === "center" ? ":---:" : align === "right" ? "---:" : "---";
  const lines = [
    `| ${header.map(esc).join(" | ")} |`,
    `| ${Array.from({ length: colCount }, () => sepCell).join(" | ")} |`,
    ...body.map((r) => `| ${r.map(esc).join(" | ")} |`),
  ];
  return lines.join("\n");
}

function displayWidth(str) {
  let w = 0;
  for (const ch of String(str ?? "")) {
    w += ch.charCodeAt(0) > 0x2e80 ? 2 : 1;
  }
  return w;
}

function padDisplay(str, targetWidth, align = "left") {
  const s = String(str ?? "");
  const diff = Math.max(0, targetWidth - displayWidth(s));
  if (align === "right") return " ".repeat(diff) + s;
  if (align === "center") {
    const left = Math.floor(diff / 2);
    return " ".repeat(left) + s + " ".repeat(diff - left);
  }
  return s + " ".repeat(diff);
}

export function buildAsciiTable(rows, options = {}) {
  if (!rows || rows.length === 0) return "";
  const firstRowHeader = options.firstRowHeader !== false;
  const align = options.align || "left";
  const colCount = rows[0].length;
  const widths = Array.from({ length: colCount }, (_, c) =>
    Math.max(3, ...rows.map((r) => displayWidth(r[c] || ""))),
  );
  const border = `+${widths.map((w) => "-".repeat(w + 2)).join("+")}+`;
  const headerBorder = `+${widths.map((w) => "=".repeat(w + 2)).join("+")}+`;
  const formatRow = (r) =>
    `| ${r.map((cell, idx) => padDisplay(cell, widths[idx], align)).join(" | ")} |`;

  const lines = [border];
  rows.forEach((r, idx) => {
    lines.push(formatRow(r));
    if (firstRowHeader && idx === 0) lines.push(headerBorder);
  });
  lines.push(border);
  return lines.join("\n");
}

export function buildLatexTable(rows, options = {}) {
  if (!rows || rows.length === 0) return "";
  const firstRowHeader = options.firstRowHeader !== false;
  const align = options.align || "left";
  const colSpecChar = align === "center" ? "c" : align === "right" ? "r" : "l";
  const colSpec = Array.from({ length: rows[0].length }, () => colSpecChar).join(" | ");
  const esc = (s) =>
    String(s ?? "")
      .replaceAll("\\", "\\textbackslash{}")
      .replaceAll("&", "\\&")
      .replaceAll("%", "\\%")
      .replaceAll("$", "\\$")
      .replaceAll("#", "\\#")
      .replaceAll("_", "\\_");

  const lines = [`\\begin{tabular}{| ${colSpec} |}`, "\\hline"];
  rows.forEach((r, idx) => {
    const cells = r.map((c) => (firstRowHeader && idx === 0 ? `\\textbf{${esc(c)}}` : esc(c)));
    lines.push(`${cells.join(" & ")} \\\\`);
    lines.push("\\hline");
  });
  lines.push("\\end{tabular}");
  return lines.join("\n");
}

export const SAMPLE_CSV_TABLE = `工具名称,分类,是否纯前端,使用频率
JSON 格式化,数据与 JSON,是,极高
SQL 格式化,文本与文档,是,极高
种子转磁力链,编码转换,是,高频
CSV 转 HTML 表格,数据与 JSON,是,高频`;
