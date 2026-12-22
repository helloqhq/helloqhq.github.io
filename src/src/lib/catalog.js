import { PRIORITY_TOOL_SEO, PRIORITY_CONTENT_REVIEWED_AT } from "./priority-seo.js";
import { LOCAL_TOOL_SEO } from "./local-tool-seo.js";
import { SOURCE_TOOL_SEO } from "./source-tool-seo.js";
import { BATCH_FOUR_TOOL_SEO } from "./batch-four-tool-seo.js";
import { ASSET_TOOL_SEO } from "./asset-tool-seo.js";
import { DEVELOPER_TOOL_SEO } from "./developer-tool-seo.js";
import { REPLICA_TOOL_SEO } from "./replica-tool-seo.js";
import { JAVA_JSON_TOOL_SEO } from "./java-json-tool-seo.js";
import { BEJSON_REPLICA_SEO } from "./bejson-replica-seo.js";
import { BEJSON_TEN_SEO } from "./bejson-ten-seo.js";
import { BEJSON_FIVE_SEO } from "./bejson-five-seo.js";
import { BEJSON_THREE_SEO } from "./bejson-three-seo.js";
import { BEJSON_SEVEN_SEO } from "./bejson-seven-seo.js";
import { BEJSON_TWO_SEO } from "./bejson-two-seo.js";
import { BEJSON_BATCH6_SEO } from "./bejson-batch6-seo.js";
import { BEJSON_BATCH7_SEO } from "./bejson-batch7-seo.js";
import { BEJSON_BATCH8_SEO } from "./bejson-batch8-seo.js";

const DISPLAY_GROUPS = [
  {
    id: "data-json",
    name: { zh: "数据与 JSON", en: "Data & JSON" },
  },
  {
    id: "encoding",
    name: { zh: "编码转换", en: "Encoding" },
  },
  {
    id: "security",
    name: { zh: "安全与标识", en: "Security & Identity" },
    sidebarName: { en: "Security & IDs" },
  },
  {
    id: "text-docs",
    name: { zh: "文本与文档", en: "Text & Docs" },
  },
  {
    id: "numeric",
    name: { zh: "进制与数值", en: "Numeric & Base" },
  },
  {
    id: "math-random",
    name: { zh: "数学与随机", en: "Math & Random" },
  },
  {
    id: "image-canvas",
    name: { zh: "图片与画布", en: "Image & Canvas" },
  },
  {
    id: "media-audio",
    name: { zh: "媒体与音频", en: "Media & Audio" },
  },
  {
    id: "network-debug",
    name: { zh: "网络与调试", en: "Network & Debug" },
    sidebarName: { en: "Network / Debug" },
  },
  {
    id: "color-design",
    name: { zh: "颜色与设计", en: "Color & Design" },
  },
];

