import JSZip from "jszip";
import {
  createFolderSource,
  createVirtualEntry,
  normalizeRelPath,
  splitPath,
} from "./folder-compare-model.js";

async function ensureWritePermission(handle) {
  if (!handle) {
    throw new Error("Missing directory handle.");
  }
  if (typeof handle.queryPermission === "function") {
    const perm = await handle.queryPermission({ mode: "readwrite" });
    if (perm === "granted") return true;
  }
  if (typeof handle.requestPermission === "function") {
    const perm = await handle.requestPermission({ mode: "readwrite" });
    if (perm === "granted") return true;
  }
  throw new Error("Write permission denied by browser.");
}

async function resolveParentDirHandle(rootHandle, relPath, create = false) {
  const { parentPath, name } = splitPath(relPath);
  let dir = rootHandle;
  if (parentPath) {
    const segments = parentPath.split("/").filter(Boolean);
    for (const seg of segments) {
      dir = await dir.getDirectoryHandle(seg, { create });
    }
  }
  return { dirHandle: dir, name };
}

function cloneEntryToPath(entry, targetPath) {
  return createVirtualEntry({
    relPath: targetPath,
    kind: entry.kind,
    size: entry.size,
    lastModified: entry.lastModified,
    crc32: entry.crc32,
    file: entry.file,
    getBytes: entry.getBytes,
    getFile: entry.getFile,
    isVirtualOverlay: false,
  });
}

function collectLeafFileNodes(roots, selectedKeys = null) {
  const result = [];
  const hasSelection = selectedKeys && selectedKeys.size > 0;

  function walk(nodes, ancestorSelected) {
    for (const node of nodes) {
      const isSelected = ancestorSelected || (hasSelection && selectedKeys.has(node.key));
      if (node.kind === "dir") {
        // If directory itself is empty and selected (or full scan), still track empty dirs for mirror/copy
        if (node.children.length === 0 && (!hasSelection || isSelected)) {
          result.push(node);
        } else {
          walk(node.children, isSelected);
        }
      } else if (!hasSelection || isSelected) {
        result.push(node);
      }
    }
  }

  walk(roots, false);
  return result;
}

