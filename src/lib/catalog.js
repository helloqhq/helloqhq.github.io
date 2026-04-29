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
    categoryId: "text-docs",
    rendererId: "text",
    tags: ["invisible", "whitespace", "空白字符"],
  },
  {
    id: "timestamp",
    slug: "timestamp-converter",
    name: { zh: "时间戳转换", en: "Timestamp Converter" },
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
    categoryId: "numeric",
    rendererId: "calculation",
    tags: ["complement", "ones complement", "twos complement", "补码", "反码"],
  },
  {
    id: "scientific-notation",
    slug: "scientific-notation",
    name: { zh: "科学记数法", en: "Scientific Notation" },
    categoryId: "numeric",
    rendererId: "calculation",
    tags: ["scientific notation", "指数", "科学记数法"],
  },
  {
    id: "gray-code",
    slug: "gray-code-converter",
    name: { zh: "格雷码转换", en: "Gray Code Converter" },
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
    categoryId: "math-random",
    rendererId: "math",
    tags: ["gcd", "lcm", "最大公约数", "最小公倍数"],
  },
  {
    id: "bitwise",
    slug: "bitwise-operations",
    name: { zh: "二进制位运算", en: "Bitwise Operations" },
    categoryId: "math-random",
    rendererId: "math",
    tags: ["bitwise", "位运算", "binary"],
  },
  {
    id: "random-generator",
    slug: "random-generator",
    name: { zh: "随机数生成器", en: "Random Generator" },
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
    categoryId: "math-random",
    rendererId: "math",
    tags: ["fibonacci", "斐波那契"],
  },
  {
    id: "variance",
    slug: "variance-calculator",
    name: { zh: "方差计算器", en: "Variance Calculator" },
    categoryId: "math-random",
    rendererId: "math",
    tags: ["variance", "statistics", "方差", "统计"],
  },
  {
    id: "image-convert",
    slug: "image-format-converter",
    name: { zh: "图片格式转换", en: "Image Format Converter" },
    categoryId: "image-canvas",
    rendererId: "image",
    tags: ["image", "format", "convert", "jpg", "jpeg", "png", "webp", "avif", "图片", "格式", "转换"],
  },
  {
    id: "image-compress",
    slug: "image-compress",
    name: { zh: "图片压缩", en: "Image Compression" },
    categoryId: "image-canvas",
    rendererId: "image",
    tags: ["image", "compress", "compression", "jpg", "jpeg", "png", "webp", "avif", "图片", "压缩"],
  },
  {
    id: "batch-image-compress",
    slug: "batch-image-compress",
    name: { zh: "批量图片压缩", en: "Batch Image Compression" },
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
    categoryId: "network-debug",
    rendererId: "network",
    tags: ["user agent", "ua", "浏览器标识"],
  },
  {
    id: "mac-generator",
    slug: "mac-address-generator",
    name: { zh: "MAC地址生成器", en: "MAC Address Generator" },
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
    categoryId: "color-design",
    rendererId: "colors",
    tags: ["gradient", "css", "渐变", "颜色"],
  },
];

const DISPLAY_GROUP_BY_ID = Object.fromEntries(
  DISPLAY_GROUPS.map((category) => [category.id, category]),
);