const TOOL_DEFINITIONS = [
  {
    id: "json",
    slug: "json",
    name: { zh: "JSON格式化", en: "JSON Formatter" },
    categoryId: "data-json",
    rendererId: "json",
    tags: ["json", "formatter", "viewer", "格式化", "校验"],
  },
  {
    id: "mongodb-formatter",
    slug: "mongodb-formatter",
    name: { zh: "Mongo数据格式化", en: "MongoDB Formatter" },
    sidebarName: { en: "MongoDB Format" },
    categoryId: "data-json",
    rendererId: "json",
    tags: [
      "mongodb",
      "mongo",
      "bson",
      "objectid",
      "isodate",
      "formatter",
      "格式化",
      "校验",
    ],
  },
  {
    id: "json-editor",
    slug: "json-editor",
    name: { zh: "JSON编辑器", en: "JSON Editor" },
    categoryId: "data-json",
    rendererId: "json",
    tags: ["json", "editor", "path", "validate", "编辑", "校验"],
  },
  {
    id: "xml-editor",
    slug: "xml-editor",
    name: { zh: "XML编辑器", en: "XML Editor" },
    categoryId: "data-json",
    rendererId: "xml",
    tags: ["xml", "editor", "formatter", "validate", "节点", "编辑", "校验"],
  },
  {
    id: "json-sort",
    slug: "json-sort",
    name: { zh: "JSON排序", en: "JSON Sort" },
    categoryId: "data-json",
    rendererId: "json",
    tags: ["json", "sort", "排序"],
  },
  {
    id: "json-diff",
    slug: "json-diff",
    name: { zh: "JSON对比", en: "JSON Diff" },
    categoryId: "data-json",
    rendererId: "json",
    tags: ["json", "diff", "compare", "对比", "比较"],
  },
  {
    id: "json-merge",
    slug: "json-merge",
    name: { zh: "JSON合并", en: "JSON Merge" },
    categoryId: "data-json",
    rendererId: "json-merge",
    tags: ["json", "merge", "deep merge", "合并", "深度合并", "数组"],
  },
  {
    id: "json-xml",
    slug: "json-to-xml",
    name: { zh: "JSON转XML", en: "JSON to XML" },
    categoryId: "data-json",
    rendererId: "json",
    tags: ["json", "xml", "转换"],
  },
  {
    id: "json-csv",
    slug: "json-to-csv",
    name: { zh: "JSON转CSV", en: "JSON to CSV" },
    categoryId: "data-json",
    rendererId: "json",
    tags: ["json", "csv", "转换"],
  },
  {
    id: "json-yaml",
    slug: "json-to-yaml",
    name: { zh: "JSON转YAML", en: "JSON to YAML" },
    categoryId: "data-json",
    rendererId: "json",
    tags: ["json", "yaml", "转换"],
  },
  {
    id: "json-get",
    slug: "json-get-converter",
    name: { zh: "JSON与GET参数互转", en: "JSON & GET Query Converter" },
    categoryId: "data-json",
    rendererId: "json-get",
    tags: ["json", "get", "query", "url", "请求参数", "query string", "转换"],
  },
  {
    id: "json-java",
    slug: "json-to-java",
    name: { zh: "JSON转Java", en: "JSON to Java" },
    categoryId: "data-json",
    rendererId: "json",
    tags: ["json", "java", "codegen", "代码生成"],
  },
  {
    id: "json-ts",
    slug: "json-to-typescript",
    name: { zh: "JSON转TypeScript", en: "JSON to TypeScript" },
    sidebarName: { zh: "JSON转TS", en: "JSON to TS" },
    categoryId: "data-json",
    rendererId: "json",
    tags: ["json", "typescript", "ts", "codegen", "代码生成"],
  },
  {
    id: "json-python",
    slug: "json-to-python",
    name: { zh: "JSON转Python", en: "JSON to Python" },
    categoryId: "data-json",
    rendererId: "json",
    tags: ["json", "python", "codegen", "代码生成"],
  },
  {
    id: "json-go",
    slug: "json-to-go",
    name: { zh: "JSON转Go", en: "JSON to Go" },
    categoryId: "data-json",
    rendererId: "json",
    tags: ["json", "golang", "go", "codegen", "代码生成"],
  },
  {
    id: "json-csharp",
    slug: "json-to-csharp",
    name: { zh: "JSON转C#", en: "JSON to C#" },
    categoryId: "data-json",
    rendererId: "json",
    tags: ["json", "csharp", "c#", "dotnet", "entity", "实体类", "codegen", "代码生成"],
  },
  {
    id: "json-toml",
    slug: "json-toml",
    name: { zh: "JSON与TOML互转", en: "JSON & TOML Converter" },
    categoryId: "data-json",
    rendererId: "json-toml",
    tags: ["json", "toml", "互转", "转换", "配置", "converter"],
  },
  {
    id: "json-dart",
    slug: "json-to-dart",
    name: { zh: "JSON转Dart", en: "JSON to Dart" },
    categoryId: "data-json",
    rendererId: "json-dart",
    tags: ["json", "dart", "flutter", "类", "代码生成", "codegen"],
  },
  {
    id: "base64",
    slug: "base64",
    name: { zh: "Base64编解码", en: "Base64" },
    categoryId: "encoding",
    rendererId: "encoding",
    tags: ["base64", "编码", "解码"],
  },
  {
    id: "base32",
    slug: "base32",
    name: { zh: "Base32编解码", en: "Base32" },
    categoryId: "encoding",
    rendererId: "encoding",
    tags: ["base32", "编码", "解码"],
  },
  {
    id: "url",
    slug: "url-codec",
    name: { zh: "URL编解码", en: "URL Codec" },
    categoryId: "encoding",
    rendererId: "encoding",
    tags: ["url", "codec", "percent encoding", "编码", "解码"],
  },
  {
    id: "unicode",
    slug: "unicode-converter",
    name: { zh: "Unicode转换", en: "Unicode Converter" },
    sidebarName: { en: "Unicode" },
    categoryId: "encoding",
    rendererId: "encoding",
    tags: ["unicode", "编码", "解码"],
  },
  {
    id: "html-entity",
    slug: "html-entity",
    name: { zh: "HTML实体编码", en: "HTML Entity" },
    categoryId: "encoding",
    rendererId: "encoding",
    tags: ["html", "entity", "编码", "解码"],
  },
  {
    id: "morse-code",
    slug: "morse-code",
    name: { zh: "摩斯密码", en: "Morse Code" },
    categoryId: "encoding",
    rendererId: "morse-code",
    tags: ["morse", "摩斯密码", "摩尔斯", "电码", "加密", "解密", "转换"],
  },
  {
    id: "ascii-converter",
    slug: "ascii-converter",
    name: { zh: "ASCII编码转换", en: "ASCII Converter" },
    categoryId: "encoding",
    rendererId: "text",
    tags: ["ascii", "编码", "解码"],
  },
  {
    id: "image-base64",
    slug: "image-to-base64",
    name: { zh: "图片Base64", en: "Image to Base64" },
    categoryId: "encoding",
    rendererId: "converters",
    tags: ["image", "base64", "图片", "编码"],
  },
  {
    id: "jwt",
    slug: "jwt-tool",
    name: { zh: "JWT解析", en: "JWT Decoder" },
    categoryId: "security",
    rendererId: "json",
    tags: ["jwt", "token", "auth", "json web token", "令牌", "认证", "decode", "parse", "解码", "解析"],
  },
  {
    id: "hash",
    slug: "hash-generator",
    name: { zh: "哈希生成器", en: "Hash Generator" },
    categoryId: "security",
    rendererId: "crypto",
    tags: ["hash", "sha", "md5", "摘要", "校验"],
  },
  {
    id: "md5",
    slug: "md5-tool",
    name: { zh: "MD5加密", en: "MD5 Tool" },
    categoryId: "security",
    rendererId: "crypto",
    tags: ["md5", "hash", "摘要"],
  },
  {
    id: "aes-des",
    slug: "aes-des",
    name: { zh: "AES/DES加密", en: "AES/DES" },
    categoryId: "security",
    rendererId: "crypto",
    tags: ["aes", "des", "3des", "encrypt", "decrypt", "加密", "解密"],
  },
  {
    id: "password",
    slug: "password-generator",
    name: { zh: "密码生成器", en: "Password Generator" },
    sidebarName: { en: "Password Gen" },
    categoryId: "security",
    rendererId: "generators",
    tags: ["password", "secret", "口令", "密码"],
  },
  {
    id: "uuid",
    slug: "uuid-generator",
    name: { zh: "UUID生成器", en: "UUID Generator" },
    categoryId: "security",
    rendererId: "generators",
    tags: ["uuid", "guid", "identifier", "标识"],
  },
  {
    id: "qrcode",
    slug: "qr-code-generator",
    name: { zh: "二维码生成", en: "QR Code Generator" },
    sidebarName: { en: "QR Code" },
    categoryId: "security",
    rendererId: "generators",
    tags: ["qr", "qrcode", "二维码"],
  },
  {
    id: "text-diff",
    slug: "text-diff",
    name: { zh: "文本对比", en: "Text Diff" },
    categoryId: "text-docs",
    rendererId: "text",
    tags: ["text", "diff", "compare", "比较"],
  },
  {
    id: "folder-compare",
    slug: "folder-compare",
    name: { zh: "文件夹对比", en: "Folder Compare" },
    categoryId: "text-docs",
    rendererId: "folder-compare",
    tags: ["folder", "directory", "diff", "sync", "zip", "文件夹", "目录对比", "同步"],
  },
  {
    id: "table-compare",
    slug: "table-compare",
    name: { zh: "表格对比", en: "Table Compare" },
    categoryId: "text-docs",
    rendererId: "table-compare",
    tags: ["table", "csv", "excel", "xlsx", "tsv", "diff", "表格对比", "数据核对"],
  },
  {
    id: "text-reverse",
    slug: "text-reverse",
    name: { zh: "文本逆序翻转", en: "Text Reverse" },
    categoryId: "text-docs",
    rendererId: "text",
    tags: ["text", "reverse", "翻转"],
  },
  {
    id: "text-shuffle",
    slug: "text-shuffle",
    name: { zh: "文本打乱工具", en: "Text Shuffle" },
    categoryId: "text-docs",
    rendererId: "text",
    tags: ["text", "shuffle", "打乱"],
  },
  {
    id: "text-lines",
    slug: "text-line-tools",
    name: { zh: "文本行处理", en: "Line Tools" },
    categoryId: "text-docs",
    rendererId: "text",
    tags: ["text", "line", "行处理"],
  },
  {
    id: "text-dedup",
    slug: "text-dedup",
    name: { zh: "文本去重", en: "Text Deduplication" },
    sidebarName: { en: "Deduplicate Text" },
    categoryId: "text-docs",
    rendererId: "text",
    tags: ["text", "dedupe", "duplicate", "unique", "去重", "重复"],
  },
  {
    id: "text-sort",
    slug: "text-sort",
    name: { zh: "文本列表排序", en: "Text Sort" },
    categoryId: "text-docs",
    rendererId: "text",
    tags: ["text", "sort", "排序"],
  },
  {
    id: "regex",
    slug: "regex-tester",
    name: { zh: "正则表达式", en: "Regex Tester" },
    categoryId: "text-docs",
    rendererId: "text",
    tags: ["regex", "regexp", "match", "正则"],
  },
  {
    id: "word-count",
    slug: "word-count",
    name: { zh: "字数统计", en: "Word Count" },
    categoryId: "text-docs",
    rendererId: "text",
    tags: ["word count", "字数", "统计"],
  },
  {
    id: "case-convert",
    slug: "case-converter",
    name: { zh: "大小写转换", en: "Case Convert" },
    categoryId: "text-docs",
    rendererId: "text",
    tags: ["case", "uppercase", "lowercase", "大小写"],
  },
  {
    id: "markdown",
    slug: "markdown-preview",
    name: { zh: "Markdown编辑", en: "Markdown Editor" },
    categoryId: "text-docs",
    rendererId: "text",
    tags: ["markdown", "editor", "preview", "md"],
  },
  {
    id: "php-editor",
    slug: "php-editor",
    name: { zh: "Php编辑器", en: "PHP Editor" },
    categoryId: "text-docs",
    rendererId: "php",
    tags: ["php", "editor", "formatter", "代码", "编辑器", "格式化"],
  },
  {
    id: "shell-editor",
    slug: "shell-editor",
    name: { zh: "Shell编辑器", en: "Shell Editor" },
    categoryId: "text-docs",
    rendererId: "shell",
    tags: ["shell", "bash", "sh", "zsh", "editor", "脚本", "编辑器"],
  },
  {
    id: "plantuml-editor",
    slug: "plantuml-editor",
    name: { zh: "PlantUML编辑器", en: "PlantUML Editor" },
    categoryId: "text-docs",
    rendererId: "text",
    tags: ["plantuml", "uml", "diagram", "editor", "preview", "语法检查", "时序图"],
  },
  {
    id: "mermaid-editor",
    slug: "mermaid-editor",
    name: { zh: "Mermaid编辑器", en: "Mermaid Editor" },
    categoryId: "text-docs",
    rendererId: "text",
    tags: ["mermaid", "diagram", "flowchart", "sequence", "class", "editor", "preview", "流程图", "时序图"],
  },
  {
    id: "markdown-to-pdf",
    slug: "markdown-to-pdf",
    name: { zh: "Markdown转PDF", en: "Markdown to PDF" },
    categoryId: "text-docs",
    rendererId: "text",
    tags: ["markdown", "pdf", "导出"],
  },
  {
    id: "markdown-to-word",
    slug: "markdown-to-word",
    name: { zh: "Markdown转Word", en: "Markdown to Word" },
    sidebarName: { en: "MD to Word" },
    categoryId: "text-docs",
    rendererId: "text",
    tags: ["markdown", "word", "doc", "导出"],
  },
  {
    id: "word-to-pdf",
    slug: "word-to-pdf",
    name: { zh: "Word转PDF", en: "Word to PDF" },
    categoryId: "text-docs",
    rendererId: "text",
    tags: ["word", "pdf", "doc", "导出"],
  },
  {
    id: "invisible-chars",
    slug: "invisible-chars",
    name: { zh: "不可见字符检测", en: "Invisible Characters" },
    sidebarName: { en: "Invisible Chars" },
    categoryId: "text-docs",
    rendererId: "text",
    tags: ["invisible", "whitespace", "空白字符"],
  },
  {
    id: "timestamp",
    slug: "timestamp-converter",
    name: { zh: "时间戳转换", en: "Timestamp Converter" },
    sidebarName: { en: "Timestamp" },
    categoryId: "numeric",
    rendererId: "converters",
    tags: ["timestamp", "date", "时间戳", "日期"],
  },
  {
    id: "base-convert",
    slug: "base-converter",
    name: { zh: "进制转换", en: "Base Converter" },
    categoryId: "numeric",
    rendererId: "converters",
    tags: ["base", "radix", "进制", "转换"],
  },
  {
    id: "storage-converter",
    slug: "storage-converter",
    name: { zh: "存储容量换算", en: "Storage Converter" },
    categoryId: "numeric",
    rendererId: "converters",
    tags: ["storage", "kb", "mb", "gb", "容量", "单位"],
  },
  {
    id: "binary-calc",
    slug: "binary-calculator",
    name: { zh: "二进制计算器", en: "Binary Calculator" },
    categoryId: "numeric",
    rendererId: "calculation",
    tags: ["binary", "calculator", "二进制", "计算"],
  },
  {
    id: "hex-calc",
    slug: "hex-calculator",
    name: { zh: "十六进制计算器", en: "Hex Calculator" },
    categoryId: "numeric",
    rendererId: "calculation",
    tags: ["hex", "hexadecimal", "十六进制", "计算"],
  },
  {
    id: "octal-calc",
    slug: "octal-calculator",
    name: { zh: "八进制计算器", en: "Octal Calculator" },
    categoryId: "numeric",
    rendererId: "calculation",
    tags: ["octal", "八进制", "计算"],
  },
  {
    id: "complement-calc",
    slug: "complement-calculator",
    name: { zh: "补码反码计算", en: "Complement Calculator" },
    sidebarName: { en: "Complements" },
    categoryId: "numeric",
    rendererId: "calculation",
    tags: ["complement", "ones complement", "twos complement", "补码", "反码"],
  },
  {
    id: "scientific-notation",
    slug: "scientific-notation",
    name: { zh: "科学记数法", en: "Scientific Notation" },
    sidebarName: { en: "Scientific Form" },
    categoryId: "numeric",
    rendererId: "calculation",
    tags: ["scientific notation", "指数", "科学记数法"],
  },
  {
    id: "gray-code",
    slug: "gray-code-converter",
    name: { zh: "格雷码转换", en: "Gray Code Converter" },
    sidebarName: { en: "Gray Code" },
    categoryId: "numeric",
    rendererId: "calculation",
    tags: ["gray code", "格雷码", "编码"],
  },
  {
    id: "basic-calculator",
    slug: "calculator",
    name: { zh: "计算器", en: "Calculator" },
    categoryId: "math-random",
    rendererId: "calculation",
    tags: ["calculator", "math", "计算器"],
  },
  {
    id: "pi-calculator",
    slug: "pi-tool",
    name: { zh: "圆周率工具", en: "Pi Tool" },
    categoryId: "math-random",
    rendererId: "math",
    tags: ["pi", "圆周率"],
  },
  {
    id: "gcd-lcm",
    slug: "gcd-lcm",
    name: { zh: "最大公约数/最小公倍数", en: "GCD / LCM" },
    sidebarName: { zh: "最大公约/最小公倍" },
    categoryId: "math-random",
    rendererId: "math",
    tags: ["gcd", "lcm", "最大公约数", "最小公倍数"],
  },
  {
    id: "bitwise",
    slug: "bitwise-operations",
    name: { zh: "二进制位运算", en: "Bitwise Operations" },
    sidebarName: { en: "Bitwise Ops" },
    categoryId: "math-random",
    rendererId: "math",
    tags: ["bitwise", "位运算", "binary"],
  },
  {
    id: "random-generator",
    slug: "random-generator",
    name: { zh: "随机数生成器", en: "Random Generator" },
    sidebarName: { en: "Random Numbers" },
    categoryId: "math-random",
    rendererId: "math",
    tags: ["random", "随机数"],
  },
  {
    id: "prime-generator",
    slug: "prime-generator",
    name: { zh: "质数生成器", en: "Prime Generator" },
    categoryId: "math-random",
    rendererId: "math",
    tags: ["prime", "质数"],
  },
  {
    id: "fibonacci",
    slug: "fibonacci-generator",
    name: { zh: "斐波那契数列", en: "Fibonacci Generator" },
    sidebarName: { en: "Fibonacci" },
    categoryId: "math-random",
    rendererId: "math",
    tags: ["fibonacci", "斐波那契"],
  },
  {
    id: "variance",
    slug: "variance-calculator",
    name: { zh: "方差计算器", en: "Variance Calculator" },
    sidebarName: { en: "Variance" },
    categoryId: "math-random",
    rendererId: "math",
    tags: ["variance", "statistics", "方差", "统计"],
  },
  {
    id: "image-convert",
    slug: "image-format-converter",
    name: { zh: "图片格式转换", en: "Image Format Converter" },
    sidebarName: { en: "Image Converter" },
    categoryId: "image-canvas",
    rendererId: "image",
    tags: ["image", "format", "convert", "jpg", "jpeg", "png", "webp", "avif", "图片", "格式", "转换"],
  },
  {
    id: "image-compress",
    slug: "image-compress",
    name: { zh: "图片压缩", en: "Image Compression" },
    sidebarName: { en: "Compress Image" },
    categoryId: "image-canvas",
    rendererId: "image",
    tags: ["image", "compress", "compression", "jpg", "jpeg", "png", "webp", "avif", "图片", "压缩"],
  },
  {
    id: "batch-image-compress",
    slug: "batch-image-compress",
    name: { zh: "批量图片压缩", en: "Batch Image Compression" },
    sidebarName: { en: "Batch Compress" },
    categoryId: "image-canvas",
    rendererId: "image",
    tags: [
      "image",
      "batch",
      "compress",
      "compression",
      "zip",
      "jpg",
      "jpeg",
      "png",
      "webp",
      "avif",
      "图片",
      "批量",
      "压缩",
      "打包",
    ],
  },
  {
    id: "image-to-pdf",
    slug: "image-to-pdf",
    name: { zh: "图片转PDF", en: "Image to PDF" },
    categoryId: "image-canvas",
    rendererId: "image",
    tags: ["image", "pdf", "jpg", "jpeg", "png", "webp", "图片", "文档", "转换", "合并"],
  },
  {
    id: "pdf-to-image",
    slug: "pdf-to-image",
    name: { zh: "PDF转图片", en: "PDF to Image" },
    categoryId: "image-canvas",
    rendererId: "image",
    tags: ["pdf", "image", "png", "jpg", "jpeg", "webp", "文档", "图片", "转换"],
  },
  {
    id: "image-crop",
    slug: "image-crop",
    name: { zh: "图片裁剪", en: "Image Crop" },
    categoryId: "image-canvas",
    rendererId: "image",
    tags: ["image", "crop", "图片", "裁剪"],
  },
  {
    id: "nine-grid",
    slug: "nine-grid-cutter",
    name: { zh: "九宫格切图", en: "Nine Grid Cutter" },
    categoryId: "image-canvas",
    rendererId: "image",
    tags: ["image", "grid", "nine grid", "九宫格"],
  },
  {
    id: "text-to-image",
    slug: "text-to-image",
    name: { zh: "文字生成图片", en: "Text to Image" },
    categoryId: "image-canvas",
    rendererId: "image",
    tags: ["text to image", "文字图片", "海报"],
  },
  {
    id: "image-resize",
    slug: "image-resize",
    name: { zh: "图片缩放", en: "Image Resize" },
    categoryId: "image-canvas",
    rendererId: "image",
    tags: ["image", "resize", "缩放"],
  },
  {
    id: "image-rotate",
    slug: "image-rotate",
    name: { zh: "图片旋转", en: "Image Rotate" },
    categoryId: "image-canvas",
    rendererId: "image",
    tags: ["image", "rotate", "旋转"],
  },
  {
    id: "image-flip",
    slug: "image-flip",
    name: { zh: "图片翻转", en: "Image Flip" },
    categoryId: "image-canvas",
    rendererId: "image",
    tags: ["image", "flip", "翻转"],
  },
  {
    id: "placeholder-image",
    slug: "placeholder-image",
    name: { zh: "占位图生成", en: "Placeholder Image" },
    sidebarName: { en: "Placeholder" },
    categoryId: "image-canvas",
    rendererId: "image",
    tags: ["placeholder", "占位图", "image"],
  },
  {
    id: "video-mp3",
    slug: "video-to-mp3",
    name: { zh: "视频转MP3", en: "Video to MP3" },
    categoryId: "media-audio",
    rendererId: "media",
    tags: [
      "video",
      "mp3",
      "audio",
      "extract audio",
      "视频",
      "音频",
      "提取",
      "转换",
    ],
  },
  {
    id: "drawing-board",
    slug: "drawing-board",
    name: { zh: "涂鸦绘画板", en: "Drawing Board" },
    categoryId: "image-canvas",
    rendererId: "image",
    tags: ["drawing", "canvas", "paint", "画板", "涂鸦"],
  },
  {
    id: "color-picker",
    slug: "image-color-picker",
    name: { zh: "图片取色器", en: "Color Picker" },
    categoryId: "image-canvas",
    rendererId: "image",
    tags: ["color picker", "取色", "image"],
  },
  {
    id: "ip-validator",
    slug: "ip-validator",
    name: { zh: "IP地址合法性检测", en: "IP Address Validator" },
    sidebarName: { zh: "IP地址校验", en: "IP Validator" },
    categoryId: "network-debug",
    rendererId: "network",
    tags: ["ip", "ipv4", "ipv6", "validator", "validate", "地址", "合法性", "校验", "检测"],
  },
  {
    id: "ip-generator",
    slug: "ip-generator",
    name: { zh: "IP地址生成器", en: "IP Generator" },
    categoryId: "network-debug",
    rendererId: "network",
    tags: ["ip", "ipv4", "ipv6", "地址"],
  },
  {
    id: "ua-generator",
    slug: "user-agent-generator",
    name: { zh: "UserAgent生成器", en: "User Agent Generator" },
    sidebarName: { en: "User Agent Gen" },
    categoryId: "network-debug",
    rendererId: "network",
    tags: ["user agent", "ua", "浏览器标识"],
  },
  {
    id: "mac-generator",
    slug: "mac-address-generator",
    name: { zh: "MAC地址生成器", en: "MAC Address Generator" },
    sidebarName: { en: "MAC Generator" },
    categoryId: "network-debug",
    rendererId: "network",
    tags: ["mac", "address", "mac地址"],
  },
  {
    id: "url-parser",
    slug: "url-parser",
    name: { zh: "URL解析工具", en: "URL Parser" },
    categoryId: "network-debug",
    rendererId: "network",
    tags: ["url", "parser", "query", "解析"],
  },
  {
    id: "url-query-formatter",
    slug: "url-query-formatter",
    name: { zh: "URL GET参数格式化", en: "URL Query Formatter" },
    sidebarName: { zh: "URL参数格式化", en: "URL Parameters" },
    categoryId: "network-debug",
    rendererId: "network",
    tags: ["url", "query", "get", "params", "formatter", "参数", "格式化", "解析"],
  },
  {
    id: "cookie-formatter",
    slug: "cookie-formatter",
    name: { zh: "Cookie格式化", en: "Cookie Formatter" },
    categoryId: "network-debug",
    rendererId: "network",
    tags: ["cookie", "set-cookie", "header", "格式化", "解析"],
  },
  {
    id: "header-formatter",
    slug: "header-formatter",
    name: { zh: "Header格式化", en: "Header Formatter" },
    categoryId: "network-debug",
    rendererId: "network",
    tags: ["header", "http", "request", "response", "格式化", "解析"],
  },
  {
    id: "ip-info",
    slug: "ip-info",
    name: { zh: "IP与浏览器信息", en: "IP and Browser Info" },
    sidebarName: { en: "IP & Browser Info" },
    categoryId: "network-debug",
    rendererId: "network",
    tags: ["ip", "browser", "user agent", "浏览器"],
  },
  {
    id: "color",
    slug: "color-converter",
    name: { zh: "颜色转换器", en: "Color Converter" },
    categoryId: "color-design",
    rendererId: "converters",
    tags: ["color", "hex", "rgb", "hsv", "cmyk", "颜色"],
  },
  {
    id: "rgb-hex",
    slug: "rgb-hex-converter",
    name: { zh: "RGB与HEX互转", en: "RGB and HEX" },
    categoryId: "color-design",
    rendererId: "converters",
    tags: ["rgb", "hex", "颜色"],
  },
  {
    id: "hex-hsv",
    slug: "hex-hsv-converter",
    name: { zh: "HEX与HSV互转", en: "HEX and HSV" },
    categoryId: "color-design",
    rendererId: "colors",
    tags: ["hex", "hsv", "颜色"],
  },
  {
    id: "rgb-hsv",
    slug: "rgb-hsv-converter",
    name: { zh: "RGB与HSV互转", en: "RGB and HSV" },
    categoryId: "color-design",
    rendererId: "colors",
    tags: ["rgb", "hsv", "颜色"],
  },
  {
    id: "rgb-cmyk",
    slug: "rgb-cmyk-converter",
    name: { zh: "RGB与CMYK互转", en: "RGB and CMYK" },
    categoryId: "color-design",
    rendererId: "colors",
    tags: ["rgb", "cmyk", "颜色"],
  },
  {
    id: "hex-cmyk",
    slug: "hex-cmyk-converter",
    name: { zh: "HEX与CMYK互转", en: "HEX and CMYK" },
    categoryId: "color-design",
    rendererId: "colors",
    tags: ["hex", "cmyk", "颜色"],
  },
  {
    id: "hsv-cmyk",
    slug: "hsv-cmyk-converter",
    name: { zh: "HSV与CMYK互转", en: "HSV and CMYK" },
    categoryId: "color-design",
    rendererId: "colors",
    tags: ["hsv", "cmyk", "颜色"],
  },
  {
    id: "invert-color",
    slug: "invert-color",
    name: { zh: "相反颜色计算", en: "Invert Color" },
    categoryId: "color-design",
    rendererId: "colors",
    tags: ["invert color", "complementary", "反色", "颜色"],
  },
  {
    id: "gradient-generator",
    slug: "css-gradient-generator",
    name: { zh: "CSS渐变生成器", en: "CSS Gradient Generator" },
    sidebarName: { en: "CSS Gradients" },
    categoryId: "color-design",
    rendererId: "colors",
    tags: ["gradient", "css", "渐变", "颜色"],
  },
  {
    id: "sql-formatter",
    slug: "sql-formatter",
    name: { zh: "SQL格式化", en: "SQL Formatter" },
    categoryId: "text-docs",
    rendererId: "sql-formatter",
    tags: ["sql", "mysql", "postgresql", "sqlite", "formatter", "格式化", "数据库"],
  },
  {
    id: "cron",
    slug: "cron-expression",
    name: { zh: "Cron表达式", en: "Cron Expression" },
    categoryId: "network-debug",
    rendererId: "cron",
    tags: ["cron", "crontab", "quartz", "schedule", "定时任务", "表达式", "时区"],
  },
  {
    id: "file-hash",
    slug: "file-hash",
    name: { zh: "文件哈希校验", en: "File Hash Checker" },
    categoryId: "security",
    rendererId: "file-hash",
    tags: ["file", "hash", "checksum", "md5", "sha256", "sha512", "文件", "哈希", "摘要", "校验"],
  },
  {
    id: "table-json",
    slug: "excel-csv-to-json",
    name: { zh: "Excel/CSV转JSON", en: "Excel / CSV to JSON" },
    categoryId: "data-json",
    rendererId: "table-json",
    tags: ["excel", "csv", "xlsx", "json", "table", "表格", "转换"],
  },
  {
    id: "javascript-formatter",
    slug: "javascript-formatter",
    name: { zh: "JavaScript格式化与压缩", en: "JavaScript Formatter & Minifier" },
    sidebarName: { zh: "JS格式化与压缩", en: "JS Formatter / Minifier" },
    categoryId: "text-docs",
    rendererId: "javascript-formatter",
    tags: ["javascript", "js", "formatter", "minify", "格式化", "压缩", "代码"],
  },
  {
    id: "image-watermark",
    slug: "image-watermark",
    name: { zh: "图片加水印", en: "Image Watermark" },
    categoryId: "image-canvas",
    rendererId: "image-watermark",
    tags: ["image", "watermark", "logo", "图片", "水印", "文字", "平铺"],
  },
  {
    id: "yaml-editor",
    slug: "yaml-editor",
    name: { zh: "YAML校验与格式化", en: "YAML Validator & Formatter" },
    sidebarName: { en: "YAML Validator" },
    categoryId: "data-json",
    rendererId: "source-code",
    tags: ["yaml", "yml", "json", "docker", "kubernetes", "ci", "校验", "格式化", "配置"],
  },
  {
    id: "html-formatter",
    slug: "html-formatter",
    name: { zh: "HTML格式化与压缩", en: "HTML Formatter & Minifier" },
    sidebarName: { en: "HTML Formatter" },
    categoryId: "text-docs",
    rendererId: "source-code",
    tags: ["html", "formatter", "minify", "格式化", "压缩", "代码", "网页"],
  },
  {
    id: "css-formatter",
    slug: "css-formatter",
    name: { zh: "CSS格式化与压缩", en: "CSS Formatter & Minifier" },
    sidebarName: { en: "CSS Formatter" },
    categoryId: "text-docs",
    rendererId: "source-code",
    tags: ["css", "formatter", "minify", "格式化", "压缩", "样式"],
  },
  {
    id: "qr-reader",
    slug: "qr-code-reader",
    name: { zh: "二维码识别", en: "QR Code Reader" },
    categoryId: "image-canvas",
    rendererId: "qr-reader",
    tags: ["qr", "qrcode", "decode", "reader", "二维码", "识别", "解码", "截图"],
  },
  {
    id: "subnet-calculator",
    slug: "subnet-calculator",
    name: { zh: "IPv4子网计算器", en: "IPv4 Subnet Calculator" },
    categoryId: "network-debug",
    rendererId: "subnet-calculator",
    tags: ["ipv4", "subnet", "cidr", "mask", "子网", "掩码", "网段", "网络"],
  },
  {
    id: "html-to-markdown",
    slug: "html-to-markdown",
    name: { zh: "HTML转Markdown", en: "HTML to Markdown" },
    categoryId: "text-docs",
    rendererId: "html-to-markdown",
    tags: ["html", "markdown", "md", "转换", "文档", "富文本"],
  },
  {
    id: "chinese-converter",
    slug: "simplified-traditional",
    name: { zh: "简繁体转换", en: "Simplified ⇄ Traditional" },
    sidebarName: { en: "Chinese Variants" },
    categoryId: "text-docs",
    rendererId: "chinese-converter",
    tags: ["简繁转换", "繁体", "简体", "traditional", "simplified", "opencc", "转换"],
  },
  {
    id: "fullwidth-converter",
    slug: "full-half-converter",
    name: { zh: "全角半角转换", en: "Full-width ⇄ Half-width" },
    sidebarName: { en: "Full/Half Width" },
    categoryId: "text-docs",
    rendererId: "fullwidth-converter",
    tags: ["全角", "半角", "fullwidth", "halfwidth", "字符", "转换"],
  },
  {
    id: "pinyin",
    slug: "pinyin-converter",
    name: { zh: "汉字转拼音", en: "Chinese to Pinyin" },
    categoryId: "text-docs",
    rendererId: "pinyin",
    tags: ["拼音", "pinyin", "汉字", "多音字", "声调", "转换"],
  },
  {
    id: "rmb-uppercase",
    slug: "rmb-uppercase",
    name: { zh: "人民币大写转换", en: "RMB Uppercase" },
    categoryId: "numeric",
    rendererId: "rmb-uppercase",
    tags: ["人民币", "大写", "金额", "rmb", "cny", "财务", "转换"],
  },
  {
    id: "barcode-generator",
    slug: "barcode-generator",
    name: { zh: "条形码生成器", en: "Barcode Generator" },
    categoryId: "security",
    rendererId: "barcode-generator",
    tags: ["barcode", "code128", "ean13", "upc", "code39", "条形码", "条码", "生成"],
  },
  {
    id: "ico-generator",
    slug: "ico-generator",
    name: { zh: "ICO图标生成器", en: "ICO Generator" },
    categoryId: "image-canvas",
    rendererId: "ico-generator",
    tags: ["ico", "favicon", "png", "图标", "网站图标", "转换"],
  },
  {
    id: "svg-optimizer",
    slug: "svg-optimizer",
    name: { zh: "SVG压缩", en: "SVG Optimizer" },
    categoryId: "image-canvas",
    rendererId: "svg-optimizer",
    tags: ["svg", "svgo", "optimize", "矢量", "压缩", "优化"],
  },
  {
    id: "curl-to-code",
    slug: "curl-to-code",
    name: { zh: "cURL转代码", en: "cURL to Code" },
    categoryId: "network-debug",
    rendererId: "developer-converter",
    tags: ["curl", "fetch", "python", "requests", "node", "http", "codegen", "代码生成", "接口"],
  },
  {
    id: "json-to-sql",
    slug: "json-to-sql",
    name: { zh: "JSON转SQL", en: "JSON to SQL" },
    categoryId: "data-json",
    rendererId: "developer-converter",
    tags: ["json", "sql", "mysql", "postgresql", "sqlite", "insert", "create table", "建表", "转换"],
  },
  {
    id: "json-to-schema",
    slug: "json-to-json-schema",
    name: { zh: "JSON转JSON Schema", en: "JSON to JSON Schema" },
    sidebarName: { zh: "JSON转Schema", en: "JSON to Schema" },
    categoryId: "data-json",
    rendererId: "developer-converter",
    tags: ["json", "schema", "json schema", "draft-07", "codegen", "代码生成", "校验"],
  },
  {
    id: "xml-json-converter",
    slug: "xml-json-converter",
    name: { zh: "XML-JSON互转", en: "XML ⇄ JSON" },
    sidebarName: { en: "XML / JSON" },
    categoryId: "data-json",
    rendererId: "xml-json",
    tags: ["xml", "json", "xml2json", "json2xml", "互转", "转换"],
  },
  {
    id: "gzip",
    slug: "gzip",
    name: { zh: "Gzip压缩解压", en: "Gzip Compress & Decompress" },
    categoryId: "encoding",
    rendererId: "gzip",
    tags: ["gzip", "compress", "decompress", "base64", "zlib", "压缩", "解压"],
  },
  {
    id: "java-formatter",
    slug: "java-formatter",
    name: { zh: "Java代码格式化", en: "Java Formatter" },
    categoryId: "text-docs",
    rendererId: "java-formatter",
    tags: ["java", "formatter", "beautifier", "format", "代码", "格式化", "缩进"],
  },
  {
    id: "json-generator",
    slug: "json-generator",
    name: { zh: "JSON随机生成器", en: "Random JSON Generator" },
    categoryId: "data-json",
    rendererId: "json-generator",
    tags: ["json", "generator", "random", "mock", "测试数据", "随机", "生成器"],
  },
  {
    id: "runjs",
    slug: "runjs",
    name: { zh: "RunJS在线编辑器", en: "RunJS Online Editor" },
    categoryId: "text-docs",
    rendererId: "runjs",
    tags: ["runjs", "html", "css", "javascript", "js", "在线运行", "代码编辑器", "预览", "console", "控制台"],
  },
  {
    id: "xpath",
    slug: "xpath",
    name: { zh: "XPath在线测试", en: "XPath Tester" },
    categoryId: "data-json",
    rendererId: "xpath",
    tags: ["xpath", "xml", "html", "节点", "属性", "表达式", "测试", "selector", "查询"],
  },
  {
    id: "rsa-tool",
    slug: "rsa-tool",
    name: { zh: "RSA加解密", en: "RSA Encrypt & Sign" },
    sidebarName: { zh: "RSA加解密", en: "RSA Encrypt/Sign" },
    categoryId: "security",
    rendererId: "rsa-tool",
    tags: ["rsa", "rsa2", "pkcs1", "pkcs8", "oaep", "pem", "encrypt", "decrypt", "sign", "verify", "公钥", "私钥", "加密", "解密", "签名"],
  },
  {
    id: "properties-yaml",
    slug: "properties-yaml",
    name: { zh: "Properties与YAML互转", en: "Properties ⇄ YAML" },
    sidebarName: { zh: "Properties/YAML", en: "Properties / YAML" },
    categoryId: "data-json",
    rendererId: "properties-yaml",
    tags: ["properties", "yaml", "yml", "spring", "springboot", "config", "互转", "转换", "配置"],
  },
  {
    id: "image-exif",
    slug: "image-exif",
    name: { zh: "图片EXIF查看与清除", en: "EXIF Viewer & Stripper" },
    sidebarName: { zh: "EXIF查看清除", en: "EXIF Viewer" },
    categoryId: "image-canvas",
    rendererId: "image-exif",
    tags: ["exif", "gps", "photo", "metadata", "privacy", "jpeg", "webp", "图片", "元数据", "照片", "隐私", "清除"],
  },
  {
    id: "sql-to-entity",
    slug: "sql-to-entity",
    name: { zh: "SQL转实体类", en: "SQL to Entity" },
    sidebarName: { zh: "SQL转实体类", en: "SQL to Entity" },
    categoryId: "data-json",
    rendererId: "sql-to-entity",
    tags: ["sql", "ddl", "pojo", "java", "lombok", "jpa", "mybatis", "go", "typescript", "csharp", "python", "实体类", "建表"],
  },
  {
    id: "php-serialize",
    slug: "php-serialize",
    name: { zh: "PHP序列化与反序列化", en: "PHP Serialize & Unserialize" },
    sidebarName: { zh: "PHP序列化", en: "PHP Serialize" },
    categoryId: "data-json",
    rendererId: "php-serialize",
    tags: ["php", "serialize", "unserialize", "json", "redis", "序列化", "反序列化"],
  },
  {
    id: "hex-codec",
    slug: "hex-codec",
    name: { zh: "Hex十六进制编解码", en: "Hex String Converter" },
    sidebarName: { zh: "Hex编解码", en: "Hex Converter" },
    categoryId: "encoding",
    rendererId: "hex-codec",
    tags: ["hex", "hexadecimal", "utf8", "gbk", "十六进制", "编码", "解码", "字符串"],
  },
  {
    id: "base58-codec",
    slug: "base58-codec",
    name: { zh: "Base58/Base62编解码", en: "Base58 & Base62 Codec" },
    sidebarName: { zh: "Base58/62", en: "Base58 / 62" },
    categoryId: "encoding",
    rendererId: "base58-codec",
    tags: ["base58", "base58check", "base62", "bitcoin", "shorturl", "编码", "解码"],
  },
  {
    id: "file-base64",
    slug: "file-base64",
    name: { zh: "任意文件与Base64互转", en: "File & Base64 Converter" },
    sidebarName: { zh: "文件Base64", en: "File Base64" },
    categoryId: "encoding",
    rendererId: "file-base64",
    tags: ["file", "base64", "datauri", "woff2", "pdf", "magic bytes", "文件转base64", "base64还原"],
  },
  {
    id: "bcrypt-tool",
    slug: "bcrypt-tool",
    name: { zh: "Bcrypt加密与校验", en: "Bcrypt Hash & Verify" },
    sidebarName: { zh: "Bcrypt加密", en: "Bcrypt Tool" },
    categoryId: "security",
    rendererId: "bcrypt-tool",
    tags: ["bcrypt", "password", "hash", "salt", "verify", "2b", "2a", "密码加密", "校验"],
  },
  {
    id: "crc-calculator",
    slug: "crc-calculator",
    name: { zh: "CRC32/CRC16校验计算", en: "CRC32 & CRC16 Calculator" },
    sidebarName: { zh: "CRC32/CRC16", en: "CRC32 / CRC16" },
    categoryId: "security",
    rendererId: "crc-calculator",
    tags: ["crc", "crc32", "crc32c", "crc16", "modbus", "ccitt", "xmodem", "checksum", "校验"],
  },
  {
    id: "ua-parser",
    slug: "ua-parser",
    name: { zh: "UserAgent在线解析", en: "User-Agent Parser" },
    sidebarName: { zh: "UA解析", en: "UA Parser" },
    categoryId: "network-debug",
    rendererId: "ua-parser",
    tags: ["user-agent", "ua", "browser", "os", "device", "bot", "解析", "浏览器"],
  },
  {
    id: "css-flex-generator",
    slug: "css-flex-generator",
    name: { zh: "CSS Flex布局生成器", en: "CSS Flex Generator" },
    sidebarName: { zh: "Flex生成器", en: "Flex Generator" },
    categoryId: "color-design",
    rendererId: "css-flex-generator",
    tags: ["css", "flex", "flexbox", "layout", "布局", "可视化", "生成器"],
  },
  {
    id: "css-shadow-glass",
    slug: "css-shadow-glass",
    name: { zh: "CSS毛玻璃与阴影圆角", en: "CSS Glass, Shadow & Radius" },
    sidebarName: { zh: "毛玻璃与阴影", en: "Glass & Shadow" },
    categoryId: "color-design",
    rendererId: "css-shadow-glass",
    tags: ["css", "glassmorphism", "box-shadow", "border-radius", "毛玻璃", "阴影", "圆角"],
  },
  {
    id: "lunar-calendar",
    slug: "lunar-calendar",
    name: { zh: "公历农历互转", en: "Lunar Calendar Converter" },
    sidebarName: { en: "Lunar Calendar" },
    categoryId: "numeric",
    rendererId: "lunar-calendar",
    tags: ["lunar", "calendar", "农历", "阴历", "阳历", "公历", "干支", "生肖", "闰月", "转换"],
  },
  {
    id: "websocket-tester",
    slug: "websocket-tester",
    name: { zh: "WebSocket在线测试", en: "WebSocket Tester" },
    sidebarName: { zh: "WebSocket测试" },
    categoryId: "network-debug",
    rendererId: "websocket-tester",
    tags: ["websocket", "ws", "wss", "socket", "实时", "调试", "测试", "连接", "消息"],
  },
  {
    id: "keycode",
    slug: "keycode",
    name: { zh: "键盘按键值查询", en: "KeyCode Lookup" },
    sidebarName: { zh: "KeyCode键值", en: "KeyCode" },
    categoryId: "network-debug",
    rendererId: "keycode",
    tags: ["keycode", "key code", "keyboard", "key", "code", "按键", "键盘", "快捷键", "ascii"],
  },
  {
    id: "cubic-bezier",
    slug: "cubic-bezier",
    name: { zh: "CSS贝塞尔曲线", en: "Cubic Bezier Generator" },
    sidebarName: { zh: "贝塞尔曲线", en: "Bezier Curve" },
    categoryId: "color-design",
    rendererId: "cubic-bezier",
    tags: ["css", "cubic-bezier", "bezier", "easing", "animation", "transition", "缓动", "贝塞尔", "动画"],
  },
  {
    id: "id-card-validator",
    slug: "id-card-validator",
    name: { zh: "身份证号码校验", en: "ID Card Validator" },
    sidebarName: { zh: "身份证校验", en: "ID Card Check" },
    categoryId: "text-docs",
    rendererId: "id-card-validator",
    tags: ["id card", "身份证", "校验", "check digit", "归属地", "生日", "批量", "validator"],
  },
  {
    id: "http-status",
    slug: "http-status",
    name: { zh: "HTTP状态码查询", en: "HTTP Status Code Lookup" },
    sidebarName: { zh: "HTTP状态码", en: "HTTP Status" },
    categoryId: "network-debug",
    rendererId: "http-status",
    tags: ["http", "status code", "状态码", "404", "500", "301", "302", "response", "响应码"],
  },
  {
    id: "unit-converter",
    slug: "unit-converter",
    name: { zh: "单位换算", en: "Unit Converter" },
    sidebarName: { zh: "单位换算", en: "Unit Convert" },
    categoryId: "numeric",
    rendererId: "unit-converter",
    tags: ["unit", "convert", "单位换算", "长度", "重量", "温度", "面积", "体积", "速度", "压力", "功率", "角度"],
  },
  {
    id: "coordinate-converter",
    slug: "coordinate-converter",
    name: { zh: "经纬度转换", en: "Coordinate Converter" },
    sidebarName: { zh: "经纬度转换", en: "Coordinate" },
    categoryId: "numeric",
    rendererId: "coordinate-converter",
    tags: ["coordinate", "latitude", "longitude", "dms", "经纬度", "度分秒", "十进制", "坐标", "gps"],
  },
  {
    id: "port-reference",
    slug: "port-reference",
    name: { zh: "常用端口对照表", en: "Common Port Reference" },
    sidebarName: { zh: "端口对照", en: "Ports" },
    categoryId: "network-debug",
    rendererId: "port-reference",
    tags: ["port", "tcp", "udp", "端口", "端口号", "对照表", "常用端口", "服务端口"],
  },
  {
    id: "stopwatch",
    slug: "stopwatch",
    name: { zh: "在线秒表", en: "Online Stopwatch" },
    sidebarName: { zh: "秒表", en: "Stopwatch" },
    categoryId: "numeric",
    rendererId: "stopwatch",
    tags: ["stopwatch", "timer", "countdown", "秒表", "计时器", "倒计时", "计次", "在线秒表"],
  },
  {
    id: "special-symbols",
    slug: "special-symbols",
    name: { zh: "特殊符号大全", en: "Special Symbols" },
    sidebarName: { zh: "特殊符号", en: "Symbols" },
    categoryId: "text-docs",
    rendererId: "special-symbols",
    tags: ["symbol", "special characters", "特殊符号", "符号大全", "箭头", "星座", "网名符号", "复制"],
  },
  {
    id: "usd-uppercase",
    slug: "usd-uppercase",
    name: { zh: "美元大写转换", en: "USD Amount in Words" },
    sidebarName: { zh: "美元大写", en: "USD Words" },
    categoryId: "numeric",
    rendererId: "usd-uppercase",
    tags: ["usd", "dollar", "check", "amount in words", "美元大写", "支票", "数字转英文", "金额大写"],
  },
  {
    id: "ppi-calculator",
    slug: "ppi-calculator",
    name: { zh: "屏幕PPI计算器", en: "Screen PPI Calculator" },
    sidebarName: { zh: "屏幕PPI", en: "Screen PPI" },
    categoryId: "numeric",
    rendererId: "ppi-calculator",
    tags: ["ppi", "dpi", "pixel density", "屏幕ppi", "像素密度", "点距", "分辨率", "显示器"],
  },
  {
    id: "chart-generator",
    slug: "chart-generator",
    name: { zh: "在线图表生成", en: "Chart Generator" },
    sidebarName: { zh: "图表生成", en: "Charts" },
    categoryId: "data-json",
    rendererId: "chart-generator",
    tags: ["chart", "bar chart", "line chart", "pie chart", "scatter", "radar", "图表", "柱状图", "折线图", "饼图", "散点图", "雷达图", "在线图表生成"],
  },
  {
    id: "ascii-art",
    slug: "ascii-art",
    name: { zh: "ASCII艺术字生成", en: "ASCII Art Generator" },
    sidebarName: { zh: "ASCII艺术字", en: "ASCII Art" },
    categoryId: "text-docs",
    rendererId: "ascii-art",
    tags: ["ascii art", "figlet", "ascii", "艺术字", "字符画", "ascii艺术字", "figlet字体", "在线生成"],
  },
  {
    id: "physical-unit-converter",
    slug: "physical-unit-converter",
    name: { zh: "工程与时间单位换算", en: "Engineering & Time Units" },
    sidebarName: { zh: "工程时间换算", en: "Eng & Time Units" },
    categoryId: "numeric",
    rendererId: "physical-unit-converter",
    tags: ["unit", "converter", "time", "mach", "length", "weight", "temperature", "单位", "换算", "时间", "工程"],
  },
  {
    id: "gif-tool",
    slug: "gif-tool",
    name: { zh: "GIF制作与拆帧", en: "GIF Maker & Splitter" },
    sidebarName: { zh: "GIF制作拆帧", en: "GIF Maker" },
    categoryId: "image-canvas",
    rendererId: "gif-tool",
    tags: ["gif", "maker", "split", "frames", "animation", "动图", "合成", "拆帧", "图片"],
  },
  {
    id: "zip-tool",
    slug: "zip-tool",
    name: { zh: "ZIP在线解压与打包", en: "ZIP Explorer & Packager" },
    sidebarName: { zh: "ZIP解压打包", en: "ZIP Explorer" },
    categoryId: "encoding",
    rendererId: "zip-tool",
    tags: ["zip", "unzip", "extract", "archive", "compress", "解压", "打包", "压缩包"],
  },
  {
    id: "json-chart-studio",
    slug: "json-chart-studio",
    name: { zh: "JSON/CSV图表工坊", en: "JSON & CSV Chart Studio" },
    sidebarName: { zh: "JSON图表工坊", en: "Chart Studio" },
    categoryId: "data-json",
    rendererId: "json-chart-studio",
    tags: ["chart", "json", "csv", "donut", "stacked", "area", "radar", "svg", "图表", "环形图", "堆叠图"],
  },
  {
    id: "timer-stopwatch",
    slug: "timer-stopwatch",
    name: { zh: "在线倒计时与番茄钟", en: "Countdown & Pomodoro Timer" },
    sidebarName: { zh: "倒计时番茄钟", en: "Countdown Timer" },
    categoryId: "numeric",
    rendererId: "timer-stopwatch",
    tags: ["timer", "stopwatch", "countdown", "pomodoro", "lap", "倒计时", "秒表", "计时器", "番茄钟"],
  },
  {
    id: "css-unit-converter",
    slug: "css-unit-converter",
    name: { zh: "CSS单位换算(px/rem/vw)", en: "CSS Unit Converter" },
    sidebarName: { zh: "CSS单位换算", en: "CSS Units" },
    categoryId: "color-design",
    rendererId: "css-unit-converter",
    tags: ["css", "px", "rem", "em", "vw", "vh", "rpx", "pt", "responsive", "像素", "单位换算", "移动端适配"],
  },
  {
    id: "svg-editor",
    slug: "svg-editor",
    name: { zh: "SVG在线编辑与预览", en: "SVG Editor & Preview" },
    sidebarName: { zh: "SVG编辑预览", en: "SVG Editor" },
    categoryId: "image-canvas",
    rendererId: "svg-editor",
    tags: ["svg", "editor", "preview", "vector", "png", "jsx", "data uri", "矢量", "编辑器", "预览"],
  },
  {
    id: "color-palettes",
    slug: "color-palettes",
    name: { zh: "传统色彩与Web配色", en: "Traditional & Web Color Palettes" },
    sidebarName: { zh: "传统色配色", en: "Color Palettes" },
    categoryId: "color-design",
    rendererId: "color-palettes",
    tags: ["color", "chinese color", "japanese color", "web safe", "wcag", "contrast", "中国传统色", "日本传统色", "安全色", "配色"],
  },
  {
    id: "mime-type-lookup",
    slug: "mime-type-lookup",
    name: { zh: "MIME Type与HTTP头速查", en: "MIME Type & HTTP Headers" },
    sidebarName: { zh: "MIME与HTTP头", en: "MIME & Headers" },
    categoryId: "network-debug",
    rendererId: "mime-type-lookup",
    tags: ["mime", "content-type", "http", "header", "cors", "cache", "nginx", "文件类型", "请求头", "响应头"],
  },
  {
    id: "robots-txt-generator",
    slug: "robots-txt-generator",
    name: { zh: "Robots.txt生成与检测", en: "Robots.txt Generator & Tester" },
    sidebarName: { zh: "Robots.txt工具", en: "Robots.txt" },
    categoryId: "network-debug",
    rendererId: "robots-txt-generator",
    tags: ["robots.txt", "seo", "crawler", "googlebot", "baiduspider", "gptbot", "sitemap", "爬虫", "搜索引擎"],
  },
  {
    id: "ip-int-converter",
    slug: "ip-int-converter",
    name: { zh: "IP与数字互转", en: "IP & Integer Converter" },
    sidebarName: { zh: "IP转数字", en: "IP ↔ Int" },
    categoryId: "network-debug",
    rendererId: "ip-int-converter",
    tags: ["ip", "ip2int", "int2ip", "ipv4", "ipv6", "inet_aton", "integer", "hex", "IP转数字", "数字转IP"],
  },
  {
    id: "bandwidth-calculator",
    slug: "bandwidth-calculator",
    name: { zh: "带宽与下载速度计算器", en: "Bandwidth & Transfer Calculator" },
    sidebarName: { zh: "带宽计算器", en: "Bandwidth Calc" },
    categoryId: "network-debug",
    rendererId: "bandwidth-calculator",
    tags: ["bandwidth", "mbps", "gbps", "download", "transfer", "traffic", "cdn", "带宽", "网速", "下载时间"],
  },
  {
    id: "torrent-to-magnet",
    slug: "torrent-to-magnet",
    name: { zh: "种子转磁力链", en: "Torrent to Magnet Converter" },
    sidebarName: { zh: "种子转磁力链", en: "Torrent → Magnet" },
    categoryId: "encoding",
    rendererId: "torrent-to-magnet",
    tags: ["torrent", "magnet", "btih", "bencode", "infohash", "种子", "磁力链", "BT"],
  },
  {
    id: "thunder-url",
    slug: "thunder-url",
    name: { zh: "迅雷/快车/旋风链接转换", en: "Thunder / FlashGet URL Codec" },
    sidebarName: { zh: "迅雷链接转换", en: "Thunder URL" },
    categoryId: "encoding",
    rendererId: "thunder-url",
    tags: ["thunder", "flashget", "qqdl", "ed2k", "url", "迅雷", "快车", "旋风", "下载链接"],
  },
  {
    id: "htpasswd-generator",
    slug: "htpasswd-generator",
    name: { zh: "htpasswd生成器与校验", en: "htpasswd Generator & Verifier" },
    sidebarName: { zh: "htpasswd生成", en: "htpasswd Gen" },
    categoryId: "security",
    rendererId: "htpasswd-generator",
    tags: ["htpasswd", "nginx", "apache", "apr1", "bcrypt", "basic auth", "密码", "认证"],
  },
  {
    id: "json-php-array",
    slug: "json-php-array",
    name: { zh: "JSON与PHP数组互转", en: "JSON & PHP Array Converter" },
    sidebarName: { zh: "JSON转PHP数组", en: "JSON ↔ PHP Array" },
    categoryId: "data-json",
    rendererId: "json-php-array",
    tags: ["json", "php", "array", "laravel", "converter", "PHP数组", "互转"],
  },
  {
    id: "csv-to-table",
    slug: "csv-to-table",
    name: { zh: "CSV/TSV转HTML与Markdown表格", en: "CSV/TSV to HTML & Markdown Table" },
    sidebarName: { zh: "CSV转表格", en: "CSV → Table" },
    categoryId: "data-json",
    rendererId: "csv-to-table",
    tags: ["csv", "tsv", "excel", "html table", "markdown table", "latex", "ascii", "表格转换"],
  },
  {
    id: "html-to-js",
    slug: "html-to-js",
    name: { zh: "HTML转JS与多语言字符串", en: "HTML to JS & String Builder" },
    sidebarName: { zh: "HTML转JS", en: "HTML ↔ JS" },
    categoryId: "text-docs",
    rendererId: "html-to-js",
    tags: ["html", "js", "javascript", "writeln", "string builder", "sql in", "字符串拼接", "转义"],
  },
  {
    id: "serial-number-generator",
    slug: "serial-number-generator",
    name: { zh: "序列号与流水号生成器", en: "Serial & Promo Code Generator" },
    sidebarName: { zh: "序列号生成", en: "Serial Gen" },
    categoryId: "text-docs",
    rendererId: "serial-number-generator",
    tags: ["serial", "promo code", "coupon", "license", "luhn", "流水号", "序列号", "兑换码", "卡密"],
  },
  {
    id: "emoji-picker",
    slug: "emoji-picker",
    name: { zh: "Emoji表情符号大全", en: "Emoji Picker & Unicode Lookup" },
    sidebarName: { zh: "Emoji大全", en: "Emoji Picker" },
    categoryId: "text-docs",
    rendererId: "emoji-picker",
    tags: ["emoji", "unicode", "emoticon", "html entity", "表情符号", "颜文字", "复制"],
  },
  {
    id: "file-magic-bytes",
    slug: "file-magic-bytes",
    name: { zh: "文件真实格式识别与Magic Bytes", en: "File Signature & Magic Bytes" },
    sidebarName: { zh: "文件魔数识别", en: "Magic Bytes" },
    categoryId: "encoding",
    rendererId: "file-magic-bytes",
    tags: ["magic bytes", "file signature", "hex", "header", "mime", "文件格式识别", "文件头", "魔数"],
  },
  {
    id: "disk-partition-calculator",
    slug: "disk-partition-calculator",
    name: { zh: "硬盘整数分区计算器", en: "Disk Integer Partition Calculator" },
    sidebarName: { zh: "硬盘整数分区", en: "Disk Partition" },
    categoryId: "numeric",
    rendererId: "disk-partition-calculator",
    tags: ["disk", "partition", "ntfs", "fat32", "ssd", "gb", "mb", "硬盘分区", "整数分区"],
  },
  {
    id: "health-calculator",
    slug: "health-calculator",
    name: { zh: "健康指数计算器(BMI/BMR)", en: "Health Calculator (BMI/BMR/TDEE)" },
    sidebarName: { zh: "BMI/BMR计算", en: "BMI & BMR" },
    categoryId: "numeric",
    rendererId: "health-calculator",
    tags: ["bmi", "bmr", "tdee", "health", "calorie", "whr", "健康指数", "基础代谢", "体脂"],
  },
  {
    id: "image-rounded-corners",
    slug: "image-rounded-corners",
    name: { zh: "图片切圆角与圆形头像", en: "Image Rounded Corners & Avatar" },
    sidebarName: { zh: "图片切圆角", en: "Rounded Image" },
    categoryId: "image-canvas",
    rendererId: "image-rounded-corners",
    tags: ["image", "rounded", "border-radius", "circle", "avatar", "squircle", "图片切圆角", "圆形头像"],
  },
  {
    id: "signature-extractor",
    slug: "signature-extractor",
    name: { zh: "手写签名提取(透明底)", en: "Handwritten Signature Extractor" },
    sidebarName: { zh: "手写签名提取", en: "Signature PNG" },
    categoryId: "image-canvas",
    rendererId: "signature-extractor",
    tags: ["signature", "transparent", "png", "remove background", "手写签名", "电子签名", "去白底"],
  },
];

