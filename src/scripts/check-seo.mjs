import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import {
  buildMeta,
  listAllPaths,
  listAliasPaths,
  resolveRoute,
} from "../src/lib/seo.js";
import { PRIORITY_TOOL_SEO } from "../src/lib/priority-seo.js";
import { TOOL_BY_ID } from "../src/lib/catalog.js";
import { formatMongoData } from "../src/lib/tool-utils.js";

const directory = process.argv[2] || "dist";
const paths = listAllPaths();
const titles = new Set();
function containsFaqSchema(value) {
  if (!value || typeof value !== "object") return false;
  const types = [].concat(value["@type"] || []);
  return types.includes("FAQPage") || Object.values(value).some(containsFaqSchema);
}
const escape = (value) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
for (const path of paths) {
  const route = resolveRoute(path);
  const meta = buildMeta(route);
  const html = readFileSync(
    resolve(directory, `.${path}`, "index.html"),
    "utf8",
  );
  assert.equal((html.match(/<title>/g) || []).length, 1, path);
  assert(
    html.includes(`<title>${escape(meta.title)}</title>`),
    `Title mismatch: ${path}`,
  );
  assert(!titles.has(meta.title), `Duplicate title: ${path}`);
  titles.add(meta.title);
  assert.equal((html.match(/rel="canonical"/g) || []).length, 1, path);
  assert(
    html.includes(`href="${meta.canonicalUrl}"`),
    `Canonical mismatch: ${path}`,
  );
  assert(
    html.includes('content="index, follow"'),
    `Unexpected noindex: ${path}`,
  );
  assert.equal((html.match(/<h1[ >]/g) || []).length, 1, path);
  for (const alternate of meta.alternates)
    assert(
      html.includes(
        `hreflang="${alternate.hreflang}" href="${alternate.href}"`,
      ),
      path,
    );
  assert(html.includes('property="og:image"'), `Missing share image: ${path}`);
  const schemas = [
    ...html.matchAll(
      /<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs,
    ),
  ].map((match) => JSON.parse(match[1]));
  assert.equal(schemas.length, meta.schemaBlocks.length, path);
  assert(!containsFaqSchema(schemas), `Unexpected FAQPage markup: ${path}`);
  assert.deepEqual(schemas, meta.schemaBlocks, `Schema mismatch: ${path}`);
  const ids = schemas.map((schema) => schema["@id"]).filter(Boolean);
  assert.equal(new Set(ids).size, ids.length, `Duplicate entity: ${path}`);
  if (route.type === "tool") {
    const seo = route.tool.seo[route.language];
    assert(!meta.description.includes("在浏览器里在浏览器里"), path);
    for (const id of seo.relatedToolIds)
      assert(TOOL_BY_ID[id], `Unknown related tool: ${id}`);
    for (const example of seo.examples || []) {
      for (const key of ["input", "output", "explanation"])
        if (example[key])
          assert(
            html.includes(escape(example[key])),
            `Missing example ${key}: ${path}`,
          );
    }
  }
  for (const [, href] of html.matchAll(/<a[^>]+href="(\/[^"#]*)"/g)) {
    assert(
      existsSync(resolve(directory, `.${href}`, "index.html")),
      `Broken link on ${path}: ${href}`,
    );
  }
}
for (const path of listAliasPaths()) {
  const route = resolveRoute(path);
  const meta = buildMeta(route, route.language);
  const html = readFileSync(
    resolve(directory, `.${path}`, "index.html"),
    "utf8",
  );
  assert(
    !html.includes("noindex"),
    `Unexpected noindex on redirect alias: ${path}`,
  );
  assert(
    html.includes(`http-equiv="refresh" content="0; url=${meta.canonicalUrl}"`),
    `Alias redirect missing: ${path}`,
  );
  assert(
    html.includes(`rel="canonical" href="${meta.canonicalUrl}"`),
    `Alias canonical mismatch: ${path}`,
  );
}
const publicDirectory = directory === "." ? "public" : directory;
const sitemap = readFileSync(resolve(publicDirectory, "sitemap.xml"), "utf8");
const locations = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(
  (entry) => new URL(entry[1]).pathname,
);
assert.deepEqual(new Set(locations), new Set(paths));
assert.equal(locations.length, paths.length);
const mongo = PRIORITY_TOOL_SEO["mongodb-formatter"].en.examples[0];
assert.equal(formatMongoData(mongo.input, 2), mongo.output);
assert.equal(
  Math.PI.toFixed(6),
  PRIORITY_TOOL_SEO["pi-calculator"].en.examples[0].output,
);
assert(existsSync(resolve(publicDirectory, "utool-social.png")));
console.log(
  `SEO checks passed: ${paths.length} canonical pages, ${listAliasPaths().length} aliases, sitemap, internal links, schemas and numeric examples.`,
);
