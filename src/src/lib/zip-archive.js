// Pure-frontend ZIP archive inspection & packaging utilities built on JSZip.

import JSZip from "jszip";

export const ZIP_LIMITS = {
  maxArchiveBytes: 100 * 1024 * 1024, // 100 MiB
  maxEntries: 2000,
  maxPreviewTextBytes: 512 * 1024, // 512 KiB
  maxPreviewImageBytes: 10 * 1024 * 1024, // 10 MiB
};

const TEXT_EXTENSIONS = new Set([
  "txt", "md", "markdown", "json", "json5", "yaml", "yml", "toml", "xml", "svg",
  "html", "htm", "css", "scss", "less", "js", "mjs", "cjs", "jsx", "ts", "tsx",
  "py", "java", "go", "rs", "c", "cpp", "h", "hpp", "cs", "php", "rb", "sh",
  "bash", "zsh", "sql", "csv", "tsv", "ini", "conf", "env", "log", "gitignore",
  "dockerfile", "makefile", "properties", "gradle",
]);

const IMAGE_EXTENSIONS = new Set([
  "png", "jpg", "jpeg", "gif", "webp", "bmp", "ico",
]);

export function getEntryExtension(path) {
  const clean = String(path || "").split("/").pop() || "";
  const dot = clean.lastIndexOf(".");
  if (dot <= 0) {
    return clean.toLowerCase();
  }
  return clean.slice(dot + 1).toLowerCase();
}

export function classifyZipEntryKind(path, isDir) {
  if (isDir) return "dir";
  const ext = getEntryExtension(path);
  if (IMAGE_EXTENSIONS.has(ext)) return "image";
  if (TEXT_EXTENSIONS.has(ext)) return "text";
  return "binary";
}

export function formatZipBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function sanitizeExtractFilename(path) {
  const name = String(path || "").split("/").filter(Boolean).pop() || "file.bin";
  return name.replace(/[\\/:*?"<>|\x00-\x1f]/g, "_");
}

export async function inspectZipBuffer(buffer) {
  const byteLength = buffer?.byteLength ?? buffer?.length ?? 0;
  if (!byteLength) {
    throw new Error("EMPTY_ARCHIVE");
  }
  if (byteLength > ZIP_LIMITS.maxArchiveBytes) {
    throw new Error("ARCHIVE_TOO_LARGE");
  }

  const zip = await JSZip.loadAsync(buffer);
  const rawNames = Object.keys(zip.files);
  if (rawNames.length > ZIP_LIMITS.maxEntries) {
    throw new Error("TOO_MANY_ENTRIES");
  }

  const entries = [];
  let totalUncompressed = 0;
  let totalCompressed = 0;
  let fileCount = 0;
  let dirCount = 0;

  for (const name of rawNames) {
    const file = zip.files[name];
    const isDir = Boolean(file.dir);
    // JSZip internal _data carries uncompressedSize/compressedSize when present
    const uncompressedSize = Number(file._data?.uncompressedSize ?? 0);
    const compressedSize = Number(file._data?.compressedSize ?? 0);
    if (isDir) {
      dirCount++;
    } else {
      fileCount++;
      if (Number.isFinite(uncompressedSize) && uncompressedSize >= 0) {
        totalUncompressed += uncompressedSize;
      }
      if (Number.isFinite(compressedSize) && compressedSize >= 0) {
        totalCompressed += compressedSize;
      }
    }

    const parts = name.replace(/\/+$/, "").split("/").filter(Boolean);
    const depth = Math.max(0, parts.length - 1);
    const basename = parts[parts.length - 1] || name;

    entries.push({
      path: name,
      name: basename,
      depth,
      dir: isDir,
      kind: classifyZipEntryKind(name, isDir),
      date: file.date ? file.date.toISOString() : "",
      uncompressedSize: Number.isFinite(uncompressedSize) ? uncompressedSize : 0,
      compressedSize: Number.isFinite(compressedSize) ? compressedSize : 0,
    });
  }

  entries.sort((a, b) => a.path.localeCompare(b.path));

  return {
    zip,
    entries,
    stats: {
      archiveBytes: byteLength,
      fileCount,
      dirCount,
      totalUncompressed,
      totalCompressed,
    },
  };
}

export async function readZipEntryPreview(zip, entry) {
  if (!zip || !entry || entry.dir) {
    throw new Error("INVALID_ENTRY");
  }
  const fileObj = zip.file(entry.path);
  if (!fileObj) {
    throw new Error("ENTRY_NOT_FOUND");
  }

  const bytes = await fileObj.async("uint8array");
  if (entry.kind === "image") {
    if (bytes.byteLength > ZIP_LIMITS.maxPreviewImageBytes) {
      return { type: "too-large", size: bytes.byteLength };
    }
    const ext = getEntryExtension(entry.path);
    const mime =
      ext === "jpg" || ext === "jpeg"
        ? "image/jpeg"
        : ext === "png"
          ? "image/png"
          : ext === "gif"
            ? "image/gif"
            : ext === "webp"
              ? "image/webp"
              : ext === "bmp"
                ? "image/bmp"
                : "image/x-icon";
    return { type: "image", bytes, mime };
  }

  if (bytes.byteLength > ZIP_LIMITS.maxPreviewTextBytes) {
    return { type: "too-large", size: bytes.byteLength };
  }

  // Try UTF-8 strict decode first for text or unknown small files
  try {
    const decoder = new TextDecoder("utf-8", { fatal: true });
    const text = decoder.decode(bytes);
    // Check if binary control characters dominate
    const controlChars = (text.match(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g) || []).length;
    if (controlChars > 0 && entry.kind === "binary") {
      return { type: "binary", size: bytes.byteLength, bytes };
    }
    return { type: "text", text, size: bytes.byteLength };
  } catch {
    return { type: "binary", size: bytes.byteLength, bytes };
  }
}

export async function createZipArchive(items, level = 6) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("NO_INPUT_FILES");
  }
  const zip = new JSZip();
  const usedPaths = new Set();

  for (const item of items) {
    const rawPath = String(item.path || item.name || "file.bin").replace(/^\/+/, "");
    let finalPath = rawPath || "file.bin";
    if (usedPaths.has(finalPath)) {
      const dot = finalPath.lastIndexOf(".");
      const stem = dot > 0 ? finalPath.slice(0, dot) : finalPath;
      const ext = dot > 0 ? finalPath.slice(dot) : "";
      let idx = 2;
      while (usedPaths.has(`${stem}_${idx}${ext}`)) {
        idx++;
      }
      finalPath = `${stem}_${idx}${ext}`;
    }
    usedPaths.add(finalPath);
    zip.file(finalPath, item.data);
  }

  const clampedLevel = Math.max(0, Math.min(9, Number(level) || 0));
  return zip.generateAsync({
    type: "uint8array",
    compression: clampedLevel === 0 ? "STORE" : "DEFLATE",
    compressionOptions: clampedLevel === 0 ? undefined : { level: clampedLevel },
  });
}