const DISPLAY_GROUP_BY_ID = Object.fromEntries(
  DISPLAY_GROUPS.map((category) => [category.id, category]),
);

const TOOL_SEO_OVERRIDES = {
  ...LOCAL_TOOL_SEO,
  ...SOURCE_TOOL_SEO,
  ...BATCH_FOUR_TOOL_SEO,
  ...ASSET_TOOL_SEO,
  ...DEVELOPER_TOOL_SEO,
  ...REPLICA_TOOL_SEO,
  ...JAVA_JSON_TOOL_SEO,
  ...BEJSON_REPLICA_SEO,
  ...BEJSON_TEN_SEO,
  ...BEJSON_FIVE_SEO,
  ...BEJSON_THREE_SEO,
  ...BEJSON_SEVEN_SEO,
  ...BEJSON_TWO_SEO,
  ...BEJSON_BATCH6_SEO,
  ...BEJSON_BATCH7_SEO,
  ...BEJSON_BATCH8_SEO,
  "chinese-converter": {
    zh: {
      metaTitle: "简繁体转换在线工具 - 简体繁体中文互转",
      metaDescription: "基于 OpenCC 词库的简繁体转换在线工具，支持简体转繁体（通用/港澳）与繁体转简体，词组级别处理一简对多繁，实时转换、复制或下载，内容仅在浏览器本地处理。",
      intro: [
        "输入简体或繁体中文，实时完成简繁互转。转换基于 OpenCC 词库在浏览器本地运行，支持词组级别的一简对多繁处理，例如“头发”转换为“頭髮”、“后面”转换为“後面”。",
        "提供简体转繁体（通用）、简体转繁体（港澳）和繁体转简体三个方向，可一键交换结果并反向转换，适合对照检查。",
      ],
      useCases: [
        "把简体文档、文案或字幕转换为繁体，面向港澳台读者发布。",
        "将繁体网页内容、古籍摘录转回简体，便于阅读和检索。",
        "对照检查简繁两个版本，确认专有名词和异体字的转换结果。",
      ],
      steps: [
        "选择转换方向，输入或粘贴文本，转换会实时完成。",
        "核对结果，必要时使用“交换并反向转换”对照检查。",
        "复制结果或下载 TXT 文件。",
      ],
      processingNote: "文本仅在浏览器本地处理，不上传服务器。",
      limits: [
        "单次最多 100,000 字符，超长内容请分段转换。",
        "转换按词库匹配，人名、地名和专有名词建议人工复核。",
      ],
      faq: [
        { q: "简繁转换会上传我的文本吗？", a: "不会。转换词库加载后全部在浏览器本地运行，文本不会发送到服务器。" },
        { q: "能正确处理“干、发、后”这类一简对多繁的字吗？", a: "可以。工具基于 OpenCC 词库做词组级别匹配，例如“头发→頭髮”“干燥→乾燥”“后面→後面”，比逐字转换更准确。" },
        { q: "通用繁体和港澳繁体有什么区别？", a: "港澳模式额外应用港澳地区的用字和词组习惯（如“内存→內存”“打印机→打印機”的地区写法），通用模式使用 OpenCC 标准繁体转换。" },
      ],
      faqSchema: false,
      relatedToolIds: ["pinyin", "text-diff", "word-count"],
    },
    en: {
      metaTitle: "Simplified ⇄ Traditional Chinese Converter Online",
      metaDescription: "Convert between Simplified and Traditional Chinese with OpenCC dictionaries, phrase-level one-to-many handling, live conversion, copy and download. Everything runs locally in your browser.",
      intro: [
        "Type or paste Chinese text and convert between Simplified and Traditional instantly. Conversion uses OpenCC dictionaries locally in your browser, with phrase-level handling of one-to-many mappings such as 头发 → 頭髮.",
        "Choose Simplified to Traditional (standard or HK), or Traditional to Simplified, and swap the result back for a quick round-trip check.",
      ],
      useCases: [
        "Convert Simplified documents, copy or subtitles to Traditional for readers in HK, MO and TW.",
        "Turn Traditional web content or excerpts back into Simplified for reading and search.",
        "Compare both variants side by side and verify proper nouns and variant characters.",
      ],
      steps: [
        "Pick a direction and type or paste text. Conversion updates live.",
        "Review the result and use Swap to check the round trip when needed.",
        "Copy the result or download it as a TXT file.",
      ],
      processingNote: "Text is processed locally in your browser and never uploaded.",
      limits: [
        "Up to 100,000 characters per conversion; split longer content into parts.",
        "Dictionary-based conversion; review names, places and proper nouns manually.",
      ],
      faq: [
        { q: "Is my text uploaded?", a: "No. After the dictionaries load, conversion runs entirely in your browser." },
        { q: "Does it handle one-to-many characters correctly?", a: "Yes. OpenCC matches phrases, so 头发 becomes 頭髮 and 后面 becomes 後面, which is more accurate than character-by-character mapping." },
        { q: "What is the difference between standard and HK Traditional?", a: "The HK mode additionally applies Hong Kong and Macau character and phrase conventions on top of the standard Traditional conversion." },
      ],
      faqSchema: false,
      relatedToolIds: ["pinyin", "text-diff", "word-count"],
    },
  },
  pinyin: {
    zh: {
      metaTitle: "汉字转拼音在线工具 - 多音字识别与声调标注",
      metaDescription: "汉字转拼音在线工具，支持声调符号、数字声调与无声调输出，按词组语境智能识别多音字，可仅取声母、逐字对照，实时转换并复制或下载，浏览器本地处理。",
      intro: [
        "输入汉字文本，实时生成带声调的汉语拼音。工具按词组语境识别多音字，例如“重庆”读 chóng、“银行”读 háng，比逐字标注更准确。",
        "支持声调符号（hàn yǔ）、数字声调（han4 yu3）和无声调三种样式，可只输出声母、保留或移除非汉字字符，并提供逐字对照表。",
      ],
      useCases: [
        "为文档、歌词或字幕标注拼音，辅助中文学习和朗读。",
        "生成姓名、地名的拼音写法，用于表单、证件或国际化场景。",
        "提取汉字声母，制作首字母索引或排序依据。",
      ],
      steps: [
        "输入或粘贴汉字文本，拼音会实时生成。",
        "按需切换声调样式、输出内容和非汉字处理方式，可打开逐字对照表核对多音字。",
        "复制拼音结果或下载 TXT 文件。",
      ],
      processingNote: "文本仅在浏览器本地处理，不上传服务器。",
      limits: [
        "单次最多 20,000 字符；逐字对照表最多展示前 1,000 个汉字。",
        "多音字按常用词组语境匹配，人名、地名等特殊读音建议人工复核。",
      ],
      faq: [
        { q: "多音字是怎么确定的？", a: "工具基于 pinyin-pro 词库，按词组和上下文匹配读音，例如“行长”读 háng、“行走”读 xíng。单独输入的单字会采用最常用读音。" },
        { q: "ü 会输出成 v 吗？", a: "默认输出标准汉语拼音 ü（如 lǜ），不会替换为 v。" },
        { q: "拼音转换会上传文本吗？", a: "不会。词库随页面加载后全部在浏览器本地运行。" },
      ],
      faqSchema: false,
      relatedToolIds: ["chinese-converter", "word-count", "text-sort"],
    },
    en: {
      metaTitle: "Chinese to Pinyin Converter Online",
      metaDescription: "Convert Chinese characters to Pinyin with tone marks, tone numbers or no tones. Context-aware polyphone handling, initials-only output, character table, live conversion and local processing.",
      intro: [
        "Type Chinese text and get Hanyu Pinyin instantly. Readings are matched by phrase context, so polyphones such as 重庆 (chóng) and 银行 (háng) come out correctly.",
        "Choose tone marks (hàn yǔ), tone numbers (han4 yu3) or plain pinyin, output initials only, keep or remove non-Chinese text, and inspect a character-by-character table.",
      ],
      useCases: [
        "Annotate documents, lyrics or subtitles with pinyin for learning and reading aloud.",
        "Produce pinyin spellings of names and places for forms and international contexts.",
        "Extract initials to build alphabetical indexes or sorting keys.",
      ],
      steps: [
        "Type or paste Chinese text. Pinyin updates live.",
        "Switch tone style, output mode and non-Chinese handling; open the character table to verify polyphones.",
        "Copy the pinyin or download it as a TXT file.",
      ],
      processingNote: "Text is processed locally in your browser and never uploaded.",
      limits: [
        "Up to 20,000 characters per conversion; the character table shows the first 1,000 Chinese characters.",
        "Polyphones follow common phrase context; review special readings in names and places manually.",
      ],
      faq: [
        { q: "How are polyphones resolved?", a: "The pinyin-pro dictionary matches readings by phrase and context, e.g. 行长 reads háng while 行走 reads xíng. Isolated characters use the most common reading." },
        { q: "Is ü written as v?", a: "No. Output uses standard ü (as in lǜ) by default." },
        { q: "Is my text uploaded?", a: "No. After the dictionary loads with the page, everything runs locally in your browser." },
      ],
      faqSchema: false,
      relatedToolIds: ["chinese-converter", "word-count", "text-sort"],
    },
  },
  "rmb-uppercase": {
    zh: {
      metaTitle: "人民币大写转换在线工具 - 金额转会计大写",
      metaDescription: "人民币大写转换在线工具，输入小写金额实时生成壹贰叁肆伍陆柒捌玖拾佰仟万亿元角分整的会计大写写法，支持 ¥ 符号、千分位与全角数字，可一键复制，浏览器本地计算。",
      intro: [
        "输入小写金额，实时转换为规范的人民币大写写法，例如 1234.56 转换为“人民币壹仟贰佰叁拾肆元伍角陆分”，适合票据、合同和报销单填写。",
        "支持 ¥/￥ 符号、千分位逗号和全角数字，自动按会计规范处理“零”和“整”：元后无角分写“整”，有分无角在元后补“零”。",
      ],
      useCases: [
        "填写支票、发票、合同和报销单时，快速得到规范的大写金额。",
        "核对财务单据上的大写金额是否与小写一致。",
        "批量整理金额文案，避免手写大写出错。",
      ],
      steps: [
        "输入小写金额，可带 ¥ 符号或千分位逗号，最多两位小数。",
        "查看实时生成的大写金额，可按需去掉“人民币”前缀。",
        "一键复制大写金额，粘贴到票据或文档中。",
      ],
      processingNote: "金额仅在浏览器本地计算，不上传服务器。",
      limits: [
        "整数部分最多 16 位（万亿以内），小数最多两位（角、分）。",
        "不支持负数；正式票据请以财务复核为准。",
      ],
      faq: [
        { q: "“零”和“整”是怎么处理的？", a: "按会计规范：元后无角分写“整”；角后无分可不写“整”；有分无角在元后补“零”，如 100.05 写作“壹佰元零伍分”；中间连续的零只写一个。" },
        { q: "支持多大的金额？", a: "整数部分最多 16 位，覆盖到万亿级别；小数最多两位，对应角和分。" },
        { q: "金额会上传吗？", a: "不会。转换完全在浏览器本地计算，适合处理敏感财务数据。" },
      ],
      faqSchema: false,
      relatedToolIds: ["base-convert", "storage-converter", "basic-calculator"],
    },
    en: {
      metaTitle: "RMB Uppercase Converter Online",
      metaDescription: "Convert numeric amounts into Chinese RMB capital notation (壹贰叁肆伍陆柒捌玖拾佰仟万亿元角分整) live, with ¥ symbols, thousands separators and full-width digits support. Copy in one click, computed locally.",
      intro: [
        "Enter a numeric amount and get the standard Chinese capital form instantly, e.g. 1234.56 becomes 人民币壹仟贰佰叁拾肆元伍角陆分, ready for cheques, contracts and expense forms.",
        "Accepts ¥/￥ symbols, thousands separators and full-width digits, and applies accounting rules for 零 and 整 automatically.",
      ],
      useCases: [
        "Fill in cheques, invoices, contracts and expense reports with correct capital amounts.",
        "Cross-check capital amounts on financial documents against numeric values.",
        "Prepare amount wording in bulk without handwriting errors.",
      ],
      steps: [
        "Enter an amount, optionally with ¥ or thousands separators, up to two decimals.",
        "Review the live capital amount; toggle the 人民币 prefix as needed.",
        "Copy the capital amount into your document.",
      ],
      processingNote: "Amounts are computed locally in your browser and never uploaded.",
      limits: [
        "Integer part up to 16 digits; at most two decimal places (jiao and fen).",
        "Negative amounts are not supported; verify formal documents with your finance team.",
      ],
      faq: [
        { q: "How are 零 and 整 handled?", a: "Following accounting rules: 整 is appended when there are no decimals; 零 is inserted before fen when jiao is zero (100.05 → 壹佰元零伍分); consecutive zeros collapse into one." },
        { q: "How large can the amount be?", a: "The integer part supports up to 16 digits, and decimals are limited to two places for jiao and fen." },
        { q: "Is my amount uploaded?", a: "No. Conversion runs entirely in your browser, which suits sensitive financial data." },
      ],
      faqSchema: false,
      relatedToolIds: ["base-convert", "storage-converter", "basic-calculator"],
    },
  },
  "text-diff": {
    zh: {
      metaTitle: "文本对比与文件比较在线工具",
      metaDescription: "在浏览器本地比较和编辑两份文本或文件，查看行内差异、导航差异块、双向复制，设置空白与大小写规则，并导出文件、报告和比较记录。",
      intro: ["比较文本或文件的两个版本，定位行与字符差异，并在两侧直接编辑。", "可按空白、大小写等规则筛选差异，逐段协调修改。"],
      useCases: ["核对配置、源码、日志和文档的两个版本，逐段协调修改。", "按指定编码打开文件，保留 BOM 与换行符，导出比较报告或保存本机比较记录。"],
      steps: ["在两侧粘贴文本、打开文件或拖入文件，比较会在后台自动更新。", "通过差异导航、筛选和规则检查变化，需要时复制行或差异块到另一侧。", "保存文件，或导出报告和比较记录。"],
      processingNote: "文本和文件仅在浏览器本地处理。",
      limits: ["支持 UTF-8、UTF-16 LE/BE、GB18030、GBK、Big5、Windows-1252 和 ISO-8859-1；旧式编码需手选，不能表示的字符会阻止保存。", "ZIP 可选取内部文本，PDF 与 DOCX 提取文本后另存为文本；扫描 PDF 不支持 OCR。", "每侧超过 10 MiB 或 10 万行时会提示后再继续；内容较复杂时可能采用简化对齐，并显示说明。"],
      faq: [], faqSchema: false, relatedToolIds: ["folder-compare", "table-compare", "json-diff"],
    },
    en: {
      metaTitle: "Text Diff and File Compare Online",
      metaDescription: "Compare and edit two text files locally. Highlight inline changes, navigate differences, copy difference blocks between sides, adjust comparison rules and export files or reports.",
      intro: ["Compare two versions of a text or file, locate line and character changes, and edit either side.", "Filter differences using whitespace, case and other rules, then reconcile changes block by block."],
      useCases: ["Review versions of source code, configuration, logs or documents and reconcile changes block by block.", "Choose a file encoding, preserve BOM and line endings, and export a report or explicitly save a local comparison record."],
      steps: ["Paste text, open files or drop them onto either side. Comparison updates in the background.", "Review changes with navigation, filters and rules; copy lines or difference blocks to the other side when needed.", "Save the files, or export reports and comparison records."],
      processingNote: "Text and files are processed locally in your browser.",
      limits: ["Supports UTF-8, UTF-16 LE/BE, GB18030, GBK, Big5, Windows-1252 and ISO-8859-1. Select legacy encodings explicitly; saving rejects unrepresentable characters.", "Select text inside ZIP, or extract text from PDF and DOCX and save it as text. Scanned PDFs require OCR, which is not supported.", "Inputs exceeding 10 MiB or 100,000 lines per side ask before continuing. Complex content may use simplified alignment, with an explanation shown."],
      faq: [], faqSchema: false, relatedToolIds: ["folder-compare", "table-compare", "json-diff"],
    },
  },
  "folder-compare": {
    zh: {
      metaTitle: "文件夹对比与目录同步在线工具",
      metaDescription: "纯前端本地文件夹对比工具，支持目录树、ZIP 压缩包与目录快照并排比较，提供 CRC32/二进制/文本规则内容校验、三层过滤、平铺视图、内置文件预览与双向同步预览。",
      intro: [
        "在浏览器本地并排比较两个文件夹、ZIP 压缩包或历史目录快照的结构与文件差异，无需上传任何文件到服务器。",
        "支持按大小、修改时间、CRC32 校验和、逐字节二进制或文本规则比对内容，内置文本、图片卷帘与十六进制查看器，并可预览后执行双向同步或导出报告。",
      ],
      useCases: [
        "核对项目版本、构建产物、配置目录或备份文件夹的增删改差异。",
        "对比两个 ZIP 压缩包或不同时间保存的目录快照（.utsnap.json），快速定位新增、缺失与变更文件。",
        "通过过滤规则屏蔽构建缓存与系统文件后，生成 HTML、CSV 或纯文本差异报告，或同步更新目录。",
      ],
      steps: [
        "选择或拖入左右两侧本地文件夹、ZIP 压缩包或快照文件（也可点击加载示例体验）。",
        "使用视图筛选、通配符过滤、平铺视图或内容比对（CRC32/二进制/文本规则）核查差异，双击文件可查看详细对比。",
        "选择同步策略预览操作清单并执行（本地授权目录直接写入磁盘，只读来源支持虚拟更新后打包导出 ZIP），或导出报告与快照。",
      ],
      processingNote: "所有目录扫描、内容校验与文件同步操作均在本地浏览器中运行，文件不会上传至服务器。",
      limits: [
        "支持本地目录读写直接写入的桌面浏览器（如 Chrome / Edge）可直接修改已授权目录；只读来源（ZIP、快照或仅读选择器）在内存虚拟层完成同步并支持导出同步后 ZIP。",
        "基于规则的文本内容比对单文件超过 5 MiB 时自动回退为分块二进制比对；浏览器无法获取操作系统底层权限位与隐藏属性。",
        "不支持远程 FTP/SFTP 挂载或调用外部本地比较程序。",
      ],
      faq: [],
      faqSchema: false,
      relatedToolIds: ["text-diff", "table-compare", "file-hash"],
    },
    en: {
      metaTitle: "Folder Compare and Directory Sync Online",
      metaDescription: "Compare two local folders, ZIP archives, or directory snapshots entirely in your browser. Supports CRC32, binary, and rule-based content comparison, multi-layer filters, built-in inspectors, and sync preview.",
      intro: [
        "Compare two folder structures, ZIP archives, or directory snapshots side by side locally in your browser without uploading any files.",
        "Evaluate differences by size, timestamp tolerance, CRC32 checksum, byte-by-byte binary scan, or text rules, inspect files inline, and preview bidirectional sync plans.",
      ],
      useCases: [
        "Audit source releases, build outputs, configuration trees, or backup directories for added, missing, and modified files.",
        "Compare two ZIP packages or saved folder snapshots (.utsnap.json) across time.",
        "Filter out build artifacts and system metadata, export HTML/CSV/text reports, or synchronize differences safely.",
      ],
      steps: [
        "Pick or drop a folder, ZIP archive, or snapshot file on each side (or load the built-in sample folders).",
        "Filter by status or file masks, toggle flattened view, or run background CRC32/binary/rules content comparison; double-click files to inspect inline.",
        "Preview a sync plan before applying changes (writes directly to disk when directory write access is granted, or exports a synced ZIP for read-only sources).",
      ],
      processingNote: "Directory scanning, hashing, and comparison run locally in your browser.",
      limits: [
        "Direct disk writes require a browser supporting directory write permissions (such as Chrome or Edge). Read-only inputs apply sync operations in memory and export a synced ZIP.",
        "Rule-based text comparison falls back to chunked binary comparison for files larger than 5 MiB. Low-level OS permission bits are not exposed by browsers.",
        "Remote FTP/SFTP mounts and external desktop executables are not supported.",
      ],
      faq: [],
      faqSchema: false,
      relatedToolIds: ["text-diff", "table-compare", "file-hash"],
    },
  },
  "table-compare": {
    zh: {
      metaTitle: "表格对比与 Excel CSV 差异核对在线工具",
      metaDescription: "纯前端本地表格对比工具，支持 CSV、TSV、定宽文本与 Excel/ODS 多工作表并排比较，提供主键排序对齐、多列映射、数值/日期容差、次要差异过滤、单元格原地编辑与差异报告导出。",
      intro: [
        "在浏览器本地并排或上下比较两份 CSV、TSV、定宽文本或 Excel 工作表（.xlsx/.xls/.ods），逐单元格高亮重要与次要差异，无需上传任何数据。",
        "默认按主键列排序对齐记录，支持跨顺序表头列映射、数值与日期容差比较、字符级明细对照、双向行复制协调、撤销重做及 HTML/CSV/JSON 差异报告导出。",
      ],
      useCases: [
        "核对订单台账、商品库存表、财务报表或配置清单的增删改与数值浮动。",
        "在行顺序被打乱或列顺序不一致的两个表格之间，通过主键对齐和列映射精确配对相同记录。",
        "屏蔽备注列或容差范围内的尾差，定位关键字段变化后原地修改并导出为 CSV 或 Excel 文件。",
      ],
      steps: [
        "打开、拖放或粘贴左右两侧表格文件（Excel 多工作表可在文件栏切换 Sheet，支持多编码重解码）。",
        "使用「列与规则」设置主键列、表头自动映射、数值/日期容差或对齐算法（排序/Standard/Myers/Patience）。",
        "通过差异筛选与导航核查变更，双击单元格编辑或复制到另一侧，最后保存表格或导出报告。",
      ],
      processingNote: "所有表格解析、主键对齐、容差计算与报告导出均在浏览器本地完成，不会向服务器发送文件内容。",
      limits: [
        "单侧文件超过 15 MiB 或 50,000 行时将提示性能提醒，确认后可继续在本地运算。",
        "Excel 对比提取单元格文本/显示值，不包含公式重算、字体样式或嵌入图片差异；导出为 .xlsx 时保存纯数据表。",
        "仅在您显式点击「保存记录」时才于本机浏览器留存表格与规则，刷新页面不会自动保留未保存内容。",
      ],
      faq: [],
      faqSchema: false,
      relatedToolIds: ["text-diff", "folder-compare", "table-json"],
    },
    en: {
      metaTitle: "Table Compare and Excel CSV Diff Online",
      metaDescription: "Compare CSV, TSV, fixed-width text, and Excel/ODS workbooks locally in your browser. Supports key-sorted alignment, column mapping, numeric/date tolerances, inline editing, and HTML/CSV/JSON reports.",
      intro: [
        "Compare two CSV, TSV, fixed-width, HTML table, or Excel/ODS spreadsheets side by side or over-under locally in your browser without uploading files.",
        "Align rows by composite keys or sequence algorithms (Standard, Myers, Patience), map reordered columns, apply numeric/date tolerances, edit cells inline, and export styled reports.",
      ],
      useCases: [
        "Audit inventory sheets, billing exports, catalogs, or configuration tables for added, missing, and modified records.",
        "Match rows across reordered files using primary keys and header-based column mapping.",
        "Suppress minor formatting or tolerance variances, reconcile rows across sides, and save updated CSV or XLSX files.",
      ],
      steps: [
        "Open, drop, or paste left and right tables (switch Excel worksheets or text encodings directly from the file bar).",
        "Configure composite keys, column mapping, numeric/date tolerances, and alignment algorithms in Rules.",
        "Filter and step through differences, edit cells or copy rows between sides, then save tables or export reports.",
      ],
      processingNote: "All table parsing, alignment, comparison, and report generation run locally in your browser.",
      limits: [
        "Files exceeding 15 MiB or 50,000 rows per side prompt for confirmation before loading locally.",
        "Spreadsheet comparison inspects cell values rather than styling, formulas, or embedded images.",
        "Table data is only stored locally if you explicitly save a comparison record.",
      ],
      faq: [],
      faqSchema: false,
      relatedToolIds: ["text-diff", "folder-compare", "table-json"],
    },
  },
  "ip-validator": {
    zh: {
      metaTitle: "IPv4 / IPv6 地址合法性检测在线工具",
      metaDescription: "纯前端 IP 地址合法性检测工具，支持单条与批量 IPv4、IPv6 格式校验，显示地址类型、错误原因和统计，可复制结果。输入在浏览器本地处理，无需上传。",
      intro: [
        "粘贴一个 IP 地址，或每行一个批量输入 IPv4 与 IPv6 地址，查看格式是否合法、地址类型和具体错误原因。所有校验均在浏览器本地完成，输入不会上传。",
        "IPv4 采用四段 0–255 的十进制写法，多位数字不允许前导零。IPv6 支持完整格式、一次 :: 压缩、大小写十六进制及 IPv4 嵌入形式。格式合法不代表地址已分配或能够连接。",
      ],
      useCases: ["检查配置文件、日志或文档中的 IP 地址格式。", "批量核对 IPv4 与 IPv6 地址列表，定位原始行号和错误原因。"],
      steps: ["输入纯 IP 地址，每行一条；首尾空白和空行会自动忽略，重复条目保留。", "点击检测，查看总条数、合法与不合法数量，以及每行的结果和说明。", "复制检测结果，或修改输入后重新检测。"],
      faq: [
        { q: "支持 CIDR、端口和接口标识吗？", a: "仅接受纯 IP 地址。192.168.1.1/24、192.168.1.1:80、[::1]、fe80::1%eth0 和完整 URL 会提示移除扩展部分。" },
        { q: "私有地址、回环地址和特殊用途地址是否合法？", a: "只要格式正确就合法。此工具不判断公网归属、地址分配状态或网络连通性。" },
        { q: "IPv6 必须采用最短的小写形式吗？", a: "不需要。大写、前导零和未压缩写法均可合法；:: 最多出现一次且必须代替至少一组零。IPv4 嵌入尾部占两组。" },
      ],
      faqSchema: false,
      relatedToolIds: ["ip-generator", "url-parser", "header-formatter"],
    },
    en: {
      metaTitle: "IPv4 / IPv6 Address Validator Online",
      metaDescription: "Validate single or batch IPv4 and IPv6 addresses locally in your browser. See address types, error details, counts, and copy results without uploading input.",
      intro: [
        "Paste one IP address or a mixed IPv4 and IPv6 list, one address per line, to check format, address type, and error details. Validation runs locally without uploading input.",
        "IPv4 requires four decimal octets from 0 to 255 without leading zeros. IPv6 accepts full notation, one :: compression, uppercase or lowercase hexadecimal, and embedded IPv4 tails. Valid format does not imply allocation or connectivity.",
      ],
      useCases: ["Check IP address syntax in configuration files, logs, or documentation.", "Review mixed IPv4 and IPv6 lists with original line numbers and error explanations."],
      steps: ["Enter bare IP addresses, one per line. Blank lines and surrounding whitespace are ignored; duplicates are retained.", "Select Validate to see totals, valid and invalid counts, and results for each line.", "Copy the results or edit the input and validate again."],
      faq: [
        { q: "Are CIDR prefixes, ports, and zone identifiers supported?", a: "Only bare IP addresses are accepted. Inputs such as 192.168.1.1/24, 192.168.1.1:80, [::1], fe80::1%eth0, and URLs receive a prompt to remove the extra components." },
        { q: "Are private, loopback, and special-purpose addresses valid?", a: "Yes, when their format is correct. This tool does not check public routing, allocation, or network connectivity." },
        { q: "Must IPv6 use the shortest lowercase notation?", a: "No. Uppercase, leading zeros, and uncompressed forms can be valid. At most one :: is allowed and must replace at least one zero group. An embedded IPv4 tail counts as two groups." },
      ],
      faqSchema: false,
      relatedToolIds: ["ip-generator", "url-parser", "header-formatter"],
    },
  },
  "shell-editor": {
    zh: {
      metaDescription: "Shell 在线编辑器，支持 Bash、sh、zsh 脚本语法高亮、行号、查找替换、撤销，以及文件导入下载。脚本仅在浏览器本地编辑，不上传、不执行。",
      intro: [
        "在浏览器里新建、粘贴或导入 Shell 脚本，使用语法高亮、行号和查找替换完成编辑，再复制或下载到本地。",
        "支持 .sh、.bash 和 .zsh 文件，默认使用 4 空格缩进。所有编辑均在浏览器本地完成，脚本不会上传，也不会执行。",
      ],
      useCases: [
        "临时修改 Bash、sh 或 zsh 脚本，无需打开本地 IDE。",
        "整理运维命令、部署脚本或文档示例，通过查找替换批量修改内容。",
        "导入已有脚本，修改后以 UTF-8 编码下载并在自己的环境中使用。",
      ],
      steps: [
        "新建 Shell 文件、粘贴脚本，或导入本地 .sh、.bash、.zsh 文件。",
        "编辑内容，使用 Tab 缩进、Ctrl/Cmd + F 查找替换、Ctrl/Cmd + Z 撤销。",
        "调整文件名，复制脚本或下载文件。允许偏好存储后，可在当前浏览器恢复草稿。",
      ],
      faq: [
        { q: "Shell 脚本会上传或执行吗？", a: "不会。编辑、导入和下载均在当前浏览器内完成，不调用后端执行接口。" },
        { q: "支持哪些脚本文件？", a: "支持导入和下载 .sh、.bash 和 .zsh 文件。编辑器提供 Shell 语法高亮，不校验不同 Shell 的运行兼容性。" },
        { q: "可以保存草稿吗？", a: "允许偏好存储后，脚本内容和文件名会保存在当前浏览器中。Shell 与 PHP 编辑器使用独立草稿。" },
      ],
      faqSchema: false,
      relatedToolIds: ["php-editor", "text-diff", "markdown"],
    },
    en: {
      metaDescription: "Edit Shell, Bash, sh, and zsh scripts locally with syntax highlighting, line numbers, find and replace, undo, file import, and download. No uploads or execution.",
      intro: [
        "Create, paste, or import a Shell script in your browser, edit with syntax highlighting, line numbers, and find and replace, then copy or download the result.",
        "Supports .sh, .bash, and .zsh files with four-space indentation. Editing happens locally; scripts are never uploaded or executed.",
      ],
      useCases: [
        "Make quick changes to Bash, sh, or zsh scripts without opening a local IDE.",
        "Edit deployment scripts, operations commands, or documentation examples with find and replace.",
        "Import an existing script, make changes, and download a UTF-8 file for your own environment.",
      ],
      steps: [
        "Create a Shell file, paste a script, or import a local .sh, .bash, or .zsh file.",
        "Edit with Tab indentation, Ctrl/Cmd + F for find and replace, and Ctrl/Cmd + Z to undo.",
        "Rename, copy, or download the script. Allow preference storage to restore drafts in this browser.",
      ],
      faq: [
        { q: "Are my Shell scripts uploaded or executed?", a: "No. Editing, importing, and downloading happen locally without backend execution requests." },
        { q: "Which script files are supported?", a: "Import and download .sh, .bash, and .zsh files. The editor provides Shell syntax highlighting without checking runtime compatibility across shells." },
        { q: "Can I save a draft?", a: "Allow preference storage to save the script and filename in this browser. Shell and PHP editors keep separate drafts." },
      ],
      faqSchema: false,
      relatedToolIds: ["php-editor", "text-diff", "markdown"],
    },
  },
  "php-editor": {
    zh: {
      metaDescription: "PHP 在线代码编辑器，支持语法高亮、代码折叠、查找替换、一键与快捷键格式化，以及 PHP 文件导入下载。代码仅在浏览器本地处理，无需安装软件。",
      intro: [
        "在浏览器里新建或导入 PHP 文件，使用语法高亮、行号、代码折叠和查找替换完成编辑，再下载到本地。",
        "纯 PHP 文件可一键格式化，或在编辑器内按 Shift + Alt + F（macOS 为 Shift + Option + F）。所有编辑与格式化均在浏览器本地完成，代码不会上传，也不会执行。",
      ],
      useCases: [
        "临时修改 PHP 文件、配置片段或文档示例，无需启动 IDE。",
        "整理纯 PHP 代码的缩进、空格和换行，并通过撤销恢复格式化前的内容。",
        "编辑 PHP 与 HTML 混合文件并导出；混合文件暂不支持一键格式化。",
      ],
      steps: [
        "新建 PHP 文件、粘贴代码或导入本地 .php 文件。",
        "修改内容，按需使用查找替换、代码折叠和格式化。格式化失败时原文会保留。",
        "调整文件名，复制代码或下载 UTF-8 编码的 .php 文件。允许偏好存储后，可在当前浏览器恢复草稿。",
      ],
      faq: [
        { q: "PHP 代码会上传或执行吗？", a: "不会。文件编辑和格式化均在当前浏览器内完成，不调用后端执行或格式化接口。" },
        { q: "格式化支持哪些文件？", a: "支持带 PHP 标签的纯 PHP 文件，默认 4 空格缩进、目标行宽 100 列。PHP 与 HTML 混合文件可以编辑，但不进行格式化。" },
        { q: "如何恢复格式化前的代码？", a: "在编辑器内使用撤销快捷键 Ctrl + Z，macOS 为 Command + Z。格式化作为一次操作进入撤销历史。" },
      ],
      faqSchema: false,
      relatedToolIds: ["json-editor", "xml-editor", "markdown"],
    },
    en: {
      metaDescription: "Edit PHP files locally with syntax highlighting, folding, find and replace, one-click formatting, keyboard shortcuts, and file import and download. No code uploads or execution.",
      intro: [
        "Create or import a PHP file in your browser, edit with syntax highlighting, line numbers, folding, and find and replace, then download the result.",
        "Format pure PHP with one click or Shift + Alt + F (Shift + Option + F on macOS). Editing and formatting happen locally; code is never uploaded or executed.",
      ],
      useCases: [
        "Make quick changes to PHP files, configuration snippets, or documentation examples without opening an IDE.",
        "Clean up indentation, spacing, and line breaks in pure PHP, with a single undo to restore the original.",
        "Edit and export mixed PHP and HTML files; one-click formatting is limited to pure PHP.",
      ],
      steps: [
        "Create a file, paste code, or import a local .php file.",
        "Edit, search, fold, and format as needed. Failed formatting leaves the original code intact.",
        "Rename, copy, or download the UTF-8 .php file. Allow preference storage to restore drafts in this browser.",
      ],
      faq: [
        { q: "Is my PHP code uploaded or executed?", a: "No. Editing and formatting happen in your browser without backend execution or formatting requests." },
        { q: "Which files can be formatted?", a: "Pure PHP files with PHP tags, using four-space indentation and a target line width of 100. Mixed PHP and HTML files can be edited but are not formatted." },
        { q: "How do I undo formatting?", a: "Press Ctrl + Z in the editor, or Command + Z on macOS. Formatting is recorded as a single undoable edit." },
      ],
      faqSchema: false,
      relatedToolIds: ["json-editor", "xml-editor", "markdown"],
    },
  },
  jwt: {
    zh: {
      metaDescription: "JWT 解析在线工具，支持本地解码 header 与 payload、查看声明字段和过期时间，适合认证联调与 token 排查。",
      intro: [
        "JWT 解析工具用于在浏览器里快速查看 token 的 header、payload 和过期时间，方便排查认证流程中的声明字段与上下文信息。",
        "当前页面侧重本地解码与可读化展示，不会验证签名，也不会重新生成或签发 token，适合调试时先快速确认内容是否正确。",
      ],
      useCases: [
        "检查登录或接口联调中的 JWT，确认 issuer、subject、audience、role 等声明字段是否符合预期。",
        "在排查鉴权问题时快速查看 exp 等时间字段，判断 token 是否过期或上下文是否写错。",
        "把 token 内容留在本地浏览器里查看，减少将测试凭据粘贴到第三方平台的需要。",
      ],
      steps: [
        "粘贴完整 JWT 字符串，通常为 `header.payload.signature` 格式。",
        "点击“解析 JWT”，查看格式化后的 header、payload 和过期时间字段。",
        "按需复制结果，继续结合 JSON、Base64 或哈希工具完成后续排查。",
      ],
      faq: [
        {
          q: "JWT解析 会上传我的 token 吗？",
          a: "除非页面明确说明需要网络请求，当前解析逻辑默认只在浏览器本地运行。",
        },
        {
          q: "JWT解析 会校验签名吗？",
          a: "当前工具主要用于解码与查看可读内容，不会验证签名，也不会重新签发 JWT。",
        },
        {
          q: "什么时候适合使用 JWT解析？",
          a: "当你需要联调登录态、核对声明字段、检查 payload 内容或确认 token 是否过期时，这个工具最合适。",
        },
      ],
      relatedToolIds: ["json", "base64", "hash"],
    },
    en: {
      metaDescription: "JWT Decoder online tool for locally decoding header and payload, inspecting claims, and checking expiration during auth debugging.",
      intro: [
        "JWT Decoder helps you inspect a token header, payload, and expiration timestamp directly in the browser so auth claims stay easy to review during debugging.",
        "This page focuses on local decoding and readable output. It does not verify the signature and does not mint or re-sign tokens, which keeps the workflow aligned with quick inspection tasks.",
      ],
      useCases: [
        "Inspect JWTs from login or API flows and verify claims such as issuer, subject, audience, role, or custom fields.",
        "Check `exp` and related time-based claims while debugging auth failures, expired sessions, or mismatched environments.",
        "Review token contents locally in the browser instead of pasting staging credentials into third-party sites.",
      ],
      steps: [
        "Paste the full JWT string, usually in `header.payload.signature` format.",
        "Click `Decode JWT` to inspect the formatted header, payload, and expiration field.",
        "Copy the decoded result or continue into JSON, Base64, or hash tools for the next debugging step.",
      ],
      faq: [
        {
          q: "Does JWT Decoder upload my token?",
          a: "Unless the page explicitly says a network request is required, the decoding flow runs locally in your browser.",
        },
        {
          q: "Does JWT Decoder verify signatures?",
          a: "No. This tool is for decoding and readable inspection only. It does not validate signatures or issue new JWTs.",
        },
        {
          q: "When should I use JWT Decoder?",
          a: "Use it when you need to inspect claims, confirm payload content, or check whether a token has expired during auth debugging.",
        },
      ],
      relatedToolIds: ["json", "base64", "hash"],
    },
  },
  "mongodb-formatter": {
    zh: {
      metaDescription:
        "Mongo 数据格式化在线工具，支持 ObjectId、ISODate、NumberLong、BinData 等 Mongo shell / BSON 语法的本地格式化、压缩与校验，适合整理查询结果和文档片段。",
      intro: [
        "Mongo 数据格式化工具适合在浏览器里整理查询结果、示例文档和 BSON 片段，能识别常见 Mongo shell 类型写法，不必先手动改造成标准 JSON。",
        "页面主要面向 ObjectId、ISODate、NumberInt/Long/Double、NumberDecimal、BinData、Timestamp、MinKey 和 MaxKey 等常见结构，方便在联调、排错和文档整理时快速得到更清晰的输出。",
      ],
      useCases: [
        "整理 MongoDB 查询结果或导出的文档片段，让带有 BSON 类型的数据更易阅读、复制和沟通。",
        "在接口联调或排错时快速检查 ObjectId、时间字段、长整型和二进制片段的写法是否正确。",
        "把零散的 Mongo shell 文档内容统一格式，再继续交给 JSON 编辑器、对比工具或文档说明使用。",
      ],
      steps: [
        "粘贴 MongoDB 文档、数组或结果片段，内容可包含 ObjectId、ISODate、NumberLong 等常见类型。",
        "点击“格式化”或“压缩”，查看整理后的 MongoDB 可读输出；也可以用“校验”确认语法是否合法。",
        "复制或下载结果，继续用于联调说明、数据核对或后续文档整理。",
      ],
      relatedToolIds: ["json", "json-editor", "json-diff"],
    },
    en: {
      metaDescription:
        "MongoDB Formatter online tool for locally formatting, minifying, and validating Mongo shell / BSON snippets such as ObjectId, ISODate, NumberLong, and BinData.",
      intro: [
        "MongoDB Formatter helps you clean up query results, sample documents, and BSON-heavy snippets directly in the browser without first rewriting them as strict JSON.",
        "The page is built for common Mongo shell types such as ObjectId, ISODate, NumberInt/Long/Double, NumberDecimal, BinData, Timestamp, MinKey, and MaxKey so Mongo-specific payloads stay readable during debugging and docs work.",
      ],
      useCases: [
        "Format MongoDB result snippets or exported documents so BSON-aware data is easier to read, copy, and review.",
        "Check whether ObjectId, date fields, long integers, and binary payload markers are written correctly during API or data debugging.",
        "Normalize Mongo shell document fragments before handing them off to JSON editing, diff review, or technical documentation workflows.",
      ],
      steps: [
        "Paste a MongoDB document, array, or result snippet with Mongo shell types such as ObjectId or ISODate.",
        "Run `Format` or `Minify` to review the cleaned MongoDB output, or use `Validate` to confirm the syntax is accepted.",
        "Copy or download the result for debugging notes, payload review, or follow-up documentation work.",
      ],
      relatedToolIds: ["json", "json-editor", "json-diff"],
    },
  },
  json: {
    zh: {
      metaDescription:
        "JSON 格式化在线工具，支持在浏览器本地格式化、压缩、校验和整理 JSON 数据，帮助开发者快速查看层级结构、定位语法错误、复制清晰结果，并继续衔接 JSON 编辑、对比、排序或代码生成等常见接口联调工作，适合整理 API 返回、配置片段和测试样例，页面说明覆盖输入、校验、复制和后续处理路径。",
      relatedToolIds: ["json-editor", "json-diff", "json-sort"],
    },
    en: {
      metaDescription:
        "JSON Formatter online tool for formatting, minifying, validating, and reviewing JSON data locally in the browser, with quick handoff into editing, diff, sort, and code generation workflows.",
      relatedToolIds: ["json-editor", "json-diff", "json-sort"],
    },
  },
  "json-editor": {
    zh: {
      metaDescription: "JSON 编辑器在线工具，支持路径定位、结构校验、格式整理和字段编辑，适合接口联调与样例修订。",
      intro: [
        "JSON 编辑器适合在浏览器里直接查看、修改和校验 JSON 结构，减少为了临时编辑而打开 IDE 的成本。",
        "它把路径定位、错误提示和导入导出放在同一工作区，适合接口联调、测试样例修订和演示数据准备。",
      ],
      useCases: [
        "修订接口返回样例或测试数据，并立即确认结构是否合法。",
        "按路径定位字段、补充缺失节点或删除无效内容，减少手工查找时间。",
        "在演示、文档或联调前导出整理后的 JSON 结果，保持输入输出一致。",
      ],
      steps: [
        "粘贴 JSON、导入文件，或直接在编辑区准备需要修改的结构。",
        "结合路径定位和校验提示完成字段编辑与结构修正。",
        "导出整理后的 JSON，或继续跳转到 JSON 对比、排序和代码生成工具。",
      ],
      relatedToolIds: ["json", "json-diff", "json-sort"],
    },
    en: {
      metaDescription: "JSON Editor online tool for path-based editing, validation, structure cleanup, and quick sample updates during API work.",
      intro: [
        "JSON Editor gives you a browser-based workspace for inspecting, editing, and validating structured data without opening an IDE.",
        "Path lookup, validation feedback, and import/export controls live in one place so API debugging and sample updates move faster.",
      ],
      useCases: [
        "Update API response samples or fixture data and confirm the structure is still valid.",
        "Jump to a path, add missing fields, or remove broken nodes without manual searching.",
        "Export cleaned JSON before sending docs, demos, or staging payloads to teammates.",
      ],
      steps: [
        "Paste JSON, import a file, or prepare the structure you want to edit.",
        "Use path lookup and validation feedback to make targeted updates safely.",
        "Export the cleaned result or continue into JSON Diff, Sort, or code generation tools.",
      ],
      relatedToolIds: ["json", "json-diff", "json-sort"],
    },
  },
  "xml-editor": {
    zh: {
      metaDescription:
        "XML 编辑器在线工具，支持在浏览器内格式化、压缩、语法校验、节点路径查看和文件导入导出，适合整理接口请求响应、配置片段、文档示例和调试样本，让 XML 结构更易阅读、核对、复制与交付，也便于快速发现标签闭合、属性书写和层级嵌套问题，页面说明覆盖输入、验证、路径查看和导出流程，减少临时编辑成本。",
      intro: [
        "XML 编辑器提供一个轻量文本工作区，用来直接修改 XML 内容、检查语法结构，并查看元素与属性路径。",
        "它适合接口样例修订、配置文件整理和排查格式错误这类需要快速编辑、即时验证的浏览器内场景。",
      ],
      useCases: [
        "整理接口请求或响应中的 XML 样例，快速确认标签闭合、属性和值是否正确。",
        "对配置文件做格式化、压缩和局部修订，减少在 IDE 与浏览器之间切换。",
        "通过路径列表定位元素、属性和文本节点，便于联调时快速解释结构层级。",
      ],
      steps: [
        "粘贴 XML、导入文件，或先加载示例内容开始修改。",
        "使用格式化、压缩和校验操作确认结构有效，再结合路径搜索定位目标节点。",
        "复制或下载整理后的 XML，继续用于接口联调、文档示例和配置交付。",
      ],
      relatedToolIds: ["json-editor", "json-xml", "json"],
    },
    en: {
      metaDescription: "XML Editor online tool for formatting, minifying, validating, and inspecting XML node paths directly in the browser.",
      intro: [
        "XML Editor gives you a lightweight browser workspace for updating XML text, checking syntax, and browsing element or attribute paths.",
        "It fits API sample cleanup, config file edits, and quick parsing checks when you want immediate feedback without opening a full IDE.",
      ],
      useCases: [
        "Clean up request or response XML samples and verify that tags, attributes, and values stay valid.",
        "Format, minify, and revise configuration files without switching between multiple tools.",
        "Inspect node paths for elements, attributes, and text content during debugging or documentation work.",
      ],
      steps: [
        "Paste XML, import a file, or start from the example content.",
        "Run format, minify, and validation actions, then use path search to inspect target nodes.",
        "Copy or download the cleaned XML for API debugging, docs, or config delivery.",
      ],
      relatedToolIds: ["json-editor", "json-xml", "json"],
    },
  },
  "json-diff": {
    zh: {
      metaDescription: "JSON 对比在线工具，支持逐项比较结构差异、字段增删改检查和结果导出，适合接口联调与配置核对。",
      intro: [
        "JSON 对比工具专门用于比较两份结构化数据，帮助你快速定位新增、删除和修改的字段。",
        "相比手工阅读原始文本，它更适合接口版本检查、配置核对和测试结果回归，能把差异结果集中展示出来。",
      ],
      useCases: [
        "比较接口升级前后的响应体，确认字段变化是否符合预期。",
        "核对配置文件、示例数据或自动化测试产物，快速定位差异来源。",
        "把差异结果整理成可复核的输出，便于交给开发、测试或产品确认。",
      ],
      steps: [
        "分别粘贴两份 JSON，或准备需要比较的旧版与新版内容。",
        "执行对比并查看差异统计、路径定位和字段变化明细。",
        "复制结论，或继续跳转到 JSON 编辑器和格式化工具做进一步修正。",
      ],
      relatedToolIds: ["json", "json-editor", "json-sort"],
    },
    en: {
      metaDescription: "JSON Diff online tool for comparing structured payloads, spotting field-level changes, and reviewing added, removed, or modified data.",
      intro: [
        "JSON Diff is built for comparing two structured payloads and highlighting added, removed, and changed fields quickly.",
        "It works well for API version reviews, config checks, and regression debugging because the differences stay readable instead of buried in raw text.",
      ],
      useCases: [
        "Compare API responses before and after a release to verify field-level changes.",
        "Review config files, fixtures, or test output and isolate exactly what changed.",
        "Turn a noisy payload comparison into a concise review artifact for engineers or QA.",
      ],
      steps: [
        "Paste the old and new JSON payloads into the comparison workspace.",
        "Run the diff and review change counts, paths, and field-level details.",
        "Copy the findings or continue into JSON Editor and Formatter for cleanup work.",
      ],
      relatedToolIds: ["json", "json-editor", "json-sort"],
    },
  },
  "plantuml-editor": {
    zh: {
      metaDescription: "PlantUML 编辑器在线工具，支持基础语法检查、SVG 预览和 UML 图源码编辑，适合快速整理时序图、流程图与接口说明。",
      intro: [
        "PlantUML 编辑器提供一个轻量工作区，用来直接编写 UML 源码、检查基础结构，并在同页查看 SVG 预览。",
        "它适合时序图、流程图和说明文档草稿这类需要快速试写与反复微调的场景；预览会通过 PlantUML Web Server 渲染，因此页面会明确提示联网请求。",
      ],
      useCases: [
        "在接口设计、评审说明或技术文档中快速编写 PlantUML 图，并立即查看 SVG 结果。",
        "先检查 @start... / @end... 结构是否完整，再继续修正图块内容，减少来回切换编辑器的成本。",
        "把图源码整理好后继续配合 Markdown、画板或图片类工具完成文档交付。",
      ],
      steps: [
        "输入或粘贴一段 PlantUML 源码，保持单个 @start... / @end... 图块结构完整。",
        "查看基础语法检查结果，并根据提示修复缺少起止标记或空图块等问题。",
        "等待右侧 SVG 预览刷新，确认结构后继续复制源码或进入相关工具。",
      ],
      relatedToolIds: ["mermaid-editor", "markdown", "text-to-image"],
    },
    en: {
      metaDescription: "PlantUML Editor online tool with basic syntax checks, SVG preview, and browser-based UML source editing for quick diagram iteration.",
      intro: [
        "PlantUML Editor gives you a lightweight workspace for writing UML source, checking the basic block structure, and viewing an SVG preview on the same page.",
        "It works well for sequence diagrams, flowcharts, and draft documentation where you need fast iteration; the preview is rendered through the PlantUML Web Server, so the network request is called out explicitly.",
      ],
      useCases: [
        "Draft PlantUML diagrams for API design notes, reviews, or technical documentation and inspect the SVG output immediately.",
        "Check that the @start... / @end... block is complete before refining the body of the diagram.",
        "Clean up diagram source here, then continue into Markdown, drawing, or image tools for delivery work.",
      ],
      steps: [
        "Paste or write PlantUML source and keep a single @start... / @end... diagram block intact.",
        "Review the basic syntax feedback and fix missing markers, mismatched end tags, or empty diagram bodies.",
        "Wait for the SVG preview to refresh, then copy the source or move into related tools for the next step.",
      ],
      relatedToolIds: ["mermaid-editor", "markdown", "text-to-image"],
    },
  },
  "mermaid-editor": {
    zh: {
      metaDescription: "Mermaid 编辑器在线工具，支持本地编写 Mermaid 图源码、预览流程图/时序图/类图，并导出 PNG 或 SVG。",
      intro: [
        "Mermaid 编辑器把源码编写、模板切换和图形预览放在同一页面里，适合快速试画流程图、时序图、类图和状态图。",
        "当前版本直接在浏览器里使用 Mermaid 本地渲染，不依赖第三方图形服务，适合对隐私和响应速度有要求的文档编写场景。",
      ],
      useCases: [
        "给技术方案、接口说明和知识库补一张轻量流程图，并即时确认节点关系。",
        "在 PR、评审文档或项目周报里快速绘制时序图或状态图，无需切换到单独桌面软件。",
        "把 Mermaid 草图整理好后，再继续进入 Markdown、PlantUML 或文本类工具完善交付内容。",
      ],
      steps: [
        "选择模板或直接粘贴 Mermaid 源码，在左侧编辑器中完成修改。",
        "点击 Render 或使用快捷键刷新右侧预览，确认布局和连线效果。",
        "按需要导出 PNG / SVG，或复制源码继续用于文档与仓库说明。",
      ],
      relatedToolIds: ["plantuml-editor", "markdown", "text-diff"],
    },
    en: {
      metaDescription: "Mermaid Editor online tool for writing Mermaid source locally, previewing flowcharts, sequence diagrams, and class diagrams, and exporting PNG or SVG.",
      intro: [
        "Mermaid Editor keeps source editing, template switching, and live diagram preview in the same workspace for fast flowchart, sequence, class, and state diagram drafting.",
        "This version renders directly in the browser with the local Mermaid runtime, so it does not rely on a third-party diagram service and fits privacy-sensitive documentation workflows.",
      ],
      useCases: [
        "Add lightweight diagrams to architecture notes, API docs, and knowledge base pages while checking node relationships immediately.",
        "Create sequence or state diagrams quickly for pull requests, technical reviews, or weekly project updates without switching to separate desktop software.",
        "Clean up Mermaid drafts here, then continue into Markdown, PlantUML, or text tools to finish the delivery flow.",
      ],
      steps: [
        "Pick a template or paste Mermaid source and edit it in the left-side workspace.",
        "Press Render or use the shortcut to refresh the preview and verify layout and connections.",
        "Export PNG or SVG when ready, or copy the source for your docs and repositories.",
      ],
      relatedToolIds: ["plantuml-editor", "markdown", "text-diff"],
    },
  },
  "markdown-to-pdf": {
    zh: {
      metaDescription:
        "Markdown 转 PDF 在线工具，支持在浏览器内编辑 Markdown、实时预览排版效果，并通过打印流程导出 PDF，适合技术文档、说明书、会议记录和交付材料的快速整理、样式确认与本地转换，可在导出前检查标题、列表、代码块和正文层级是否清晰，页面说明覆盖输入、预览、打印和导出流程，减少交付前反复调整。",
      relatedToolIds: ["markdown-to-word", "markdown", "word-to-pdf"],
    },
    en: {
      metaDescription: "Markdown to PDF online tool for editing, previewing, and exporting print-ready documents directly in the browser.",
      relatedToolIds: ["markdown-to-word", "markdown", "word-to-pdf"],
    },
  },
  "markdown-to-word": {
    zh: {
      metaDescription: "Markdown 转 Word 在线工具，适合把 Markdown 文档整理成可交付的 Word 兼容文件并保留预览确认流程。",
      relatedToolIds: ["markdown-to-pdf", "markdown", "word-to-pdf"],
    },
    en: {
      metaDescription: "Markdown to Word online tool for turning Markdown drafts into Word-compatible documents with live preview before export.",
      relatedToolIds: ["markdown-to-pdf", "markdown", "word-to-pdf"],
    },
  },
  "word-to-pdf": {
    zh: {
      metaDescription: "Word 转 PDF 在线工具，支持浏览器内读取文档、预览内容并导出 PDF，适合交付前快速确认排版。",
      relatedToolIds: ["markdown-to-pdf", "markdown-to-word", "pdf-to-image"],
    },
    en: {
      metaDescription: "Word to PDF online tool for previewing document content in the browser and exporting a quick PDF for handoff.",
      relatedToolIds: ["markdown-to-pdf", "markdown-to-word", "pdf-to-image"],
    },
  },
  "video-mp3": {
    zh: {
      metaDescription:
        "视频转 MP3 在线工具，支持在浏览器本地从视频文件中提取音频、预览处理结果并下载 MP3，适合课程录屏、会议素材、短视频配音和临时音频拆分场景，无需安装额外转换软件，便于在保护素材隐私的同时获得可复用音频文件，页面说明覆盖输入方式、转换用途与下载结果，也适合剪辑、听写和资料归档前的轻量音频准备。",
      relatedToolIds: ["word-to-pdf", "pdf-to-image", "placeholder-image"],
    },
    en: {
      metaDescription: "Video to MP3 online tool for extracting audio locally in the browser and downloading lightweight results fast.",
      relatedToolIds: ["pdf-to-image", "placeholder-image", "text-to-image"],
    },
  },
  "pdf-to-image": {
    zh: {
      metaDescription: "PDF 转图片在线工具，支持分页预览、批量导出和页面级结果检查，适合文档截图与素材拆分。",
      relatedToolIds: ["word-to-pdf", "image-to-pdf", "image-resize"],
    },
    en: {
      metaDescription: "PDF to Image online tool for previewing pages, exporting page images, and splitting document visuals in the browser.",
      relatedToolIds: ["word-to-pdf", "image-to-pdf", "image-resize"],
    },
  },
  "image-compress": {
    zh: {
      metaDescription: "图片压缩在线工具，支持在浏览器本地调整压缩质量、输出格式和透明底色，适合快速减小图片体积并预览结果。",
      relatedToolIds: ["image-convert", "image-resize", "pdf-to-image"],
    },
    en: {
      metaDescription: "Image Compression online tool for reducing image size locally in the browser with quality, export format, and transparency controls.",
      relatedToolIds: ["image-convert", "image-resize", "pdf-to-image"],
    },
  },
  "batch-image-compress": {
    zh: {
      metaDescription: "批量图片压缩在线工具，支持在浏览器本地一次压缩多张图片，并打包为 ZIP 下载，适合素材整理与批量瘦身。",
      relatedToolIds: ["image-compress", "image-convert", "image-resize"],
    },
    en: {
      metaDescription: "Batch Image Compression online tool for compressing multiple images locally in the browser and downloading the results as one ZIP archive.",
      relatedToolIds: ["image-compress", "image-convert", "image-resize"],
    },
  },
  "drawing-board": {
    zh: {
      metaDescription: "在线画板工具，适合快速绘制草图、标注截图和导出轻量视觉素材，无需安装额外软件。",
      relatedToolIds: ["text-to-image", "placeholder-image", "image-resize"],
    },
    en: {
      metaDescription: "Online drawing board for quick sketches, screenshot annotation, and lightweight visual export directly in the browser.",
      relatedToolIds: ["text-to-image", "placeholder-image", "image-resize"],
    },
  },
  "ip-info": {
    zh: {
      metaDescription: "IP 信息查询在线工具，适合查看当前网络上下文、地址字段和调试所需的基础连接信息。",
      relatedToolIds: ["ip-generator", "url-parser", "header-formatter"],
    },
    en: {
      metaDescription: "IP Info online tool for checking current network context, address details, and quick debugging metadata in the browser.",
      relatedToolIds: ["ip-generator", "url-parser", "header-formatter"],
    },
  },
  "hex-calc": {
    zh: {
      metaDescription:
        "十六进制计算器在线工具，支持在浏览器里进行 HEX 数值加减乘除、位运算、进制转换和结果核对，适合调试地址偏移、颜色数值、协议字段、嵌入式数据和开发过程中的十六进制快速计算，也能配合二进制计算和进制转换工具继续检查结果，页面说明覆盖输入、计算和结果复核流程，适合临时核对多种进制结果，效率更高。",
      relatedToolIds: ["binary-calc", "base-convert", "bitwise"],
    },
    en: {
      metaDescription:
        "Hex Calculator online tool for browser-based hexadecimal arithmetic, bitwise checks, base conversion, and result review during address, protocol, color, or embedded data debugging.",
      relatedToolIds: ["binary-calc", "base-convert", "bitwise"],
    },
  },
  "color-picker": {
    zh: {
      metaDescription:
        "图片取色器在线工具，支持在浏览器本地上传图片、点击像素取色、查看 HEX/RGB/HSL 等颜色值并复制结果，适合设计稿还原、网页配色、素材整理和前端开发中的颜色校准，帮助快速从截图、图标或参考图中提取可复用色值，页面说明覆盖上传、取样、格式读取和复制流程，适合设计与开发色值交接，减少手动比对。",
      relatedToolIds: ["color", "rgb-hex", "image-crop"],
    },
    en: {
      metaDescription:
        "Image Color Picker online tool for uploading an image locally, sampling pixels, reading HEX, RGB, and HSL values, and copying colors for design and frontend workflows.",
      relatedToolIds: ["color", "rgb-hex", "image-crop"],
    },
  },
  "rgb-hex": {
    zh: {
      metaDescription:
        "RGB 与 HEX 互转在线工具，支持在浏览器中输入 RGB、HEX 或颜色值并即时转换、预览和复制结果，适合前端样式调试、设计稿标注、品牌色整理和网页配色核对，也便于把设计工具、CSS 代码和图片取色结果统一成可交付的颜色格式，页面说明覆盖输入格式、预览效果和复制方式，适合统一不同来源的颜色表达。",
      relatedToolIds: ["color", "color-picker", "hex-hsv"],
    },
    en: {
      metaDescription:
        "RGB to HEX Converter online tool for converting, previewing, and copying color values in the browser during frontend styling, design handoff, and palette review work.",
      relatedToolIds: ["color", "color-picker", "hex-hsv"],
    },
  },
  "url-query-formatter": {
    zh: {
      metaDescription:
        "URL GET 参数格式化在线工具，支持粘贴完整 URL 或 query string，本地解析、解码、统计重复参数并输出可复制结果。",
      intro: [
        "URL GET 参数格式化工具用于把完整 URL、? 开头的查询串或裸 query string 整理成可读表格和结构化 JSON。",
        "它会保留重复参数，显示原始值与解码值，并提供紧凑 query string 输出，适合接口联调、埋点排查和跳转链接核对。",
      ],
      useCases: [
        "整理带有大量 GET 参数的接口地址，快速确认参数名、参数值和重复项。",
        "排查跳转链接、回调地址或埋点 URL 中的百分号编码内容是否符合预期。",
        "把临时 query string 转成结构化结果，再继续复制、对比或写入调试记录。",
      ],
      steps: [
        "粘贴完整 URL、? 开头的查询串，或直接粘贴 a=1&b=2 形式的 GET 参数。",
        "点击“格式化”查看参数表格、重复项统计和结构化 JSON 输出。",
        "按需使用“压缩输出”生成紧凑 query string，或复制当前结果进入下一步调试。",
      ],
      faqSchema: false,
      relatedToolIds: ["url-parser", "url", "header-formatter"],
    },
    en: {
      metaDescription:
        "URL Query Formatter online tool for parsing full URLs or query strings locally, decoding values, counting repeated parameters, and copying clean output.",
      intro: [
        "URL Query Formatter turns a full URL, a leading-question-mark query, or a raw query string into a readable table and structured JSON.",
        "It preserves repeated parameters, shows raw and decoded values, and can emit a compact query string for API debugging, tracking checks, and redirect review.",
      ],
      useCases: [
        "Clean up API URLs with many GET parameters and verify names, values, and repeated entries quickly.",
        "Inspect redirect links, callback URLs, or tracking URLs to confirm percent-encoded content is correct.",
        "Turn temporary query strings into structured output before copying, comparing, or adding them to debug notes.",
      ],
      steps: [
        "Paste a full URL, a query string that starts with ?, or raw GET parameters such as a=1&b=2.",
        "Click Format to inspect the parameter table, duplicate counts, and structured JSON output.",
        "Use Compact when you need a tight query string, or copy the current result for the next debugging step.",
      ],
      faqSchema: false,
      relatedToolIds: ["url-parser", "url", "header-formatter"],
    },
  },
};

