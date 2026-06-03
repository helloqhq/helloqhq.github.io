import {
  ALL_TOOLS,
  CATEGORY_BY_ID,
  PAGES,
  TOOL_BY_ID,
  TOOL_BY_SLUG,
  TOOL_SLUG_ALIASES,
  getToolDescription,
  getToolSeo,
} from "./catalog.js";
import {
  DEFAULT_LANGUAGE,
  DEFAULT_SITE_URL,
  GOOGLE_SITE_VERIFICATION,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_NAME_EN,
} from "./site.js";

const ENGLISH_PATH_PREFIX = "/en";

const PAGE_TITLE_DETAILS = {
  privacy: {
    zh: "浏览器本地工具站的数据处理、Cookie同意、统计分析、第三方资源与隐私保护说明",
    en: "Local Processing and Data Protection",
  },
  disclaimer: {
    zh: "浏览器在线工具站的适用范围、使用风险、服务可用性、安全合规与责任边界说明",
    en: "Usage Scope, Risk and Liability",
  },
  contact: {
    zh: "浏览器在线工具站的问题反馈、新工具需求、功能建议、错误报告与合作沟通入口",
    en: "Feedback, Requests and Issue Reports",
  },
};

function buildToolTitle(route, language, siteName) {
  const toolName = route.tool.name[language];
  const categoryName =
    CATEGORY_BY_ID[route.tool.categoryId]?.name?.[language] ||
    (language === "en" ? "Developer" : "常用工具");

  if (language === "en") {
    const title = `${toolName} Online Tool for ${categoryName} | ${siteName}`;
    return [...title].length >= 50
      ? title
      : `${toolName} Online Tool for Browser-Based ${categoryName} | ${siteName}`;
  }

  const workflowName = `${categoryName}${/[A-Za-z0-9]$/.test(categoryName) ? " " : ""}工作流`;
  const title = `${toolName}在线工具 - 无需安装软件的浏览器本地${workflowName}处理、高效结果检查与日常开发调试 | ${siteName}`;
  return [...title].length <= 65
    ? title
    : `${toolName}在线工具 - 无需安装软件的浏览器本地${workflowName}处理与结果检查 | ${siteName}`;
}

function buildPageTitle(page, language, siteName) {
  const detail = PAGE_TITLE_DETAILS[page.id]?.[language];
  return detail
    ? `${page.title[language]} - ${detail} | ${siteName}`
    : `${page.title[language]} - ${siteName}`;
}

function normalizePath(pathname) {
  if (!pathname || pathname === "/") {
    return "/";
  }
  const withLeadingSlash = pathname.startsWith("/") ? pathname : `/${pathname}`;
  const trimmed = withLeadingSlash.endsWith("/")
    ? withLeadingSlash.slice(0, -1)
    : withLeadingSlash;
  return trimmed || "/";
}

function localizeBasePath(pathname, language = DEFAULT_LANGUAGE) {
  const clean = normalizePath(pathname);
  if (clean === "/") {
    return language === "en" ? `${ENGLISH_PATH_PREFIX}/` : "/";
  }
  return language === "en" ? `${ENGLISH_PATH_PREFIX}${clean}/` : `${clean}/`;
}

function splitLocalizedPath(pathname) {
  const clean = normalizePath(pathname);
  if (clean === ENGLISH_PATH_PREFIX) {
    return { language: "en", pathname: "/" };
  }
  if (clean.startsWith(`${ENGLISH_PATH_PREFIX}/`)) {
    return {
      language: "en",
      pathname: clean.slice(ENGLISH_PATH_PREFIX.length) || "/",
    };
  }
  return { language: DEFAULT_LANGUAGE, pathname: clean };
}

function toAbsoluteUrl(pathname) {
  return new URL(pathname, DEFAULT_SITE_URL).toString();
}

