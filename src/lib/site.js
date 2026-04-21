export const SITE_NAME = "U途工具";
export const SITE_NAME_EN = "UTool";
export const DEFAULT_SITE_URL =
  (typeof import.meta !== "undefined" &&
    import.meta.env &&
    import.meta.env.VITE_SITE_URL) ||
  "https://utool.top";

export const SITE_DESCRIPTION = {
  zh: "U途工具提供面向开发者的浏览器本地工具箱，覆盖 JSON、文本、图片、音视频、网络、数学和颜色处理场景。",
  en: "UTool is a browser-based toolbox for developers covering JSON, text, image, media, network, math, and color workflows.",
};

export const GOOGLE_SITE_VERIFICATION =
  (typeof import.meta !== "undefined" &&
    import.meta.env &&
    import.meta.env.VITE_GOOGLE_SITE_VERIFICATION) ||
  "";

export const GOOGLE_ANALYTICS_ID =
  (typeof import.meta !== "undefined" &&
    import.meta.env &&
    import.meta.env.VITE_GOOGLE_ANALYTICS_ID) ||
  "G-Q6WD33L36W";

export const DEFAULT_LANGUAGE = "zh";

export const LANGUAGE_LABELS = {
  zh: "简体中文",
  en: "English",
};

export const STORAGE_KEYS = {
  consent: "online-toolbox.consent",
  language: "online-toolbox.language",
  immersive: "online-toolbox.immersive",
  jsonEditorDraft: "online-toolbox.json-editor-draft",
  xmlEditorDraft: "online-toolbox.xml-editor-draft",
};

export const STORAGE_KEY_CATEGORIES = {
  [STORAGE_KEYS.consent]: "necessary",
  [STORAGE_KEYS.language]: "preferences",
  [STORAGE_KEYS.immersive]: "preferences",
  [STORAGE_KEYS.jsonEditorDraft]: "preferences",
  [STORAGE_KEYS.xmlEditorDraft]: "preferences",
};
