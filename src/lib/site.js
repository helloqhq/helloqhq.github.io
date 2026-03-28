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

export const DEFAULT_LANGUAGE = "zh";

export const LANGUAGE_LABELS = {
  zh: "简体中文",
  en: "English",
};

export const STORAGE_KEYS = {
  language: "online-toolbox.language",
  immersive: "online-toolbox.immersive",
  jsonEditorDraft: "online-toolbox.json-editor-draft",
  xmlEditorDraft: "online-toolbox.xml-editor-draft",
};