function getDefaultRelatedToolIds(tool) {
  return TOOL_DEFINITIONS
    .filter((candidate) => candidate.categoryId === tool.categoryId && candidate.id !== tool.id)
    .slice(0, 3)
    .map((candidate) => candidate.id);
}

const EDITOR_TOOL_IDS = new Set([
  "json-editor",
  "xml-editor",
  "php-editor",
  "shell-editor",
  "markdown",
  "plantuml-editor",
  "mermaid-editor",
]);

const DIFF_TOOL_IDS = new Set(["json-diff", "text-diff", "folder-compare", "table-compare"]);

const SORT_TOOL_IDS = new Set(["json-sort", "text-sort"]);

const GENERATOR_TOOL_IDS = new Set([
  "barcode-generator",
  "password",
  "uuid",
  "qrcode",
  "random-generator",
  "prime-generator",
  "placeholder-image",
  "text-to-image",
  "gradient-generator",
  "ip-generator",
  "ua-generator",
  "mac-generator",
]);

const CALCULATION_TOOL_IDS = new Set([
  "basic-calculator",
  "binary-calc",
  "hex-calc",
  "octal-calc",
  "complement-calc",
  "pi-calculator",
  "gcd-lcm",
  "bitwise",
  "fibonacci",
  "variance",
]);

