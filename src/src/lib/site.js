export const SITE_NAME = "U途工具";
export const SITE_NAME_EN = "UTool";
export const DEFAULT_SITE_URL =
  (typeof import.meta !== "undefined" &&
    import.meta.env &&
    import.meta.env.VITE_SITE_URL) ||
  "https://utool.top";

export const SITE_DESCRIPTION = {
  zh: "U途工具（UTool）提供 XML 与 JSON 编辑格式化、Word 转 PDF、PlantUML 与 Mermaid 图、密码生成、编码与图片处理等免费在线工具。按任务浏览独立工具页，查看示例与处理边界。",
  en: "UTool offers free browser tools for XML and JSON editing, Word to PDF, PlantUML and Mermaid diagrams, password generation, encoding and image work. Browse dedicated tools with examples and limits.",
};

export const SOCIAL_IMAGE_PATH = "/utool-social.png";

export const GOOGLE_SITE_VERIFICATION =
  (typeof import.meta !== "undefined" &&
    import.meta.env &&
    import.meta.env.VITE_GOOGLE_SITE_VERIFICATION) ||
  "";

export const GOOGLE_ANALYTICS_ID =
  (typeof import.meta !== "undefined" &&
    import.meta.env &&
    import.meta.env.VITE_GOOGLE_ANALYTICS_ID) ||
  "GT-NFDH9P7J";

// Verified destination for GA property 472059059; the persistent Google tag above routes exclusively to it.
export const GOOGLE_ANALYTICS_DESTINATION_ID =
  import.meta.env?.VITE_GOOGLE_ANALYTICS_DESTINATION_ID || "G-B6SJ9R9D2J";

export const DEFAULT_LANGUAGE = "zh";

export const LANGUAGE_LABELS = {
  zh: "简体中文",
  en: "English",
};

export const STORAGE_KEYS = {
  consent: "online-toolbox.consent",
  language: "online-toolbox.language",
  immersive: "online-toolbox.immersive",
  colorMode: "online-toolbox.color-mode",
  jsonEditorDraft: "online-toolbox.json-editor-draft",
  xmlEditorDraft: "online-toolbox.xml-editor-draft",
  phpEditorDraft: "online-toolbox.php-editor-draft",
  shellEditorDraft: "online-toolbox.shell-editor-draft",
  textComparePreferences: "online-toolbox.text-compare-preferences",
  textCompareSessions: "online-toolbox.text-compare-sessions",
  folderComparePreferences: "online-toolbox.folder-compare-preferences",
  folderCompareSessions: "online-toolbox.folder-compare-sessions",
  tableComparePreferences: "online-toolbox.table-compare-preferences",
  tableCompareSessions: "online-toolbox.table-compare-sessions",
};

export const STORAGE_KEY_CATEGORIES = {
  [STORAGE_KEYS.consent]: "necessary",
  [STORAGE_KEYS.language]: "preferences",
  [STORAGE_KEYS.immersive]: "preferences",
  [STORAGE_KEYS.colorMode]: "preferences",
  [STORAGE_KEYS.jsonEditorDraft]: "preferences",
  [STORAGE_KEYS.xmlEditorDraft]: "preferences",
  [STORAGE_KEYS.phpEditorDraft]: "preferences",
  [STORAGE_KEYS.shellEditorDraft]: "preferences",
  [STORAGE_KEYS.textComparePreferences]: "preferences",
  [STORAGE_KEYS.textCompareSessions]: "necessary",
  [STORAGE_KEYS.folderComparePreferences]: "preferences",
  [STORAGE_KEYS.folderCompareSessions]: "necessary",
  [STORAGE_KEYS.tableComparePreferences]: "preferences",
  [STORAGE_KEYS.tableCompareSessions]: "necessary",
};
