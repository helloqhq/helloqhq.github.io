export const CATEGORIES = [
  {
    id: "json",
    name: { zh: "JSON工具", en: "JSON Tools" },
    tools: [
      ["json", "json-formatter", "JSON格式化", "JSON Formatter"],
      ["json-viewer", "json-viewer", "JSON视图", "JSON Viewer"],
      ["json-escape", "json-escape", "JSON压缩转义", "JSON Escape"],
      ["json-sort", "json-sort", "JSON排序", "JSON Sort"],
      ["json-xml", "json-to-xml", "JSON转XML", "JSON to XML"],
      ["json-csv", "json-to-csv", "JSON转CSV", "JSON to CSV"],
      ["json-yaml", "json-to-yaml", "JSON转YAML", "JSON to YAML"],
      ["json-java", "json-to-java", "JSON转Java", "JSON to Java"],
      ["json-ts", "json-to-typescript", "JSON转TypeScript", "JSON to TypeScript"],
      ["json-python", "json-to-python", "JSON转Python", "JSON to Python"],
      ["json-go", "json-to-go", "JSON转Go", "JSON to Go"],
      ["jwt", "jwt-tool", "JWT加密/解密", "JWT Tool"],
    ],
  },
  {
    id: "encoding",
    name: { zh: "编码转换", en: "Encoding" },
    tools: [
      ["base64", "base64", "Base64编解码", "Base64"],
      ["base32", "base32", "Base32编解码", "Base32"],
      ["url", "url-codec", "URL编解码", "URL Codec"],
      ["unicode", "unicode-converter", "Unicode转换", "Unicode Converter"],
      ["html-entity", "html-entity", "HTML实体编码", "HTML Entity"],
    ],
  },
  {
    id: "text",
    name: { zh: "文本工具", en: "Text Tools" },
    tools: [
      ["text-diff", "text-diff", "文本对比", "Text Diff"],
      ["text-reverse", "text-reverse", "文本逆序翻转", "Text Reverse"],
      ["text-shuffle", "text-shuffle", "文本打乱工具", "Text Shuffle"],
      ["text-lines", "text-line-tools", "文本行处理", "Line Tools"],
      ["text-sort", "text-sort", "文本列表排序", "Text Sort"],
      ["regex", "regex-tester", "正则表达式", "Regex Tester"],
      ["word-count", "word-count", "字数统计", "Word Count"],
      ["case-convert", "case-converter", "大小写转换", "Case Convert"],
      ["markdown", "markdown-preview", "Markdown预览", "Markdown Preview"],
      ["markdown-to-pdf", "markdown-to-pdf", "Markdown转PDF", "Markdown to PDF"],
      ["markdown-to-word", "markdown-to-word", "Markdown转Word", "Markdown to Word"],
      ["word-to-pdf", "word-to-pdf", "Word转PDF", "Word to PDF"],
      ["invisible-chars", "invisible-chars", "不可见字符检测", "Invisible Characters"],
      ["ascii-converter", "ascii-converter", "ASCII编码转换", "ASCII Converter"],
    ],
  },
  {
    id: "crypto",
    name: { zh: "加密工具", en: "Encryption" },
    tools: [
      ["hash", "hash-generator", "哈希生成器", "Hash Generator"],
      ["md5", "md5-tool", "MD5加密", "MD5 Tool"],
      ["aes-des", "aes-des", "AES/DES加密", "AES/DES"],
    ],
  },
  {
    id: "generators",
    name: { zh: "生成器", en: "Generators" },
    tools: [
      ["password", "password-generator", "密码生成器", "Password Generator"],
      ["uuid", "uuid-generator", "UUID生成器", "UUID Generator"],
      ["qrcode", "qr-code-generator", "二维码生成", "QR Code Generator"],
    ],
  },
  {
    id: "converters",
    name: { zh: "转换工具", en: "Converters" },
    tools: [
      ["color", "color-converter", "颜色转换器", "Color Converter"],
      ["rgb-hex", "rgb-hex-converter", "RGB与HEX互转", "RGB and HEX"],
      ["timestamp", "timestamp-converter", "时间戳转换", "Timestamp Converter"],
      ["unix-time", "unix-time-converter", "Unix时间戳转换", "Unix Time Converter"],
      ["base-convert", "base-converter", "进制转换", "Base Converter"],
      ["image-base64", "image-to-base64", "图片Base64", "Image to Base64"],
      ["storage-converter", "storage-converter", "存储容量换算", "Storage Converter"],
    ],
  },
  {
    id: "calculation",
    name: { zh: "计算工具", en: "Calculation" },
    tools: [
      ["binary-calc", "binary-calculator", "二进制计算器", "Binary Calculator"],
      ["hex-calc", "hex-calculator", "十六进制计算器", "Hex Calculator"],
      ["octal-calc", "octal-calculator", "八进制计算器", "Octal Calculator"],
      ["complement-calc", "complement-calculator", "补码反码计算", "Complement Calculator"],
      ["scientific-notation", "scientific-notation", "科学记数法", "Scientific Notation"],
      ["gray-code", "gray-code-converter", "格雷码转换", "Gray Code Converter"],
      ["basic-calculator", "calculator", "计算器", "Calculator"],
    ],
  },
  {
    id: "image",
    name: { zh: "图片工具", en: "Image Tools" },
    tools: [
      ["image-crop", "image-crop", "图片裁剪", "Image Crop"],
      ["nine-grid", "nine-grid-cutter", "九宫格切图", "Nine Grid Cutter"],
      ["text-to-image", "text-to-image", "文字生成图片", "Text to Image"],
      ["image-resize", "image-resize", "图片缩放", "Image Resize"],
      ["image-rotate", "image-rotate", "图片旋转", "Image Rotate"],
      ["image-flip", "image-flip", "图片翻转", "Image Flip"],
      ["placeholder-image", "placeholder-image", "占位图生成", "Placeholder Image"],
      ["drawing-board", "drawing-board", "涂鸦绘画板", "Drawing Board"],
      ["color-picker", "image-color-picker", "图片取色器", "Color Picker"],
    ],
  },
  {
    id: "math",
    name: { zh: "数学工具", en: "Math Tools" },
    tools: [
      ["pi-calculator", "pi-tool", "圆周率工具", "Pi Tool"],
      ["gcd-lcm", "gcd-lcm", "最大公约数/最小公倍数", "GCD / LCM"],
      ["bitwise", "bitwise-operations", "二进制位运算", "Bitwise Operations"],
      ["random-generator", "random-generator", "随机数生成器", "Random Generator"],
      ["prime-generator", "prime-generator", "质数生成器", "Prime Generator"],
      ["fibonacci", "fibonacci-generator", "斐波那契数列", "Fibonacci Generator"],
      ["variance", "variance-calculator", "方差计算器", "Variance Calculator"],
    ],
  },
  {
    id: "network",
    name: { zh: "网络工具", en: "Network Tools" },
    tools: [
      ["ip-generator", "ip-generator", "IP地址生成器", "IP Generator"],
      ["ua-generator", "user-agent-generator", "UserAgent生成器", "User Agent Generator"],
      ["mac-generator", "mac-address-generator", "MAC地址生成器", "MAC Address Generator"],
      ["url-parser", "url-parser", "URL解析工具", "URL Parser"],
      ["ip-info", "ip-info", "IP与浏览器信息", "IP and Browser Info"],
    ],
  },
  {
    id: "colors",
    name: { zh: "颜色工具", en: "Color Tools" },
    tools: [
      ["hex-hsv", "hex-hsv-converter", "HEX与HSV互转", "HEX and HSV"],
      ["rgb-hsv", "rgb-hsv-converter", "RGB与HSV互转", "RGB and HSV"],
      ["rgb-cmyk", "rgb-cmyk-converter", "RGB与CMYK互转", "RGB and CMYK"],
      ["hex-cmyk", "hex-cmyk-converter", "HEX与CMYK互转", "HEX and CMYK"],
      ["hsv-cmyk", "hsv-cmyk-converter", "HSV与CMYK互转", "HSV and CMYK"],
      ["invert-color", "invert-color", "相反颜色计算", "Invert Color"],
      ["gradient-generator", "css-gradient-generator", "CSS渐变生成器", "CSS Gradient Generator"],
    ],
  },
].map((category) => ({
  ...category,
  tools: category.tools.map(([id, slug, zh, en]) => ({
    id,
    slug,
    name: { zh, en },
    categoryId: category.id,
  })),
}));

