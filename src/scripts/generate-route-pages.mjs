import { FEATURED_TOOL_IDS, HOME_IDENTITY } from "../src/lib/priority-seo.js";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import {
  buildPathForPage,
  buildMeta,
  buildPathForRoute,
  buildPathForTool,
  listAliasPaths,
  listAllPaths,
  resolveRoute,
} from "../src/lib/seo.js";
import { ALL_TOOLS, CATEGORIES, TOOL_BY_ID, getToolSeo } from "../src/lib/catalog.js";
import { FRIEND_LINKS, getFriendsContent } from "../src/lib/friends.js";
import { withExternalUtmSource } from "../src/lib/external-links.js";
import {
  CONTACT_CONTENT,
  DISCLAIMER_CONTENT,
  PRIVACY_CONTENT,
} from "../src/lib/legal.js";
import {
  DEFAULT_SITE_URL,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_NAME_EN,
  SOCIAL_IMAGE_PATH,
} from "../src/lib/site.js";

const cwd = process.cwd();
const siteUrl = process.env.SITE_URL || DEFAULT_SITE_URL;
const googleSiteVerification =
  process.env.GOOGLE_SITE_VERIFICATION ||
  process.env.VITE_GOOGLE_SITE_VERIFICATION ||
  "";
const renderPaths = listAllPaths();
const sitemapPaths = listAllPaths();
const aliasPaths = listAliasPaths();
const normalizedSiteUrl = siteUrl.replace(/\/+$/, "");

function ensureDir(target) {
  mkdirSync(target, { recursive: true });
}