export function buildSyncPlan(
  treeRoots,
  selectedKeys,
  strategy,
  options = {},
) {
  const { respectFilters = true } = options;
  const targets = collectLeafFileNodes(treeRoots, selectedKeys);
  const actions = [];
  let seq = 1;

  const pushAction = (action) => {
    actions.push({
      id: `act-${seq++}`,
      checked: true,
      ...action,
    });
  };

  for (const node of targets) {
    if (respectFilters && node.suppressed) {
      continue;
    }

    const leftPath = node.left?.relPath || node.right?.relPath || node.relPath;
    const rightPath = node.right?.relPath || node.left?.relPath || node.relPath;

    if (node.kind === "dir") {
      // Empty directory handling
      if (strategy === "update-right" || strategy === "mirror-right" || strategy === "copy-to-right") {
        if (node.left && !node.right) {
          pushAction({
            op: "mkdir",
            targetSide: "right",
            relPath: rightPath,
            sourceEntry: node.left,
            targetEntry: null,
            size: 0,
            reason: "missing-right",
          });
        } else if (strategy === "mirror-right" && !node.left && node.right) {
          pushAction({
            op: "delete",
            targetSide: "right",
            relPath: rightPath,
            sourceEntry: null,
            targetEntry: node.right,
            size: 0,
            reason: "orphan-right",
          });
        }
      } else if (strategy === "update-left" || strategy === "mirror-left" || strategy === "copy-to-left") {
        if (node.right && !node.left) {
          pushAction({
            op: "mkdir",
            targetSide: "left",
            relPath: leftPath,
            sourceEntry: node.right,
            targetEntry: null,
            size: 0,
            reason: "missing-left",
          });
        } else if (strategy === "mirror-left" && !node.right && node.left) {
          pushAction({
            op: "delete",
            targetSide: "left",
            relPath: leftPath,
            sourceEntry: null,
            targetEntry: node.left,
            size: 0,
            reason: "orphan-left",
          });
        }
      }
      continue;
    }

    switch (strategy) {
      case "copy-to-right": {
        if (node.left) {
          pushAction({
            op: node.right ? "overwrite" : "copy",
            targetSide: "right",
            relPath: rightPath,
            sourceEntry: node.left,
            targetEntry: node.right,
            size: node.left.size || 0,
            reason: node.right ? "overwrite-right" : "orphan-left",
          });
        }
        break;
      }
      case "copy-to-left": {
        if (node.right) {
          pushAction({
            op: node.left ? "overwrite" : "copy",
            targetSide: "left",
            relPath: leftPath,
            sourceEntry: node.right,
            targetEntry: node.left,
            size: node.right.size || 0,
            reason: node.left ? "overwrite-left" : "orphan-right",
          });
        }
        break;
      }
      case "delete-left": {
        if (node.left) {
          pushAction({
            op: "delete",
            targetSide: "left",
            relPath: leftPath,
            sourceEntry: null,
            targetEntry: node.left,
            size: node.left.size || 0,
            reason: "delete-selected",
          });
        }
        break;
      }
      case "delete-right": {
        if (node.right) {
          pushAction({
            op: "delete",
            targetSide: "right",
            relPath: rightPath,
            sourceEntry: null,
            targetEntry: node.right,
            size: node.right.size || 0,
            reason: "delete-selected",
          });
        }
        break;
      }
      case "delete-both": {
        if (node.left) {
          pushAction({
            op: "delete",
            targetSide: "left",
            relPath: leftPath,
            sourceEntry: null,
            targetEntry: node.left,
            size: node.left.size || 0,
            reason: "delete-selected",
          });
        }
        if (node.right) {
          pushAction({
            op: "delete",
            targetSide: "right",
            relPath: rightPath,
            sourceEntry: null,
            targetEntry: node.right,
            size: node.right.size || 0,
            reason: "delete-selected",
          });
        }
        break;
      }
      case "update-right": {
        if (node.status === "left-only") {
          pushAction({
            op: "copy",
            targetSide: "right",
            relPath: rightPath,
            sourceEntry: node.left,
            targetEntry: null,
            size: node.left.size || 0,
            reason: "orphan-left",
          });
        } else if (
          (node.status === "different" || node.status === "minor") &&
          node.newerSide === "left"
        ) {
          pushAction({
            op: "overwrite",
            targetSide: "right",
            relPath: rightPath,
            sourceEntry: node.left,
            targetEntry: node.right,
            size: node.left.size || 0,
            reason: "left-newer",
          });
        }
        break;
      }
      case "update-left": {
        if (node.status === "right-only") {
          pushAction({
            op: "copy",
            targetSide: "left",
            relPath: leftPath,
            sourceEntry: node.right,
            targetEntry: null,
            size: node.right.size || 0,
            reason: "orphan-right",
          });
        } else if (
          (node.status === "different" || node.status === "minor") &&
          node.newerSide === "right"
        ) {
          pushAction({
            op: "overwrite",
            targetSide: "left",
            relPath: leftPath,
            sourceEntry: node.right,
            targetEntry: node.left,
            size: node.right.size || 0,
            reason: "right-newer",
          });
        }
        break;
      }
      case "update-both": {
        if (node.status === "left-only") {
          pushAction({
            op: "copy",
            targetSide: "right",
            relPath: rightPath,
            sourceEntry: node.left,
            targetEntry: null,
            size: node.left.size || 0,
            reason: "orphan-left",
          });
        } else if (node.status === "right-only") {
          pushAction({
            op: "copy",
            targetSide: "left",
            relPath: leftPath,
            sourceEntry: node.right,
            targetEntry: null,
            size: node.right.size || 0,
            reason: "orphan-right",
          });
        } else if (
          (node.status === "different" || node.status === "minor") &&
          node.newerSide === "left"
        ) {
          pushAction({
            op: "overwrite",
            targetSide: "right",
            relPath: rightPath,
            sourceEntry: node.left,
            targetEntry: node.right,
            size: node.left.size || 0,
            reason: "left-newer",
          });
        } else if (
          (node.status === "different" || node.status === "minor") &&
          node.newerSide === "right"
        ) {
          pushAction({
            op: "overwrite",
            targetSide: "left",
            relPath: leftPath,
            sourceEntry: node.right,
            targetEntry: node.left,
            size: node.right.size || 0,
            reason: "right-newer",
          });
        }
        break;
      }
      case "mirror-right": {
        if (node.status === "left-only") {
          pushAction({
            op: "copy",
            targetSide: "right",
            relPath: rightPath,
            sourceEntry: node.left,
            targetEntry: null,
            size: node.left.size || 0,
            reason: "orphan-left",
          });
        } else if (node.status === "right-only") {
          pushAction({
            op: "delete",
            targetSide: "right",
            relPath: rightPath,
            sourceEntry: null,
            targetEntry: node.right,
            size: node.right.size || 0,
            reason: "orphan-right",
          });
        } else if (node.status === "different" || node.status === "minor") {
          pushAction({
            op: "overwrite",
            targetSide: "right",
            relPath: rightPath,
            sourceEntry: node.left,
            targetEntry: node.right,
            size: node.left.size || 0,
            reason: "mirror-overwrite",
          });
        }
        break;
      }
      case "mirror-left": {
        if (node.status === "right-only") {
          pushAction({
            op: "copy",
            targetSide: "left",
            relPath: leftPath,
            sourceEntry: node.right,
            targetEntry: null,
            size: node.right.size || 0,
            reason: "orphan-right",
          });
        } else if (node.status === "left-only") {
          pushAction({
            op: "delete",
            targetSide: "left",
            relPath: leftPath,
            sourceEntry: null,
            targetEntry: node.left,
            size: node.left.size || 0,
            reason: "orphan-left",
          });
        } else if (node.status === "different" || node.status === "minor") {
          pushAction({
            op: "overwrite",
            targetSide: "left",
            relPath: leftPath,
            sourceEntry: node.right,
            targetEntry: node.left,
            size: node.right.size || 0,
            reason: "mirror-overwrite",
          });
        }
        break;
      }
      default:
        break;
    }
  }

  return summarizePlan(strategy, actions);
}

