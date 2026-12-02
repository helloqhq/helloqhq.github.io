import JSZip from "jszip";

let sourceCounter = 1;

function nextSourceId(prefix = "src") {
  sourceCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${sourceCounter}`;
}

export function normalizeRelPath(rawPath = "") {
  return String(rawPath)
    .replace(/\\/g, "/")
    .replace(/^\/+|\/+$/g, "")
    .replace(/\/+/g, "/");
}

export function splitPath(relPath) {
  const clean = normalizeRelPath(relPath);
  if (!clean) {
    return { parentPath: "", name: "" };
  }
  const idx = clean.lastIndexOf("/");
  if (idx === -1) {
    return { parentPath: "", name: clean };
  }
  return {
    parentPath: clean.slice(0, idx),
    name: clean.slice(idx + 1),
  };
}

export function getExtension(name = "") {
  const idx = name.lastIndexOf(".");
  if (idx <= 0 || idx === name.length - 1) {
    return "";
  }
  return name.slice(idx + 1).toLowerCase();
}

export function stripExtension(name = "") {
  const idx = name.lastIndexOf(".");
  if (idx <= 0) {
    return name;
  }
  return name.slice(0, idx);
}

export function createVirtualEntry({
  relPath,
  kind = "file",
  size = 0,
  lastModified = 0,
  handle = null,
  file = null,
  getBytes = null,
  getFile = null,
  isArchive = false,
  archiveExpanded = false,
  crc32 = null,
  snapshotOnly = false,
  isVirtualOverlay = false,
}) {
  const cleanPath = normalizeRelPath(relPath);
  const { parentPath, name } = splitPath(cleanPath);
  const ext = kind === "file" ? getExtension(name) : "";
  const archive = isArchive || (kind === "file" && ext === "zip");

  const entry = {
    relPath: cleanPath,
    name,
    parentPath,
    kind,
    size: kind === "dir" ? 0 : Number(size) || 0,
    lastModified: Number(lastModified) || 0,
    ext,
    isArchive: archive,
    archiveExpanded: Boolean(archiveExpanded),
    crc32: crc32 ?? null,
    snapshotOnly: Boolean(snapshotOnly),
    isVirtualOverlay: Boolean(isVirtualOverlay),
    handle,
    file,
    async getFile() {
      if (getFile) {
        return getFile();
      }
      if (file) {
        return file;
      }
      if (handle && handle.kind === "file") {
        return handle.getFile();
      }
      if (getBytes) {
        const bytes = await getBytes();
        return new File([bytes], name, {
          lastModified: Number(lastModified) || Date.now(),
        });
      }
      return null;
    },
    async getBytes() {
      if (getBytes) {
        return getBytes();
      }
      if (file) {
        return new Uint8Array(await file.arrayBuffer());
      }
      if (handle && handle.kind === "file") {
        const f = await handle.getFile();
        return new Uint8Array(await f.arrayBuffer());
      }
      return null;
    },
  };
  return entry;
}

export function createFolderSource({
  id = nextSourceId("src"),
  label = "",
  rootName = "",
  sourceType = "sample",
  writable = false,
  rootHandle = null,
  entries = new Map(),
  dirtyVirtual = false,
  basePrefix = "",
  createdAt = Date.now(),
}) {
  return {
    id,
    label: label || rootName,
    rootName,
    sourceType,
    writable: Boolean(writable),
    rootHandle,
    entries: entries instanceof Map ? entries : new Map(entries),
    dirtyVirtual: Boolean(dirtyVirtual),
    basePrefix,
    createdAt,
  };
}

function ensureAncestorDirs(entries, relPath) {
  const parts = normalizeRelPath(relPath).split("/").filter(Boolean);
  for (let i = 1; i < parts.length; i += 1) {
    const dirPath = parts.slice(0, i).join("/");
    if (!entries.has(dirPath)) {
      entries.set(
        dirPath,
        createVirtualEntry({
          relPath: dirPath,
          kind: "dir",
          size: 0,
          lastModified: 0,
        }),
      );
    }
  }
}

function throwIfAborted(signal) {
  if (signal?.aborted) {
    throw new DOMException("Scanning aborted", "AbortError");
  }
}

export async function loadFromDirectoryHandle(dirHandle, options = {}) {
  const { onProgress, signal } = options;
  const entries = new Map();
  let scannedCount = 0;

  async function walk(currentHandle, prefix) {
    throwIfAborted(signal);
    for await (const [name, childHandle] of currentHandle.entries()) {
      throwIfAborted(signal);
      const relPath = prefix ? `${prefix}/${name}` : name;
      if (childHandle.kind === "directory") {
        entries.set(
          relPath,
          createVirtualEntry({
            relPath,
            kind: "dir",
            handle: childHandle,
          }),
        );
        scannedCount += 1;
        if (onProgress && scannedCount % 40 === 0) {
          onProgress({ scannedCount, currentPath: relPath });
        }
        await walk(childHandle, relPath);
      } else if (childHandle.kind === "file") {
        let size = 0;
        let lastModified = 0;
        let fileObj = null;
        try {
          fileObj = await childHandle.getFile();
          size = fileObj.size;
          lastModified = fileObj.lastModified;
        } catch {
          // Unreadable file permissions fall back to zero metadata.
        }
        entries.set(
          relPath,
          createVirtualEntry({
            relPath,
            kind: "file",
            size,
            lastModified,
            handle: childHandle,
            file: fileObj,
          }),
        );
        scannedCount += 1;
        if (onProgress && scannedCount % 40 === 0) {
          onProgress({ scannedCount, currentPath: relPath });
        }
      }
    }
  }

  await walk(dirHandle, "");
  if (onProgress) {
    onProgress({ scannedCount, currentPath: "" });
  }

  return createFolderSource({
    label: dirHandle.name,
    rootName: dirHandle.name,
    sourceType: "fsa",
    writable: true,
    rootHandle: dirHandle,
    entries,
  });
}

export function loadFromFileList(fileList, options = {}) {
  const { onProgress } = options;
  const files = Array.from(fileList || []);
  const entries = new Map();
  let rootName = "";

  if (files.length === 0) {
    return createFolderSource({
      label: "Empty Folder",
      rootName: "Empty Folder",
      sourceType: "files",
      writable: false,
      entries,
    });
  }

  const firstRel = files[0].webkitRelativePath || files[0].name;
  const slashIdx = firstRel.indexOf("/");
  if (slashIdx > 0) {
    rootName = firstRel.slice(0, slashIdx);
  } else {
    rootName = "Selected Files";
  }

  files.forEach((file, index) => {
    const rawRel = file.webkitRelativePath || file.name;
    let relPath = normalizeRelPath(rawRel);
    if (rootName && relPath.startsWith(`${rootName}/`)) {
      relPath = relPath.slice(rootName.length + 1);
    }
    if (!relPath) {
      return;
    }
    ensureAncestorDirs(entries, relPath);
    entries.set(
      relPath,
      createVirtualEntry({
        relPath,
        kind: "file",
        size: file.size,
        lastModified: file.lastModified,
        file,
      }),
    );
    if (onProgress && index % 100 === 0) {
      onProgress({ scannedCount: index + 1, currentPath: relPath });
    }
  });

  if (onProgress) {
    onProgress({ scannedCount: files.length, currentPath: "" });
  }

  return createFolderSource({
    label: rootName,
    rootName,
    sourceType: "files",
    writable: false,
    entries,
  });
}

function readEntryFile(fileEntry) {
  return new Promise((resolve, reject) => {
    fileEntry.file(resolve, reject);
  });
}

function readDirectoryEntries(dirReader) {
  return new Promise((resolve, reject) => {
    const all = [];
    function nextBatch() {
      dirReader.readEntries(
        (batch) => {
          if (!batch.length) {
            resolve(all);
            return;
          }
          all.push(...batch);
          nextBatch();
        },
        (err) => reject(err),
      );
    }
    nextBatch();
  });
}

export async function loadFromDataTransfer(dataTransfer, options = {}) {
  const { onProgress, signal } = options;
  const items = Array.from(dataTransfer?.items || []);
  const files = Array.from(dataTransfer?.files || []);

  if (items.length === 1 && typeof items[0].getAsFileSystemHandle === "function") {
    try {
      const handle = await items[0].getAsFileSystemHandle();
      if (handle && handle.kind === "directory") {
        return loadFromDirectoryHandle(handle, options);
      }
    } catch {
      // Fallback to webkitGetAsEntry or FileList when handle API is disallowed.
    }
  }

  if (
    files.length === 1 &&
    /\.zip$/i.test(files[0].name) &&
    !(items[0]?.webkitGetAsEntry?.()?.isDirectory)
  ) {
    return loadFromZipFile(files[0], options);
  }

  const rootEntries = items
    .map((item) => item.webkitGetAsEntry?.())
    .filter(Boolean);

  if (rootEntries.length > 0) {
    const entries = new Map();
    let scannedCount = 0;
    const singleRootDir =
      rootEntries.length === 1 && rootEntries[0].isDirectory ? rootEntries[0] : null;
    const rootName = singleRootDir ? singleRootDir.name : "Dropped Items";

    async function walkWebkitEntry(entry, prefix) {
      throwIfAborted(signal);
      if (entry.isDirectory) {
        if (prefix) {
          entries.set(
            prefix,
            createVirtualEntry({
              relPath: prefix,
              kind: "dir",
            }),
          );
        }
        const reader = entry.createReader();
        const children = await readDirectoryEntries(reader);
        for (const child of children) {
          const nextPath = prefix ? `${prefix}/${child.name}` : child.name;
          await walkWebkitEntry(child, nextPath);
        }
      } else if (entry.isFile) {
        const file = await readEntryFile(entry);
        const relPath = prefix || file.name;
        ensureAncestorDirs(entries, relPath);
        entries.set(
          relPath,
          createVirtualEntry({
            relPath,
            kind: "file",
            size: file.size,
            lastModified: file.lastModified,
            file,
          }),
        );
        scannedCount += 1;
        if (onProgress && scannedCount % 40 === 0) {
          onProgress({ scannedCount, currentPath: relPath });
        }
      }
    }

    if (singleRootDir) {
      await walkWebkitEntry(singleRootDir, "");
    } else {
      for (const entry of rootEntries) {
        await walkWebkitEntry(entry, entry.name);
      }
    }

    if (onProgress) {
      onProgress({ scannedCount, currentPath: "" });
    }

    return createFolderSource({
      label: rootName,
      rootName,
      sourceType: "files",
      writable: false,
      entries,
    });
  }

  return loadFromFileList(files, options);
}

export async function loadFromZipFile(file, options = {}) {
  const { onProgress, signal } = options;
  throwIfAborted(signal);
  const buffer = await file.arrayBuffer();
  throwIfAborted(signal);
  const zip = await JSZip.loadAsync(buffer);
  const entries = new Map();
  const rawNames = Object.keys(zip.files);

  // Detect common top-level directory wrapper only if every entry shares it.
  const nonEmptyRoots = new Set();
  for (const rawName of rawNames) {
    const clean = normalizeRelPath(rawName);
    if (!clean) continue;
    const firstSegment = clean.split("/")[0];
    if (firstSegment) nonEmptyRoots.add(firstSegment);
  }
  const commonPrefix =
    nonEmptyRoots.size === 1 &&
    rawNames.some((n) => normalizeRelPath(n).includes("/"))
      ? `${Array.from(nonEmptyRoots)[0]}/`
      : "";

  let scannedCount = 0;
  for (const zipEntry of Object.values(zip.files)) {
    throwIfAborted(signal);
    let clean = normalizeRelPath(zipEntry.name);
    if (commonPrefix && clean.startsWith(commonPrefix)) {
      clean = clean.slice(commonPrefix.length);
    }
    if (!clean) continue;

    if (zipEntry.dir) {
      ensureAncestorDirs(entries, `${clean}/__placeholder__`);
      entries.set(
        clean,
        createVirtualEntry({
          relPath: clean,
          kind: "dir",
          lastModified: zipEntry.date ? zipEntry.date.getTime() : 0,
        }),
      );
    } else {
      ensureAncestorDirs(entries, clean);
      const uncompressedSize =
        zipEntry._data?.uncompressedSize ?? 0;
      const lastModified = zipEntry.date ? zipEntry.date.getTime() : 0;
      entries.set(
        clean,
        createVirtualEntry({
          relPath: clean,
          kind: "file",
          size: uncompressedSize,
          lastModified,
          getBytes: () => zipEntry.async("uint8array"),
        }),
      );
    }
    scannedCount += 1;
    if (onProgress && scannedCount % 60 === 0) {
      onProgress({ scannedCount, currentPath: clean });
    }
  }

  if (onProgress) {
    onProgress({ scannedCount, currentPath: "" });
  }

  return createFolderSource({
    label: file.name,
    rootName: file.name.replace(/\.zip$/i, "") || file.name,
    sourceType: "zip",
    writable: false,
    entries,
  });
}

export async function expandZipEntry(source, relPath) {
  const target = source?.entries?.get(relPath);
  if (!target || target.kind !== "file" || !target.isArchive) {
    return source;
  }
  if (target.archiveExpanded) {
    return source;
  }

  const bytes = await target.getBytes();
  if (!bytes) {
    throw new Error("Cannot read archive bytes.");
  }
  const zip = await JSZip.loadAsync(bytes);
  const nextEntries = new Map(source.entries);

  nextEntries.set(
    relPath,
    createVirtualEntry({
      ...target,
      kind: "dir",
      isArchive: true,
      archiveExpanded: true,
    }),
  );

  for (const zipEntry of Object.values(zip.files)) {
    const inner = normalizeRelPath(zipEntry.name);
    if (!inner) continue;
    const combinedPath = `${relPath}/${inner}`;
    ensureAncestorDirs(nextEntries, combinedPath);
    if (zipEntry.dir) {
      nextEntries.set(
        combinedPath,
        createVirtualEntry({
          relPath: combinedPath,
          kind: "dir",
          lastModified: zipEntry.date ? zipEntry.date.getTime() : 0,
          isVirtualOverlay: true,
        }),
      );
    } else {
      nextEntries.set(
        combinedPath,
        createVirtualEntry({
          relPath: combinedPath,
          kind: "file",
          size: zipEntry._data?.uncompressedSize ?? 0,
          lastModified: zipEntry.date ? zipEntry.date.getTime() : 0,
          getBytes: () => zipEntry.async("uint8array"),
          isVirtualOverlay: true,
        }),
      );
    }
  }

  return createFolderSource({
    ...source,
    entries: nextEntries,
  });
}

export function createSubSource(source, subRelPath) {
  if (!source) return null;
  const cleanPrefix = normalizeRelPath(subRelPath);
  if (!cleanPrefix) return source;
  const subDirEntry = source.entries.get(cleanPrefix);
  if (!subDirEntry || subDirEntry.kind !== "dir") {
    return source;
  }

  const prefixWithSlash = `${cleanPrefix}/`;
  const nextEntries = new Map();
  for (const [path, entry] of source.entries.entries()) {
    if (path.startsWith(prefixWithSlash)) {
      const sliced = path.slice(prefixWithSlash.length);
      if (!sliced) continue;
      nextEntries.set(
        sliced,
        createVirtualEntry({
          ...entry,
          relPath: sliced,
          getBytes: entry.getBytes,
          getFile: entry.getFile,
        }),
      );
    }
  }

  return createFolderSource({
    ...source,
    id: nextSourceId("sub"),
    label: `${source.label}/${cleanPrefix}`,
    rootName: subDirEntry.name,
    writable: Boolean(source.writable && subDirEntry.handle?.kind === "directory"),
    rootHandle: subDirEntry.handle?.kind === "directory" ? subDirEntry.handle : null,
    basePrefix: source.basePrefix ? `${source.basePrefix}/${cleanPrefix}` : cleanPrefix,
    entries: nextEntries,
  });
}

function makeTextEntry(relPath, content, lastModified) {
  const encoder = new TextEncoder();
  const bytes = encoder.encode(content);
  const { name } = splitPath(relPath);
  const file = new File([bytes], name, { type: "text/plain", lastModified });
  return createVirtualEntry({
    relPath,
    kind: "file",
    size: bytes.byteLength,
    lastModified,
    file,
    getBytes: async () => bytes,
    getFile: async () => file,
  });
}

function makeBinaryEntry(relPath, byteValues, lastModified) {
  const bytes = new Uint8Array(byteValues);
  const { name } = splitPath(relPath);
  const file = new File([bytes], name, {
    type: "application/octet-stream",
    lastModified,
  });
  return createVirtualEntry({
    relPath,
    kind: "file",
    size: bytes.byteLength,
    lastModified,
    file,
    getBytes: async () => bytes,
    getFile: async () => file,
  });
}

export function createSampleSources(language = "zh") {
  const isEn = language === "en";
  const baseTime = Date.UTC(2026, 9, 20, 10, 0, 0);
  const newerRight = baseTime + 3600 * 1000 * 24;
  const newerLeft = baseTime + 3600 * 1000 * 36;

  const leftEntries = new Map();
  const rightEntries = new Map();

  const addBothDirs = (path) => {
    leftEntries.set(path, createVirtualEntry({ relPath: path, kind: "dir" }));
    rightEntries.set(path, createVirtualEntry({ relPath: path, kind: "dir" }));
  };

  addBothDirs("src");
  addBothDirs("src/utils");
  addBothDirs("assets");
  addBothDirs("config");
  leftEntries.set("legacy", createVirtualEntry({ relPath: "legacy", kind: "dir" }));
  rightEntries.set("docs", createVirtualEntry({ relPath: "docs", kind: "dir" }));

  // 1. Identical files
  const pkgContent = JSON.stringify(
    { name: "utool-demo", version: "1.4.0", private: true },
    null,
    2,
  );
  leftEntries.set("package.json", makeTextEntry("package.json", pkgContent, baseTime));
  rightEntries.set("package.json", makeTextEntry("package.json", pkgContent, baseTime));

  // 2. Modified text file (right is newer)
  leftEntries.set(
    "src/app.js",
    makeTextEntry(
      "src/app.js",
      `export function initApp(config) {\n  const mode = config.mode || "light";\n  return { ready: true, mode };\n}\n`,
      baseTime,
    ),
  );
  rightEntries.set(
    "src/app.js",
    makeTextEntry(
      "src/app.js",
      `export function initApp(config) {\n  const mode = config.mode || "auto";\n  const retries = config.retries ?? 3;\n  return { ready: true, mode, retries };\n}\n`,
      newerRight,
    ),
  );

  // 3. Minor difference file (whitespace & line ending only, different timestamp)
  leftEntries.set(
    "src/utils/format.js",
    makeTextEntry(
      "src/utils/format.js",
      `export function formatBytes(n) {\n  if (!n) return "0 B";\n  return n + " B";\n}\n`,
      baseTime,
    ),
  );
  rightEntries.set(
    "src/utils/format.js",
    makeTextEntry(
      "src/utils/format.js",
      `export function formatBytes(n) {\r\n  if (!n)   return "0 B";\r\n  return n + " B";\r\n}\r\n`,
      baseTime + 5000,
    ),
  );

  // 4. Left newer file
  leftEntries.set(
    "config/settings.yaml",
    makeTextEntry(
      "config/settings.yaml",
      `app:\n  timeout: 8000\n  cache: true\n  region: cn-east\n`,
      newerLeft,
    ),
  );
  rightEntries.set(
    "config/settings.yaml",
    makeTextEntry(
      "config/settings.yaml",
      `app:\n  timeout: 5000\n  cache: false\n`,
      baseTime,
    ),
  );

  // 5. SVG image difference for visual inspector
  const leftSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="120" viewBox="0 0 220 120"><rect width="220" height="120" rx="12" fill="#eff6ff"/><circle cx="70" cy="60" r="32" fill="#2563eb"/><text x="120" y="66" font-size="18" fill="#1e293b" font-family="sans-serif">v1.0</text></svg>`;
  const rightSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="120" viewBox="0 0 220 120"><rect width="220" height="120" rx="12" fill="#ecfdf5"/><circle cx="150" cy="60" r="32" fill="#059669"/><text x="34" y="66" font-size="18" fill="#064e3b" font-family="sans-serif">v2.0</text></svg>`;
  leftEntries.set("assets/logo.svg", makeTextEntry("assets/logo.svg", leftSvg, baseTime));
  rightEntries.set("assets/logo.svg", makeTextEntry("assets/logo.svg", rightSvg, newerRight));

  // 6. Binary data difference for hex inspector
  leftEntries.set(
    "assets/checksum.bin",
    makeBinaryEntry(
      "assets/checksum.bin",
      [0x55, 0x54, 0x4f, 0x4f, 0x4c, 0x01, 0x00, 0x10, 0x20, 0x30, 0x40, 0x50, 0x60, 0x70, 0x80, 0xff],
      baseTime,
    ),
  );
  rightEntries.set(
    "assets/checksum.bin",
    makeBinaryEntry(
      "assets/checksum.bin",
      [0x55, 0x54, 0x4f, 0x4f, 0x4c, 0x02, 0x00, 0x10, 0x2a, 0x30, 0x40, 0x5f, 0x60, 0x70, 0x81, 0xfe],
      newerRight,
    ),
  );

  // 7. Orphans on left and right
  leftEntries.set(
    "legacy/old-helper.js",
    makeTextEntry(
      "legacy/old-helper.js",
      `// Deprecated module\nexport const legacyFlag = false;\n`,
      baseTime - 86400000,
    ),
  );
  rightEntries.set(
    "docs/changelog.md",
    makeTextEntry(
      "docs/changelog.md",
      isEn
        ? `# Changelog\n\n- Added retry logic in app initialization.\n- Updated brand icon.\n`
        : `# 更新记录\n\n- 在应用初始化中增加了重试配置。\n- 更新了品牌图标。\n`,
      newerRight,
    ),
  );
  leftEntries.set(
    ".DS_Store",
    makeBinaryEntry(".DS_Store", [0x00, 0x00, 0x00, 0x01, 0x42, 0x75, 0x64, 0x31], baseTime),
  );

  return {
    left: createFolderSource({
      label: isEn ? "project-v1 (Sample)" : "project-v1（示例）",
      rootName: "project-v1",
      sourceType: "sample",
      writable: false,
      entries: leftEntries,
    }),
    right: createFolderSource({
      label: isEn ? "project-v2 (Sample)" : "project-v2（示例）",
      rootName: "project-v2",
      sourceType: "sample",
      writable: false,
      entries: rightEntries,
    }),
  };
}