function buildAlternates(route) {
  if (!route || route.type === "missing" || route.isAlias) {
    return [];
  }

  const zhPath = buildPathForRoute(route, "zh");
  const enPath = buildPathForRoute(route, "en");

  return [
    { hreflang: "zh-CN", href: toAbsoluteUrl(zhPath) },
    { hreflang: "en", href: toAbsoluteUrl(enPath) },
    { hreflang: "x-default", href: toAbsoluteUrl(zhPath) },
  ];
}

function buildBreadcrumbSchema(route, language, canonicalUrl) {
  if (!route || route.type === "missing" || route.type === "home") {
    return null;
  }

  const siteName = language === "en" ? SITE_NAME_EN : SITE_NAME;
  const itemListElement = [
    {
      "@type": "ListItem",
      position: 1,
      name: siteName,
      item: toAbsoluteUrl(buildPathForPage("home", language)),
    },
    {
      "@type": "ListItem",
      position: 2,
      name: route.type === "tool" ? route.tool.name[language] : route.page.title[language],
      item: canonicalUrl,
    },
  ];

  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement,
  };
}

function buildToolSchemas(route, language, canonicalUrl, description) {
  const seo = getToolSeo(route.tool, language);
  const blocks = [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: route.tool.name[language],
      description,
      url: canonicalUrl,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Any",
      inLanguage: language === "en" ? "en" : "zh-CN",
      isAccessibleForFree: true,
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
    },
  ];

  const breadcrumb = buildBreadcrumbSchema(route, language, canonicalUrl);
  if (breadcrumb) {
    blocks.push(breadcrumb);
  }

  // Keep FAQ content visible on-page, but only emit FAQPage schema for pages
  // that are explicitly approved to carry it.
  if (seo?.faqSchema && seo?.faq?.length) {
    blocks.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: seo.faq.map((entry) => ({
        "@type": "Question",
        name: entry.q,
        acceptedAnswer: {
          "@type": "Answer",
          text: entry.a,
        },
      })),
    });
  }

  return blocks;
}

function buildPageSchemas(route, language, canonicalUrl, description) {
  const siteName = language === "en" ? SITE_NAME_EN : SITE_NAME;
  const blocks = [
    {
      "@context": "https://schema.org",
      "@type": route.type === "home" ? "WebSite" : "WebPage",
      name:
        route.type === "home"
          ? siteName
          : route.page.title[language],
      description,
      url: canonicalUrl,
      inLanguage: language === "en" ? "en" : "zh-CN",
    },
  ];

  const breadcrumb = buildBreadcrumbSchema(route, language, canonicalUrl);
  if (breadcrumb) {
    blocks.push(breadcrumb);
  }

  return blocks;
}

export function localizePath(pathname, language = DEFAULT_LANGUAGE) {
  const { pathname: basePath } = splitLocalizedPath(pathname);
  return localizeBasePath(basePath, language);
}

export function getLanguageFromPath(pathname) {
  return splitLocalizedPath(pathname).language;
}

export function buildPathForTool(toolId, language = DEFAULT_LANGUAGE) {
  const tool = TOOL_BY_ID[toolId];
  return tool ? localizeBasePath(`/tools/${tool.slug}`, language) : localizeBasePath("/", language);
}

export function buildPathForPage(pageId, language = DEFAULT_LANGUAGE) {
  const page = PAGES[pageId];
  if (!page) {
    return localizeBasePath("/", language);
  }
  return page.slug
    ? localizeBasePath(`/${page.slug}`, language)
    : localizeBasePath("/", language);
}

export function buildPathForRoute(route, language = route?.language || DEFAULT_LANGUAGE) {
  if (!route) {
    return buildPathForPage("home", language);
  }
  if (route.type === "tool") {
    return buildPathForTool(route.tool.id, language);
  }
  if (route.type === "page") {
    return buildPathForPage(route.page.id, language);
  }
  if (route.type === "home") {
    return buildPathForPage("home", language);
  }
  return localizePath(route.pathname || "/", language);
}

