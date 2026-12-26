import { FEATURED_TOOL_IDS, HOME_IDENTITY } from "./lib/priority-seo.js";
import { updateAnalyticsPage } from "./lib/analytics.js";
import { Suspense, lazy, useEffect, useLayoutEffect, useMemo, useState } from "react";
import {
  Search,
  PanelLeftClose,
  PanelLeftOpen,
  ArrowUp,
  Globe,
  Maximize2,
  Minimize2,
  Moon,
  Sun,
  ChevronDown,
  ChevronRight,
  FileJson,
  Code2,
  ArrowUpDown,
  FileCode,
  FileText,
  Binary,
  Link,
  Type,
  SquareCheck,
  GitCompare,
  Shield,
  Hash,
  Key,
  Fingerprint,
  QrCode,
  Sparkles,
  Shuffle,
  Minus,
  ArrowUpAZ,
  ArrowLeftRight,
  Clock,
  Calculator,
  HardDrive,
  Crop,
  Grid3x3,
  RotateCw,
  FlipHorizontal,
  AudioLines,
  Clapperboard,
  Pen,
  PenLine,
  Pipette,
  Image as ImageIcon,
  Dices,
  TrendingUp,
  Sigma,
  Network,
  Palette,
  Mail,
  FileWarning,
  Lock,
  Cookie,
  Database,
  Languages,
  SpellCheck,
  Banknote,
  Camera,
  FileUp,
  LayoutGrid,
  MonitorSmartphone,
  ShieldCheck,
  FolderGit2,
  TableProperties,
  Film,
  FileArchive,
  Timer,
  Ruler,
  FileSearch,
  Bot,
} from "lucide-react";
import { Logo } from "./components/Logo";
import {
  Modal,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ArticleSection,
  Input,
} from "./components/ui";
import { ToastProvider } from "./components/toast";
import { CATEGORIES, CATEGORY_BY_ID, ALL_TOOLS, TOOL_BY_ID } from "./lib/catalog";
import { CONTACT_CONTENT, DISCLAIMER_CONTENT, PRIVACY_CONTENT } from "./lib/legal";
import { FRIEND_LINKS, getFriendsContent } from "./lib/friends";
import { withExternalUtmSource } from "./lib/external-links.js";
import {
  applyMeta,
  buildPathForPage,
  buildPathForRoute,
  buildPathForTool,
  resolveRoute,
} from "./lib/seo";
import { SITE_NAME, SITE_NAME_EN, STORAGE_KEYS } from "./lib/site";
import {
  clearDeniedStorage,
  getDefaultConsentState,
  readConsentState,
  readStorageItem,
  saveConsentState,
  syncAnalyticsConsent,
  writeStorageItem,
} from "./lib/consent";

const HOME_TOOL_ID = "xml-editor";
const HOME_FEATURED_TOOL_IDS = FEATURED_TOOL_IDS;

const CATEGORY_ICONS = {
  "data-json": FileJson,
  encoding: Binary,
  security: Shield,
  "text-docs": Type,
  numeric: ArrowLeftRight,
  "math-random": Sigma,
  "image-canvas": ImageIcon,
  "media-audio": Clapperboard,
  "network-debug": Globe,
  "color-design": Palette,
};

const PAGE_ICONS = {
  privacy: Lock,
  disclaimer: FileWarning,
  contact: Mail,
  friends: Link,
};

function lazyNamed(factory, exportName) {
  return lazy(() =>
    factory().then((module) => ({
      default: module[exportName],
    })),
  );
}

