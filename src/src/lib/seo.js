import {
  ALL_TOOLS,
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
  SOCIAL_IMAGE_PATH,
} from "./site.js";

const ENGLISH_PATH_PREFIX = "/en";
const CHINESE_HOME_PATH = "/zh";

function buildToolTitle(route, language, siteName) {
  return `${getToolSeo(route.tool, language).metaTitle} | ${siteName}`;
}

function buildPageTitle(page, language, siteName) {
  return `${page.title[language]} | ${siteName}`;
}

function buildWebsiteSchema(language) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${DEFAULT_SITE_URL.replace(/\/+$/, "")}/#website`,
    name: language === "en" ? SITE_NAME_EN : SITE_NAME,
    alternateName: language === "en" ? SITE_NAME : SITE_NAME_EN,
    url: toAbsoluteUrl("/"),
    inLanguage: ["zh-CN", "en"],
  };
}

const APPLICATION_CATEGORIES = {
  "image-canvas": "MultimediaApplication",
  "media-audio": "MultimediaApplication",
  "color-design": "DesignApplication",
  "math-random": "EducationalApplication",
  numeric: "UtilitiesApplication",
  "text-docs": "UtilitiesApplication",
};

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

// The root path is the English homepage; the Chinese homepage lives at /zh/.
// Every other path keeps the unprefixed-zh / en-prefixed split.
function localizeBasePath(pathname, language = DEFAULT_LANGUAGE) {
  const clean = normalizePath(pathname);
  if (clean === "/") {
    return language === "en" ? "/" : `${CHINESE_HOME_PATH}/`;
  }
  return language === "en" ? `${ENGLISH_PATH_PREFIX}${clean}/` : `${clean}/`;
}

function splitLocalizedPath(pathname) {
  const clean = normalizePath(pathname);
  if (clean === "/") {
    return { language: "en", pathname: "/" };
  }
  if (clean === CHINESE_HOME_PATH || clean === ENGLISH_PATH_PREFIX) {
    return { language: clean === ENGLISH_PATH_PREFIX ? "en" : DEFAULT_LANGUAGE, pathname: "/" };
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
      "@id": `${canonicalUrl}#application`,
      name: route.tool.name[language],
      description,
      url: canonicalUrl,
      applicationCategory: APPLICATION_CATEGORIES[route.tool.categoryId] || "DeveloperApplication",
      isPartOf: { "@id": buildWebsiteSchema(language)["@id"] },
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

  blocks.push(buildWebsiteSchema(language), {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${canonicalUrl}#page`,
    url: canonicalUrl,
    name: seo.metaTitle,
    description,
    inLanguage: language === "en" ? "en" : "zh-CN",
    isPartOf: { "@id": buildWebsiteSchema(language)["@id"] },
    mainEntity: { "@id": `${canonicalUrl}#application` },
  });
  const breadcrumb = buildBreadcrumbSchema(route, language, canonicalUrl);
  if (breadcrumb) {
    blocks.push(breadcrumb);
  }

  // Google retired FAQ rich results in May 2026. Keep the visible questions
  // and answers, without generating FAQPage markup in static or runtime HTML.

  return blocks;
}

function buildPageSchemas(route, language, canonicalUrl, description) {
  const blocks = [buildWebsiteSchema(language)];
  if (route.type !== "home") {
    blocks.push({
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": `${canonicalUrl}#page`,
      name: route.page.title[language],
      description,
      url: canonicalUrl,
      inLanguage: language === "en" ? "en" : "zh-CN",
      isPartOf: { "@id": buildWebsiteSchema(language)["@id"] },
    });
  }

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
        ? `${SITE_NAME_EN} – Free Online Toolbox`
        : `${SITE_NAME} – 免费在线工具箱`,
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
  const canonicalUrl = meta.canonicalUrl;

  document.documentElement.lang = language === "en" ? "en" : "zh-CN";
  document.title = meta.title;

  upsertMeta("description", meta.description);
  upsertMeta("robots", meta.robots || "index, follow");
  upsertMeta("og:type", meta.ogType || "website", "property");
  upsertMeta("og:title", meta.title, "property");
  upsertMeta("og:description", meta.description, "property");
  upsertMeta("og:url", canonicalUrl, "property");
  upsertMeta("og:site_name", language === "en" ? SITE_NAME_EN : SITE_NAME, "property");
  upsertMeta("og:image", toAbsoluteUrl(SOCIAL_IMAGE_PATH), "property");
  upsertMeta("og:image:width", "1200", "property");
  upsertMeta("og:image:height", "630", "property");
  upsertMeta("og:image:alt", "UTool – Free online developer tools", "property");
  upsertMeta("twitter:image", toAbsoluteUrl(SOCIAL_IMAGE_PATH));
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
  const toolAliasPaths = languages.flatMap((language) =>
    Object.keys(TOOL_SLUG_ALIASES).map((slug) =>
      localizeBasePath(`/tools/${slug}`, language),
    ),
  );
  // The former English homepage path now redirects to the root homepage.
  return ["/en/", ...toolAliasPaths];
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