export function resolveRoute(pathname) {
  const { language, pathname: clean } = splitLocalizedPath(pathname);
  const localizedPath = localizeBasePath(clean, language);

  if (clean === "/") {
    return {
      type: "home",
      page: PAGES.home,
      language,
      pathname: localizedPath,
      canonicalPath: buildPathForPage("home", language),
      isAlias: false,
    };
  }

  if (clean.startsWith("/tools/")) {
    const slug = clean.replace("/tools/", "");
    const aliasTargetId = TOOL_SLUG_ALIASES[slug];
    const tool = TOOL_BY_SLUG[slug] || TOOL_BY_ID[aliasTargetId];
    if (tool) {
      return {
        type: "tool",
        tool,
        language,
        pathname: localizedPath,
        canonicalPath: buildPathForTool(tool.id, language),
        isAlias: Boolean(aliasTargetId),
        aliasSlug: aliasTargetId ? slug : null,
      };
    }
  }

  const page = Object.values(PAGES).find(
    (entry) => entry.slug && clean === `/${entry.slug}`,
  );
  if (page) {
    return {
      type: "page",
      page,
      language,
      pathname: localizedPath,
      canonicalPath: buildPathForPage(page.id, language),
      isAlias: false,
    };
  }

  return { type: "missing", language, pathname: localizedPath, canonicalPath: localizedPath, isAlias: false };
}

export function buildMeta(route, language = route?.language || DEFAULT_LANGUAGE) {
  const siteName = language === "en" ? SITE_NAME_EN : SITE_NAME;

  if (route.type === "tool") {
    const seo = getToolSeo(route.tool, language);
    const description = getToolDescription(route.tool, language);
    const canonicalPath = buildPathForTool(route.tool.id, language);
    const canonicalUrl = toAbsoluteUrl(canonicalPath);
    const isAlias = route.isAlias;

    return {
      title: buildToolTitle(route, language, siteName),
      description,
      canonicalPath,
      canonicalUrl,
      heading: route.tool.name[language],
      robots: isAlias ? "noindex, follow" : "index, follow",
      ogType: "website",
      alternates: isAlias ? [] : buildAlternates(route),
      schemaBlocks: isAlias ? [] : buildToolSchemas(route, language, canonicalUrl, description),
      googleSiteVerification: GOOGLE_SITE_VERIFICATION,
    };
  }

  if (route.type === "page") {
    const canonicalPath = buildPathForPage(route.page.id, language);
    const canonicalUrl = toAbsoluteUrl(canonicalPath);
    return {
      title: buildPageTitle(route.page, language, siteName),
      description: route.page.description[language],
      canonicalPath,
      canonicalUrl,
      heading: route.page.title[language],
      robots: "index, follow",
      ogType: "website",
      alternates: buildAlternates(route),
      schemaBlocks: buildPageSchemas(route, language, canonicalUrl, route.page.description[language]),
      googleSiteVerification: GOOGLE_SITE_VERIFICATION,
    };
  }

  if (route.type === "missing") {
    return {
      title: `404 - ${siteName}`,
      description:
        language === "en"
          ? "The requested page could not be found."
          : "当前访问的页面不存在。",
      canonicalPath: route.canonicalPath || route.pathname,
      canonicalUrl: toAbsoluteUrl(route.canonicalPath || route.pathname || "/"),
      heading: "404",
      robots: "noindex, nofollow",
      ogType: "website",
      alternates: [],
      schemaBlocks: [],
      googleSiteVerification: GOOGLE_SITE_VERIFICATION,
    };
  }

  const canonicalPath = buildPathForPage("home", language);
  const canonicalUrl = toAbsoluteUrl(canonicalPath);
  return {
    title:
      language === "en"
        ? `${SITE_NAME_EN} - JSON, Image, Media, Network and Color Browser Tools`
        : `${SITE_NAME} - JSON格式化、图片处理、音视频转换、网络调试与开发者浏览器本地在线工具箱，无需安装即可使用`,
    description: SITE_DESCRIPTION[language],
    canonicalPath,
    canonicalUrl,
    heading: siteName,
    robots: "index, follow",
    ogType: "website",
    alternates: buildAlternates(route),
    schemaBlocks: buildPageSchemas(route, language, canonicalUrl, SITE_DESCRIPTION[language]),
    googleSiteVerification: GOOGLE_SITE_VERIFICATION,
  };
}

