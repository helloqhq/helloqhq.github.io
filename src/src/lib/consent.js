import {
  GOOGLE_ANALYTICS_ID,
  GOOGLE_ANALYTICS_DESTINATION_ID,
  STORAGE_KEYS,
  STORAGE_KEY_CATEGORIES,
} from "./site.js";
import { analyticsPageParameters, setAnalyticsAllowed } from "./analytics.js";

const CONSENT_VERSION = 1;
const ANALYTICS_SCRIPT_ID = "utool-google-analytics";
const CONSENT_DEFAULTS = Object.freeze({
  necessary: true,
  preferences: false,
  analytics: false,
  hasInteracted: false,
  version: CONSENT_VERSION,
  updatedAt: null,
});

let analyticsConfigured = false;
let analyticsWasAllowed = false;

function normalizeConsentState(raw = {}) {
  return {
    necessary: true,
    preferences: Boolean(raw.preferences),
    analytics: Boolean(raw.analytics),
    hasInteracted: Boolean(raw.hasInteracted),
    version: CONSENT_VERSION,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : null,
  };
}

function getCookieDomainCandidates(hostname) {
  if (!hostname || hostname === "localhost" || /^\d+\.\d+\.\d+\.\d+$/.test(hostname)) {
    return [""];
  }

  const parts = hostname.split(".").filter(Boolean);
  const domains = [""];

  for (let index = 0; index < parts.length - 1; index += 1) {
    domains.push(`.${parts.slice(index).join(".")}`);
  }

  return [...new Set(domains)];
}

function removeCookie(name) {
  if (typeof document === "undefined") {
    return;
  }

  const expires = "Thu, 01 Jan 1970 00:00:00 GMT";
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  const domainCandidates = getCookieDomainCandidates(window.location.hostname);

  domainCandidates.forEach((domain) => {
    document.cookie = `${name}=; expires=${expires}; path=/${domain ? `; domain=${domain}` : ""}; SameSite=Lax${secure}`;
  });
}

function clearAnalyticsCookies() {
  if (typeof document === "undefined") {
    return;
  }

  document.cookie
    .split(";")
    .map((entry) => entry.split("=")[0]?.trim())
    .filter((name) => name && (name === "_gid" || name.startsWith("_ga")))
    .forEach(removeCookie);
}

function ensureAnalyticsScript() {
  if (typeof document === "undefined" || !GOOGLE_ANALYTICS_ID) {
    return;
  }

  // Local verification queues events without sending test traffic to GA.
  if (["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname)) return;

  if (!document.getElementById(ANALYTICS_SCRIPT_ID)) {
    const script = document.createElement("script");
    script.id = ANALYTICS_SCRIPT_ID;
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GOOGLE_ANALYTICS_ID)}`;
    document.head.append(script);
  }
}

export function getDefaultConsentState() {
  return { ...CONSENT_DEFAULTS };
}

export function readConsentState() {
  if (typeof window === "undefined") {
    return getDefaultConsentState();
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.consent);
    if (!raw) {
      return getDefaultConsentState();
    }
    return normalizeConsentState(JSON.parse(raw));
  } catch {
    return getDefaultConsentState();
  }
}

export function saveConsentState(nextState) {
  const normalized = normalizeConsentState({
    ...nextState,
    hasInteracted: true,
    updatedAt: new Date().toISOString(),
  });

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEYS.consent, JSON.stringify(normalized));
    } catch {
      // Ignore write failures and still return the in-memory state.
    }
  }

  return normalized;
}

export function hasConsentForCategory(consentState, category = "preferences") {
  if (category === "necessary") {
    return true;
  }

  const state = consentState ? normalizeConsentState(consentState) : readConsentState();
  return Boolean(state[category]);
}

export function readStorageItem(
  key,
  { category = STORAGE_KEY_CATEGORIES[key] || "preferences", fallback = null, consentState } = {},
) {
  if (typeof window === "undefined" || !hasConsentForCategory(consentState, category)) {
    return fallback;
  }

  try {
    const value = window.localStorage.getItem(key);
    return value === null ? fallback : value;
  } catch {
    return fallback;
  }
}

export function writeStorageItem(
  key,
  value,
  { category = STORAGE_KEY_CATEGORIES[key] || "preferences", consentState } = {},
) {
  if (typeof window === "undefined" || !hasConsentForCategory(consentState, category)) {
    return false;
  }

  try {
    window.localStorage.setItem(key, String(value));
    return true;
  } catch {
    return false;
  }
}

export function removeStorageItem(key) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore cleanup failures.
  }
}

export function clearDeniedStorage(consentState) {
  if (typeof window === "undefined") {
    return;
  }

  Object.entries(STORAGE_KEY_CATEGORIES).forEach(([key, category]) => {
    if (category !== "necessary" && !hasConsentForCategory(consentState, category)) {
      removeStorageItem(key);
    }
  });
}

export function syncAnalyticsConsent(consentState) {
  if (typeof window === "undefined" || !GOOGLE_ANALYTICS_ID) {
    return;
  }

  const allowed = hasConsentForCategory(consentState, "analytics");
  window[`ga-disable-${GOOGLE_ANALYTICS_ID}`] = !allowed;
  window[`ga-disable-${GOOGLE_ANALYTICS_DESTINATION_ID}`] = !allowed;

  if (!allowed) {
    setAnalyticsAllowed(false);
    analyticsWasAllowed = false;
    if (analyticsConfigured) window.gtag("consent", "update", { analytics_storage: "denied" });
    clearAnalyticsCookies();
    return;
  }

  window.dataLayer = window.dataLayer || [];
  window.gtag =
    window.gtag ||
    function gtag() {
      window.dataLayer.push(arguments);
    };

  ensureAnalyticsScript();
  setAnalyticsAllowed(true);
  window.gtag("consent", "update", { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });

  if (!analyticsConfigured) {
    window.gtag("js", new Date());
    window.gtag("config", GOOGLE_ANALYTICS_ID, {
      anonymize_ip: true,
      ...analyticsPageParameters(),
    });
    analyticsConfigured = true;
  } else if (!analyticsWasAllowed) {
    // A return to consent does not reload gtag's initial configuration.
    window.gtag("config", GOOGLE_ANALYTICS_ID, { ...analyticsPageParameters(), send_page_view: false });
    window.gtag("event", "page_view", analyticsPageParameters());
  }
  analyticsWasAllowed = true;
}
