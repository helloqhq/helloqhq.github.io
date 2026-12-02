import {
  createFolderSource,
  createVirtualEntry,
  normalizeRelPath,
} from "./folder-compare-model.js";

const SNAPSHOT_FORMAT = "utool-folder-snapshot";
const SNAPSHOT_VERSION = 1;

export function formatBytes(bytes) {
  const value = Number(bytes) || 0;
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  if (value < 1024 * 1024 * 1024) return `${(value / (1024 * 1024)).toFixed(2)} MB`;
  return `${(value / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function formatTimestamp(ms, language = "zh") {
  if (!ms) return "—";
  const date = new Date(ms);
  if (Number.isNaN(date.getTime())) return "—";
  const pad = (n) => String(n).padStart(2, "0");
  const y = date.getFullYear();
  const m = pad(date.getMonth() + 1);
  const d = pad(date.getDate());
  const hh = pad(date.getHours());
  const mm = pad(date.getMinutes());
  const ss = pad(date.getSeconds());
  return language === "en"
    ? `${y}-${m}-${d} ${hh}:${mm}:${ss}`
    : `${y}-${m}-${d} ${hh}:${mm}:${ss}`;
}

export function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function serializeFolderSnapshot(source, crcByPath = null) {
  if (!source) {
    throw new Error("No folder source to snapshot.");
  }
  const entries = [];
  for (const entry of source.entries.values()) {
    entries.push({
      relPath: entry.relPath,
      kind: entry.kind,
      size: entry.kind === "file" ? entry.size : 0,
      lastModified: entry.lastModified || 0,
      crc32: crcByPath?.get(entry.relPath) ?? entry.crc32 ?? null,
    });
  }
  entries.sort((a, b) => a.relPath.localeCompare(b.relPath));

  return JSON.stringify(
    {
      format: SNAPSHOT_FORMAT,
      version: SNAPSHOT_VERSION,
      createdAt: new Date().toISOString(),
      rootName: source.rootName || "snapshot",
      entries,
    },
    null,
    2,
  );
}

export function parseFolderSnapshot(jsonText, filename = "snapshot.utsnap.json") {
  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error("Invalid snapshot file: malformed JSON.");
  }
  if (
    !parsed ||
    typeof parsed !== "object" ||
    parsed.format !== SNAPSHOT_FORMAT ||
    !Array.isArray(parsed.entries)
  ) {
    throw new Error("Unsupported snapshot format.");
  }

  const entries = new Map();
  for (const item of parsed.entries) {
    if (!item || typeof item.relPath !== "string") {
      throw new Error("Snapshot contains an entry without relPath.");
    }
    const clean = normalizeRelPath(item.relPath);
    if (!clean || clean.includes("..")) {
      throw new Error(`Invalid entry path in snapshot: ${item.relPath}`);
    }
    const kind = item.kind === "dir" ? "dir" : "file";
    entries.set(
      clean,
      createVirtualEntry({
        relPath: clean,
        kind,
        size: Number(item.size) || 0,
        lastModified: Number(item.lastModified) || 0,
        crc32: typeof item.crc32 === "string" ? item.crc32 : null,
        snapshotOnly: true,
      }),
    );
  }

  const rootName =
    typeof parsed.rootName === "string" && parsed.rootName.trim()
      ? parsed.rootName.trim()
      : filename.replace(/\.utsnap\.json$/i, "");

  return createFolderSource({
    label: `${rootName} (Snapshot)`,
    rootName,
    sourceType: "snapshot",
    writable: false,
    entries,
  });
}

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function escapeCsvCell(value) {
  let str = String(value ?? "");
  // Prevent CSV formula injection in spreadsheet tools
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

const STATUS_LABELS = {
  zh: {
    same: "相同",
    minor: "次要差异",
    different: "存在差异",
    "left-only": "仅左侧",
    "right-only": "仅右侧",
  },
  en: {
    same: "Same",
    minor: "Minor Diff",
    different: "Different",
    "left-only": "Left Only",
    "right-only": "Right Only",
  },
};

export function buildFolderCompareReport(rows, stats, options = {}) {
  const {
    format = "html",
    language = "zh",
    leftTitle = "Left",
    rightTitle = "Right",
    onlyFiles = false,
  } = options;
  const isEn = language === "en";
  const labels = STATUS_LABELS[isEn ? "en" : "zh"];
  const filteredRows = onlyFiles
    ? rows.filter((r) => r.node.kind === "file")
    : rows;

  if (format === "json") {
    return JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        leftTitle,
        rightTitle,
        stats,
        items: filteredRows.map(({ node }) => ({
          relPath: node.relPath,
          kind: node.kind,
          status: node.status,
          newerSide: node.newerSide,
          leftSize: node.left?.size ?? null,
          leftModified: node.left?.lastModified ?? null,
          leftCrc: node.contentResult?.leftCrc ?? node.left?.crc32 ?? null,
          rightSize: node.right?.size ?? null,
          rightModified: node.right?.lastModified ?? null,
          rightCrc: node.contentResult?.rightCrc ?? node.right?.crc32 ?? null,
        })),
      },
      null,
      2,
    );
  }

  if (format === "csv" || format === "tsv") {
    const sep = format === "tsv" ? "\t" : ",";
    const header = isEn
      ? [
          "Path",
          "Type",
          "Status",
          "Left Size",
          "Left Modified",
          "Left CRC32",
          "Right Size",
          "Right Modified",
          "Right CRC32",
        ]
      : [
          "相对路径",
          "类型",
          "比对状态",
          "左侧大小",
          "左侧修改时间",
          "左侧 CRC32",
          "右侧大小",
          "右侧修改时间",
          "右侧 CRC32",
        ];

    const lines = [header.map(escapeCsvCell).join(sep)];
    for (const { node } of filteredRows) {
      const cells = [
        node.relPath,
        node.kind === "dir" ? (isEn ? "Folder" : "文件夹") : (isEn ? "File" : "文件"),
        labels[node.status] || node.status,
        node.left && node.kind === "file" ? node.left.size : "",
        node.left?.lastModified ? formatTimestamp(node.left.lastModified, language) : "",
        node.contentResult?.leftCrc || node.left?.crc32 || "",
        node.right && node.kind === "file" ? node.right.size : "",
        node.right?.lastModified ? formatTimestamp(node.right.lastModified, language) : "",
        node.contentResult?.rightCrc || node.right?.crc32 || "",
      ];
      lines.push(
        format === "tsv"
          ? cells.map((c) => String(c ?? "").replace(/[\t\r\n]+/g, " ")).join(sep)
          : cells.map(escapeCsvCell).join(sep),
      );
    }
    return `\uFEFF${lines.join("\n")}`;
  }

  if (format === "text") {
    const title = isEn ? "Folder Compare Report" : "文件夹对比报告";
    const lines = [
      title,
      `${isEn ? "Left" : "左侧"}: ${leftTitle}`,
      `${isEn ? "Right" : "右侧"}: ${rightTitle}`,
      `${isEn ? "Generated" : "生成时间"}: ${formatTimestamp(Date.now(), language)}`,
      `${isEn ? "Summary" : "统计"}: ${isEn ? "Different" : "差异"} ${stats.diffCount}, ${isEn ? "Minor" : "次要"} ${stats.minorCount}, ${isEn ? "Left Only" : "仅左侧"} ${stats.leftOrphanCount}, ${isEn ? "Right Only" : "仅右侧"} ${stats.rightOrphanCount}, ${isEn ? "Same" : "相同"} ${stats.sameCount}`,
      "------------------------------------------------------------",
    ];
    for (const { depth, node } of filteredRows) {
      const indent = "  ".repeat(depth);
      const tag = labels[node.status] || node.status;
      const prefix = node.kind === "dir" ? "[DIR] " : "";
      lines.push(`${indent}${prefix}${node.displayName}  [${tag}]`);
    }
    return lines.join("\n");
  }

  // HTML Report
  const title = isEn ? "Folder Compare Report" : "文件夹对比报告";
  const rowsHtml = filteredRows
    .map(({ depth, node }) => {
      const indentPx = depth * 18;
      const statusClass = `st-${node.status}`;
      const badge = labels[node.status] || node.status;
      const leftSize =
        node.left && node.kind === "file" ? formatBytes(node.left.size) : "—";
      const rightSize =
        node.right && node.kind === "file" ? formatBytes(node.right.size) : "—";
      const leftDate = node.left?.lastModified
        ? formatTimestamp(node.left.lastModified, language)
        : "—";
      const rightDate = node.right?.lastModified
        ? formatTimestamp(node.right.lastModified, language)
        : "—";
      return `<tr>
        <td style="padding-left:${12 + indentPx}px"><strong>${node.kind === "dir" ? "📁 " : ""}${escapeHtml(node.relPath)}</strong></td>
        <td><span class="badge ${statusClass}">${escapeHtml(badge)}</span></td>
        <td class="num">${escapeHtml(leftSize)}</td>
        <td class="num">${escapeHtml(leftDate)}</td>
        <td class="num">${escapeHtml(rightSize)}</td>
        <td class="num">${escapeHtml(rightDate)}</td>
      </tr>`;
    })
    .join("\n");

  return `<!DOCTYPE html>
<html lang="${isEn ? "en" : "zh-CN"}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escapeHtml(title)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; margin: 24px; color: #1e293b; background: #f8fafc; }
  .wrap { max-width: 1120px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 20px; }
  h1 { margin: 0 0 8px; font-size: 20px; }
  .meta { color: #64748b; font-size: 13px; margin-bottom: 16px; line-height: 1.6; }
  .stats { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 16px; }
  .stat { background: #f1f5f9; padding: 6px 12px; border-radius: 6px; font-size: 13px; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { border-bottom: 1px solid #e2e8f0; padding: 8px 10px; text-align: left; }
  th { background: #f8fafc; font-weight: 600; color: #475569; }
  .num { font-variant-numeric: tabular-nums; white-space: nowrap; color: #475569; }
  .badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 12px; font-weight: 500; }
  .st-same { background: #f1f5f9; color: #475569; }
  .st-minor { background: #e0f2fe; color: #0369a1; }
  .st-different { background: #fee2e2; color: #b91c1c; }
  .st-left-only { background: #dbeafe; color: #1d4ed8; }
  .st-right-only { background: #fef3c7; color: #b45309; }
</style>
</head>
<body>
  <div class="wrap">
    <h1>${escapeHtml(title)}</h1>
    <div class="meta">
      <div><strong>${isEn ? "Left" : "左侧"}:</strong> ${escapeHtml(leftTitle)}</div>
      <div><strong>${isEn ? "Right" : "右侧"}:</strong> ${escapeHtml(rightTitle)}</div>
      <div><strong>${isEn ? "Generated" : "生成时间"}:</strong> ${escapeHtml(formatTimestamp(Date.now(), language))}</div>
    </div>
    <div class="stats">
      <span class="stat">${isEn ? "Different" : "差异"}: ${stats.diffCount}</span>
      <span class="stat">${isEn ? "Minor" : "次要"}: ${stats.minorCount}</span>
      <span class="stat">${isEn ? "Left Only" : "仅左侧"}: ${stats.leftOrphanCount}</span>
      <span class="stat">${isEn ? "Right Only" : "仅右侧"}: ${stats.rightOrphanCount}</span>
      <span class="stat">${isEn ? "Same" : "相同"}: ${stats.sameCount}</span>
    </div>
    <table>
      <thead>
        <tr>
          <th>${isEn ? "Path" : "路径"}</th>
          <th>${isEn ? "Status" : "状态"}</th>
          <th>${isEn ? "Left Size" : "左侧大小"}</th>
          <th>${isEn ? "Left Modified" : "左侧修改时间"}</th>
          <th>${isEn ? "Right Size" : "右侧大小"}</th>
          <th>${isEn ? "Right Modified" : "右侧修改时间"}</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>
  </div>
</body>
</html>`;
}