const FILE_TOOL_IDS = new Set([
  "ico-generator",
  "svg-optimizer",
  "image-base64",
  "image-convert",
  "image-compress",
  "batch-image-compress",
  "image-to-pdf",
  "pdf-to-image",
  "image-crop",
  "nine-grid",
  "text-to-image",
  "image-resize",
  "image-rotate",
  "image-flip",
  "placeholder-image",
  "video-mp3",
  "drawing-board",
  "color-picker",
  "markdown-to-pdf",
  "markdown-to-word",
  "word-to-pdf",
  "image-exif",
  "file-base64",
  "crc-calculator",
]);

const INSPECT_TOOL_IDS = new Set([
  "jwt",
  "regex",
  "url-parser",
  "ip-info",
  "color-picker",
]);

const TEXT_PROCESSING_TOOL_IDS = new Set([
  "text-reverse",
  "text-shuffle",
  "text-lines",
  "text-dedup",
  "word-count",
  "case-convert",
  "invisible-chars",
]);

const CODEC_TOOL_IDS = new Set([
  "base64",
  "base32",
  "url",
  "unicode",
  "html-entity",
  "ascii-converter",
  "image-base64",
]);

const SECURITY_TOOL_IDS = new Set([
  "hash",
  "md5",
  "aes-des",
  "rsa-tool",
  "bcrypt-tool",
  "crc-calculator",
]);