export function summarizePlan(strategy, actions) {
  let copyCount = 0;
  let overwriteCount = 0;
  let deleteCount = 0;
  let mkdirCount = 0;
  let totalBytes = 0;
  let affectsLeft = false;
  let affectsRight = false;

  for (const act of actions) {
    if (!act.checked) continue;
    if (act.targetSide === "left") affectsLeft = true;
    if (act.targetSide === "right") affectsRight = true;
    if (act.op === "copy") {
      copyCount += 1;
      totalBytes += act.size || 0;
    } else if (act.op === "overwrite") {
      overwriteCount += 1;
      totalBytes += act.size || 0;
    } else if (act.op === "delete") {
      deleteCount += 1;
    } else if (act.op === "mkdir") {
      mkdirCount += 1;
    }
  }

  return {
    strategy,
    actions,
    copyCount,
    overwriteCount,
    deleteCount,
    mkdirCount,
    totalBytes,
    affectsLeft,
    affectsRight,
    activeCount: copyCount + overwriteCount + deleteCount + mkdirCount,
  };
}

function ensureDirsInMap(entries, relPath) {
  const parts = normalizeRelPath(relPath).split("/").filter(Boolean);
  for (let i = 1; i < parts.length; i += 1) {
    const dirPath = parts.slice(0, i).join("/");
    if (!entries.has(dirPath)) {
      entries.set(dirPath, createVirtualEntry({ relPath: dirPath, kind: "dir" }));
    }
  }
}

