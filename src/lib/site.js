export const SITE_NAME = "U途工具";
export const SITE_NAME_EN = "UTool";
export const DEFAULT_SITE_URL =
  (typeof import.meta !== "undefined" &&
    import.meta.env &&
    import.meta.env.VITE_SITE_URL) ||
  "https://utool.top";

export const SITE_DESCRIPTION = {
  zh: "U途工具是面向开发者和内容团队的浏览器本地工具箱，提供 JSON 格式化、编码转换、文本处理、图片编辑、音视频转换、网络调试、数学计算和颜色设计等常用在线工具，适合在不安装软件的情况下完成临时处理、结果检查和交付前整理，首页可直接进入各分类，提高日常联调效率，适合收藏为在线工具入口并反复使用。",
  en: "UTool is a browser-based toolbox for developers and content teams, covering JSON formatting, encoding, text cleanup, image editing, media conversion, network debugging, math utilities, and color workflows without extra installs.",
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
  phpEditorDraft: "online-toolbox.php-editor-draft",
  shellEditorDraft: "online-toolbox.shell-editor-draft",
};

export const STORAGE_KEY_CATEGORIES = {
  [STORAGE_KEYS.consent]: "necessary",
  [STORAGE_KEYS.language]: "preferences",
  [STORAGE_KEYS.immersive]: "preferences",
  [STORAGE_KEYS.jsonEditorDraft]: "preferences",
  [STORAGE_KEYS.xmlEditorDraft]: "preferences",
  [STORAGE_KEYS.phpEditorDraft]: "preferences",
  [STORAGE_KEYS.shellEditorDraft]: "preferences",
};