const CATEGORY_SEO_DEFAULTS = {
  "data-json": {
    zh: {
      metaAction: "JSON 格式化、结构检查和结果导出",
      introLead: "适合接口联调、样例整理和结构化检查。",
      useCases: [
        "在接口联调前快速检查 {keyword} 数据、字段层级和输出格式。",
        "临时处理测试样例、接口返回片段或导出结果，不必切换到脚本环境。",
        "与同类转换、对比或代码生成工具串联使用，缩短整理数据的时间。",
      ],
      faqScenario: "当你需要整理接口返回、校验字段结构或转换数据格式时。",
    },
    en: {
      metaAction: "format JSON, inspect nested structure, and export clean output",
      introLead: "Useful for API debugging, sample cleanup, and structured data reviews.",
      useCases: [
        "Review {keyword} payloads, field nesting, and formatting before an API handoff.",
        "Clean up sample data, response snippets, or exports without switching to a script.",
        "Chain it with converters, diff tools, or code generators to speed up data prep.",
      ],
      faqScenario: "Use it when you need to inspect API responses, validate structure, or reshape data quickly.",
    },
  },
  encoding: {
    zh: {
      metaAction: "编码、解码与文本格式转换",
      introLead: "适合处理跨系统传输、粘贴修复和格式兼容。",
      useCases: [
        "快速处理 {keyword} 内容，确认编码结果是否符合目标系统要求。",
        "在文档、接口或配置文件之间转换文本格式，减少手工改写。",
        "定位编码异常、字符错乱或转义问题，并生成可直接复制的结果。",
      ],
      faqScenario: "当你需要在多个系统之间转换文本编码、转义格式或复制可用结果时。",
    },
    en: {
      metaAction: "encode, decode, and convert text safely between formats",
      introLead: "Designed for transport-safe text handling and cross-system compatibility.",
      useCases: [
        "Convert {keyword} content and verify that the output matches the target system.",
        "Move text between docs, APIs, and config files without manual rewrite work.",
        "Inspect encoding issues, escape sequences, or pasted text anomalies before shipping.",
      ],
      faqScenario: "Use it when you need a quick browser-based way to convert encoded or escaped text between systems.",
    },
  },
  security: {
    zh: {
      metaAction: "生成凭据、摘要或安全相关调试结果",
      introLead: "适合认证调试、临时校验和安全字段处理。",
      useCases: [
        "在登录、签名或令牌调试前快速生成或检查 {keyword} 结果。",
        "为测试环境准备一次性凭据、摘要值或可复制的安全字段。",
        "本地完成敏感字符串处理，减少把调试数据发到第三方平台的需要。",
      ],
      faqScenario: "当你要调试认证流程、生成测试凭据，或临时检查摘要与令牌内容时。",
    },
    en: {
      metaAction: "generate credentials, hashes, and security-related debugging output",
      introLead: "Useful for auth checks, temporary credentials, and token inspection.",
      useCases: [
        "Generate or inspect {keyword} values before testing login, signing, or token flows.",
        "Prepare one-off credentials, digests, or copyable security fields for staging work.",
        "Handle sensitive strings locally in the browser instead of pasting them into third-party tools.",
      ],
      faqScenario: "Use it when you need to inspect auth data, generate test credentials, or verify security-related values quickly.",
    },
  },
  "text-docs": {
    zh: {
      metaAction: "文本整理、文档转换和内容校对",
      introLead: "适合内容编辑、批量清洗和格式输出准备。",
      useCases: [
        "批量整理 {keyword} 内容，统一段落、顺序、差异或字符规范。",
        "在写作、翻译、交付前快速处理文档格式，减少重复性手工操作。",
        "将文本结果导出到 PDF、Word 或预览视图，方便继续交付与复核。",
      ],
      faqScenario: "当你需要整理文案、比较文本差异，或在浏览器里完成轻量文档转换时。",
    },
    en: {
      metaAction: "clean text, convert documents, and prepare content output",
      introLead: "Useful for writing workflows, cleanup passes, and quick document export.",
      useCases: [
        "Normalize {keyword} content, line order, wording differences, or character handling in bulk.",
        "Prepare written content for review, translation, or handoff without repetitive manual edits.",
        "Export text to PDF, Word-compatible output, or a review-friendly preview in one place.",
      ],
      faqScenario: "Use it when you need lightweight browser-based editing, comparison, or document conversion.",
    },
  },
  numeric: {
    zh: {
      metaAction: "进制换算、数值转换和单位整理",
      introLead: "适合开发调试、协议字段检查和基础数值换算。",
      useCases: [
        "在排查协议、日志或底层字段时快速计算 {keyword} 结果。",
        "把不同进制、存储或时间表示方式统一成可读输出，便于沟通和记录。",
        "在测试阶段做临时数值换算，不必打开 IDE 或命令行。",
      ],
      faqScenario: "当你需要处理二进制、十六进制、时间戳或存储单位等数值表示时。",
    },
    en: {
      metaAction: "convert bases, numeric formats, and developer-facing values",
      introLead: "Useful for protocol checks, low-level debugging, and quick numeric conversion.",
      useCases: [
        "Calculate {keyword} values while inspecting logs, payloads, or protocol fields.",
        "Normalize bases, timestamps, or storage units into readable output for debugging notes.",
        "Handle one-off numeric conversions without opening an IDE or command-line tool.",
      ],
      faqScenario: "Use it when you need to convert bases, timestamps, storage values, or other developer-facing numbers quickly.",
    },
  },
  "math-random": {
    zh: {
      metaAction: "数学计算、序列生成与随机结果产出",
      introLead: "适合验证公式、生成样本和快速计算。",
      useCases: [
        "快速得到 {keyword} 结果，用于测试数据、演示样本或临时计算。",
        "在需求讨论或调试过程中验证公式输出，无需额外脚本。",
        "生成可复制的随机值、序列或统计结果，方便继续下游处理。",
      ],
      faqScenario: "当你需要快速计算数学结果、生成随机样本或验证一个序列公式时。",
    },
    en: {
      metaAction: "run math calculations, generate sequences, and produce random output",
      introLead: "Useful for formula checks, sample generation, and quick numeric verification.",
      useCases: [
        "Generate {keyword} output for demos, test data, or one-off calculations.",
        "Verify formula results during planning or debugging without writing throwaway scripts.",
        "Produce copyable random values, sequences, or stats for the next step in your workflow.",
      ],
      faqScenario: "Use it when you need fast calculations, random samples, or sequence generation inside the browser.",
    },
  },
  "image-canvas": {
    zh: {
      metaAction: "图片处理、画布编辑和导出准备",
      introLead: "适合素材整理、快速改图和交付前预处理。",
      useCases: [
        "在提交素材前快速处理 {keyword} 文件，确认尺寸、格式或裁切结果。",
        "本地完成批量改图、拼图、旋转或占位图生成，减少上传风险。",
        "把图像结果导出到下一步设计、文档或分享流程，缩短素材准备时间。",
      ],
      faqScenario: "当你需要做轻量图像编辑、尺寸整理、格式转换或画布处理时。",
    },
    en: {
      metaAction: "edit images, adjust canvas output, and prepare exports locally",
      introLead: "Useful for asset prep, quick edits, and browser-based image cleanup.",
      useCases: [
        "Process {keyword} assets before delivery and confirm sizing, format, or crop output.",
        "Handle lightweight image updates locally instead of uploading files to a third-party editor.",
        "Export results into the next design, docs, or sharing workflow with fewer prep steps.",
      ],
      faqScenario: "Use it when you need browser-based image conversion, resizing, cropping, or canvas work.",
    },
  },
  "media-audio": {
    zh: {
      metaAction: "音视频转换、提取和媒体预处理",
      introLead: "适合轻量媒体处理、快速试听和交付前准备。",
      useCases: [
        "在上传或分享前快速处理 {keyword} 素材，确认输出格式和可用性。",
        "本地完成音频提取、页面预览或媒体导出，避免把文件交给陌生平台。",
        "为内容制作、测试演示或内部协作准备轻量媒体结果。",
      ],
      faqScenario: "当你需要提取音频、转换媒体或在浏览器里快速检查输出结果时。",
    },
    en: {
      metaAction: "convert media, extract audio, and prepare lightweight output",
      introLead: "Useful for quick media handling, previews, and pre-delivery checks.",
      useCases: [
        "Process {keyword} assets before upload or sharing and verify the output format.",
        "Extract audio, preview media, or export lightweight results locally in the browser.",
        "Prepare quick assets for content production, demos, or internal collaboration without extra apps.",
      ],
      faqScenario: "Use it when you need a fast browser flow for media conversion, audio extraction, or preview checks.",
    },
  },
  "network-debug": {
    zh: {
      metaAction: "网络调试、地址解析和请求字段检查",
      introLead: "适合联调排错、报文整理和环境诊断。",
      useCases: [
        "在接口联调或排障前快速检查 {keyword} 结果，减少来回切换工具。",
        "整理请求头、Cookie、IP 或地址信息，生成便于复制和分享的输出。",
        "在本地浏览器里完成轻量诊断，帮助确认网络配置与调试上下文。",
      ],
      faqScenario: "当你需要检查请求信息、地址内容、IP 数据或网络字段格式时。",
    },
    en: {
      metaAction: "inspect network data, parse addresses, and debug request fields",
      introLead: "Useful for request debugging, environment checks, and payload inspection.",
      useCases: [
        "Inspect {keyword} output during API debugging without bouncing between multiple tools.",
        "Format headers, cookies, IP details, or URL data into copyable debugging notes.",
        "Run lightweight browser-based diagnostics to confirm networking context before deeper investigation.",
      ],
      faqScenario: "Use it when you need to inspect request data, URLs, IP details, or other network-facing values quickly.",
    },
  },
  "color-design": {
    zh: {
      metaAction: "颜色换算、取值整理和视觉参数生成",
      introLead: "适合设计协作、前端实现和样式调试。",
      useCases: [
        "快速得到 {keyword} 结果，方便在设计稿、样式表和组件实现之间同步。",
        "转换色值、生成渐变或检查配色参数，减少手工推算误差。",
        "为设计评审、主题配置或前端实现准备可直接复制的颜色输出。",
      ],
      faqScenario: "当你需要在设计、前端和品牌配色之间快速转换颜色表示时。",
    },
    en: {
      metaAction: "convert color formats, inspect values, and generate design-ready output",
      introLead: "Useful for design handoff, frontend implementation, and style debugging.",
      useCases: [
        "Generate {keyword} output to move faster between design files, stylesheets, and components.",
        "Convert color values, build gradients, or inspect palette parameters without manual math.",
        "Prepare copyable color output for reviews, theming work, or frontend delivery.",
      ],
      faqScenario: "Use it when you need fast color conversion, gradient generation, or design-to-code value checks.",
    },
  },
};