const TOOL_KIND_SCENES = {
  zh: {
    convert: "跨系统格式转换、样例整理和结果导出",
    codegen: "接口样例整理、类型生成和代码草稿准备",
    editor: "临时编辑、结构修订和内容校对",
    format: "联调前检查、可读化查看和结果复制",
    diff: "差异排查、版本确认和回归比对",
    sort: "顺序整理、字段清洗和统一输出",
    generate: "测试数据准备、示例生成和临时交付",
    calculate: "快速计算、手工校验和调试验证",
    inspect: "字段核对、问题排查和结构查看",
    text: "文本清洗、批量整理和结果核对",
    file: "素材整理、结果预览和轻量交付",
    security: "凭据处理、摘要校验和本地调试",
    default: "浏览器内的临时处理、结果检查和下一步交付",
  },
  en: {
    convert: "cross-system conversions, sample cleanup, and output handoff",
    codegen: "API sample cleanup, type generation, and draft code prep",
    editor: "quick edits, structure fixes, and content review",
    format: "pre-handoff checks, readable output review, and quick copying",
    diff: "difference checks, regression review, and change comparison",
    sort: "ordering cleanup, field normalization, and tidy output",
    generate: "test data prep, sample generation, and lightweight delivery",
    calculate: "quick calculations, manual checks, and debugging verification",
    inspect: "field inspection, issue triage, and structure review",
    text: "text cleanup, batch processing, and output review",
    file: "asset cleanup, preview checks, and lightweight delivery",
    security: "credential handling, digest checks, and local debugging",
    default: "quick browser-based processing, output checks, and the next workflow step",
  },
};

