import { listAllPaths } from "./seo.js";
import {
  GOOGLE_ANALYTICS_ID,
  GOOGLE_ANALYTICS_DESTINATION_ID,
} from "./site.js";

const TOOL_IDS = new Set([
  "mongodb-formatter",
  "xml-editor",
  "ua-generator",
  "pi-calculator",
  "plantuml-editor",
]);
const EVENTS = new Set([
  "tool_start",
  "tool_success",
  "preview_loaded",
  "result_copy",
  "result_download",
  "tool_error",
]);
const ACTIONS = new Set([
  "format",
  "minify",
  "validate",
  "generate",
  "round",
  "preview",
  "copy",
  "download",
]);
const RESULT_TYPES = new Set([
  "text",
  "xml",
  "bson",
  "user_agent",
  "number",
  "png",
  "svg",
  "source",
  "preview_url",
  "node_path",
]);
const ERROR_CODES = new Set(["invalid_input", "copy_failed", "render_failed"]);
const PAGE_PATHS = new Set([...listAllPaths(), "/404.html"]);
let allowed = false;
let page = null;

// Keep GA enhanced measurement as the only route page-view producer.
// A URL whitelist strips all query strings, hashes and unknown input paths.
function cleanUrl(value, referrer = false) {
  try {
    const url = new URL(value);
    return referrer
      ? `${url.origin}/`
      : `${url.origin}${PAGE_PATHS.has(url.pathname) ? url.pathname : "/404.html"}`;
  } catch {
    return "";
  }
}

export function updateAnalyticsPage(meta, language) {
  const nextPage = {
    page_title: meta.title,
    page_location: cleanUrl(meta.canonicalUrl),
    language: language === "en" ? "en" : "zh-CN",
  };
  if (page?.page_location !== nextPage.page_location) {
    nextPage.page_referrer =
      page?.page_location ||
      cleanUrl(typeof document === "undefined" ? "" : document.referrer, true);
  } else {
    nextPage.page_referrer = page.page_referrer;
  }
  page = nextPage;
  if (
    allowed &&
    typeof window !== "undefined" &&
    typeof window.gtag === "function"
  ) {
    // Config values take precedence over global set values. Refresh context
    // without adding a second page_view to GA's history-triggered event.
    window.gtag("config", GOOGLE_ANALYTICS_ID, {
      ...page,
      send_page_view: false,
    });
  }
}

export function setAnalyticsAllowed(nextAllowed) {
  allowed = Boolean(nextAllowed);
  if (
    allowed &&
    typeof window !== "undefined" &&
    typeof window.gtag === "function" &&
    page
  )
    window.gtag("set", page);
}

export function analyticsPageParameters() {
  return page ? { ...page } : {};
}

export function trackToolEvent(
  name,
  toolId,
  language,
  action,
  resultType,
  errorCode,
) {
  if (
    !allowed ||
    typeof window === "undefined" ||
    window[`ga-disable-${GOOGLE_ANALYTICS_ID}`] ||
    window[`ga-disable-${GOOGLE_ANALYTICS_DESTINATION_ID}`] ||
    typeof window.gtag !== "function"
  )
    return false;
  if (!EVENTS.has(name) || !TOOL_IDS.has(toolId) || !ACTIONS.has(action))
    return false;
  const parameters = {
    tool_id: toolId,
    language: language === "en" ? "en" : "zh-CN",
    action,
    send_to: GOOGLE_ANALYTICS_DESTINATION_ID,
  };
  if (RESULT_TYPES.has(resultType)) parameters.result_type = resultType;
  if (ERROR_CODES.has(errorCode)) parameters.error_code = errorCode;
  // Never accept arbitrary parameters, error messages, file names or source.
  window.gtag("event", name, parameters);
  return true;
}
