import assert from "node:assert/strict";
import {
  GOOGLE_ANALYTICS_ID,
  GOOGLE_ANALYTICS_DESTINATION_ID,
} from "../src/lib/site.js";
import { updateAnalyticsPage, trackToolEvent } from "../src/lib/analytics.js";
import { syncAnalyticsConsent } from "../src/lib/consent.js";

// No network: verify the integration against a simulated browser and gtag queue.
const appended = [];
globalThis.window = {
  location: { hostname: "127.0.0.1", protocol: "http:" },
  dataLayer: [],
};
globalThis.document = {
  referrer: "https://www.google.com/search?q=private",
  cookie: "",
  getElementById: () => null,
  createElement: () => ({}),
  head: { append: (node) => appended.push(node) },
};
const accepted = { analytics: true, hasInteracted: true };
const rejected = { analytics: false, hasInteracted: true };
const meta = {
  title: "Pi Tool | UTool",
  canonicalUrl: "https://utool.top/en/tools/pi-tool/?secret=private#private",
};
updateAnalyticsPage(meta, "en");
syncAnalyticsConsent(rejected);
assert.equal(
  trackToolEvent("tool_success", "pi-calculator", "en", "round", "number"),
  false,
);
assert.equal(window.dataLayer.length, 0);
syncAnalyticsConsent(accepted);
syncAnalyticsConsent(accepted); // React StrictMode must not duplicate configuration.
const commands = () => window.dataLayer.map((entry) => Array.from(entry));
assert.equal(commands().filter(([name]) => name === "config").length, 1);
assert.equal(
  appended.length,
  0,
  "Local traffic must not load production analytics",
);
assert(
  trackToolEvent("tool_success", "pi-calculator", "en", "round", "number"),
);
assert.equal(
  trackToolEvent("tool_success", "pi-calculator", "en", "private source"),
  false,
);
trackToolEvent(
  "tool_error",
  "xml-editor",
  "zh",
  "validate",
  "private XML",
  "private error",
);
const invalid = commands().at(-1)[2];
assert(!("result_type" in invalid));
assert(!("error_code" in invalid));
updateAnalyticsPage(
  {
    title: "XML Editor | UTool",
    canonicalUrl: "https://utool.top/en/tools/xml-editor/",
  },
  "en",
);
updateAnalyticsPage(meta, "en"); // Back navigation: context only, automatic GA pageview.
assert.equal(
  commands().filter(
    ([name, event]) => name === "event" && event === "page_view",
  ).length,
  0,
);
assert.equal(
  commands().filter(
    ([name, , params]) => name === "config" && params.send_page_view !== false,
  ).length,
  1,
);
assert.equal(
  commands().at(-1)[2].page_location,
  "https://utool.top/en/tools/pi-tool/",
);
assert(!JSON.stringify(commands()).includes("private"));
syncAnalyticsConsent(rejected);
const countAfterRevoke = window.dataLayer.length;
assert.equal(
  trackToolEvent("result_copy", "pi-calculator", "en", "copy", "number"),
  false,
);
assert.equal(window.dataLayer.length, countAfterRevoke);
assert.equal(window[`ga-disable-${GOOGLE_ANALYTICS_ID}`], true);
assert.equal(window[`ga-disable-${GOOGLE_ANALYTICS_DESTINATION_ID}`], true);
syncAnalyticsConsent(accepted);
syncAnalyticsConsent(accepted);
assert.equal(
  commands().filter(
    ([name, event]) => name === "event" && event === "page_view",
  ).length,
  1,
  "One view on renewed consent",
);
assert.equal(
  commands().filter(
    ([name, , params]) => name === "config" && params.send_page_view !== false,
  ).length,
  1,
);
console.log(
  "Analytics checks passed: consent, revoke/regrant, StrictMode, route context, local isolation and parameter allowlists. Actual GA collection requires deployment.",
);