const LazyJsonTools = lazyNamed(() => import("./tools/JsonTools"), "JsonTools");
const LazyEncodingTools = lazyNamed(() => import("./tools/EncodingTools"), "EncodingTools");
const LazyTextCompareTool = lazyNamed(() => import("./tools/TextCompareTool"), "TextCompareTool");
const LazyFolderCompareTool = lazyNamed(() => import("./tools/FolderCompareTool"), "FolderCompareTool");
const LazyTableCompareTool = lazyNamed(() => import("./tools/TableCompareTool"), "TableCompareTool");
const LazyTextTools = lazyNamed(() => import("./tools/TextTools"), "TextTools");
const LazyCryptoTools = lazyNamed(() => import("./tools/CryptoTools"), "CryptoTools");
const LazyGeneratorTools = lazyNamed(
  () => import("./tools/GeneratorTools"),
  "GeneratorTools",
);
const LazyConverterTools = lazyNamed(
  () => import("./tools/ConverterTools"),
  "ConverterTools",
);
const LazyCalculationTools = lazyNamed(
  () => import("./tools/CalculationTools"),
  "CalculationTools",
);
const LazyImageTools = lazyNamed(() => import("./tools/ImageTools"), "ImageTools");
const LazyMathTools = lazyNamed(() => import("./tools/MathTools"), "MathTools");
const LazyNetworkTools = lazyNamed(() => import("./tools/NetworkTools"), "NetworkTools");
const LazyIpValidatorTool = lazyNamed(() => import("./tools/IpValidatorTool"), "IpValidatorTool");
const LazyColorTools = lazyNamed(() => import("./tools/ColorTools"), "ColorTools");
const LazyFibonacciTool = lazyNamed(
  () => import("./tools/FibonacciTool"),
  "FibonacciTool",
);
const LazyMediaTools = lazyNamed(() => import("./tools/MediaTools"), "MediaTools");
const LazyXmlTools = lazyNamed(() => import("./tools/XmlTools"), "XmlTools");
const LazyXmlJsonTool = lazyNamed(() => import("./tools/XmlJsonTool"), "XmlJsonTool");
const LazyPhpEditorTool = lazyNamed(() => import("./tools/PhpEditorTool"), "PhpEditorTool");
const LazyShellEditorTool = lazyNamed(() => import("./tools/ShellEditorTool"), "ShellEditorTool");
const LazySqlFormatterTool = lazyNamed(() => import("./tools/SqlFormatterTool"), "SqlFormatterTool");
const LazyCronTool = lazyNamed(() => import("./tools/CronTool"), "CronTool");
const LazyFileHashTool = lazyNamed(() => import("./tools/FileHashTool"), "FileHashTool");
const LazyTableJsonTool = lazyNamed(() => import("./tools/TableJsonTool"), "TableJsonTool");
const LazyJavaScriptTool = lazyNamed(() => import("./tools/JavaScriptTool"), "JavaScriptTool");
const LazySourceCodeTool = lazyNamed(() => import("./tools/SourceCodeTool"), "SourceCodeTool");
const LazyImageWatermarkTool = lazyNamed(() => import("./tools/ImageWatermarkTool"), "ImageWatermarkTool");
const LazyQrReaderTool = lazyNamed(() => import("./tools/QrReaderTool"), "QrReaderTool");
const LazySubnetTool = lazyNamed(() => import("./tools/SubnetTool"), "SubnetTool");
const LazyHtmlMarkdownTool = lazyNamed(() => import("./tools/HtmlMarkdownTool"), "HtmlMarkdownTool");
const LazyChineseConverterTool = lazyNamed(() => import("./tools/ChineseConverterTool"), "ChineseConverterTool");
const LazyFullwidthTool = lazyNamed(() => import("./tools/FullwidthTool"), "FullwidthTool");
const LazyMorseTool = lazyNamed(() => import("./tools/MorseTool"), "MorseTool");
const LazyPinyinTool = lazyNamed(() => import("./tools/PinyinTool"), "PinyinTool");
const LazyRmbUppercaseTool = lazyNamed(() => import("./tools/RmbUppercaseTool"), "RmbUppercaseTool");
const LazyBarcodeTool = lazyNamed(() => import("./tools/BarcodeTool"), "BarcodeTool");
const LazyIcoTool = lazyNamed(() => import("./tools/IcoTool"), "IcoTool");
const LazySvgOptimizerTool = lazyNamed(() => import("./tools/SvgOptimizerTool"), "SvgOptimizerTool");
const LazyDeveloperConverterTool = lazyNamed(() => import("./tools/DeveloperConverterTool"), "DeveloperConverterTool");
const LazyGzipTool = lazyNamed(() => import("./tools/GzipTool"), "GzipTool");
const LazyJsonGetTool = lazyNamed(() => import("./tools/JsonGetTool"), "JsonGetTool");
const LazyJsonMergeTool = lazyNamed(() => import("./tools/JsonMergeTool"), "JsonMergeTool");
const LazyJsonTomlTool = lazyNamed(() => import("./tools/JsonTomlTool"), "JsonTomlTool");
const LazyJsonDartTool = lazyNamed(() => import("./tools/JsonDartTool"), "JsonDartTool");
const LazyJavaFormatterTool = lazyNamed(() => import("./tools/JavaFormatterTool"), "JavaFormatterTool");
const LazyJsonGeneratorTool = lazyNamed(() => import("./tools/JsonGeneratorTool"), "JsonGeneratorTool");
const LazyRunJsTool = lazyNamed(() => import("./tools/RunJsTool"), "RunJsTool");
const LazyXPathTool = lazyNamed(() => import("./tools/XPathTool"), "XPathTool");
const LazyRsaTool = lazyNamed(() => import("./tools/RsaTool"), "RsaTool");
const LazyPropertiesYamlTool = lazyNamed(
  () => import("./tools/PropertiesYamlTool"),
  "PropertiesYamlTool",
);
const LazyImageExifTool = lazyNamed(
  () => import("./tools/ImageExifTool"),
  "ImageExifTool",
);
const LazySqlToEntityTool = lazyNamed(
  () => import("./tools/SqlToEntityTool"),
  "SqlToEntityTool",
);
const LazyPhpSerializeTool = lazyNamed(
  () => import("./tools/PhpSerializeTool"),
  "PhpSerializeTool",
);
const LazyHexCodecTool = lazyNamed(
  () => import("./tools/HexCodecTool"),
  "HexCodecTool",
);
const LazyBase58CodecTool = lazyNamed(
  () => import("./tools/Base58CodecTool"),
  "Base58CodecTool",
);
const LazyFileBase64Tool = lazyNamed(
  () => import("./tools/FileBase64Tool"),
  "FileBase64Tool",
);
const LazyBcryptTool = lazyNamed(
  () => import("./tools/BcryptTool"),
  "BcryptTool",
);
const LazyCrcCalculatorTool = lazyNamed(
  () => import("./tools/CrcCalculatorTool"),
  "CrcCalculatorTool",
);
const LazyUaParserTool = lazyNamed(
  () => import("./tools/UaParserTool"),
  "UaParserTool",
);
const LazyCssFlexGeneratorTool = lazyNamed(
  () => import("./tools/CssFlexGeneratorTool"),
  "CssFlexGeneratorTool",
);
const LazyCssShadowGlassTool = lazyNamed(
  () => import("./tools/CssShadowGlassTool"),
  "CssShadowGlassTool",
);
const LazyLunarCalendarTool = lazyNamed(
  () => import("./tools/LunarCalendarTool"),
  "LunarCalendarTool",
);
const LazyWebSocketTesterTool = lazyNamed(
  () => import("./tools/WebSocketTesterTool"),
  "WebSocketTesterTool",
);
const LazyKeyCodeTool = lazyNamed(() => import("./tools/KeyCodeTool"), "KeyCodeTool");
const LazyCubicBezierTool = lazyNamed(
  () => import("./tools/CubicBezierTool"),
  "CubicBezierTool",
);
const LazyIdCardValidatorTool = lazyNamed(
  () => import("./tools/IdCardValidatorTool"),
  "IdCardValidatorTool",
);
const LazyHttpStatusTool = lazyNamed(() => import("./tools/HttpStatusTool"), "HttpStatusTool");
const LazyUnitConverterTool = lazyNamed(
  () => import("./tools/UnitConverterTool"),
  "UnitConverterTool",
);
const LazyCoordinateConverterTool = lazyNamed(
  () => import("./tools/CoordinateConverterTool"),
  "CoordinateConverterTool",
);
const LazyPortReferenceTool = lazyNamed(
  () => import("./tools/PortReferenceTool"),
  "PortReferenceTool",
);
const LazyStopwatchTool = lazyNamed(
  () => import("./tools/StopwatchTool"),
  "StopwatchTool",
);
const LazySpecialSymbolsTool = lazyNamed(
  () => import("./tools/SpecialSymbolsTool"),
  "SpecialSymbolsTool",
);
const LazyUsdUppercaseTool = lazyNamed(
  () => import("./tools/UsdUppercaseTool"),
  "UsdUppercaseTool",
);
const LazyPpiCalculatorTool = lazyNamed(
  () => import("./tools/PpiCalculatorTool"),
  "PpiCalculatorTool",
);
const LazyChartGeneratorTool = lazyNamed(
  () => import("./tools/ChartGeneratorTool"),
  "ChartGeneratorTool",
);
const LazyAsciiArtTool = lazyNamed(
  () => import("./tools/AsciiArtTool"),
  "AsciiArtTool",
);
const LazyPhysicalUnitConverterTool = lazyNamed(
  () => import("./tools/PhysicalUnitConverterTool"),
  "PhysicalUnitConverterTool",
);
const LazyGifTool = lazyNamed(() => import("./tools/GifTool"), "GifTool");
const LazyZipTool = lazyNamed(() => import("./tools/ZipTool"), "ZipTool");
const LazyJsonChartStudioTool = lazyNamed(
  () => import("./tools/JsonChartStudioTool"),
  "JsonChartStudioTool",
);
const LazyTimerStopwatchTool = lazyNamed(
  () => import("./tools/TimerStopwatchTool"),
  "TimerStopwatchTool",
);
const LazyCssUnitConverterTool = lazyNamed(
  () => import("./tools/CssUnitConverterTool"),
  "CssUnitConverterTool",
);
const LazySvgEditorTool = lazyNamed(
  () => import("./tools/SvgEditorTool"),
  "SvgEditorTool",
);
const LazyColorPalettesTool = lazyNamed(
  () => import("./tools/ColorPalettesTool"),
  "ColorPalettesTool",
);
const LazyMimeTypeLookupTool = lazyNamed(
  () => import("./tools/MimeTypeLookupTool"),
  "MimeTypeLookupTool",
);
const LazyRobotsTxtTool = lazyNamed(
  () => import("./tools/RobotsTxtTool"),
  "RobotsTxtTool",
);
const LazyIpIntConverterTool = lazyNamed(
  () => import("./tools/IpIntConverterTool"),
  "IpIntConverterTool",
);
const LazyBandwidthCalculatorTool = lazyNamed(
  () => import("./tools/BandwidthCalculatorTool"),
  "BandwidthCalculatorTool",
);
const LazyTorrentToMagnetTool = lazyNamed(
  () => import("./tools/TorrentToMagnetTool"),
  "TorrentToMagnetTool",
);
const LazyThunderUrlTool = lazyNamed(
  () => import("./tools/ThunderUrlTool"),
  "ThunderUrlTool",
);
const LazyHtpasswdGeneratorTool = lazyNamed(
  () => import("./tools/HtpasswdGeneratorTool"),
  "HtpasswdGeneratorTool",
);
const LazyJsonPhpArrayTool = lazyNamed(
  () => import("./tools/JsonPhpArrayTool"),
  "JsonPhpArrayTool",
);
const LazyCsvToTableTool = lazyNamed(
  () => import("./tools/CsvToTableTool"),
  "CsvToTableTool",
);
const LazyHtmlToJsTool = lazyNamed(
  () => import("./tools/HtmlToJsTool"),
  "HtmlToJsTool",
);
const LazySerialNumberGeneratorTool = lazyNamed(
  () => import("./tools/SerialNumberGeneratorTool"),
  "SerialNumberGeneratorTool",
);
const LazyEmojiPickerTool = lazyNamed(
  () => import("./tools/EmojiPickerTool"),
  "EmojiPickerTool",
);
const LazyFileMagicBytesTool = lazyNamed(
  () => import("./tools/FileMagicBytesTool"),
  "FileMagicBytesTool",
);
const LazyDiskPartitionCalculatorTool = lazyNamed(
  () => import("./tools/DiskPartitionCalculatorTool"),
  "DiskPartitionCalculatorTool",
);
const LazyHealthCalculatorTool = lazyNamed(
  () => import("./tools/HealthCalculatorTool"),
  "HealthCalculatorTool",
);
const LazyImageRoundedCornersTool = lazyNamed(
  () => import("./tools/ImageRoundedCornersTool"),
  "ImageRoundedCornersTool",
);
const LazySignatureExtractorTool = lazyNamed(
  () => import("./tools/SignatureExtractorTool"),
  "SignatureExtractorTool",
);
const LazyImageMarkupTool = lazyNamed(
  () => import("./tools/ImageMarkupTool"),
  "ImageMarkupTool",
);

const HOME_TOOL_BLURBS = {
  "xml-editor": {
    zh: "编辑、格式化并校验 XML，定位标签错误。",
    en: "Edit, format, and validate XML with error locations.",
  },
  json: {
    zh: "格式化、校验与压缩 JSON 内容。",
    en: "Format, validate, and compress JSON content.",
  },
  "json-editor": {
    zh: "按路径定位并编辑 JSON 字段。",
    en: "Locate and edit JSON fields by path.",
  },
  "mongodb-formatter": {
    zh: "格式化 MongoDB 片段，保留 BSON 构造器写法。",
    en: "Format MongoDB snippets while keeping BSON constructors.",
  },
  "plantuml-editor": {
    zh: "编写 PlantUML 源码并预览图像。",
    en: "Write PlantUML source and preview the diagram.",
  },
  password: {
    zh: "生成安全、可配置的随机密码。",
    en: "Generate secure passwords with adjustable rules.",
  },
  "word-to-pdf": {
    zh: "在浏览器内读取 Word 并导出 PDF。",
    en: "Read Word documents in the browser and export PDF.",
  },
  "mermaid-editor": {
    zh: "本地编写 Mermaid 图并导出 PNG 或 SVG。",
    en: "Write Mermaid diagrams locally and export PNG or SVG.",
  },
};

const HOME_CATEGORY_SUMMARIES = {
  "data-json": {
    zh: "格式化、校验、转换与结构比对，适合接口联调和样例整理。",
    en: "Format, validate, transform, and compare structured payloads for API work.",
  },
  encoding: {
    zh: "Base64、Unicode、URL 与图片编码转换，覆盖常见字符处理场景。",
    en: "Handle Base64, Unicode, URL, and image encoding workflows in one place.",
  },
  "text-docs": {
    zh: "文本整理、Markdown 处理、文档导出与符号查找，适合内容团队和开发文档场景。",
    en: "Clean up text, process Markdown, export documents, and look up symbols for content and docs work.",
  },
  security: {
    zh: "哈希、加解密、密码与标识生成，满足日常安全调试需求。",
    en: "Generate hashes, encrypt content, and create passwords or identifiers fast.",
  },
  numeric: {
    zh: "时间戳、进制、补码、单位与坐标换算，以及秒表、美元大写和屏幕 PPI 计算。",
    en: "Convert timestamps, bases, complements, units and coordinates, plus stopwatch, USD amounts and screen PPI.",
  },
  "math-random": {
    zh: "圆周率、质数、随机数、斐波那契与方差计算集中处理。",
    en: "Explore PI, primes, randomness, Fibonacci, and variance calculations.",
  },
  "image-canvas": {
    zh: "裁剪、缩放、旋转、九宫格、占位图与画板工具一站式完成。",
    en: "Crop, resize, rotate, sketch, and prepare images without leaving the browser.",
  },
  "media-audio": {
    zh: "视频转音频等轻量媒体处理。",
    en: "Lightweight media work such as extracting audio from video.",
  },
  "network-debug": {
    zh: "IP、User-Agent、Header、Cookie、URL、端口与状态码查询，面向调试与排查流程。",
    en: "Inspect IP, User-Agent, headers, cookies, URLs, ports and status codes for debugging workflows.",
  },
  "color-design": {
    zh: "HEX、RGB、HSV、CMYK 与渐变工具，服务设计交付与前端实现。",
    en: "Convert color models and generate gradients for design delivery and frontend work.",
  },
};