const COMMON_FAQ = {
  zh: [
    {
      q: "{toolName} 会上传我的数据吗？",
      a: "除非页面明确说明需要网络请求，当前处理逻辑默认只在浏览器本地运行。",
    },
    {
      q: "什么时候适合使用 {toolName}？",
      a: "{faqScenario}",
    },
    {
      q: "{toolName} 还能和哪些工具一起用？",
      a: "通常可以与同分类的格式化、转换、生成或校验工具串联使用，以减少来回切换。",
    },
  ],
  en: [
    {
      q: "Does {toolName} upload my data?",
      a: "Unless a page explicitly calls out a network request, the current workflow runs locally in your browser.",
    },
    {
      q: "When should I use {toolName}?",
      a: "{faqScenario}",
    },
    {
      q: "What tools pair well with {toolName}?",
      a: "It usually works well with nearby formatter, converter, generator, or validation tools in the same category.",
    },
  ],
};

const TOOL_SEO_OVERRIDES = {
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
      metaDescription: "XML 编辑器在线工具，支持浏览器内格式化、压缩、语法校验和节点路径查看，适合接口样例与配置文件整理。",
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
      metaDescription: "Markdown 转 PDF 在线工具，支持浏览器内编辑、预览和打印导出，适合文档交付与排版确认。",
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
      metaDescription: "视频转 MP3 在线工具，支持在浏览器本地提取音频并下载结果，适合轻量音频拆分与快速试听。",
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
};

