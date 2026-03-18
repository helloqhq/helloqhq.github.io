export const SITE_NAME = "在线工具箱";
export const SITE_NAME_EN = "Online Toolbox";
export const DEFAULT_SITE_URL =
  (typeof import.meta !== "undefined" &&
    import.meta.env &&
    import.meta.env.VITE_SITE_URL) ||
  "https://utool.top";

export const SITE_DESCRIPTION = {
  zh: "在线工具箱为开发者提供 JSON、编码、文本、图片、音视频、数学、网络和颜色处理等浏览器本地工具。",
  en: "Online Toolbox provides browser-based utilities for JSON, encoding, text, image, media, math, network and color workflows.",
};

export const DEFAULT_LANGUAGE = "zh";

export const LANGUAGE_LABELS = {
  zh: "简体中文",
  en: "English",
};

export const STORAGE_KEYS = {
  language: "online-toolbox.language",
  immersive: "online-toolbox.immersive",
  jsonEditorDraft: "online-toolbox.json-editor-draft",
};
