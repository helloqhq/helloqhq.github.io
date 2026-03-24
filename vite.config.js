import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readdirSync, statSync } from "node:fs";
import { resolve } from "node:path";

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

export default defineConfig({
  plugins: [react()],
  server: {
    host: "127.0.0.1",
  },
  preview: {
    host: "127.0.0.1",
  },
  build: {
    rollupOptions: {
      input,
    },
  },
});