function fillTemplate(template, values) {
  return Object.entries(values).reduce(
    (result, [key, value]) => result.replaceAll(`{${key}}`, value),
    template,
  );
}

function getKeywordTag(tool, language) {
  const tags = tool.tags || [];
  if (language === "en") {
    return tags.find((tag) => /^[a-z0-9][a-z0-9 +/#.-]*$/i.test(tag)) || tool.name.en;
  }
  return tags.find((tag) => /[\u4e00-\u9fff]/.test(tag)) || tool.name.zh;
}

function getDefaultRelatedToolIds(tool) {
  return TOOL_DEFINITIONS
    .filter((candidate) => candidate.categoryId === tool.categoryId && candidate.id !== tool.id)
    .slice(0, 3)
    .map((candidate) => candidate.id);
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
  const defaults = CATEGORY_SEO_DEFAULTS[tool.categoryId][language];
  const categoryName = DISPLAY_GROUP_BY_ID[tool.categoryId]?.name[language] || tool.categoryId;
  const toolName = tool.name[language];
  const keyword = getKeywordTag(tool, language);
  const metaDescription =
    language === "en"
      ? `${toolName} online tool to ${defaults.metaAction} directly in the browser, with local processing and quick copy-ready results.`
      : `${toolName} 在线工具，适合在浏览器里完成${defaults.metaAction}，无需安装额外软件即可快速得到结果。`;
  const values = {
    categoryName,
    faqScenario: defaults.faqScenario,
    keyword,
    toolName,
  };

  return {
    metaTitle: language === "en" ? `${toolName} Online` : `${toolName} 在线工具`,
    metaDescription,
    intro: [
      language === "en"
        ? `${toolName} belongs to the ${categoryName} collection and ${defaults.introLead.toLowerCase()}`
        : `${toolName} 属于 ${categoryName} 工具集合，${defaults.introLead}`,
      language === "en"
        ? `When you need to handle ${keyword} content quickly, this page keeps the main input, processing, and output steps in one browser workspace.`
        : `当你需要快速处理 ${keyword} 相关内容时，这个页面把主要的输入、处理和结果输出集中在同一工作区里。`,
    ],
    useCases: defaults.useCases.map((item) => fillTemplate(item, values)),
    steps:
      language === "en"
        ? [
            `Prepare the content or file you want to process with ${toolName}.`,
            `Run the core ${toolName} action and review the immediate output or stats.`,
            "Copy, download, or continue into a related tool for the next step in your workflow.",
          ]
        : [
            `准备需要通过 ${toolName} 处理的内容或文件。`,
            `执行 ${toolName} 的核心操作，并查看即时输出与统计结果。`,
            "复制、下载结果，或继续跳转到相关工具完成下一步流程。",
          ],
    faq: COMMON_FAQ[language].map((entry) => ({
      q: fillTemplate(entry.q, values),
      a: fillTemplate(entry.a, values),
    })),
    faqSchema: false,
    relatedToolIds: getDefaultRelatedToolIds(tool),
  };
}

function buildToolSeo(tool) {
  return {
    zh: mergeSeoContent(buildDefaultToolSeo(tool, "zh"), TOOL_SEO_OVERRIDES[tool.id]?.zh),
    en: mergeSeoContent(buildDefaultToolSeo(tool, "en"), TOOL_SEO_OVERRIDES[tool.id]?.en),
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
