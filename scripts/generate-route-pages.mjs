import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { buildMeta, listAllPaths, resolveRoute } from "../src/lib/seo.js";
import { DEFAULT_SITE_URL } from "../src/lib/site.js";

const cwd = process.cwd();
const siteUrl = process.env.SITE_URL || DEFAULT_SITE_URL;
const renderPaths = listAllPaths({ includeAliases: true });
const sitemapPaths = listAllPaths();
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

function createTemplate({
  title,
  description,
  canonicalPath,
  bodyTitle,
  ogType,
  robots,
  jsonLd,
  language,
}) {
  const canonical = new URL(canonicalPath, siteUrl).toString();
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
    <meta property="og:url" content="${canonical}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${canonical}" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <script type="application/ld+json">${JSON.stringify(jsonLd || {})}</script>
  </head>
  <body>
    <div id="root"></div>
    <noscript>
      <main style="max-width: 720px; margin: 48px auto; font-family: Arial, sans-serif; line-height: 1.7; color: #0f172a;">
        <h1>${escapeHtml(bodyTitle)}</h1>
        <p>${escapeHtml(description)}</p>
      </main>
    </noscript>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

for (const path of renderPaths) {
  const route = resolveRoute(path);
  const meta = buildMeta(route, route.language);
  const html = createTemplate({
    title: meta.title,
    description: meta.description,
    canonicalPath: meta.canonicalPath || path,
    bodyTitle: meta.heading || meta.title,
    ogType: route.type === "tool" ? "article" : "website",
    robots: meta.robots,
    jsonLd: meta.jsonLd,
    language: route.language,
  });

  const target = path === "/" ? resolve(cwd, "index.html") : resolve(cwd, `.${path}`, "index.html");
  ensureDir(dirname(target));
  writeFileSync(target, html, "utf8");
}

const publicDir = resolve(cwd, "public");
ensureDir(publicDir);

writeFileSync(
  resolve(publicDir, "robots.txt"),
  `User-agent: *\nAllow: /\n\nSitemap: ${new URL("/sitemap.xml", siteUrl).toString()}\n`,
  "utf8",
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

writeFileSync(resolve(publicDir, "sitemap.xml"), sitemap, "utf8");

writeFileSync(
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
  "utf8",
);
