import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import {
  buildMeta,
  buildPathForRoute,
  listAliasPaths,
  listAllPaths,
  resolveRoute,
} from "../src/lib/seo.js";
import { DEFAULT_SITE_URL } from "../src/lib/site.js";

const cwd = process.cwd();
const siteUrl = process.env.SITE_URL || DEFAULT_SITE_URL;
const googleSiteVerification =
  process.env.GOOGLE_SITE_VERIFICATION ||
  process.env.VITE_GOOGLE_SITE_VERIFICATION ||
  "";
const renderPaths = listAllPaths();
const sitemapPaths = listAllPaths();
const aliasPaths = listAliasPaths();
const GOOGLE_TAG_ID = "G-Q6WD33L36W";

function createGoogleTag() {
  return `    <!-- Google tag (gtag.js) -->
    <script async src="https://www.googletagmanager.com/gtag/js?id=${GOOGLE_TAG_ID}"></script>
    <script>
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());

      gtag('config', '${GOOGLE_TAG_ID}');
    </script>`;
}

function ensureDir(target) {
  mkdirSync(target, { recursive: true });
}

function writeTextFile(target, content) {
  try {
    if (readFileSync(target, "utf8") === content) {
      return;
    }
  } catch {
    // Fall through to replace the file when it does not exist or is unreadable.
  }

  const tempTarget = `${target}.tmp-${process.pid}-${Date.now()}`;
  writeFileSync(tempTarget, content, { encoding: "utf8", mode: 0o644 });
  renameSync(tempTarget, target);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function escapeScript(value) {
  return String(value).replaceAll("</script", "<\\/script");
}

function createAlternates(alternates = []) {
  return alternates
    .map(
      ({ hreflang, href }) =>
        `    <link rel="alternate" hreflang="${escapeHtml(hreflang)}" href="${escapeHtml(href)}" data-seo-managed="alternate" />`,
    )
    .join("\n");
}

function createSchemaBlocks(schemaBlocks = []) {
  return schemaBlocks
    .map(
      (block) =>
        `    <script type="application/ld+json" data-seo-managed="json-ld">${escapeScript(JSON.stringify(block))}</script>`,
    )
    .join("\n");
}

function createVerificationMeta(content) {
  return content
    ? `    <meta name="google-site-verification" content="${escapeHtml(content)}" />`
    : "";
}

function createTemplate({
  title,
  description,
  canonicalUrl,
  bodyTitle,
  ogType,
  robots,
  schemaBlocks,
  language,
  alternates,
  googleVerification,
}) {
  return `<!doctype html>
<html lang="${language === "en" ? "en" : "zh-CN"}">
  <head>
${createGoogleTag()}
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <meta name="robots" content="${escapeHtml(robots || "index, follow")}" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:type" content="${escapeHtml(ogType || "website")}" />
    <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
    <meta property="og:site_name" content="${escapeHtml(language === "en" ? "UTool" : "U途工具")}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
${createVerificationMeta(googleVerification)}
${createAlternates(alternates)}
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
${createSchemaBlocks(schemaBlocks)}
  </head>
  <body>
    <div id="root"></div>
    <noscript>
      <main style="max-width: 720px; margin: 48px auto; padding: 0 16px; font-family: Arial, sans-serif; line-height: 1.7; color: #0f172a;">
        <h1>${escapeHtml(bodyTitle)}</h1>
        <p>${escapeHtml(description)}</p>
      </main>
    </noscript>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
`;
}

function createRedirectTemplate({
  title,
  description,
  canonicalUrl,
  redirectUrl,
  language,
  googleVerification,
}) {
  return `<!doctype html>
<html lang="${language === "en" ? "en" : "zh-CN"}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <meta name="robots" content="noindex, follow" />
    <meta http-equiv="refresh" content="0; url=${escapeHtml(redirectUrl)}" />
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
${createVerificationMeta(googleVerification)}
    <script>window.location.replace(${JSON.stringify(redirectUrl)});</script>
  </head>
  <body>
    <main style="max-width: 720px; margin: 48px auto; padding: 0 16px; font-family: Arial, sans-serif; line-height: 1.7; color: #0f172a;">
      <h1>${escapeHtml(language === "en" ? "Redirecting…" : "正在跳转…")}</h1>
      <p>${escapeHtml(description)}</p>
      <p><a href="${escapeHtml(redirectUrl)}">${escapeHtml(language === "en" ? "Continue to the canonical page" : "前往规范化页面")}</a></p>
    </main>
  </body>
</html>
`;
}

for (const path of renderPaths) {
  const route = resolveRoute(path);
  const meta = buildMeta(route, route.language);
  const canonicalUrl = new URL(meta.canonicalPath || path, siteUrl).toString();
  const alternates = (meta.alternates || []).map((entry) => ({
    ...entry,
    href: new URL(buildPathForRoute(route, entry.hreflang === "en" ? "en" : "zh"), siteUrl).toString(),
  }));
  const html = createTemplate({
    title: meta.title,
    description: meta.description,
    canonicalUrl,
    bodyTitle: meta.heading || meta.title,
    ogType: meta.ogType,
    robots: meta.robots,
    schemaBlocks: meta.schemaBlocks,
    language: route.language,
    alternates,
    googleVerification: meta.googleSiteVerification || googleSiteVerification,
  });

  const target = path === "/" ? resolve(cwd, "index.html") : resolve(cwd, `.${path}`, "index.html");
  ensureDir(dirname(target));
  writeTextFile(target, html);
}

for (const path of aliasPaths) {
  const route = resolveRoute(path);
  const meta = buildMeta(route, route.language);
  const canonicalUrl = new URL(meta.canonicalPath, siteUrl).toString();
  const redirectUrl = canonicalUrl;
  const html = createRedirectTemplate({
    title: meta.title,
    description: meta.description,
    canonicalUrl,
    redirectUrl,
    language: route.language,
    googleVerification: meta.googleSiteVerification || googleSiteVerification,
  });

  const target = path === "/" ? resolve(cwd, "index.html") : resolve(cwd, `.${path}`, "index.html");
  ensureDir(dirname(target));
  writeTextFile(target, html);
}

const publicDir = resolve(cwd, "public");
ensureDir(publicDir);

writeTextFile(
  resolve(publicDir, "robots.txt"),
  `User-agent: *\nAllow: /\n\nSitemap: ${new URL("/sitemap.xml", siteUrl).toString()}\n`,
);

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapPaths
  .map((path) => {
    const absolute = new URL(path, siteUrl).toString();
    return `  <url><loc>${absolute}</loc></url>`;
  })
  .join("\n")}
</urlset>
`;

writeTextFile(resolve(publicDir, "sitemap.xml"), sitemap);

writeTextFile(
  resolve(publicDir, "favicon.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="100" y2="100">
      <stop offset="0%" stop-color="#3b82f6" />
      <stop offset="100%" stop-color="#1d4ed8" />
    </linearGradient>
  </defs>
  <rect x="14" y="22" width="72" height="54" rx="14" fill="url(#g)" />
  <path d="M33 22v-4c0-3.314 2.686-6 6-6h22c3.314 0 6 2.686 6 6v4" stroke="#eff6ff" stroke-width="6" stroke-linecap="round" />
  <path d="M14 42h72" stroke="#dbeafe" stroke-width="5" stroke-linecap="round" />
  <path d="M40 54l-7 7m7 0l-7-7" stroke="#eff6ff" stroke-width="5" stroke-linecap="round" />
  <path d="M60 54l7 7m-7 0l7-7" stroke="#eff6ff" stroke-width="5" stroke-linecap="round" />
</svg>`,
);
