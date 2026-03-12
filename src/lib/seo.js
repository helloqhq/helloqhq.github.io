import {
  ALL_TOOLS,
  PAGES,
  TOOL_BY_SLUG,
  TOOL_BY_ID,
  TOOL_SLUG_ALIASES,
  getToolDescription,
} from "./catalog.js";
import {
  DEFAULT_LANGUAGE,
  DEFAULT_SITE_URL,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_NAME_EN,
} from "./site.js";

function normalizePath(pathname) {
  if (!pathname || pathname === "/") {
    return "/";
  }
  return pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
}

export function resolveRoute(pathname) {
  const clean = normalizePath(pathname);
  if (clean === "/") {
    return { type: "home", page: PAGES.home, pathname: "/" };
  }

  if (clean.startsWith("/tools/")) {
    const slug = clean.replace("/tools/", "");
    const tool = TOOL_BY_SLUG[slug] || TOOL_BY_ID[TOOL_SLUG_ALIASES[slug]];
    if (tool) {
      return { type: "tool", tool, pathname: clean };
    }
  }

  const page = Object.values(PAGES).find(
    (entry) => entry.slug && clean === `/${entry.slug}`,
  );
  if (page) {
    return { type: "page", page, pathname: clean };
  }

  return { type: "missing", pathname: clean };
}

export function buildPathForTool(toolId) {
  const tool = TOOL_BY_ID[toolId];
  return tool ? `/tools/${tool.slug}/` : "/";
}

export function buildPathForPage(pageId) {
  const page = PAGES[pageId];
  if (!page) {
    return "/";
  }
  return page.slug ? `/${page.slug}/` : "/";
}

export function buildMeta(route, language = DEFAULT_LANGUAGE) {
  const siteName = language === "en" ? SITE_NAME_EN : SITE_NAME;

  if (route.type === "tool") {
    const title = `${route.tool.name[language]} - ${siteName}`;
    const description = getToolDescription(route.tool, language);
    return {
      title,
      description,
      canonicalPath: buildPathForTool(route.tool.id),
      heading: route.tool.name[language],
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        name: route.tool.name[language],
        applicationCategory: "DeveloperApplication",
        operatingSystem: "Any",
        description,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
      },
    };
  }

  if (route.type === "page") {
    const title = `${route.page.title[language]} - ${siteName}`;
    return {
      title,
      description: route.page.description[language],
      canonicalPath: buildPathForPage(route.page.id),
      heading: route.page.title[language],
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "WebPage",
        name: route.page.title[language],
        description: route.page.description[language],
      },
    };
  }

  if (route.type === "missing") {
    return {
      title: `404 - ${siteName}`,
      description:
        language === "en"
          ? "The requested page could not be found."
          : "当前访问的页面不存在。",
      canonicalPath: route.pathname,
      heading: "404",
      robots: "noindex, nofollow",
    };
  }

  return {
    title: siteName,
    description: SITE_DESCRIPTION[language],
    canonicalPath: "/",
    heading: siteName,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: siteName,
      url: DEFAULT_SITE_URL,
      description: SITE_DESCRIPTION[language],
      potentialAction: {
        "@type": "SearchAction",
        target: `${DEFAULT_SITE_URL}/tools/{search_term_string}/`,
        "query-input": "required name=search_term_string",
      },
    },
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

function upsertLink(rel, href) {
  if (!href) {
    return;
  }
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

export function applyMeta(route, language = DEFAULT_LANGUAGE) {
  const meta = buildMeta(route, language);
  const canonicalUrl = new URL(
    meta.canonicalPath || route.pathname || "/",
    typeof window !== "undefined" ? window.location.origin : DEFAULT_SITE_URL,
  ).toString();

  document.documentElement.lang = language === "en" ? "en" : "zh-CN";
  document.title = meta.title;

  upsertMeta("description", meta.description);
  upsertMeta("robots", meta.robots || "index, follow");
  upsertMeta("og:type", route.type === "tool" ? "article" : "website", "property");
  upsertMeta("og:title", meta.title, "property");
  upsertMeta("og:description", meta.description, "property");
  upsertMeta("og:url", canonicalUrl, "property");
  upsertMeta("twitter:card", "summary_large_image");
  upsertMeta("twitter:title", meta.title);
  upsertMeta("twitter:description", meta.description);
  upsertLink("canonical", canonicalUrl);

  let jsonLd = document.head.querySelector("#json-ld");
  if (!jsonLd) {
    jsonLd = document.createElement("script");
    jsonLd.id = "json-ld";
    jsonLd.type = "application/ld+json";
    document.head.appendChild(jsonLd);
  }
  jsonLd.textContent = JSON.stringify(meta.jsonLd || {});

  return meta;
}

export function listAllPaths({ includeAliases = false } = {}) {
  const toolPaths = ALL_TOOLS.map((tool) => buildPathForTool(tool.id));
  const aliasPaths = includeAliases
    ? Object.keys(TOOL_SLUG_ALIASES).map((slug) => `/tools/${slug}/`)
    : [];
  const pagePaths = Object.values(PAGES).map((page) => buildPathForPage(page.id));
  return Array.from(new Set([...pagePaths, ...toolPaths, ...aliasPaths]));
}