function writeTextFile(target, content) {
  content = content.replace(/^[\t ]+$/gm, "");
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

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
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

function createAbsoluteUrl(path) {
  if (path === "/") {
    return normalizedSiteUrl;
  }
  return new URL(path, `${normalizedSiteUrl}/`).toString();
}

function renderTextBlocks(items = []) {
  return items
    .map((item) => `          <p>${escapeHtml(item)}</p>`)
    .join("\n");
}

function renderList(items = [], tag = "ul") {
  if (!items.length) {
    return "";
  }
  return `          <${tag}>\n${items
    .map((item) => `            <li>${escapeHtml(item)}</li>`)
    .join("\n")}\n          </${tag}>`;
}

function renderLinkList(items = []) {
  if (!items.length) {
    return "";
  }
  return `          <ul class="seo-static-links">\n${items
    .map(
      ({ href, label }) =>
        `            <li><a href="${escapeHtml(withExternalUtmSource(href))}">${escapeHtml(label)}</a></li>`,
    )
    .join("\n")}\n          </ul>`;
}

function renderLegalSections(sections = []) {
  return sections
    .map(
      (section) => `        <section class="seo-static-card">
          <h2>${escapeHtml(section.title)}</h2>
${renderTextBlocks(section.paragraphs || [])}
${renderList(section.bullets || [])}
        </section>`,
    )
    .join("\n");
}

function renderFooterLinks(language) {
  const footerLinks = [
    {
      href: buildPathForPage("privacy", language),
      label: language === "en" ? "Privacy Policy" : "隐私协议",
    },
    {
      href: buildPathForPage("disclaimer", language),
      label: language === "en" ? "Disclaimer" : "免责声明",
    },
    {
      href: buildPathForPage("contact", language),
      label: language === "en" ? "Contact Us" : "联系我们",
    },
    {
      href: buildPathForPage("friends", language),
      label: language === "en" ? "Friend Links" : "友情链接",
    },
  ];

  return `      <footer class="seo-static-footer">
        <nav aria-label="${escapeHtml(language === "en" ? "Footer links" : "底部链接")}">
          ${footerLinks
            .map(
              ({ href, label }) =>
                `<a href="${escapeHtml(href)}">${escapeHtml(label)}</a>`,
            )
            .join("\n          <span class=\"seo-static-separator\">|</span>\n          ")}
        </nav>
      </footer>`;
}

function createHomeStaticContent(language) {
  const siteName = language === "en" ? SITE_NAME_EN : SITE_NAME;
  const browseLabel = language === "en" ? "Browse tool pages" : "浏览工具页面";
  const intro =
    language === "en"
      ? `UTool currently offers ${ALL_TOOLS.length}+ browser-based utilities for JSON, text, image, media, network, math, and color workflows. Pick a category below and open the tool that matches your current task.`
      : `U途工具目前提供 ${ALL_TOOLS.length}+ 款浏览器内可用工具，覆盖 JSON、文本、图片、音视频、网络、数学和颜色处理场景。可以从下方分类进入，选择当前任务需要的工具。`;

  return `    <div id="seo-static" data-static-content="true">
      <main class="seo-static-shell">
        <section class="seo-static-hero">
          <p class="seo-static-kicker">${escapeHtml(language === "en" ? "Browser-based developer toolbox" : "开发者浏览器工具箱")}</p>
          <h1>${escapeHtml(siteName)}</h1>
          <p>${escapeHtml(SITE_DESCRIPTION[language])}</p>
          <p>${escapeHtml(intro)}</p>
          <p>${escapeHtml(HOME_IDENTITY[language])}</p>
        </section>
        <section class="seo-static-card">
          <h2>${escapeHtml(language === "en" ? "Featured tools" : "重点工具")}</h2>
${renderLinkList(FEATURED_TOOL_IDS.map((id) => ({href: buildPathForTool(id, language), label: TOOL_BY_ID[id].name[language]})))}
        </section>
        <section class="seo-static-card">
          <h2>${escapeHtml(browseLabel)}</h2>
          <p>${escapeHtml(language === "en" ? "Start from a category and jump into the specific tool page you need." : "可以从分类进入，再跳转到具体工具页。")}</p>
        </section>
${CATEGORIES.map(
  (category) => `        <section class="seo-static-card">
          <h2>${escapeHtml(category.name[language])}</h2>
${renderLinkList(
  category.tools.map((tool) => ({
    href: buildPathForTool(tool.id, language),
    label: tool.name[language],
  })),
)}
        </section>`,
).join("\n")}
${renderFooterLinks(language)}
      </main>
    </div>`;
}

function createToolStaticContent(route, language, description) {
  const tool = route.tool;
  const seo = getToolSeo(tool, language);
  const category = CATEGORIES.find((entry) => entry.id === tool.categoryId);
  const relatedTools = (seo?.relatedToolIds || [])
    .map((toolId) => TOOL_BY_ID[toolId])
    .filter(Boolean);
  const categoryTools = category?.tools || [];
  const currentIndex = categoryTools.findIndex((candidate) => candidate.id === tool.id);
  const rotatedSiblings =
    currentIndex >= 0 && categoryTools.length > 1
      ? [
          ...categoryTools.slice(currentIndex + 1),
          ...categoryTools.slice(0, currentIndex),
        ]
      : categoryTools.filter((candidate) => candidate.id !== tool.id);
  const siblingTools = rotatedSiblings
    .slice(0, 10)
    .map((candidate) => ({
      href: buildPathForTool(candidate.id, language),
      label: candidate.name[language],
    }));
  const siteName = language === "en" ? SITE_NAME_EN : SITE_NAME;

  return `    <div id="seo-static" data-static-content="true">
      <main class="seo-static-shell">
        <nav class="seo-static-breadcrumbs" aria-label="${escapeHtml(language === "en" ? "Breadcrumb" : "面包屑")}">
          <a href="${escapeHtml(buildPathForPage("home", language))}">${escapeHtml(siteName)}</a>
          <span>/</span>
          <span>${escapeHtml(tool.name[language])}</span>
        </nav>
        <article class="seo-static-article">
          <header class="seo-static-hero seo-static-hero--tool">
            <p class="seo-static-kicker">${escapeHtml(category?.name[language] || "")}</p>
            <h1>${escapeHtml(tool.name[language])}</h1>
            <p>${escapeHtml(description)}</p>
            ${seo.reviewedAt ? `<p>${language === "en" ? "Content reviewed: " : "内容核对："}<time datetime="${seo.reviewedAt}">${seo.reviewedAt}</time></p>` : ""}
          </header>
          <section class="seo-static-card">
            <h2>${escapeHtml(language === "en" ? "About this tool" : "工具介绍")}</h2>
${renderTextBlocks(seo?.intro || [])}
          </section>
          <section class="seo-static-card">
            <h2>${escapeHtml(language === "en" ? "Best use cases" : "适用场景")}</h2>
${renderList(seo?.useCases || [])}
          </section>
          <section class="seo-static-card">
            <h2>${escapeHtml(language === "en" ? "How to use it" : "使用步骤")}</h2>
${renderList(seo?.steps || [], "ol")}
          </section>
          ${(seo.examples || []).map((example) => `<section class="seo-static-card"><h2>${escapeHtml(example.title)}</h2>${example.input !== undefined ? `<h3>${language === "en" ? "Input" : "输入"}</h3><pre><code>${escapeHtml(example.input)}</code></pre>` : ""}${example.output !== undefined ? `<h3>${language === "en" ? "Output" : "输出"}</h3><pre><code>${escapeHtml(example.output)}</code></pre>` : ""}<p>${escapeHtml(example.explanation)}</p></section>`).join("\n")}
          ${seo.limits?.length ? `<section class="seo-static-card"><h2>${language === "en" ? "Scope and limits" : "能力范围与限制"}</h2>${renderList(seo.limits)}</section>` : ""}
          ${seo.processingNote ? `<section class="seo-static-card"><h2>${language === "en" ? "Data processing" : "数据处理说明"}</h2><p>${escapeHtml(seo.processingNote)}</p></section>` : ""}
          ${seo.faq?.length ? `<section class="seo-static-card"><h2>${language === "en" ? "FAQ" : "常见问题"}</h2>${seo.faq.map((entry) => `<article class="seo-static-faq"><h3>${escapeHtml(entry.q)}</h3><p>${escapeHtml(entry.a)}</p></article>`).join("\n")}</section>` : ""}
          ${seo.references?.length ? `<section class="seo-static-card"><h2>${language === "en" ? "Technical references" : "技术参考"}</h2>${renderLinkList(seo.references.map(({href,label}) => ({href,label})))}</section>` : ""}
          ${
            relatedTools.length
              ? `          <section class="seo-static-card">
            <h2>${escapeHtml(language === "en" ? "Related tools" : "相关工具")}</h2>
${renderLinkList(
  relatedTools.map((relatedTool) => ({
    href: buildPathForTool(relatedTool.id, language),
    label: relatedTool.name[language],
  })),
)}
          </section>`
              : ""
          }
          ${
            siblingTools.length
              ? `          <section class="seo-static-card">
            <h2>${escapeHtml(language === "en" ? "More in this category" : "同类工具")}</h2>
${renderLinkList(siblingTools)}
          </section>`
              : ""
          }
        </article>
${renderFooterLinks(language)}
      </main>
    </div>`;
}

function createContactStaticContent(language) {
  const content = CONTACT_CONTENT[language];
  return `    <div id="seo-static" data-static-content="true">
      <main class="seo-static-shell">
        <section class="seo-static-hero">
          <h1>${escapeHtml(content.title)}</h1>
          <p>${escapeHtml(content.description)}</p>
        </section>
        <section class="seo-static-card">
          <h2>${escapeHtml(language === "en" ? "Channels" : "联系渠道")}</h2>
          <div class="seo-static-contact-list">
${content.channels
  .map(
    (channel) => `            <article class="seo-static-contact">
              <h3>${escapeHtml(channel.title)}</h3>
              <p>${escapeHtml(channel.text)}</p>
              <p><a href="${escapeHtml(withExternalUtmSource(channel.href))}">${escapeHtml(channel.label)}</a></p>
            </article>`,
  )
  .join("\n")}
          </div>
        </section>
        <section class="seo-static-card">
          <h2>${escapeHtml(language === "en" ? "FAQ" : "常见问题")}</h2>
${content.faq
  .map(
    ([question, answer]) => `          <article class="seo-static-faq">
            <h3>${escapeHtml(question)}</h3>
            <p>${escapeHtml(answer)}</p>
          </article>`,
  )
  .join("\n")}
        </section>
${renderFooterLinks(language)}
      </main>
    </div>`;
}

function createFriendsStaticContent(route, language) {
  const content = getFriendsContent(language);
  return `    <div id="seo-static" data-static-content="true">
      <main class="seo-static-shell">
        <section class="seo-static-hero">
          <h1>${escapeHtml(route.page.title[language])}</h1>
          <p>${escapeHtml(content.intro)}</p>
        </section>
        <section class="seo-static-card">
          <h2>${escapeHtml(content.directoryTitle)}</h2>
${FRIEND_LINKS.map((friend) => `          <article class="seo-static-contact">
            <h3><a href="${escapeHtml(withExternalUtmSource(friend.url))}" target="_blank" rel="${friend.preserveReferrer ? "noopener" : "noopener noreferrer"}"${friend.preserveReferrer ? ' referrerpolicy="no-referrer-when-downgrade"' : ""}>${escapeHtml(friend.name[language])}</a></h3>
            <p>${escapeHtml(friend.domain)}</p>
            <p>${escapeHtml(friend.description[language])}</p>
          </article>`).join("\n")}
        </section>
        <section class="seo-static-card">
          <h2>${escapeHtml(content.applicationTitle)}</h2>
          <p>${escapeHtml(content.applicationIntro)}</p>
          <ul>${content.criteria.map((criterion) => `<li>${escapeHtml(criterion)}</li>`).join("")}</ul>
        </section>
        <section class="seo-static-card">
          <h2>${escapeHtml(content.detailsTitle)}</h2>
          <dl>
            <dt>${escapeHtml(content.labels.name)}</dt><dd>${escapeHtml(content.siteName)}</dd>
            <dt>${escapeHtml(content.labels.url)}</dt><dd><a href="${escapeHtml(content.siteUrl)}">${escapeHtml(content.siteUrl)}</a></dd>
            <dt>${escapeHtml(content.labels.description)}</dt><dd>${escapeHtml(content.siteDescription)}</dd>
          </dl>
          <p>${escapeHtml(content.contactText)} <a href="${escapeHtml(content.email.href)}">${escapeHtml(content.email.label)}</a></p>
          <p><a href="${escapeHtml(content.email.href)}">${escapeHtml(content.contactLabel)}</a></p>
        </section>
${renderFooterLinks(language)}
      </main>
    </div>`;
}

function createPageStaticContent(route, language) {
  if (route.page.id === "friends") {
    return createFriendsStaticContent(route, language);
  }
  if (route.page.id === "privacy") {
    return `    <div id="seo-static" data-static-content="true">
      <main class="seo-static-shell">
        <section class="seo-static-hero">
          <h1>${escapeHtml(route.page.title[language])}</h1>
          <p>${escapeHtml(route.page.description[language])}</p>
        </section>
${renderLegalSections(PRIVACY_CONTENT[language])}
${renderFooterLinks(language)}
      </main>
    </div>`;
  }

  if (route.page.id === "disclaimer") {
    return `    <div id="seo-static" data-static-content="true">
      <main class="seo-static-shell">
        <section class="seo-static-hero">
          <h1>${escapeHtml(route.page.title[language])}</h1>
          <p>${escapeHtml(route.page.description[language])}</p>
        </section>
${renderLegalSections(DISCLAIMER_CONTENT[language])}
${renderFooterLinks(language)}
      </main>
    </div>`;
  }

  if (route.page.id === "contact") {
    return createContactStaticContent(language);
  }

  return `    <div id="seo-static" data-static-content="true">
      <main class="seo-static-shell">
        <section class="seo-static-hero">
          <h1>${escapeHtml(route.page.title[language])}</h1>
          <p>${escapeHtml(route.page.description[language])}</p>
        </section>
${renderFooterLinks(language)}
      </main>
    </div>`;
}

function createMissingStaticContent(language) {
  return `    <div id="seo-static" data-static-content="true">
      <main class="seo-static-shell">
        <section class="seo-static-hero">
          <h1>404</h1>
          <p>${escapeHtml(language === "en" ? "The requested page could not be found." : "当前访问的页面不存在。")}</p>
          <p><a href="${escapeHtml(buildPathForPage("home", language))}">${escapeHtml(language === "en" ? "Back to home" : "返回首页")}</a></p>
        </section>
      </main>
    </div>`;
}

function createStaticContent(route, language, description) {
  if (route.type === "home") {
    return createHomeStaticContent(language);
  }
  if (route.type === "tool") {
    return createToolStaticContent(route, language, description);
  }
  if (route.type === "page") {
    return createPageStaticContent(route, language);
  }
  return createMissingStaticContent(language);
}

function createStaticStyleBlock() {
  return `    <style>
      #seo-static {
        background: #ffffff;
        color: #0f172a;
      }

      .seo-static-shell {
        max-width: 1080px;
        margin: 0 auto;
        padding: 32px 16px 56px;
        font-family: Arial, sans-serif;
        line-height: 1.7;
      }

      .seo-static-hero {
        padding: 12px 0 24px;
      }

      .seo-static-hero--tool {
        padding-top: 0;
      }

      .seo-static-kicker {
        margin: 0 0 8px;
        color: #1d4ed8;
        font-size: 13px;
        font-weight: 700;
        letter-spacing: 0.04em;
        text-transform: uppercase;
      }

      .seo-static-hero h1,
      .seo-static-card h2,
      .seo-static-faq h3,
      .seo-static-contact h3 {
        margin: 0 0 12px;
      }

      .seo-static-hero h1 {
        font-size: 36px;
        line-height: 1.15;
      }

      .seo-static-breadcrumbs {
        display: flex;
        gap: 8px;
        align-items: center;
        margin-bottom: 24px;
        font-size: 14px;
      }

      .seo-static-card,
      .seo-static-footer {
        margin-top: 20px;
        padding: 24px;
        border: 1px solid #dbe3f0;
        border-radius: 18px;
        background: #f8fbff;
      }

      .seo-static-links {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 10px 18px;
        padding-left: 18px;
      }

      .seo-static-faq + .seo-static-faq,
      .seo-static-contact + .seo-static-contact {
        margin-top: 20px;
        padding-top: 20px;
        border-top: 1px solid #dbe3f0;
      }

      .seo-static-contact-list {
        display: grid;
        gap: 16px;
      }

      .seo-static-footer nav {
        display: flex;
        gap: 12px;
        flex-wrap: wrap;
      }

      .seo-static-separator {
        color: #64748b;
      }

      #seo-static a {
        color: #1d4ed8;
        text-decoration: none;
      }

      #seo-static a:hover {
        text-decoration: underline;
      }

      @media (max-width: 720px) {
        .seo-static-shell {
          padding: 24px 14px 40px;
        }

        .seo-static-hero h1 {
          font-size: 28px;
        }

        .seo-static-card,
        .seo-static-footer {
          padding: 18px;
        }
      }
    </style>`;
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
  staticContent,
}) {
  return `<!doctype html>
<html lang="${language === "en" ? "en" : "zh-CN"}">
  <head>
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
    <meta property="og:image" content="${escapeHtml(createAbsoluteUrl(SOCIAL_IMAGE_PATH))}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="UTool – Free online developer tools" />
    <meta name="twitter:image" content="${escapeHtml(createAbsoluteUrl(SOCIAL_IMAGE_PATH))}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
${createVerificationMeta(googleVerification)}
${createAlternates(alternates)}
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
${createSchemaBlocks(schemaBlocks)}
${createStaticStyleBlock()}
  </head>
  <body>
    <div id="root"></div>
${staticContent}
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
    staticContent: createStaticContent(route, route.language, meta.description),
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
    const absolute = createAbsoluteUrl(path);
    return `  <url><loc>${escapeXml(absolute)}</loc></url>`;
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
