import assert from "node:assert/strict";
import test from "node:test";
import { clearDeniedStorage } from "../src/lib/consent.js";
import {
  getBrowserLanguage,
  initializeHomeLanguage,
  readManualLanguage,
  saveManualLanguage,
} from "../src/lib/language.js";
import { STORAGE_KEYS } from "../src/lib/site.js";

test("Chinese variants select Chinese; every other first preference selects English", () => {
  for (const preferred of ["zh", "zh-CN", "zh-TW", "zh-Hant", "zh-Hans", "ZH-hk"]) {
    assert.equal(getBrowserLanguage({ languages: [preferred, "en"] }), "zh", preferred);
  }
  for (const preferred of ["en", "en-US", "fr", "ja", "zhx", ""]) {
    assert.equal(getBrowserLanguage({ languages: [preferred, "zh-CN"] }), "en", preferred);
  }
  assert.equal(getBrowserLanguage({ languages: ["en", "zh"], language: "zh" }), "en");
});

test("missing or restricted language information falls back safely", () => {
  assert.equal(getBrowserLanguage({ language: "zh-TW" }), "zh");
  assert.equal(getBrowserLanguage({ languages: [], language: "zh-CN" }), "zh");
  assert.equal(getBrowserLanguage(), "en");
  assert.equal(getBrowserLanguage({
    get languages() { throw new Error("restricted"); },
    language: "zh",
  }), "zh");
  assert.equal(getBrowserLanguage({
    get languages() { throw new Error("restricted"); },
    get language() { throw new Error("restricted"); },
  }), "en");
});

function browser(t, { pathname = "/", preferred = "en", consent = true, stored = null } = {}) {
  const data = new Map();
  if (consent) data.set(STORAGE_KEYS.consent, JSON.stringify({ preferences: true }));
  if (stored !== null) data.set(STORAGE_KEYS.language, stored);
  const calls = [];
  const original = globalThis.window;
  globalThis.window = {
    location: { pathname, search: "?ref=test", hash: "#tools" },
    navigator: { languages: [preferred] },
    localStorage: {
      getItem: (key) => data.get(key) ?? null,
      setItem: (key, value) => data.set(key, value),
      removeItem: (key) => data.delete(key),
    },
    history: {
      state: { existing: true },
      replaceState: (...args) => calls.push(args),
    },
  };
  t.after(() => {
    if (original === undefined) delete globalThis.window;
    else globalThis.window = original;
  });
  return { data, calls };
}

test("manual choices override browser language on the default homepage", (t) => {
  const { calls } = browser(t, { preferred: "zh" });
  saveManualLanguage("en");
  initializeHomeLanguage();
  assert.deepEqual(calls, [[{ existing: true }, "", "/en/?ref=test#tools"]]);
  saveManualLanguage("zh");
  window.navigator.languages = ["en"];
  initializeHomeLanguage();
  assert.equal(calls.length, 1);
  assert.equal(readManualLanguage(), "zh");
});

test("explicit language URLs and tool or information pages retain their language", (t) => {
  const { calls } = browser(t);
  saveManualLanguage("en");
  for (const pathname of ["/en/", "/en", "/tools/json/", "/en/tools/json/", "/privacy-policy/", "/missing/"]) {
    window.location.pathname = pathname;
    initializeHomeLanguage();
  }
  assert.deepEqual(calls, []);
  assert.equal(readManualLanguage(), "en");
});

test("legacy page language and malformed preferences cannot override browser preference", (t) => {
  const { data, calls } = browser(t, { preferred: "en" });
  for (const stored of ["zh", '"zh"', "{", "null", '{"version":1,"language":"fr"}', '{"version":2,"language":"zh"}']) {
    data.set(STORAGE_KEYS.language, stored);
    assert.equal(readManualLanguage(), null);
    initializeHomeLanguage();
  }
  assert.equal(calls.length, 6);
  // Automatic selection never writes a preference.
  assert.equal(data.get(STORAGE_KEYS.language), '{"version":2,"language":"zh"}');
});

test("consent gates both preference reads and writes, and withdrawal clears the choice", (t) => {
  const { data, calls } = browser(t, {
    consent: false,
    preferred: "en",
    stored: '{"version":1,"language":"zh"}',
  });
  assert.equal(readManualLanguage(), null);
  saveManualLanguage("en");
  assert.equal(data.get(STORAGE_KEYS.language), '{"version":1,"language":"zh"}');
  initializeHomeLanguage();
  assert.equal(calls.length, 1);
  clearDeniedStorage({ preferences: false });
  assert.equal(data.has(STORAGE_KEYS.language), false);
  saveManualLanguage("zh", { preferences: true });
  assert.equal(JSON.parse(data.get(STORAGE_KEYS.language)).language, "zh");
});

test("unavailable storage still allows browser selection without breaking startup", (t) => {
  const { calls } = browser(t);
  Object.defineProperty(window, "localStorage", {
    get() { throw new Error("storage blocked"); },
  });
  assert.equal(readManualLanguage(), null);
  assert.doesNotThrow(() => saveManualLanguage("zh"));
  initializeHomeLanguage();
  assert.equal(calls.length, 1);
});