export async function executeSyncPlan(
  plan,
  leftSource,
  rightSource,
  options = {},
) {
  const { onProgress, signal } = options;
  const activeActions = (plan.actions || []).filter((a) => a.checked);

  const nextLeftEntries = new Map(leftSource?.entries || []);
  const nextRightEntries = new Map(rightSource?.entries || []);
  let leftDirty = Boolean(leftSource?.dirtyVirtual);
  let rightDirty = Boolean(rightSource?.dirtyVirtual);

  const needsLeftFsa =
    leftSource?.writable &&
    leftSource?.rootHandle &&
    activeActions.some((a) => a.targetSide === "left");
  const needsRightFsa =
    rightSource?.writable &&
    rightSource?.rootHandle &&
    activeActions.some((a) => a.targetSide === "right");

  if (needsLeftFsa) {
    await ensureWritePermission(leftSource.rootHandle);
  }
  if (needsRightFsa) {
    await ensureWritePermission(rightSource.rootHandle);
  }

  const failures = [];
  let completed = 0;

  for (const act of activeActions) {
    if (signal?.aborted) {
      throw new DOMException("Sync aborted", "AbortError");
    }

    const isLeftTarget = act.targetSide === "left";
    const targetSource = isLeftTarget ? leftSource : rightSource;
    const targetEntries = isLeftTarget ? nextLeftEntries : nextRightEntries;
    const useFsa = Boolean(targetSource?.writable && targetSource?.rootHandle);

    try {
      if (act.op === "mkdir") {
        if (useFsa) {
          const { dirHandle, name } = await resolveParentDirHandle(
            targetSource.rootHandle,
            act.relPath,
            true,
          );
          const created = await dirHandle.getDirectoryHandle(name, { create: true });
          ensureDirsInMap(targetEntries, `${act.relPath}/__`);
          targetEntries.set(
            act.relPath,
            createVirtualEntry({
              relPath: act.relPath,
              kind: "dir",
              handle: created,
            }),
          );
        } else {
          ensureDirsInMap(targetEntries, `${act.relPath}/__`);
          targetEntries.set(
            act.relPath,
            createVirtualEntry({ relPath: act.relPath, kind: "dir" }),
          );
          if (isLeftTarget) leftDirty = true;
          else rightDirty = true;
        }
      } else if (act.op === "copy" || act.op === "overwrite") {
        const bytes = await act.sourceEntry.getBytes();
        if (!bytes) {
          throw new Error(`Source file bytes unavailable: ${act.relPath}`);
        }
        if (useFsa) {
          const { dirHandle, name } = await resolveParentDirHandle(
            targetSource.rootHandle,
            act.relPath,
            true,
          );
          const fileHandle = await dirHandle.getFileHandle(name, { create: true });
          const writable = await fileHandle.createWritable();
          await writable.write(bytes);
          await writable.close();
          const refreshedFile = await fileHandle.getFile();
          ensureDirsInMap(targetEntries, act.relPath);
          targetEntries.set(
            act.relPath,
            createVirtualEntry({
              relPath: act.relPath,
              kind: "file",
              size: refreshedFile.size,
              lastModified: refreshedFile.lastModified,
              handle: fileHandle,
              file: refreshedFile,
              crc32: act.sourceEntry.crc32,
            }),
          );
        } else {
          ensureDirsInMap(targetEntries, act.relPath);
          targetEntries.set(
            act.relPath,
            cloneEntryToPath(act.sourceEntry, act.relPath),
          );
          if (isLeftTarget) leftDirty = true;
          else rightDirty = true;
        }
      } else if (act.op === "delete") {
        if (useFsa) {
          const { dirHandle, name } = await resolveParentDirHandle(
            targetSource.rootHandle,
            act.relPath,
            false,
          );
          await dirHandle.removeEntry(name, { recursive: true });
        } else {
          if (isLeftTarget) leftDirty = true;
          else rightDirty = true;
        }
        targetEntries.delete(act.relPath);
        const prefix = `${act.relPath}/`;
        for (const key of Array.from(targetEntries.keys())) {
          if (key.startsWith(prefix)) {
            targetEntries.delete(key);
          }
        }
      }
    } catch (err) {
      failures.push({
        action: act,
        message: err?.message || String(err),
      });
    }

    completed += 1;
    if (onProgress) {
      onProgress({
        completed,
        total: activeActions.length,
        currentPath: act.relPath,
      });
    }
  }

  return {
    leftSource: createFolderSource({
      ...leftSource,
      entries: nextLeftEntries,
      dirtyVirtual: leftDirty,
    }),
    rightSource: createFolderSource({
      ...rightSource,
      entries: nextRightEntries,
      dirtyVirtual: rightDirty,
    }),
    completed,
    failures,
  };
}

export async function createFolderInSource(source, parentRelPath, folderName) {
  const cleanName = String(folderName || "").trim().replace(/[/\\]/g, "");
  if (!cleanName) {
    throw new Error("Folder name cannot be empty.");
  }
  const cleanParent = normalizeRelPath(parentRelPath);
  const relPath = cleanParent ? `${cleanParent}/${cleanName}` : cleanName;
  if (source.entries.has(relPath)) {
    throw new Error("An item with this name already exists.");
  }

  const nextEntries = new Map(source.entries);
  let dirHandle = null;
  let dirtyVirtual = Boolean(source.dirtyVirtual);

  if (source.writable && source.rootHandle) {
    await ensureWritePermission(source.rootHandle);
    const { dirHandle: parentHandle, name } = await resolveParentDirHandle(
      source.rootHandle,
      relPath,
      true,
    );
    dirHandle = await parentHandle.getDirectoryHandle(name, { create: true });
  } else {
    dirtyVirtual = true;
  }

  ensureDirsInMap(nextEntries, `${relPath}/__`);
  nextEntries.set(
    relPath,
    createVirtualEntry({
      relPath,
      kind: "dir",
      handle: dirHandle,
    }),
  );

  return createFolderSource({
    ...source,
    entries: nextEntries,
    dirtyVirtual,
  });
}

export async function exportSourceAsZip(source, options = {}) {
  const { onProgress } = options;
  const zip = new JSZip();
  const entries = Array.from(source?.entries?.values() || []);
  let done = 0;

  for (const entry of entries) {
    if (entry.kind === "dir") {
      zip.folder(entry.relPath);
    } else if (entry.kind === "file") {
      const bytes = await entry.getBytes();
      if (bytes) {
        zip.file(entry.relPath, bytes, {
          date: entry.lastModified ? new Date(entry.lastModified) : new Date(),
        });
      }
    }
    done += 1;
    if (onProgress && done % 20 === 0) {
      onProgress({ completed: done, total: entries.length });
    }
  }

  const blob = await zip.generateAsync({ type: "blob" });
  return blob;
}