const COLOR_PAIR_FORMATS = {
  "rgb-hex": ["RGB", "HEX"],
  "hex-hsv": ["HEX", "HSV"],
  "rgb-hsv": ["RGB", "HSV"],
  "rgb-cmyk": ["RGB", "CMYK"],
  "hex-cmyk": ["HEX", "CMYK"],
  "hsv-cmyk": ["HSV", "CMYK"],
};

function lowerFirst(value) {
  if (!value) {
    return value;
  }
  return value.charAt(0).toLowerCase() + value.slice(1);
}

function getToolKind(tool) {
  if (tool.tags.includes("codegen") || tool.tags.includes("代码生成")) {
    return "codegen";
  }
  if (getFormatPair(tool) || CODEC_TOOL_IDS.has(tool.id)) {
    return "convert";
  }
  if (EDITOR_TOOL_IDS.has(tool.id)) {
    return "editor";
  }
  if (DIFF_TOOL_IDS.has(tool.id)) {
    return "diff";
  }
  if (SORT_TOOL_IDS.has(tool.id)) {
    return "sort";
  }
  if (GENERATOR_TOOL_IDS.has(tool.id)) {
    return "generate";
  }
  if (CALCULATION_TOOL_IDS.has(tool.id) || tool.id === "scientific-notation" || tool.id === "gray-code") {
    return "calculate";
  }
  if (TEXT_PROCESSING_TOOL_IDS.has(tool.id)) {
    return "text";
  }
  if (FILE_TOOL_IDS.has(tool.id)) {
    return "file";
  }
  if (SECURITY_TOOL_IDS.has(tool.id)) {
    return "security";
  }
  if (INSPECT_TOOL_IDS.has(tool.id)) {
    return "inspect";
  }
  if (tool.id.includes("formatter") || tool.id === "json") {
    return "format";
  }
  return "default";
}