const HOME_BENEFITS = [
  {
    id: "local",
    icon: Shield,
    title: { zh: "隐私优先", en: "Privacy-first" },
    text: { zh: "工具页说明本地与外部处理", en: "Processing details on each tool page" },
  },
  {
    id: "workflow",
    icon: Sparkles,
    title: { zh: "高频覆盖", en: "High-frequency tasks" },
    text: { zh: "围绕开发与内容工作流", en: "Built for developer and content workflows" },
  },
  {
    id: "language",
    icon: Globe,
    title: { zh: "双语可用", en: "Bilingual" },
    text: { zh: "中英文页面可独立访问", en: "Chinese and English pages stay accessible" },
  },
  {
    id: "lightweight",
    icon: Maximize2,
    title: { zh: "打开即用", en: "Open and use" },
    text: { zh: "无需安装额外软件", en: "No extra software required" },
  },
];

const TOOL_ICONS = {
  "table-json": FileJson,
  "javascript-formatter": Code2,
  "yaml-editor": FileCode,
  "html-formatter": Code2,
  "css-formatter": FileCode,
  "image-watermark": ImageIcon,
  "sql-formatter": Database,
  cron: Clock,
  "qr-reader": QrCode,
  "subnet-calculator": Network,
  "html-to-markdown": FileText,
  "chinese-converter": Languages,
  "fullwidth-converter": ArrowLeftRight,
  "morse-code": AudioLines,
  pinyin: SpellCheck,
  "rmb-uppercase": Banknote,
  "curl-to-code": Code2,
  "json-to-sql": Database,
  "json-to-schema": FileJson,
  "file-hash": Hash,
  json: FileJson,
  "mongodb-formatter": Database,
  "json-editor": Pen,
  "xml-editor": FileCode,
  "php-editor": FileCode,
  "shell-editor": FileCode,
  "json-sort": ArrowUpDown,
  "json-diff": GitCompare,
  "json-merge": GitCompare,
  "json-xml": FileCode,
  "xml-json-converter": ArrowLeftRight,
  "json-csv": FileText,
  "json-yaml": FileCode,
  "json-toml": ArrowLeftRight,
  "json-dart": Code2,
  "java-formatter": Code2,
  "json-generator": FileJson,
  "json-get": ArrowLeftRight,
  "json-java": Code2,
  "json-ts": Code2,
  "json-python": Code2,
  "json-go": Code2,
  "json-csharp": Code2,
  jwt: Lock,
  base64: Binary,
  base32: Binary,
  url: Link,
  unicode: Type,
  "html-entity": Code2,
  "text-diff": GitCompare,
  "folder-compare": FolderGit2,
  "table-compare": TableProperties,
  "text-reverse": ArrowLeftRight,
  "text-shuffle": Shuffle,
  "text-lines": Minus,
  "text-dedup": SquareCheck,
  "text-sort": ArrowUpAZ,
  regex: Code2,
  "word-count": FileText,
  "case-convert": Type,
  markdown: FileText,
  "plantuml-editor": FileCode,
  "mermaid-editor": FileCode,
  "markdown-to-pdf": FileText,
  "markdown-to-word": FileText,
  "word-to-pdf": FileText,
  "invisible-chars": FileText,
  "ascii-converter": Type,
  hash: Hash,
  md5: Lock,
  "aes-des": Shield,
  password: Key,
  uuid: Fingerprint,
  qrcode: QrCode,
  color: Palette,
  "rgb-hex": Palette,
  timestamp: Clock,
  "base-convert": Binary,
  "image-base64": ImageIcon,
  "storage-converter": HardDrive,
  "binary-calc": Calculator,
  "hex-calc": Calculator,
  "octal-calc": Calculator,
  "complement-calc": Binary,
  "scientific-notation": Calculator,
  "gray-code": Binary,
  "basic-calculator": Calculator,
  "image-convert": ArrowLeftRight,
  "image-compress": Minimize2,
  "batch-image-compress": Minimize2,
  "image-to-pdf": FileText,
  "pdf-to-image": ImageIcon,
  "image-crop": Crop,
  "nine-grid": Grid3x3,
  "text-to-image": Type,
  "image-resize": Maximize2,
  "image-rotate": RotateCw,
  "image-flip": FlipHorizontal,
  "video-mp3": AudioLines,
  "placeholder-image": ImageIcon,
  "drawing-board": Pen,
  "color-picker": Pipette,
  "pi-calculator": Calculator,
  "gcd-lcm": Hash,
  bitwise: Binary,
  "random-generator": Dices,
  "prime-generator": Hash,
  fibonacci: TrendingUp,
  variance: Calculator,
  "ip-generator": Network,
  "ip-validator": SquareCheck,
  "ua-generator": Globe,
  "mac-generator": Network,
  "url-parser": Link,
  "url-query-formatter": Link,
  "cookie-formatter": Cookie,
  "header-formatter": FileText,
  "ip-info": Globe,
  "hex-hsv": Palette,
  "rgb-hsv": Palette,
  "rgb-cmyk": Palette,
  "hex-cmyk": Palette,
  "hsv-cmyk": Palette,
  "invert-color": Palette,
  "gradient-generator": Palette,
  "rsa-tool": Key,
  "properties-yaml": ArrowLeftRight,
  "image-exif": Camera,
  "sql-to-entity": Database,
  "php-serialize": FileCode,
  "hex-codec": Binary,
  "base58-codec": Binary,
  "file-base64": FileUp,
  "bcrypt-tool": ShieldCheck,
  "crc-calculator": Hash,
  "ua-parser": MonitorSmartphone,
  "css-flex-generator": LayoutGrid,
  "css-shadow-glass": Sparkles,
  "physical-unit-converter": ArrowLeftRight,
  "gif-tool": Film,
  "zip-tool": FileArchive,
  "json-chart-studio": TrendingUp,
  "timer-stopwatch": Timer,
  "css-unit-converter": Ruler,
  "svg-editor": Pen,
  "color-palettes": Palette,
  "mime-type-lookup": FileSearch,
  "robots-txt-generator": Bot,
  "ip-int-converter": Network,
  "bandwidth-calculator": TrendingUp,
  "torrent-to-magnet": Link,
  "thunder-url": Link,
  "htpasswd-generator": ShieldCheck,
  "json-php-array": FileCode,
  "csv-to-table": TableProperties,
  "html-to-js": Code2,
  "serial-number-generator": Hash,
  "emoji-picker": Sparkles,
  "file-magic-bytes": FileSearch,
  "disk-partition-calculator": HardDrive,
  "health-calculator": Calculator,
  "image-rounded-corners": Crop,
  "signature-extractor": Pen,
  "image-markup": PenLine,
};

function getStoredValue(key, fallback) {
  return readStorageItem(key, { fallback });
}

function isCompactViewport() {
  return typeof window !== "undefined" && window.innerWidth <= 760;
}

function getScrollTopThreshold() {
  if (typeof window === "undefined") {
    return 280;
  }
  return Math.min(560, Math.max(280, window.innerHeight * 0.6));
}

function shouldReduceMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function shouldShowScrollTopButton() {
  if (typeof window === "undefined") {
    return false;
  }
  const scrollHeight = Math.max(
    document.body?.scrollHeight || 0,
    document.documentElement?.scrollHeight || 0,
  );
  const maxScrollableDistance = scrollHeight - window.innerHeight;
  const threshold = getScrollTopThreshold();
  const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
  return maxScrollableDistance > threshold && scrollTop > threshold;
}

function scrollPageToTop() {
  if (typeof window === "undefined") {
    return;
  }
  window.scrollTo({
    top: 0,
    behavior: shouldReduceMotion() ? "auto" : "smooth",
  });
}

function getToolIcon(tool) {
  return TOOL_ICONS[tool.id] || CATEGORY_ICONS[tool.categoryId] || FileText;
}

function isPlainLeftClick(event) {
  return (
    event.button === 0 &&
    !event.altKey &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.shiftKey
  );
}

function InternalLink({ to, onNavigate, onClick, children, ...props }) {
  function handleClick(event) {
    onClick?.(event);
    if (event.defaultPrevented || !onNavigate || !isPlainLeftClick(event)) {
      return;
    }
    event.preventDefault();
    onNavigate(to);
  }

  return (
    <a href={to} onClick={handleClick} {...props}>
      {children}
    </a>
  );
}

function InternalButtonLink({ to, onNavigate, onClick, children, ...props }) {
  function handleClick(event) {
    onClick?.(event);
    if (event.defaultPrevented || !onNavigate || !isPlainLeftClick(event)) {
      return;
    }
    event.preventDefault();
    onNavigate(to);
  }

  return (
    <Button as="a" href={to} onClick={handleClick} {...props}>
      {children}
    </Button>
  );
}