export const PAGES = {
  home: {
    id: "home",
    slug: "",
    title: { zh: "在线工具箱", en: "Online Toolbox" },
    description: {
      zh: "为开发者和内容团队提供 JSON、编码、文本、图片、数学、网络与颜色处理工具。",
      en: "A browser-based toolbox for developers covering JSON, encoding, text, image, math, network and color workflows.",
    },
  },
  privacy: {
    id: "privacy",
    slug: "privacy-policy",
    title: { zh: "隐私协议", en: "Privacy Policy" },
    description: {
      zh: "查看在线工具箱的隐私政策与本地处理说明。",
      en: "Read the privacy policy and local-processing statement for Online Toolbox.",
    },
  },
  disclaimer: {
    id: "disclaimer",
    slug: "disclaimer",
    title: { zh: "免责声明", en: "Disclaimer" },
    description: {
      zh: "查看在线工具箱的免责声明、适用范围与责任边界。",
      en: "Read the disclaimer, usage scope and liability notes for Online Toolbox.",
    },
  },
  contact: {
    id: "contact",
    slug: "contact-us",
    title: { zh: "联系我们", en: "Contact Us" },
    description: {
      zh: "通过表单或邮箱联系在线工具箱团队，反馈问题或提出工具需求。",
      en: "Contact the Online Toolbox team for feedback, bug reports or new tool requests.",
    },
  },
};

export const ALL_TOOLS = CATEGORIES.flatMap((category) => category.tools);

export const TOOL_BY_ID = Object.fromEntries(
  ALL_TOOLS.map((tool) => [tool.id, tool]),
);

export const TOOL_BY_SLUG = Object.fromEntries(
  ALL_TOOLS.map((tool) => [tool.slug, tool]),
);

export function getToolDescription(tool, language) {
  if (!tool) {
    return "";
  }

  if (language === "en") {
    return `${tool.name.en} for developers. Run conversions, generators and quick validation directly in the browser without relying on server-side processing.`;
  }

  return `面向开发者的 ${tool.name.zh} 工具，支持在浏览器内完成转换、生成、校验与日常处理，减少切换成本并提升效率。`;
}