function getFormatPair(tool) {
  if (COLOR_PAIR_FORMATS[tool.id]) {
    const [source, target] = COLOR_PAIR_FORMATS[tool.id];
    return { source, target };
  }

  const name = tool.name.en;
  if (name.includes(" to ")) {
    const [source, target] = name.split(" to ").map((part) => part.trim());
    if (source && target) {
      return { source, target };
    }
  }

  return null;
}

function buildToolSeoBlueprint(tool, language) {
  const pair = getFormatPair(tool);
  const kind = getToolKind(tool);
  const toolName = tool.name[language];
  const categoryName = DISPLAY_GROUP_BY_ID[tool.categoryId]?.name[language] || tool.categoryId;
  const scene = TOOL_KIND_SCENES[language][kind] || TOOL_KIND_SCENES[language].default;

  if (kind === "codegen" && pair) {
    return language === "en"
      ? {
          kind,
          focus: `turn ${pair.source} samples into ${pair.target} code, types, or model scaffolding`,
          sourceLabel: `${pair.source} samples or payloads`,
          resultLabel: `${pair.target} code output`,
          scene,
        }
      : {
          kind,
          focus: `将 ${pair.source} 样例转换为 ${pair.target} 代码、类型或模型草稿`,
          sourceLabel: `${pair.source} 样例或数据片段`,
          resultLabel: `${pair.target} 代码结果`,
          scene,
        };
  }

  if (kind === "convert" && pair) {
    const isBidirectional = tool.name.zh.includes("互转");
    return language === "en"
      ? {
          kind,
          focus: isBidirectional
            ? `convert between ${pair.source} and ${pair.target} values and verify the result before reuse`
            : `convert ${pair.source} input into ${pair.target} output and check the result before reuse`,
          sourceLabel: isBidirectional
            ? `${pair.source} or ${pair.target} values`
            : `${pair.source} content or source files`,
          resultLabel: isBidirectional ? `${pair.source}/${pair.target} output` : `${pair.target} output`,
          scene,
        }
      : {
          kind,
          focus: isBidirectional
            ? `完成 ${pair.source} 与 ${pair.target} 的互转，并在继续使用前检查结果`
            : `完成 ${pair.source} 到 ${pair.target} 的转换，并在继续使用前检查结果`,
          sourceLabel: isBidirectional ? `${pair.source} 或 ${pair.target} 数值` : `${pair.source} 内容或源文件`,
          resultLabel: isBidirectional ? `${pair.source}/${pair.target} 结果` : `${pair.target} 结果`,
          scene,
        };
  }

  if (CODEC_TOOL_IDS.has(tool.id)) {
    const formatName = tool.name.en.replace(/ (Converter|Codec|Decoder|Encoder)$/i, "");
    return language === "en"
      ? {
          kind: "convert",
          focus: `encode, decode, and review ${formatName} results without leaving the browser`,
          sourceLabel: "text, links, or file snippets",
          resultLabel: `${formatName} output`,
          scene,
        }
      : {
          kind: "convert",
          focus: `在浏览器里完成 ${formatName} 编码、解码与结果检查`,
          sourceLabel: "文本、链接或文件片段",
          resultLabel: `${formatName} 结果`,
          scene,
        };
  }

  switch (kind) {
    case "editor":
      return language === "en"
        ? {
            kind,
            focus: `edit content, adjust structure, and keep ${toolName} output organized in one workspace`,
            sourceLabel: "draft content, structured text, or source snippets",
            resultLabel: "cleaned and reusable output",
            scene,
          }
        : {
            kind,
            focus: `在同一工作区里完成内容编辑、结构调整和 ${toolName} 结果整理`,
            sourceLabel: "草稿内容、结构化文本或源片段",
            resultLabel: "整理后的可复用结果",
            scene,
          };
    case "diff":
      return language === "en"
        ? {
            kind,
            focus: `compare two inputs, inspect differences, and keep the changed output easy to review`,
            sourceLabel: "two versions of the same content",
            resultLabel: "highlighted differences and review notes",
            scene,
          }
        : {
            kind,
            focus: "对比两份输入内容，查看差异并快速定位变化位置",
            sourceLabel: "同一内容的两个版本",
            resultLabel: "高亮差异与复核结果",
            scene,
          };
    case "sort":
      return language === "en"
        ? {
            kind,
            focus: `sort items, normalize ordering, and keep ${toolName} output easier to reuse`,
            sourceLabel: "lists, fields, or structured items",
            resultLabel: "sorted output",
            scene,
          }
        : {
            kind,
            focus: `整理顺序、统一排序规则，并输出更容易继续使用的 ${toolName} 结果`,
            sourceLabel: "列表、字段或结构化项",
            resultLabel: "排序后的结果",
            scene,
          };
    case "generate":
      return language === "en"
        ? {
            kind,
            focus: "configure the rules, generate reusable results, and keep them ready for the next step",
            sourceLabel: "rules, parameters, or quantity settings",
            resultLabel: "generated output",
            scene,
          }
        : {
            kind,
            focus: "配置规则、生成可复用的结果，并让输出可直接进入下一步流程",
            sourceLabel: "规则、参数或数量设置",
            resultLabel: "生成结果",
            scene,
          };
    case "calculate":
      return language === "en"
        ? {
            kind,
            focus: `run quick calculations, validate numeric logic, and review computed output with ${toolName}`,
            sourceLabel: "numbers, expressions, or calculation parameters",
            resultLabel: "computed values and supporting output",
            scene,
          }
        : {
            kind,
            focus: `使用 ${toolName} 完成快速计算、数值校验和结果查看`,
            sourceLabel: "数值、表达式或计算参数",
            resultLabel: "计算结果与辅助输出",
            scene,
          };
    case "text":
      return language === "en"
        ? {
            kind,
            focus: `clean up text, transform the content, and keep the result ready to copy or reuse`,
            sourceLabel: "multi-line text or raw content snippets",
            resultLabel: "cleaned text output",
            scene,
          }
        : {
            kind,
            focus: "清洗文本、调整内容形式，并让结果可直接复制或继续处理",
            sourceLabel: "多行文本或待处理片段",
            resultLabel: "整理后的文本结果",
            scene,
          };
    case "file":
      return language === "en"
        ? {
            kind,
            focus: "process files, preview the result, and prepare exports in one workspace",
            sourceLabel: "files or assets you want to process",
            resultLabel: "processed files or preview-ready output",
            scene,
          }
        : {
            kind,
            focus: "处理文件、预览结果并准备导出",
            sourceLabel: "需要处理的文件或素材",
            resultLabel: "处理后的文件或预览结果",
            scene,
          };
    case "security":
      return language === "en"
        ? {
            kind,
            focus: `handle sensitive values locally, inspect security output, and keep the workflow easier to verify`,
            sourceLabel: "tokens, strings, or security-related input",
            resultLabel: "security output you can review locally",
            scene,
          }
        : {
            kind,
            focus: "在本地处理敏感值、检查安全相关结果，并让调试过程更容易核对",
            sourceLabel: "令牌、字符串或安全相关输入",
            resultLabel: "可在本地核对的安全结果",
            scene,
          };
    case "inspect":
      return language === "en"
        ? {
            kind,
            focus: `inspect input data, read key fields, and spot issues before moving to the next tool`,
            sourceLabel: "raw input, URLs, text blocks, or field values",
            resultLabel: "readable fields and inspection notes",
            scene,
          }
        : {
            kind,
            focus: "查看输入内容、读取关键字段，并在进入下一步前先发现问题",
            sourceLabel: "原始输入、URL、文本块或字段值",
            resultLabel: "可读字段与检查结果",
            scene,
          };
    case "format":
      return language === "en"
        ? {
            kind,
            focus: `format the input, improve readability, and review the output in one place`,
            sourceLabel: "raw text or structured snippets",
            resultLabel: "formatted output",
            scene,
          }
        : {
            kind,
            focus: "整理输入内容、提升可读性，并在同一处检查输出结果",
            sourceLabel: "原始文本或结构化片段",
            resultLabel: "整理后的输出结果",
            scene,
          };
    default:
      return language === "en"
        ? {
            kind,
            focus: `handle ${toolName} workflows directly in the browser and keep the result easy to verify`,
            sourceLabel: `${categoryName} input`,
            resultLabel: `${toolName} output`,
            scene,
          }
        : {
            kind,
            focus: `在浏览器里直接处理 ${toolName} 工作流，并让结果更容易核对`,
            sourceLabel: `${categoryName} 输入内容`,
            resultLabel: `${toolName} 结果`,
            scene,
          };
  }
}

function buildToolSteps(tool, language, blueprint) {
  const toolName = tool.name[language];
  const isFileFlow = FILE_TOOL_IDS.has(tool.id) || blueprint.kind === "file";

  if (language === "en") {
    if (blueprint.kind === "generate") {
      return [
        `Set the rules, options, or quantity you want ${toolName} to use.`,
        `Run the main ${toolName} action and review the generated output immediately.`,
        "Copy, download, or carry the result into the next tool in your workflow.",
      ];
    }

    if (blueprint.kind === "calculate") {
      return [
        `Enter the numbers, expressions, or parameters you want ${toolName} to process.`,
        `Run the calculation and review the output, supporting values, or intermediate results.`,
        "Copy the result or continue into a related tool for the next debugging step.",
      ];
    }

    if (blueprint.kind === "diff") {
      return [
        `Prepare the two versions you want ${toolName} to compare.`,
        "Run the comparison and review the highlighted changes or mismatched fields.",
        "Copy the review output or continue into a formatter, editor, or converter if needed.",
      ];
    }

    if (isFileFlow) {
      return [
        `Prepare the files or assets you want ${toolName} to process.`,
        "Adjust the main options, run the task, and preview the resulting output.",
        "Download the result or continue into another tool for the next handoff step.",
      ];
    }

    return [
      `Prepare the ${blueprint.sourceLabel} you want ${toolName} to handle.`,
      `Run the core ${toolName} action and review the ${lowerFirst(blueprint.resultLabel)}.`,
      "Copy the result or continue into a related tool for the next step.",
    ];
  }

  if (blueprint.kind === "generate") {
    return [
      `先设置 ${toolName} 需要使用的规则、选项或生成数量。`,
      `执行 ${toolName} 的核心操作，并立即查看生成结果。`,
      "复制、下载结果，或继续跳转到下一步需要的相关工具。",
    ];
  }

  if (blueprint.kind === "calculate") {
    return [
      `输入需要通过 ${toolName} 处理的数值、表达式或参数。`,
      "执行计算，并查看结果、辅助值或中间输出。",
      "复制结果，或继续结合相关工具完成下一步调试。",
    ];
  }

  if (blueprint.kind === "diff") {
    return [
      `准备需要通过 ${toolName} 对比的两份内容。`,
      "执行对比，并查看高亮差异或不一致字段。",
      "按需复制结果，或继续进入格式化、编辑和转换工具。",
    ];
  }

  if (isFileFlow) {
    return [
      `准备需要通过 ${toolName} 处理的文件或素材。`,
      "调整主要选项、执行处理，并预览结果输出。",
      "下载结果，或继续跳转到下一个交付环节需要的工具。",
    ];
  }

  return [
    `准备需要交给 ${toolName} 处理的${blueprint.sourceLabel}。`,
    `执行 ${toolName} 的核心操作，并检查${blueprint.resultLabel}。`,
    "复制结果，或继续进入相关工具完成下一步处理。",
  ];
}

function mergeSeoContent(base, override = {}) {
  return {
    ...base,
    ...override,
    intro: override.intro ?? base.intro,
    useCases: override.useCases ?? base.useCases,
    steps: override.steps ?? base.steps,
    faq: override.faq ?? base.faq,
    faqSchema: override.faqSchema ?? base.faqSchema,
    relatedToolIds: override.relatedToolIds ?? base.relatedToolIds,
  };
}

function buildDefaultToolSeo(tool, language) {
  const toolName = tool.name[language];
  const blueprint = buildToolSeoBlueprint(tool, language);
  const metaDescription =
    language === "en"
      ? `${toolName}: ${blueprint.focus}.`
      : `${toolName}：${blueprint.focus.replace(/^在浏览器里/, "")}。`;

  return {
    metaTitle: language === "en" ? `${toolName} Online` : `${toolName} 在线工具`,
    metaDescription,
    intro: [metaDescription],
    useCases:
      language === "en"
        ? [
            `Prepare ${lowerFirst(blueprint.sourceLabel)} and use ${toolName} to produce ${lowerFirst(blueprint.resultLabel)} for ${blueprint.scene}.`,
          ]
        : [
            `准备好${blueprint.sourceLabel}，用 ${toolName} 生成适合${blueprint.scene}的${blueprint.resultLabel}。`,
          ],
    steps: buildToolSteps(tool, language, blueprint),
    faq: [],
    faqSchema: false,
    relatedToolIds: getDefaultRelatedToolIds(tool),
    reviewedAt: PRIORITY_TOOL_SEO[tool.id] ? PRIORITY_CONTENT_REVIEWED_AT : null,
  };
}

function buildToolSeo(tool) {
  return {
    zh: mergeSeoContent(mergeSeoContent(buildDefaultToolSeo(tool, "zh"), TOOL_SEO_OVERRIDES[tool.id]?.zh), PRIORITY_TOOL_SEO[tool.id]?.zh),
    en: mergeSeoContent(mergeSeoContent(buildDefaultToolSeo(tool, "en"), TOOL_SEO_OVERRIDES[tool.id]?.en), PRIORITY_TOOL_SEO[tool.id]?.en),
  };
}

const TOOLS_WITH_SEO = TOOL_DEFINITIONS.map((tool) => ({
  ...tool,
  seo: buildToolSeo(tool),
}));

export const CATEGORIES = DISPLAY_GROUPS.map((category) => ({
  ...category,
  tools: TOOLS_WITH_SEO.filter((tool) => tool.categoryId === category.id),
}));

export const ALL_TOOLS = TOOLS_WITH_SEO;

export const CATEGORY_BY_ID = Object.fromEntries(
  CATEGORIES.map((category) => [category.id, category]),
);

export const TOOL_BY_ID = Object.fromEntries(
  ALL_TOOLS.map((tool) => [tool.id, tool]),
);

export const TOOL_BY_SLUG = Object.fromEntries(
  ALL_TOOLS.map((tool) => [tool.slug, tool]),
);

export const TOOL_SLUG_ALIASES = {
  "json-formatter": "json",
  "json-viewer": "json",
  "json-escape": "json",
};

export const PAGES = {
  home: {
    id: "home",
    slug: "",
    title: { zh: "U途工具", en: "UTool" },
    description: {
      zh: "为开发者和内容团队提供 JSON、编码、文本、图片、音视频、数学、网络与颜色处理工具。",
      en: "A browser-based toolbox for developers covering JSON, encoding, text, image, media, math, network and color workflows.",
    },
  },
  privacy: {
    id: "privacy",
    slug: "privacy-policy",
    title: { zh: "隐私协议", en: "Privacy Policy" },
    description: {
      zh: "查看 U途工具的隐私政策与本地处理说明。",
      en: "Read the privacy policy and local-processing statement for UTool.",
    },
  },
  disclaimer: {
    id: "disclaimer",
    slug: "disclaimer",
    title: { zh: "免责声明", en: "Disclaimer" },
    description: {
      zh: "查看 U途工具的免责声明、适用范围与责任边界。",
      en: "Read the disclaimer, usage scope and liability notes for UTool.",
    },
  },
  friends: {
    id: "friends",
    slug: "friends",
    title: { zh: "友情链接", en: "Friend Links" },
    description: {
      zh: "浏览 U途工具精选的开发、效率与 AI 相关网站，查看本站链接资料和免费友情链接申请方式。",
      en: "Explore websites for development, productivity and AI, and find UTool's website details and free link application guidelines.",
    },
  },
  contact: {
    id: "contact",
    slug: "contact-us",
    title: { zh: "联系我们", en: "Contact Us" },
    description: {
      zh: "通过表单或邮箱联系 U途工具团队，反馈问题或提出工具需求。",
      en: "Contact the UTool team for feedback, bug reports or new tool requests.",
    },
  },
};

export function getToolSeo(tool, language) {
  if (!tool?.seo) {
    return null;
  }
  return tool.seo[language] || tool.seo.zh || tool.seo.en || null;
}

export function getToolDescription(tool, language) {
  const seo = getToolSeo(tool, language);
  if (!seo) {
    return "";
  }
  return seo.metaDescription;
}
