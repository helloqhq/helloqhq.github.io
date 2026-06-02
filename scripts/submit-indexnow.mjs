import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DEFAULT_SITE_URL } from "../src/lib/site.js";

const INDEXNOW_KEY =
  process.env.INDEXNOW_KEY || "9ab3844e7aa243b78de7820e7c9762bb";
const INDEXNOW_ENDPOINT =
  process.env.INDEXNOW_ENDPOINT || "https://api.indexnow.org/indexnow";
const MAX_URLS_PER_REQUEST = 10000;
const MANIFEST_VERSION = 1;

function getArgValue(name) {
  const prefix = `${name}=`;
  const inline = process.argv.find((arg) => arg.startsWith(prefix));
  if (inline) {
    return inline.slice(prefix.length);
  }

  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : "";
}

function normalizeSiteUrl(value) {
  const siteUrl = new URL(value || DEFAULT_SITE_URL);
  siteUrl.pathname = "/";
  siteUrl.search = "";
  siteUrl.hash = "";
  return siteUrl.toString().replace(/\/+$/, "");
}

function decodeXmlEntities(value) {
  return value
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'");
}

function extractSitemapUrls(xml) {
  const urls = [];
  const locPattern = /<loc>\s*([^<]+?)\s*<\/loc>/g;
  let match = locPattern.exec(xml);

  while (match) {
    urls.push(decodeXmlEntities(match[1].trim()));
    match = locPattern.exec(xml);
  }

  return Array.from(new Set(urls));
}

function chunkItems(items, size) {
  const chunks = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
}

function resolveOutputDir() {
  return resolve(process.cwd(), getArgValue("--dist") || "dist");
}

function resolveManifestPath() {
  return resolve(
    process.cwd(),
    getArgValue("--manifest") || ".indexnow-manifest.json",
  );
}

function resolveSitemapPath() {
  const explicitPath = getArgValue("--sitemap");
  if (explicitPath) {
    return resolve(process.cwd(), explicitPath);
  }

  const distSitemap = resolve(process.cwd(), "dist/sitemap.xml");
  return existsSync(distSitemap)
    ? distSitemap
    : resolve(process.cwd(), "public/sitemap.xml");
}

function createSha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

function readManifest(manifestPath) {
  if (!existsSync(manifestPath)) {
    return null;
  }

  return JSON.parse(readFileSync(manifestPath, "utf8"));
}

function writeManifest(manifestPath, manifest) {
  mkdirSync(dirname(manifestPath), { recursive: true });
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, {
    encoding: "utf8",
    mode: 0o644,
  });
}

function resolvePageOutputPath(url, outputDir) {
  const pathname = new URL(url).pathname;
  const segments = pathname
    .split("/")
    .filter(Boolean)
    .map((segment) => decodeURIComponent(segment));

  if (!segments.length) {
    return resolve(outputDir, "index.html");
  }

  const lastSegment = segments.at(-1) || "";
  if (lastSegment.includes(".")) {
    return resolve(outputDir, ...segments);
  }

  return resolve(outputDir, ...segments, "index.html");
}

function buildCurrentPages(urlList, outputDir) {
  return Object.fromEntries(
    urlList.map((url) => {
      const filePath = resolvePageOutputPath(url, outputDir);
      if (!existsSync(filePath)) {
        throw new Error(`No built page found for ${url}: ${filePath}`);
      }

      return [
        url,
        {
          hash: createSha256(readFileSync(filePath)),
          filePath,
        },
      ];
    }),
  );
}

function createManifest({ siteUrl, sitemapPath, outputDir, pages }) {
  return {
    version: MANIFEST_VERSION,
    generatedAt: new Date().toISOString(),
    siteUrl,
    sitemapPath,
    outputDir,
    pages: Object.fromEntries(
      Object.entries(pages).map(([url, page]) => [
        url,
        {
          hash: page.hash,
        },
      ]),
    ),
  };
}

function diffPages({ currentPages, previousManifest }) {
  const previousPages = previousManifest?.pages || {};
  const changedUrls = Object.entries(currentPages)
    .filter(([url, page]) => previousPages[url]?.hash !== page.hash)
    .map(([url]) => url);
  const removedUrls = Object.keys(previousPages).filter(
    (url) => !currentPages[url],
  );

  return {
    changedUrls,
    removedUrls,
    unchangedUrls: Object.keys(currentPages).length - changedUrls.length,
    submitUrls: [...changedUrls, ...removedUrls],
  };
}

async function submitPayload(payload) {
  const response = await fetch(INDEXNOW_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json; charset=utf-8",
    },
    body: JSON.stringify(payload),
  });

  const body = await response.text();
  if (!response.ok) {
    throw new Error(
      `IndexNow request failed with ${response.status} ${response.statusText}${body ? `: ${body}` : ""}`,
    );
  }

  return {
    status: response.status,
    statusText: response.statusText,
    body,
  };
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const siteUrl = normalizeSiteUrl(process.env.SITE_URL || DEFAULT_SITE_URL);
  const sitemapPath = resolveSitemapPath();
  const outputDir = resolveOutputDir();
  const manifestPath = resolveManifestPath();
  const sitemap = readFileSync(sitemapPath, "utf8");
  const urlList = extractSitemapUrls(sitemap);

  if (!urlList.length) {
    throw new Error(`No URLs found in ${sitemapPath}`);
  }

  if (!existsSync(outputDir)) {
    throw new Error(`Build output directory does not exist: ${outputDir}`);
  }

  const currentPages = buildCurrentPages(urlList, outputDir);
  const previousManifest = readManifest(manifestPath);
  const diff = diffPages({ currentPages, previousManifest });
  const host = new URL(siteUrl).host;
  const keyLocation = new URL(`/${INDEXNOW_KEY}.txt`, `${siteUrl}/`).toString();
  const payloads = chunkItems(diff.submitUrls, MAX_URLS_PER_REQUEST).map((urls) => ({
    host,
    key: INDEXNOW_KEY,
    keyLocation,
    urlList: urls,
  }));

  if (dryRun) {
    console.log(
      JSON.stringify(
        {
          endpoint: INDEXNOW_ENDPOINT,
          manifestPath,
          sitemapPath,
          outputDir,
          totalUrls: urlList.length,
          changedUrls: diff.changedUrls.length,
          removedUrls: diff.removedUrls.length,
          unchangedUrls: diff.unchangedUrls,
          submitUrls: diff.submitUrls.length,
          requests: payloads.length,
          samplePayload: payloads[0],
        },
        null,
        2,
      ),
    );
    return;
  }

  if (!diff.submitUrls.length) {
    console.log("No changed URLs to submit to IndexNow.");
    return;
  }

  for (const [index, payload] of payloads.entries()) {
    const result = await submitPayload(payload);
    console.log(
      `IndexNow submitted batch ${index + 1}/${payloads.length}: ${payload.urlList.length} URLs, ${result.status} ${result.statusText}`,
    );
  }

  writeManifest(
    manifestPath,
    createManifest({
      siteUrl,
      sitemapPath,
      outputDir,
      pages: currentPages,
    }),
  );
  console.log(`IndexNow manifest updated: ${manifestPath}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
