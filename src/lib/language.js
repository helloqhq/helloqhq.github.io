import { readStorageItem, writeStorageItem } from "./consent.js";
import { STORAGE_KEYS } from "./site.js";

export function getBrowserLanguage(browserNavigator) {
  let preferred;
  try {
    preferred = browserNavigator?.languages?.[0];
  } catch {
    // Some browser environments restrict access to the language list.
  }
  if (!preferred) {
    try {
      preferred = browserNavigator?.language;
    } catch {
      return "en";
    }
  }
  return typeof preferred === "string" && /^zh(?:-|$)/i.test(preferred) ? "zh" : "en";
}

export function readManualLanguage() {
  try {
    const preference = JSON.parse(readStorageItem(STORAGE_KEYS.language));
    // Legacy plain language strings also came from automatic page changes.
    if (preference?.version === 1 && ["zh", "en"].includes(preference.language)) {
      return preference.language;
    }
  } catch {
    // Missing, legacy or invalid data is not an explicit user choice.
  }
  return null;
}

export function saveManualLanguage(language, consentState) {
  if (!["zh", "en"].includes(language)) return;
  writeStorageItem(STORAGE_KEYS.language, JSON.stringify({ version: 1, language }), { consentState });
}

// Run once before React mounts, so navigation and manual switches never re-run it.
export function initializeHomeLanguage() {
  if (window.location.pathname !== "/") return;

  const language = readManualLanguage() || getBrowserLanguage(window.navigator);
  if (language === "en") {
    window.history.replaceState(
      window.history.state,
      "",
      `/en/${window.location.search}${window.location.hash}`,
    );
  }
}