function ConsentCategoryRow({
  title,
  description,
  enabled,
  locked = false,
  onToggle,
  language,
}) {
  return (
    <div className={`consent-row ${enabled ? "consent-row--enabled" : ""}`.trim()}>
      <div className="consent-row__copy">
        <strong>{title}</strong>
        <p>{description}</p>
      </div>
      <div className="consent-row__actions">
        <span className={`consent-row__status ${enabled ? "consent-row__status--enabled" : ""}`.trim()}>
          {locked
            ? language === "en"
              ? "Always active"
              : "始终启用"
            : enabled
              ? language === "en"
                ? "Allowed"
                : "已允许"
              : language === "en"
                ? "Blocked"
                : "已拒绝"}
        </span>
        {!locked ? (
          <Button variant={enabled ? "primary" : "outline"} size="sm" onClick={onToggle}>
            {enabled
              ? language === "en"
                ? "Disable"
                : "关闭"
              : language === "en"
                ? "Enable"
                : "开启"}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

function ConsentBanner({ language, onAcceptAll, onReject, onManage }) {
  return (
    <section
      className="consent-banner"
      aria-label={language === "en" ? "Cookie consent" : "Cookie 同意"}
    >
      <div className="consent-banner__copy">
        <p className="consent-banner__eyebrow">
          {language === "en" ? "Privacy controls" : "隐私控制"}
        </p>
        <h2>{language === "en" ? "Choose how this site stores data" : "选择本站如何存储数据"}</h2>
        <p>
          {language === "en"
            ? "We only enable analytics after consent. Functional preferences and editor drafts can also be controlled here."
            : "我们只会在你同意后启用统计分析；功能偏好和编辑器草稿保存也可以在这里控制。"}
        </p>
      </div>
      <div className="consent-banner__actions">
        <Button variant="outline" onClick={onReject}>
          {language === "en" ? "Reject non-essential" : "拒绝非必要项"}
        </Button>
        <Button variant="outline" onClick={onManage}>
          {language === "en" ? "Manage settings" : "管理设置"}
        </Button>
        <Button onClick={onAcceptAll}>
          {language === "en" ? "Accept all" : "接受全部"}
        </Button>
      </div>
    </section>
  );
}

function ToolRendererFallback({ language }) {
  return (
    <Card className="workspace-card--compact tool-renderer-fallback">
      <CardHeader>
        <CardTitle>{language === "en" ? "Loading tool…" : "正在加载工具…"}</CardTitle>
        <CardDescription>
          {language === "en"
            ? "The tool bundle is loaded on demand to keep the main page lighter."
            : "工具代码会按需加载，以减少首页主包体积。"}
        </CardDescription>
      </CardHeader>
    </Card>
  );
}

function ToolRenderer({ tool, language }) {
  const props = { tool, language };
  let Renderer = null;

  if (tool.id === "text-diff") {
    Renderer = LazyTextCompareTool;
  } else if (tool.id === "fibonacci") {
    Renderer = LazyFibonacciTool;
  } else if (tool.id === "ip-validator") {
    Renderer = LazyIpValidatorTool;
  }

  if (!Renderer) {
    const rendererId = tool.rendererId || tool.categoryId;
    if (rendererId === "folder-compare") {
      Renderer = LazyFolderCompareTool;
    } else if (rendererId === "table-compare") {
      Renderer = LazyTableCompareTool;
    } else if (rendererId === "qr-reader") {
      Renderer = LazyQrReaderTool;
    } else if (rendererId === "subnet-calculator") {
      Renderer = LazySubnetTool;
    } else if (rendererId === "html-to-markdown") {
      Renderer = LazyHtmlMarkdownTool;
    } else if (rendererId === "chinese-converter") {
      Renderer = LazyChineseConverterTool;
    } else if (rendererId === "fullwidth-converter") {
      Renderer = LazyFullwidthTool;
    } else if (rendererId === "morse-code") {
      Renderer = LazyMorseTool;
    } else if (rendererId === "pinyin") {
      Renderer = LazyPinyinTool;
    } else if (rendererId === "rmb-uppercase") {
      Renderer = LazyRmbUppercaseTool;
    } else if (rendererId === "barcode-generator") {
      Renderer = LazyBarcodeTool;
    } else if (rendererId === "ico-generator") {
      Renderer = LazyIcoTool;
    } else if (rendererId === "svg-optimizer") {
      Renderer = LazySvgOptimizerTool;
    } else if (rendererId === "developer-converter") {
      Renderer = LazyDeveloperConverterTool;
    } else if (rendererId === "gzip") {
      Renderer = LazyGzipTool;
    } else if (rendererId === "json-get") {
      Renderer = LazyJsonGetTool;
    } else if (rendererId === "json-merge") {
      Renderer = LazyJsonMergeTool;
    } else if (rendererId === "json-toml") {
      Renderer = LazyJsonTomlTool;
    } else if (rendererId === "json-dart") {
      Renderer = LazyJsonDartTool;
    } else if (rendererId === "java-formatter") {
      Renderer = LazyJavaFormatterTool;
    } else if (rendererId === "json-generator") {
      Renderer = LazyJsonGeneratorTool;
    } else if (rendererId === "runjs") {
      Renderer = LazyRunJsTool;
    } else if (rendererId === "xpath") {
      Renderer = LazyXPathTool;
    } else if (rendererId === "rsa-tool") {
      Renderer = LazyRsaTool;
    } else if (rendererId === "properties-yaml") {
      Renderer = LazyPropertiesYamlTool;
    } else if (rendererId === "image-exif") {
      Renderer = LazyImageExifTool;
    } else if (rendererId === "sql-to-entity") {
      Renderer = LazySqlToEntityTool;
    } else if (rendererId === "php-serialize") {
      Renderer = LazyPhpSerializeTool;
    } else if (rendererId === "hex-codec") {
      Renderer = LazyHexCodecTool;
    } else if (rendererId === "base58-codec") {
      Renderer = LazyBase58CodecTool;
    } else if (rendererId === "file-base64") {
      Renderer = LazyFileBase64Tool;
    } else if (rendererId === "bcrypt-tool") {
      Renderer = LazyBcryptTool;
    } else if (rendererId === "crc-calculator") {
      Renderer = LazyCrcCalculatorTool;
    } else if (rendererId === "ua-parser") {
      Renderer = LazyUaParserTool;
    } else if (rendererId === "css-flex-generator") {
      Renderer = LazyCssFlexGeneratorTool;
    } else if (rendererId === "css-shadow-glass") {
      Renderer = LazyCssShadowGlassTool;
    } else if (rendererId === "lunar-calendar") {
      Renderer = LazyLunarCalendarTool;
    } else if (rendererId === "websocket-tester") {
      Renderer = LazyWebSocketTesterTool;
    } else if (rendererId === "keycode") {
      Renderer = LazyKeyCodeTool;
    } else if (rendererId === "cubic-bezier") {
      Renderer = LazyCubicBezierTool;
    } else if (rendererId === "id-card-validator") {
      Renderer = LazyIdCardValidatorTool;
    } else if (rendererId === "http-status") {
      Renderer = LazyHttpStatusTool;
    } else if (rendererId === "unit-converter") {
      Renderer = LazyUnitConverterTool;
    } else if (rendererId === "coordinate-converter") {
      Renderer = LazyCoordinateConverterTool;
    } else if (rendererId === "port-reference") {
      Renderer = LazyPortReferenceTool;
    } else if (rendererId === "stopwatch") {
      Renderer = LazyStopwatchTool;
    } else if (rendererId === "special-symbols") {
      Renderer = LazySpecialSymbolsTool;
    } else if (rendererId === "usd-uppercase") {
      Renderer = LazyUsdUppercaseTool;
    } else if (rendererId === "ppi-calculator") {
      Renderer = LazyPpiCalculatorTool;
    } else if (rendererId === "chart-generator") {
      Renderer = LazyChartGeneratorTool;
    } else if (rendererId === "ascii-art") {
      Renderer = LazyAsciiArtTool;
    } else if (rendererId === "physical-unit-converter") {
      Renderer = LazyPhysicalUnitConverterTool;
    } else if (rendererId === "gif-tool") {
      Renderer = LazyGifTool;
    } else if (rendererId === "zip-tool") {
      Renderer = LazyZipTool;
    } else if (rendererId === "json-chart-studio") {
      Renderer = LazyJsonChartStudioTool;
    } else if (rendererId === "timer-stopwatch") {
      Renderer = LazyTimerStopwatchTool;
    } else if (rendererId === "css-unit-converter") {
      Renderer = LazyCssUnitConverterTool;
    } else if (rendererId === "svg-editor") {
      Renderer = LazySvgEditorTool;
    } else if (rendererId === "color-palettes") {
      Renderer = LazyColorPalettesTool;
    } else if (rendererId === "mime-type-lookup") {
      Renderer = LazyMimeTypeLookupTool;
    } else if (rendererId === "robots-txt-generator") {
      Renderer = LazyRobotsTxtTool;
    } else if (rendererId === "ip-int-converter") {
      Renderer = LazyIpIntConverterTool;
    } else if (rendererId === "bandwidth-calculator") {
      Renderer = LazyBandwidthCalculatorTool;
    } else if (rendererId === "torrent-to-magnet") {
      Renderer = LazyTorrentToMagnetTool;
    } else if (rendererId === "thunder-url") {
      Renderer = LazyThunderUrlTool;
    } else if (rendererId === "htpasswd-generator") {
      Renderer = LazyHtpasswdGeneratorTool;
    } else if (rendererId === "json-php-array") {
      Renderer = LazyJsonPhpArrayTool;
    } else if (rendererId === "csv-to-table") {
      Renderer = LazyCsvToTableTool;
    } else if (rendererId === "html-to-js") {
      Renderer = LazyHtmlToJsTool;
    } else if (rendererId === "serial-number-generator") {
      Renderer = LazySerialNumberGeneratorTool;
    } else if (rendererId === "emoji-picker") {
      Renderer = LazyEmojiPickerTool;
    } else if (rendererId === "file-magic-bytes") {
      Renderer = LazyFileMagicBytesTool;
    } else if (rendererId === "disk-partition-calculator") {
      Renderer = LazyDiskPartitionCalculatorTool;
    } else if (rendererId === "health-calculator") {
      Renderer = LazyHealthCalculatorTool;
    } else if (rendererId === "image-rounded-corners") {
      Renderer = LazyImageRoundedCornersTool;
    } else if (rendererId === "signature-extractor") {
      Renderer = LazySignatureExtractorTool;
    } else if (rendererId === "image-markup") {
      Renderer = LazyImageMarkupTool;
    } else if (rendererId === "sql-formatter") {
      Renderer = LazySqlFormatterTool;
    } else if (rendererId === "table-json") {
      Renderer = LazyTableJsonTool;
    } else if (rendererId === "javascript-formatter") {
      Renderer = LazyJavaScriptTool;
    } else if (rendererId === "source-code") {
      Renderer = LazySourceCodeTool;
    } else if (rendererId === "image-watermark") {
      Renderer = LazyImageWatermarkTool;
    } else if (rendererId === "cron") {
      Renderer = LazyCronTool;
    } else if (rendererId === "file-hash") {
      Renderer = LazyFileHashTool;
    } else if (rendererId === "json") {
      Renderer = LazyJsonTools;
    } else if (rendererId === "xml-json") {
      Renderer = LazyXmlJsonTool;
    } else if (rendererId === "xml") {
      Renderer = LazyXmlTools;
    } else if (rendererId === "php") {
      Renderer = LazyPhpEditorTool;
    } else if (rendererId === "shell") {
      Renderer = LazyShellEditorTool;
    } else if (rendererId === "encoding") {
      Renderer = LazyEncodingTools;
    } else if (rendererId === "text") {
      Renderer = LazyTextTools;
    } else if (rendererId === "crypto") {
      Renderer = LazyCryptoTools;
    } else if (rendererId === "generators") {
      Renderer = LazyGeneratorTools;
    } else if (rendererId === "converters") {
      Renderer = LazyConverterTools;
    } else if (rendererId === "calculation") {
      Renderer = LazyCalculationTools;
    } else if (rendererId === "image") {
      Renderer = LazyImageTools;
    } else if (rendererId === "media") {
      Renderer = LazyMediaTools;
    } else if (rendererId === "math") {
      Renderer = LazyMathTools;
    } else if (rendererId === "network") {
      Renderer = LazyNetworkTools;
    } else if (rendererId === "colors") {
      Renderer = LazyColorTools;
    }
  }

  if (!Renderer) {
    return null;
  }

  return (
    <Suspense fallback={<ToolRendererFallback language={language} />}>
      <Renderer {...props} />
    </Suspense>
  );
}

function LegalPage({ title, description, sections }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="legal-content">
        {sections.map((section) => (
          <section key={section.title}>
            <h2>{section.title}</h2>
            {section.paragraphs?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            {section.bullets?.length ? (
              <ul>
                {section.bullets.map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}
      </CardContent>
    </Card>
  );
}

function FriendsPage({ language }) {
  const content = getFriendsContent(language);
  return (
    <Card>
      <CardHeader>
        <CardTitle>{content.directoryTitle}</CardTitle>
        <CardDescription>{content.intro}</CardDescription>
      </CardHeader>
      <CardContent className="tool-seo friends-page">
        <div className="friends-grid">
          {FRIEND_LINKS.map((friend) => (
            <article className="friend-card" key={friend.url}>
              <h3>
                <a
                  href={withExternalUtmSource(friend.url)}
                  target="_blank"
                  rel={friend.preserveReferrer ? "noopener" : "noopener noreferrer"}
                  referrerPolicy={friend.preserveReferrer ? "no-referrer-when-downgrade" : undefined}
                >
                  {friend.name[language]} <span aria-hidden="true">↗</span>
                </a>
              </h3>
              <span className="friend-card__domain">{friend.domain}</span>
              <p>{friend.description[language]}</p>
            </article>
          ))}
        </div>
        <ArticleSection title={content.applicationTitle}>
          <p>{content.applicationIntro}</p>
          <ul>{content.criteria.map((criterion) => <li key={criterion}>{criterion}</li>)}</ul>
        </ArticleSection>
        <ArticleSection title={content.detailsTitle}>
          <dl className="friends-details">
            <div><dt>{content.labels.name}</dt><dd>{content.siteName}</dd></div>
            <div><dt>{content.labels.url}</dt><dd><a href={content.siteUrl}>{content.siteUrl}</a></dd></div>
            <div><dt>{content.labels.description}</dt><dd>{content.siteDescription}</dd></div>
          </dl>
          <p>{content.contactText} <a href={content.email.href}>{content.email.label}</a></p>
          <a className="friends-apply" href={content.email.href}>{content.contactLabel} <Mail size={16} aria-hidden="true" /></a>
        </ArticleSection>
      </CardContent>
    </Card>
  );
}

function ContactPage({ language }) {
  const content = CONTACT_CONTENT[language];
  return (
    <Card>
      <CardHeader>
        <CardTitle>{content.title}</CardTitle>
        <CardDescription>{content.description}</CardDescription>
      </CardHeader>
      <CardContent className="tool-seo">
        <div className="contact-grid">
          {content.channels.map((channel) => (
            <article className="contact-card" key={channel.title}>
              <h3>{channel.title}</h3>
              <p>{channel.text}</p>
              <p>
                <a href={withExternalUtmSource(channel.href)} target={channel.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer">
                  {channel.label}
                </a>
              </p>
            </article>
          ))}
        </div>
        <ArticleSection title={language === "en" ? "FAQ" : "常见问题"}>
          <ul>
            {content.faq.map(([question, answer]) => (
              <li key={question}>
                <strong>{question}</strong>
                <div>{answer}</div>
              </li>
            ))}
          </ul>
        </ArticleSection>
      </CardContent>
    </Card>
  );
}

function HomePage({ language, onNavigate }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const featuredTools = HOME_FEATURED_TOOL_IDS.map((toolId) => TOOL_BY_ID[toolId]).filter(Boolean);

  return (
    <div className="home-page">
      <section className="home-hero">
        <div className="home-hero__inner">
          <p className="home-hero__eyebrow">
            {t(
              `${ALL_TOOLS.length}+ 款免费在线工具`,
              `${ALL_TOOLS.length}+ free online tools`,
            )}
          </p>
          <h1>{t("在线工具箱", "Online Toolbox")}</h1>
          <p className="home-hero__lead">
            {t(
              "在浏览器中编辑与格式化 XML 和 JSON、转换 Word 到 PDF、绘制 PlantUML 与 Mermaid 图、生成密码。每个工具页都说明用法、示例与能力边界。",
              "Edit and format XML and JSON, convert Word to PDF, draw PlantUML and Mermaid diagrams, and generate passwords in your browser. Each tool page explains usage, examples, and limits.",
            )}
          </p>
          <div className="home-hero__benefits" role="list" aria-label={t("首页特性", "Homepage highlights")}>
            {HOME_BENEFITS.map((item) => {
              const Icon = item.icon;
              return (
                <div className="home-benefit" key={item.id} role="listitem">
                  <span className="home-benefit__icon" aria-hidden="true">
                    <Icon size={15} />
                  </span>
                  <span className="home-benefit__text">
                    <strong>{item.title[language]}</strong>
                    <span>{item.text[language]}</span>
                  </span>
                </div>
              );
            })}
          </div>
          <div className="home-hero__actions">
            <InternalButtonLink
              to={buildPathForTool(HOME_TOOL_ID, language)}
              onNavigate={onNavigate}
            >
              {t("进入热门工具", "Open popular tool")}
            </InternalButtonLink>
            <Button as="a" href="#home-categories" variant="outline">
              {t("查看全部分类", "Browse all categories")}
            </Button>
          </div>
        </div>
      </section>

      <section className="home-section" aria-labelledby="home-hot-tools">
        <div className="home-section__header">
          <div>
            <h2 id="home-hot-tools">{t("热门工具", "Popular tools")}</h2>
            <p>
              {t(
                "覆盖数据处理、文档转换、图片编辑与网络调试等高频场景，可直接进入独立工具页使用。",
                "Jump into high-frequency workflows for data handling, document export, image prep, and network debugging.",
              )}
            </p>
          </div>
        </div>
        <div className="home-tool-grid">
          {featuredTools.map((tool) => (
            <article className="home-tool-card" key={tool.id}>
              <InternalLink
                className="home-tool-card__surface"
                onNavigate={onNavigate}
                to={buildPathForTool(tool.id, language)}
              >
                <div className="home-tool-card__head">
                  <span className="home-tool-card__icon">
                    {(() => {
                      const Icon = getToolIcon(tool);
                      return <Icon size={16} />;
                    })()}
                  </span>
                  <h3>{tool.name[language]}</h3>
                </div>
                <p>{HOME_TOOL_BLURBS[tool.id]?.[language] || tool.seo[language].metaDescription}</p>
              </InternalLink>
            </article>
          ))}
        </div>
      </section>

      <section className="home-section" id="home-categories" aria-labelledby="home-all-categories">
        <div className="home-section__header">
          <div>
            <h2 id="home-all-categories">{t("全部分类", "All categories")}</h2>
            <p>
              {t(
                "按任务类型组织工具入口，每个分类都保留常用链接，方便直接进入具体处理页。",
                "Tools are grouped by task type, with direct links to the most-used pages inside each collection.",
              )}
            </p>
          </div>
        </div>
        <div className="home-category-grid">
          {CATEGORIES.map((category) => {
            const Icon = CATEGORY_ICONS[category.id] || FileText;
            return (
              <article className="home-category-card" data-category={category.id} key={category.id}>
                <div className="home-category-card__head">
                  <div className="home-category-card__title">
                    <span className="home-category-card__icon" aria-hidden="true">
                      <Icon size={18} />
                    </span>
                    <h3>{category.name[language]}</h3>
                  </div>
                  <span className="home-category-card__count">
                    {t(`${category.tools.length} 个工具`, `${category.tools.length} tools`)}
                  </span>
                </div>
                <p>{HOME_CATEGORY_SUMMARIES[category.id]?.[language]}</p>
                <div className="home-link-list">
                  {category.tools.map((tool) => (
                    <InternalLink
                      className="home-inline-link"
                      key={tool.id}
                      onNavigate={onNavigate}
                      to={buildPathForTool(tool.id, language)}
                    >
                      {tool.name[language]}
                    </InternalLink>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="home-section home-section--support" aria-labelledby="home-support-links">
        <div className="home-section__header">
          <div>
            <p>{HOME_IDENTITY[language]}</p>
            <h2 id="home-support-links">{t("辅助页面", "Support pages")}</h2>
            <p>
              {t(
                "查看隐私说明、免责声明，或把问题和工具建议发给我们。",
                "Review privacy details, read the disclaimer, or send us questions and tool suggestions.",
              )}
            </p>
          </div>
        </div>
        <div className="home-callout">
          <div className="home-link-list">
            <InternalLink
              className="home-inline-link"
              onNavigate={onNavigate}
              to={buildPathForPage("privacy", language)}
            >
              {language === "en" ? "Privacy Policy" : "隐私协议"}
            </InternalLink>
            <InternalLink
              className="home-inline-link"
              onNavigate={onNavigate}
              to={buildPathForPage("disclaimer", language)}
            >
              {language === "en" ? "Disclaimer" : "免责声明"}
            </InternalLink>
            <InternalLink
              className="home-inline-link"
              onNavigate={onNavigate}
              to={buildPathForPage("contact", language)}
            >
              {language === "en" ? "Contact Us" : "联系我们"}
            </InternalLink>
          </div>
        </div>
      </section>
    </div>
  );
}

function ToolSeoContent({ tool, language, onNavigate }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const seo = tool.seo[language];
  const relatedTools = (seo.relatedToolIds || [])
    .map((toolId) => TOOL_BY_ID[toolId])
    .filter(Boolean);

  return (
    <section className="tool-index">
      <nav
        aria-label={t("页面路径", "Page breadcrumb")}
        className="tool-breadcrumbs"
      >
        <InternalLink
          className="tool-breadcrumbs__link"
          onNavigate={onNavigate}
          to={buildPathForPage("home", language)}
        >
          {language === "en" ? SITE_NAME_EN : SITE_NAME}
        </InternalLink>
        <span className="tool-breadcrumbs__separator">/</span>
        <span>{tool.name[language]}</span>
      </nav>
      {seo.reviewedAt ? <p className="tool-content-reviewed">{t("内容核对：", "Content reviewed: ")}<time dateTime={seo.reviewedAt}>{seo.reviewedAt}</time></p> : null}
      <div className="tool-index__layout">
        <div className="tool-index__main">
          <ArticleSection title={t("工具介绍", "About this tool")}>
            {seo.intro.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </ArticleSection>

          <ArticleSection title={t("适用场景", "Best use cases")}>
            <ul>
              {seo.useCases.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </ArticleSection>

          <ArticleSection title={t("使用步骤", "How to use it")}>
            <ol>
              {seo.steps.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
          </ArticleSection>

          {seo.examples?.length ? (
            <ArticleSection title={t("可复现示例", "Worked examples")}>
              {seo.examples.map((example) => (
                <article className="tool-example" key={example.title}>
                  <h3>{example.title}</h3>
                  {example.input !== undefined ? <><h4>{t("输入", "Input")}</h4><pre><code>{example.input}</code></pre></> : null}
                  {example.output !== undefined ? <><h4>{t("输出", "Output")}</h4><pre><code>{example.output}</code></pre></> : null}
                  <p>{example.explanation}</p>
                </article>
              ))}
            </ArticleSection>
          ) : null}
          {seo.limits?.length ? <ArticleSection title={t("能力范围与限制", "Scope and limits")}><ul>{seo.limits.map((item) => <li key={item}>{item}</li>)}</ul></ArticleSection> : null}

          {seo.faq.length ? <section className="article-section article-section--faq">
            <h2>{t("常见问题", "FAQ")}</h2>
            <div className="tool-faq-list">
              {seo.faq.map((entry) => (
                <article className="tool-faq" key={entry.q}>
                  <h3>{entry.q}</h3>
                  <p>{entry.a}</p>
                </article>
              ))}
            </div>
          </section> : null}
        </div>

        <aside className="tool-index__side">
          <section className="tool-index__panel tool-index__panel--note">
            <h2>{t("数据处理说明", "Data processing")}</h2>
            <p>{seo.processingNote || t("请查看工具界面的处理与网络说明；偏好保存和统计由 Cookie 设置控制。", "Check the tool interface for processing and network details. Preference storage and analytics are controlled through Cookie settings.")}</p>
          </section>

          {seo.references?.length ? <section className="tool-index__panel"><h2>{t("技术参考", "Technical references")}</h2><ul>{seo.references.map((reference) => <li key={reference.href}><a href={withExternalUtmSource(reference.href)} target="_blank" rel="noopener noreferrer">{reference.label}</a></li>)}</ul></section> : null}

          {relatedTools.length ? (
            <section className="tool-index__panel tool-index__panel--related">
              <h2>{t("相关工具", "Related tools")}</h2>
              <div className="tool-related-list">
                {relatedTools.map((relatedTool) => (
                  <InternalLink
                    className="tool-related-link"
                    key={relatedTool.id}
                    onNavigate={onNavigate}
                    to={buildPathForTool(relatedTool.id, language)}
                  >
                    {relatedTool.name[language]}
                  </InternalLink>
                ))}
              </div>
            </section>
          ) : null}
        </aside>
      </div>
    </section>
  );
}

function MainContent({ route, language, onNavigate, immersiveMode }) {
  const t = (zh, en) => (language === "en" ? en : zh);

  if (route.type === "home") {
    return <HomePage language={language} onNavigate={onNavigate} />;
  }

  if (route.type === "page") {
    if (route.page.id === "privacy") {
      return (
        <LegalPage
          title={route.page.title[language]}
          description={route.page.description[language]}
          sections={PRIVACY_CONTENT[language]}
        />
      );
    }
    if (route.page.id === "disclaimer") {
      return (
        <LegalPage
          title={route.page.title[language]}
          description={route.page.description[language]}
          sections={DISCLAIMER_CONTENT[language]}
        />
      );
    }
    if (route.page.id === "contact") {
      return <ContactPage language={language} />;
    }
    if (route.page.id === "friends") {
      return <FriendsPage language={language} />;
    }
  }

  if (route.type === "tool") {
    return (
      <div className="tool-workspace">
        <section className="tool-workspace__primary" aria-label={route.tool.name[language]}>
          <ToolRenderer key={route.tool.id} tool={route.tool} language={language} />
        </section>
        {!immersiveMode ? (
          <ToolSeoContent tool={route.tool} language={language} onNavigate={onNavigate} />
        ) : null}
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>404</CardTitle>
        <CardDescription>{t("页面不存在，请返回首页或搜索工具。", "The page could not be found. Return home or search for a tool.")}</CardDescription>
      </CardHeader>
      <CardContent>
        <InternalButtonLink to={buildPathForPage("home", language)} onNavigate={onNavigate}>
          {t("返回首页", "Back to home")}
        </InternalButtonLink>
      </CardContent>
    </Card>
  );
}

function AppInner() {
  const defaultHomeTool = ALL_TOOLS.find((tool) => tool.id === HOME_TOOL_ID) || ALL_TOOLS[0];
  const initialRoute = resolveRoute(window.location.pathname);
  const [route, setRoute] = useState(initialRoute);
  const [language, setLanguage] = useState(initialRoute.language);
  const [sidebarOpen, setSidebarOpen] = useState(() => !isCompactViewport());
  const [search, setSearch] = useState("");
  const [mobileSearch, setMobileSearch] = useState(false);
  const [colorMode, setColorMode] = useState(() => {
    if (typeof window !== "undefined") {
      const queryMode = new URLSearchParams(window.location.search).get("mode")?.toLowerCase();
      if (queryMode === "dark" || queryMode === "light") {
        return queryMode;
      }
    }
    return getStoredValue(STORAGE_KEYS.colorMode, "light") === "dark" ? "dark" : "light";
  });

  useEffect(() => {
    document.documentElement.dataset.colorMode = colorMode;
  }, [colorMode]);
  const [immersiveMode, setImmersiveMode] = useState(() => getStoredValue(STORAGE_KEYS.immersive, "false") === "true");
  const [openCategory, setOpenCategory] = useState(route.type === "tool" ? route.tool.categoryId : defaultHomeTool.categoryId);
  const [showScrollTop, setShowScrollTop] = useState(() => shouldShowScrollTopButton());
  const [consentState, setConsentState] = useState(() => readConsentState());
  const [consentDraft, setConsentDraft] = useState(() => {
    const initialConsent = readConsentState();
    return {
      preferences: initialConsent.preferences,
      analytics: initialConsent.analytics,
    };
  });
  const [consentModalOpen, setConsentModalOpen] = useState(false);

  useLayoutEffect(() => {
    document.querySelectorAll('[data-static-content="true"]').forEach((node) => node.remove());
  }, []);

  useEffect(() => {
    function syncRoute(pathname) {
      const nextRoute = resolveRoute(pathname);
      setRoute(nextRoute);
      setLanguage(nextRoute.language);
    }

    function handlePopState() {
      syncRoute(window.location.pathname);
    }
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    let compact = isCompactViewport();

    function handleResize() {
      const nextCompact = isCompactViewport();
      if (nextCompact !== compact) {
        compact = nextCompact;
        setSidebarOpen(!nextCompact);
      }
    }

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (route.type === "tool") {
      setOpenCategory(route.tool.categoryId);
    } else if (route.type === "home") {
      setOpenCategory(defaultHomeTool.categoryId);
    }
    const meta = applyMeta(route, language);
    updateAnalyticsPage(meta, language);
  }, [defaultHomeTool.categoryId, route, language]);

  useEffect(() => {
    if (route.type !== "tool" && immersiveMode) {
      setImmersiveMode(false);
    }
  }, [route.type, immersiveMode]);

  useEffect(() => {
    writeStorageItem(STORAGE_KEYS.immersive, String(immersiveMode), { consentState });
  }, [consentState, immersiveMode]);

  useEffect(() => {
    writeStorageItem(STORAGE_KEYS.colorMode, colorMode, { consentState });
  }, [consentState, colorMode]);

  useEffect(() => {
    clearDeniedStorage(consentState);
    syncAnalyticsConsent(consentState);
  }, [consentState]);

  useEffect(() => {
    setConsentDraft({
      preferences: consentState.preferences,
      analytics: consentState.analytics,
    });
  }, [consentState.analytics, consentState.preferences]);

  useEffect(() => {
    function handleKeyDown(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setMobileSearch(true);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    function syncScrollTopVisibility() {
      const nextVisible = shouldShowScrollTopButton();
      setShowScrollTop((current) => (current === nextVisible ? current : nextVisible));
    }

    syncScrollTopVisibility();
    window.addEventListener("scroll", syncScrollTopVisibility, { passive: true });
    window.addEventListener("resize", syncScrollTopVisibility);
    return () => {
      window.removeEventListener("scroll", syncScrollTopVisibility);
      window.removeEventListener("resize", syncScrollTopVisibility);
    };
  }, []);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setShowScrollTop(shouldShowScrollTopButton());
    });
    return () => window.cancelAnimationFrame(frame);
  }, [route.pathname]);

  const trimmedSearch = search.trim();
  const searchResults = useMemo(() => {
    if (!trimmedSearch) {
      return ALL_TOOLS.slice(0, 18);
    }
    const keyword = trimmedSearch.toLowerCase();
    return ALL_TOOLS.filter((tool) => {
      const category = CATEGORY_BY_ID[tool.categoryId];
      return (
        tool.name.zh.toLowerCase().includes(keyword) ||
        tool.name.en.toLowerCase().includes(keyword) ||
        tool.slug.toLowerCase().includes(keyword) ||
        category?.name.zh.toLowerCase().includes(keyword) ||
        category?.name.en.toLowerCase().includes(keyword) ||
        tool.tags?.some((tag) => tag.toLowerCase().includes(keyword))
      );
    }).slice(0, 18);
  }, [trimmedSearch]);

  const searchRequestEmailHref = useMemo(() => {
    const emailChannel = CONTACT_CONTENT[language].channels.find((channel) => channel.href.startsWith("mailto:"));
    const emailAddress = emailChannel?.href.replace(/^mailto:/i, "") || "helloqhq123@gmail.com";
    const subject = language === "en"
      ? `Tool request: ${trimmedSearch || "new tool"}`
      : `工具补充申请：${trimmedSearch || "新工具"}`;
    const body = language === "en"
      ? [
          "Hi admin,",
          "",
          "I could not find the tool I need on UTool.",
          `Requested keyword: ${trimmedSearch || "(not provided)"}`,
          "",
          "Use case:",
          "Expected input:",
          "Expected output:",
        ].join("\n")
      : [
          "管理员你好，",
          "",
          "我在 U途工具里没有找到需要的工具。",
          `搜索关键词：${trimmedSearch || "未填写"}`,
          "",
          "使用场景：",
          "期望输入：",
          "期望输出：",
        ].join("\n");

    return `mailto:${emailAddress}?${new URLSearchParams({ subject, body }).toString()}`;
  }, [language, trimmedSearch]);

  const activeWorkspaceTool = route.type === "tool" ? route.tool : null;
  const canUseImmersiveMode = Boolean(activeWorkspaceTool);
  const isImmersiveMode = canUseImmersiveMode && immersiveMode;
  const showConsentBanner = !consentState.hasInteracted;

  function persistConsent(nextValues) {
    const nextState = saveConsentState({
      ...getDefaultConsentState(),
      ...nextValues,
    });
    setConsentState(nextState);
    return nextState;
  }

  function openConsentSettings() {
    setConsentDraft({
      preferences: consentState.preferences,
      analytics: consentState.analytics,
    });
    setConsentModalOpen(true);
  }

  function handleAcceptAllConsent() {
    persistConsent({ preferences: true, analytics: true });
    setConsentModalOpen(false);
  }

  function handleRejectNonEssentialConsent() {
    persistConsent({ preferences: false, analytics: false });
    setConsentModalOpen(false);
  }

  function handleSaveConsentSettings() {
    persistConsent(consentDraft);
    setConsentModalOpen(false);
  }

  function scrollToTop() {
    scrollPageToTop();
    setShowScrollTop(false);
  }

  function navigate(path) {
    const target = path.endsWith("/") || path === "/" ? path : `${path}/`;
    const nextRoute = resolveRoute(target);
    const currentPath = resolveRoute(window.location.pathname).pathname;
    if (currentPath === nextRoute.pathname) {
      return;
    }
    window.history.pushState({}, "", target);
    setRoute(nextRoute);
    setLanguage(nextRoute.language);
    scrollToTop();
    setSearch("");
    setMobileSearch(false);
    if (isCompactViewport()) {
      setSidebarOpen(false);
    }
  }

  const currentTitle = activeWorkspaceTool
    ? activeWorkspaceTool.name[language]
    : route.type === "page"
      ? route.page.title[language]
      : "404";
  const isEnglish = language === "en";
  const immersiveToggleTitle = language === "en" ? "Exit immersive mode" : "退出沉浸模式";
  const CurrentIcon = activeWorkspaceTool
    ? getToolIcon(activeWorkspaceTool)
    : route.type === "page"
      ? PAGE_ICONS[route.page.id] || FileText
      : FileText;
  const scrollTopLabel = language === "en" ? "Back to top" : "回到顶部";
  return (
    <div className="app-shell">
      {!isImmersiveMode ? (
        <header className="site-header">
          <div className="site-header__inner">
            <div className="site-brand">
              <Button
                variant="ghost"
                size="icon"
                className="header-icon-button"
                onClick={() => setSidebarOpen((value) => !value)}
                title={language === "en" ? (sidebarOpen ? "Hide sidebar" : "Show sidebar") : (sidebarOpen ? "隐藏侧边栏" : "显示侧边栏")}
              >
                {sidebarOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
              </Button>
              <InternalLink
                className="site-brand__home"
                onNavigate={navigate}
                to={buildPathForPage("home", language)}
                aria-label={language === "en" ? "Go to home page" : "返回首页"}
              >
                <Logo />
                <div className="site-brand__text">
                  <p className="site-brand__text-title">{language === "en" ? SITE_NAME_EN : SITE_NAME}</p>
                </div>
              </InternalLink>
            </div>
            <div className="header-search">
              <Button className="search-trigger" variant="outline" onClick={() => setMobileSearch(true)}>
                <Search size={16} />
                <span className="search-trigger__label">{language === "en" ? "Search tools..." : "搜索工具..."}</span>
                <kbd className="search-trigger__kbd" aria-hidden="true">
                  {typeof navigator !== "undefined" && /Mac|iPhone|iPad|iPod/i.test(navigator.platform || "")
                    ? "⌘K"
                    : "Ctrl K"}
                </kbd>
              </Button>
            </div>
            <div className="header-actions">
              <Button
                className="mobile-only header-icon-button"
                variant="ghost"
                size="icon"
                onClick={() => setMobileSearch(true)}
                title={language === "en" ? "Search tools" : "搜索工具"}
              >
                <Search size={16} />
              </Button>
              {canUseImmersiveMode ? (
                <Button
                  variant="ghost"
                  size="icon"
                  className="header-icon-button"
                  onClick={() => setImmersiveMode(true)}
                  title={language === "en" ? "Immersive mode" : "沉浸模式"}
                >
                  <Maximize2 size={18} />
                </Button>
              ) : null}
              <Button
                variant="ghost"
                size="icon"
                className="header-icon-button header-theme-toggle"
                onClick={() => setColorMode((mode) => (mode === "dark" ? "light" : "dark"))}
                title={
                  colorMode === "dark"
                    ? language === "en"
                      ? "Switch to light mode"
                      : "切换为浅色模式"
                    : language === "en"
                      ? "Switch to dark mode"
                      : "切换为深色模式"
                }
                aria-label={
                  colorMode === "dark"
                    ? language === "en"
                      ? "Switch to light mode"
                      : "切换为浅色模式"
                    : language === "en"
                      ? "Switch to dark mode"
                      : "切换为深色模式"
                }
              >
                {colorMode === "dark" ? <Sun size={18} /> : <Moon size={18} />}
              </Button>
              <InternalButtonLink
                variant="ghost"
                size="sm"
                className="header-language-toggle"
                onNavigate={navigate}
                to={buildPathForRoute(route, isEnglish ? "zh" : "en")}
                title={isEnglish ? "切换为简体中文" : "Switch to English"}
                aria-label={
                  isEnglish
                    ? "Current language: English. Switch to Simplified Chinese."
                    : "当前语言：简体中文。点击切换为英文。"
                }
              >
                <span
                  className={`header-language-toggle__option ${!isEnglish ? "header-language-toggle__option--active" : ""}`.trim()}
                >
                  中
                </span>
                <span
                  className={`header-language-toggle__option ${isEnglish ? "header-language-toggle__option--active" : ""}`.trim()}
                >
                  EN
                </span>
              </InternalButtonLink>
            </div>
          </div>
        </header>
      ) : null}

      <div className="content-frame">
        {!isImmersiveMode ? (
          <aside className={`sidebar ${sidebarOpen ? "" : "sidebar--collapsed"}`}>
            {CATEGORIES.map((category) => {
              const Icon = CATEGORY_ICONS[category.id] || FileText;
              const open = openCategory === category.id;
              return (
                <div className="sidebar__section" key={category.id}>
                  <button
                    type="button"
                    className="sidebar__category"
                    aria-label={category.name[language]}
                    title={category.name[language]}
                    onClick={() => setOpenCategory(open ? "" : category.id)}
                  >
                    <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <Icon size={17} />
                      {category.sidebarName?.[language] || category.name[language]}
                    </span>
                    {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                  </button>
                  {open ? (
                    <div className="sidebar__tool-list">
                      {category.tools.map((tool) => {
                        const ToolIcon = getToolIcon(tool);
                        return (
                          <InternalLink
                            key={tool.id}
                            className={`tool-link ${
                              route.type === "tool" && route.tool.id === tool.id
                                ? "tool-link--active"
                                : ""
                            }`}
                            onNavigate={navigate}
                            to={buildPathForTool(tool.id, language)}
                            aria-label={tool.name[language]}
                            title={tool.name[language]}
                            aria-current={route.type === "tool" && route.tool.id === tool.id ? "page" : undefined}
                          >
                            <span className="tool-link__label">
                              <ToolIcon size={15} />
                              <span>{tool.sidebarName?.[language] || tool.name[language]}</span>
                            </span>
                          </InternalLink>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </aside>
        ) : null}

        <main className={`main-column ${route.type === "home" ? "main-column--home" : ""}`.trim()}>
          {route.type === "page" ? (
            isImmersiveMode ? (
              <div className="page-banner page-banner--immersive">
                <div className="page-banner__title">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setImmersiveMode(false)}
                    title={immersiveToggleTitle}
                  >
                    <Minimize2 size={16} />
                  </Button>
                  <CurrentIcon size={18} />
                  <div className="page-banner__text">
                    <h1>{currentTitle}</h1>
                  </div>
                </div>
              </div>
            ) : (
              <div className="page-banner">
                <div className="page-banner__title">
                  <CurrentIcon size={18} />
                  <div className="page-banner__text">
                    <h1>{currentTitle}</h1>
                  </div>
                </div>
              </div>
            )
          ) : activeWorkspaceTool ? (
            <div className={`page-banner ${isImmersiveMode ? "page-banner--immersive" : ""} page-banner--tool`.trim()}>
              <div className="page-banner__title">
                {isImmersiveMode ? (
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setImmersiveMode(false)}
                    title={immersiveToggleTitle}
                  >
                    <Minimize2 size={16} />
                  </Button>
                ) : null}
                <CurrentIcon size={18} />
                <div className="page-banner__text">
                  <h1>{currentTitle}</h1>
                </div>
              </div>
            </div>
          ) : null}
          <MainContent route={route} language={language} onNavigate={navigate} immersiveMode={isImmersiveMode} />
        </main>
      </div>

      {!isImmersiveMode ? (
        <footer className="site-footer">
          <div className="site-footer__inner">
            <div className="site-footer__links">
              <InternalLink onNavigate={navigate} to={buildPathForPage("privacy", language)}>
                {language === "en" ? "Privacy Policy" : "隐私协议"}
              </InternalLink>
              <span className="site-footer__separator">|</span>
              <InternalLink onNavigate={navigate} to={buildPathForPage("disclaimer", language)}>
                {language === "en" ? "Disclaimer" : "免责声明"}
              </InternalLink>
              <span className="site-footer__separator">|</span>
              <InternalLink onNavigate={navigate} to={buildPathForPage("contact", language)}>
                {language === "en" ? "Contact Us" : "联系我们"}
              </InternalLink>
              <span className="site-footer__separator">|</span>
              <InternalLink onNavigate={navigate} to={buildPathForPage("friends", language)}>
                {language === "en" ? "Friend Links" : "友情链接"}
              </InternalLink>
            </div>
            <div className="site-footer__meta">
              <Button variant="ghost" size="sm" className="site-footer__button" onClick={openConsentSettings}>
                {language === "en" ? "Cookie Settings" : "Cookie 设置"}
              </Button>
              <span>{language === "en" ? `© 2026 ${SITE_NAME_EN}` : `© 2026 ${SITE_NAME}`}</span>
            </div>
          </div>
        </footer>
      ) : null}

      <Modal open={mobileSearch} onClose={() => setMobileSearch(false)} title={language === "en" ? "Search tools" : "搜索工具"}>
        <FieldSearch value={search} onChange={setSearch} language={language} />
        <div className="search-dialog__list">
          {searchResults.length ? (
            searchResults.map((tool) => (
              (() => {
                const ToolIcon = getToolIcon(tool);
                return (
                  <InternalLink
                    key={tool.id}
                    className="search-result"
                    onNavigate={navigate}
                    to={buildPathForTool(tool.id, language)}
                  >
                    <span className="search-result__title">
                      <ToolIcon size={15} />
                      <strong>{tool.name[language]}</strong>
                    </span>
                    <span className="search-result__meta">
                      {CATEGORY_BY_ID[tool.categoryId]?.name[language]}
                    </span>
                  </InternalLink>
                );
              })()
            ))
          ) : (
            <div className="empty-state empty-state--search">
              <h3>{language === "en" ? "No tools found" : "未找到相关工具"}</h3>
              <p>
                {language === "en"
                  ? "Try another keyword, or email the admin to request a new tool."
                  : "换个关键词试试，或者发邮件通知管理员补充工具。"}
              </p>
              <Button as="a" className="empty-state__action" href={searchRequestEmailHref} variant="outline">
                <Mail size={16} />
                <span>{language === "en" ? "Request by email" : "发邮件申请补充"}</span>
              </Button>
            </div>
          )}
        </div>
      </Modal>

      <Modal
        open={consentModalOpen}
        onClose={() => setConsentModalOpen(false)}
        title={language === "en" ? "Cookie settings" : "Cookie 设置"}
      >
        <div className="consent-modal">
          <p className="consent-modal__intro">
            {language === "en"
              ? "Necessary storage keeps the site working. You can choose whether to allow local preferences and analytics."
              : "必要存储用于保障站点正常运行；你可以选择是否允许本地偏好存储和统计分析。"}
          </p>
          <div className="consent-modal__grid">
            <ConsentCategoryRow
              title={language === "en" ? "Necessary storage" : "必要存储"}
              description={
                language === "en"
                  ? "Required for consent memory, core navigation, and basic site functionality."
                  : "用于保存 consent 选择、基础导航和站点核心功能。"
              }
              enabled
              locked
              language={language}
            />
            <ConsentCategoryRow
              title={language === "en" ? "Preferences" : "偏好存储"}
              description={
                language === "en"
                  ? "Stores language, workspace mode, and editor drafts in local storage."
                  : "在本地存储语言、工作区模式和编辑器草稿。"
              }
              enabled={consentDraft.preferences}
              onToggle={() =>
                setConsentDraft((current) => ({
                  ...current,
                  preferences: !current.preferences,
                }))
              }
              language={language}
            />
            <ConsentCategoryRow
              title={language === "en" ? "Analytics" : "统计分析"}
              description={
                language === "en"
                  ? "Loads Google Analytics only after consent to measure traffic and usage."
                  : "仅在你同意后加载 Google Analytics，用于统计访问和使用情况。"
              }
              enabled={consentDraft.analytics}
              onToggle={() =>
                setConsentDraft((current) => ({
                  ...current,
                  analytics: !current.analytics,
                }))
              }
              language={language}
            />
          </div>
          <div className="consent-modal__actions">
            <Button variant="outline" onClick={handleRejectNonEssentialConsent}>
              {language === "en" ? "Reject non-essential" : "拒绝非必要项"}
            </Button>
            <Button variant="outline" onClick={handleAcceptAllConsent}>
              {language === "en" ? "Accept all" : "接受全部"}
            </Button>
            <Button onClick={handleSaveConsentSettings}>
              {language === "en" ? "Save settings" : "保存设置"}
            </Button>
          </div>
        </div>
      </Modal>

      {!isImmersiveMode && showConsentBanner ? (
        <ConsentBanner
          language={language}
          onAcceptAll={handleAcceptAllConsent}
          onReject={handleRejectNonEssentialConsent}
          onManage={openConsentSettings}
        />
      ) : null}

      <Button
        type="button"
        variant="outline"
        size="icon"
        className={`scroll-top-button ${showScrollTop ? "scroll-top-button--visible" : ""}`.trim()}
        onClick={scrollToTop}
        title={scrollTopLabel}
        aria-label={scrollTopLabel}
        aria-hidden={!showScrollTop}
        tabIndex={showScrollTop ? 0 : -1}
      >
        <ArrowUp size={18} />
      </Button>
    </div>
  );
}

function FieldSearch({ value, onChange, language }) {
  return (
    <Input
      autoFocus
      spellCheck={false}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={language === "en" ? "Search tools..." : "搜索工具..."}
    />
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AppInner />
    </ToastProvider>
  );
}
