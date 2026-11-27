import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readdirSync, statSync } from "node:fs";
import { basename, extname, resolve } from "node:path";

function collectHtmlFiles(dir, files = []) {
  for (const entry of readdirSync(dir)) {
    if (["node_modules", ".git", "dist", "public", "src", "scripts"].includes(entry)) {
      continue;
    }
    const full = resolve(dir, entry);
    const stats = statSync(full);
    if (stats.isDirectory()) {
      collectHtmlFiles(full, files);
    } else if (entry === "index.html") {
      files.push(full);
    }
  }
  return files;
}

const htmlFiles = collectHtmlFiles(process.cwd());

const input = Object.fromEntries(
  htmlFiles.map((file) => {
    const relative = file.replace(`${process.cwd()}/`, "");
    const name = relative === "index.html" ? "home" : relative.replaceAll("/index.html", "").replaceAll("/", "-");
    return [name, file];
  }),
);

function sanitizeBuildName(name, fallback = "asset") {
  const normalized = String(name ?? "")
    .replace(/^_+/, "")
    .replace(/[^a-zA-Z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  return normalized || fallback;
}

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { buffer: "buffer/" } },
  // php-parser uses this constant to classify PHP integer literals in browsers.
  define: { "process.arch": JSON.stringify("x64") },
  cacheDir: "node_modules/.vite_qhq",
  optimizeDeps: { exclude: ["prettier-plugin-java"] },
  worker: { format: "es" },
  server: {
    host: "127.0.0.1",
  },
  preview: {
    host: "127.0.0.1",
  },
  build: {
    rollupOptions: {
      input,
      output: {
        entryFileNames: (chunkInfo) =>
          `assets/entry-${sanitizeBuildName(chunkInfo.name, "entry")}-[hash].js`,
        chunkFileNames: (chunkInfo) =>
          `assets/chunk-${sanitizeBuildName(chunkInfo.name, "chunk")}-[hash].js`,
        assetFileNames: (assetInfo) => {
          const assetName = assetInfo.name ?? "asset";
          const extension = extname(assetName);
          const baseName = sanitizeBuildName(basename(assetName, extension), "asset");
          return `assets/${baseName}-[hash]${extension}`;
        },
      },
    },
  },
});