function upsertMeta(name, content, attr = "name") {
  if (!content) {
    return;
  }
  let el = document.head.querySelector(`meta[${attr}="${name}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, name);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function removeMeta(name, attr = "name") {
  document.head
    .querySelectorAll(`meta[${attr}="${name}"]`)
    .forEach((el) => el.remove());
}

function upsertLink(rel, href) {
  if (!href) {
    return;
  }
  let el = document.head.querySelector(`link[rel="${rel}"]:not([data-seo-managed])`);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

function replaceManagedHeadElements(kind, items, createElement, fallbackSelector = "") {
  const selectors = [`[data-seo-managed="${kind}"]`];
  if (fallbackSelector) {
    selectors.push(fallbackSelector);
  }

  document.head
    .querySelectorAll(selectors.join(", "))
    .forEach((el) => el.remove());

  items.forEach((item) => {
    const el = createElement(item);
    el.setAttribute("data-seo-managed", kind);
    document.head.appendChild(el);
  });
}

export function applyMeta(route, language = DEFAULT_LANGUAGE) {
  const meta = buildMeta(route, language);
  const canonicalUrl = new URL(
    meta.canonicalPath || route.canonicalPath || route.pathname || "/",
    typeof window !== "undefined" ? window.location.origin : DEFAULT_SITE_URL,
  ).toString();

  document.documentElement.lang = language === "en" ? "en" : "zh-CN";
  document.title = meta.title;

  upsertMeta("description", meta.description);
  upsertMeta("robots", meta.robots || "index, follow");
  upsertMeta("og:type", meta.ogType || "website", "property");
  upsertMeta("og:title", meta.title, "property");
  upsertMeta("og:description", meta.description, "property");
  upsertMeta("og:url", canonicalUrl, "property");
  upsertMeta("og:site_name", language === "en" ? SITE_NAME_EN : SITE_NAME, "property");
  upsertMeta("twitter:card", "summary_large_image");
  upsertMeta("twitter:title", meta.title);
  upsertMeta("twitter:description", meta.description);
  upsertLink("canonical", canonicalUrl);

  if (meta.googleSiteVerification) {
    upsertMeta("google-site-verification", meta.googleSiteVerification);
  } else {
    removeMeta("google-site-verification");
  }

  replaceManagedHeadElements(
    "alternate",
    meta.alternates || [],
    ({ hreflang, href }) => {
      const el = document.createElement("link");
      el.setAttribute("rel", "alternate");
      el.setAttribute("hreflang", hreflang);
      el.setAttribute("href", href);
      return el;
    },
    'link[rel="alternate"][hreflang]',
  );

  replaceManagedHeadElements(
    "json-ld",
    meta.schemaBlocks || [],
    (block) => {
      const el = document.createElement("script");
      el.type = "application/ld+json";
      el.textContent = JSON.stringify(block);
      return el;
    },
    'script[type="application/ld+json"]',
  );

  return meta;
}

export function listAliasPaths({ languages = ["zh", "en"] } = {}) {
  return languages.flatMap((language) =>
    Object.keys(TOOL_SLUG_ALIASES).map((slug) =>
      localizeBasePath(`/tools/${slug}`, language),
    ),
  );
}

export function listAllPaths({ languages = ["zh", "en"] } = {}) {
  const toolPaths = languages.flatMap((language) =>
    ALL_TOOLS.map((tool) => buildPathForTool(tool.id, language)),
  );
  const pagePaths = languages.flatMap((language) =>
    Object.values(PAGES).map((page) => buildPathForPage(page.id, language)),
  );
  return Array.from(new Set([...pagePaths, ...toolPaths]));
}
