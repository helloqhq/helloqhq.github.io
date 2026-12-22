export const BEJSON_BATCH7_SEO = {
  "css-unit-converter": {
    zh: {
      metaTitle: "CSS单位换算工具 - px转rem、em、vw、vh、rpx实时转换与CSS批量替换",
      metaDescription:
        "纯前端网页尺寸单位换算工具，支持 px、rem、em、vw、vh、vmin、vmax、rpx、pt 实时互转，内置常见移动端/桌面设计稿视口预设，支持整段 CSS 代码一键批量将 px 转换为 rem 或 vw。",
      intro: [
        "面向前端响应式与移动端适配场景打造：自定义根字号（root font-size）、父元素字号与视口宽高后，输入任意 CSS 长度值即可同步查看 px、rem、em、vw、vh、vmin、vmax、rpx、pt 与百分比全部结果，点击卡片一键复制。",
        "内置“CSS 代码批量转换”工作台，可直接粘贴整段 CSS/SCSS/Less 样式，自动跳过注释、引号字符串和 @media 媒体查询断点，并支持设置忽略阈值（例如保留 1px 细边框），瞬间完成整份样式表的 px ⇄ rem / vw 迁移。",
      ],
      useCases: [
        "将 750px 移动端设计稿或 1920px 大屏设计稿中的像素标注精准换算为 rem、vw 或小程序 rpx。",
        "把存量固定像素 CSS 样式表批量重构为 rem/vw 响应式布局，同时保留 1px 边框与媒体查询断点。",
        "快速查阅当前基准字号下 10px–64px 常用字号与间距对应的 rem/vw/pt 对照表。",
      ],
      steps: [
        "在顶部选择“单值全单位实时换算”或“CSS 代码批量转换”模式。",
        "选择常用设备视口预设（如 375×812、750×1334、1440×900）或自定义根字号与视口尺寸。",
        "输入数值即可点击下方任意单位卡片复制；批量模式粘贴 CSS 后可一键复制转换结果。",
      ],
      processingNote: "所有数值计算与 CSS 词法替换均在浏览器本地完成，不会上传任何样式代码。",
      limits: [
        "批量转换会自动跳过注释、字符串与 @media 断点（可关闭），但不解析 SCSS/Less 变量表达式内的动态运算。",
        "rpx 按微信等小程序标准 750rpx = 视口宽度（viewportWidth）进行换算。",
      ],
      faq: [
        {
          q: "rem 和 em 有什么区别？",
          a: "rem 始终相对于根元素 <html> 的 font-size 计算，不受嵌套层级影响；em 相对于当前元素或父元素的 font-size 计算，多层嵌套时会产生倍率叠加。",
        },
        {
          q: "批量把 px 转 rem 时如何避免把 1px 边框也转换掉？",
          a: "在批量转换模式中将“忽略阈值”设为 1（默认已开启），所有绝对值小于等于 1px 的声明（如 border: 1px solid）和 0px 都会保持原样。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["ppi-calculator", "css-flex-generator", "css-shadow-glass"],
    },
    en: {
      metaTitle: "CSS Unit Converter - px, rem, em, vw, vh, rpx & Batch CSS Transformer",
      metaDescription:
        "Convert px, rem, em, vw, vh, vmin, vmax, rpx and pt locally in your browser with viewport presets, a common spacing table, and a batch CSS stylesheet unit converter.",
      intro: [
        "Built for responsive web and mobile layout workflows: configure root font-size, parent font-size and viewport dimensions to convert any length across px, rem, em, vw, vh, vmin, vmax, rpx, pt and % simultaneously.",
        "Switch to Batch CSS Code Converter to transform entire CSS/SCSS/Less blocks (such as px → rem or px → vw) while skipping comments, quoted strings, @media breakpoints and hairline borders like 1px.",
      ],
      useCases: [
        "Translate Figma or Sketch pixel specs (375px, 750px, 1440px, 1920px) into rem, vw or rpx.",
        "Refactor fixed-pixel stylesheets into fluid rem or vw units while preserving 1px borders.",
        "Reference a live scale table of 10px–64px typography and spacing values.",
      ],
      steps: [
        "Choose Single Value Converter or Batch CSS Code Converter.",
        "Pick a viewport preset or set custom root font-size and viewport width/height.",
        "Click any unit card or scale cell to copy, or paste CSS in batch mode and copy the converted output.",
      ],
      processingNote: "All calculations and CSS tokenization run locally in your browser.",
      limits: [
        "Batch mode skips comments, strings and @media expressions (configurable), and does not evaluate dynamic SCSS/Less math variables.",
        "rpx is calculated against the standard 750rpx = viewportWidth convention.",
      ],
      faq: [
        {
          q: "How do rem and em differ?",
          a: "rem always scales from the root <html> font-size, whereas em scales from the parent or element font-size and compounds when nested.",
        },
        {
          q: "How can I keep 1px borders untouched during batch conversion?",
          a: "Keep Ignore Threshold set to 1 so values with magnitude ≤ 1px (and 0px) remain unchanged.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["ppi-calculator", "css-flex-generator", "css-shadow-glass"],
    },
  },
  "svg-editor": {
    zh: {
      metaTitle: "SVG在线编辑器与实时预览 - 配色替换、转PNG/WebP、Data URI与React JSX",
      metaDescription:
        "纯前端 SVG 代码编辑与实时预览工具，支持源码格式化、安全矢量预览与缩放、自动提取并全局替换 SVG 颜色、自定义倍率导出 PNG/WebP/JPEG，以及生成 CSS Data URI 与 React JSX 组件。",
      intro: [
        "左侧编写或导入 `.svg` 源码，右侧即可在透明棋盘格、浅色或深色画布中实时预览渲染效果，并支持 25%–400% 缩放、边界框辅助线与宽高快捷调整。",
        "工具会自动提取 SVG 中的全部 HEX 配色，点击色块即可用取色器一键全局换色；完成编辑后可本地导出 1x–4x 高清 PNG/WebP/JPEG 图片、复制 CSS Data URI（UTF-8/Base64）或生成标准 React JSX 图标组件。",
      ],
      useCases: [
        "快速预览、微调并重新配色产品图标、Logo 或插画 SVG，无需打开重型矢量设计软件。",
        "将矢量 SVG 按 2x/3x/4x 高清倍率本地光栅化导出为透明 PNG 或 WebP 图标。",
        "一键把设计稿 SVG 转成 CSS background-image Data URI 或直接可用的 React JSX 图标组件。",
      ],
      steps: [
        "粘贴 SVG 源码、点选上方内置模板，或点击“打开 .svg”导入本地文件。",
        "在右侧切换背景与缩放倍率检查细节，或点击下方提取出的色块直接替换颜色。",
        "选择导出倍率与格式下载 PNG/WebP，或在底部切换复制 CSS Data URI 与 React JSX 代码。",
      ],
      processingNote: "SVG 解析、安全清洗与 Canvas 栅格化全部在浏览器本地完成；预览前会自动移除潜在的 script 与事件属性。",
      limits: [
        "导入单个 `.svg` 文件建议不超过 2 MB；栅格导出单边尺寸上限 4096 px。",
        "若 SVG 内引用了受跨域限制的外部字体或外链图片，Canvas 导出可能无法保留外部资源。",
      ],
      faq: [
        {
          q: "直接预览来历不明的 SVG 文件安全吗？",
          a: "安全。预览渲染前会先剔除 <script>、<iframe>、<foreignObject>、on* 事件属性和 javascript: 链接，且通过独立 Blob <img> 渲染，隔离脚本执行。",
        },
        {
          q: "React JSX 转换会自动处理哪些属性？",
          a: "会自动将 class 转为 className，将 stroke-width、stroke-linecap、fill-rule、stop-color、font-size 等常见连字符属性转为 React 驼峰命名，并在根节点附加 {...props}。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["svg-optimizer", "image-convert", "image-base64"],
    },
    en: {
      metaTitle: "Online SVG Editor & Live Preview - Recolor, PNG/WebP, Data URI & React JSX",
      metaDescription:
        "Edit and preview SVG code live in your browser with XSS sanitization, zoom and backdrop controls, one-click color replacement, high-DPI PNG/WebP export, CSS Data URI and React JSX conversion.",
      intro: [
        "Write or import `.svg` source on the left and inspect live vector output on the right across checkerboard, light or dark backdrops with 25%–400% zoom, bounding box overlay and quick dimension editing.",
        "Detected HEX colors are listed as interactive swatches for instant global recoloring. Export clean `.svg`, 1x–4x raster PNG/WebP/JPEG images, CSS Data URIs (UTF-8 & Base64) or ready-to-use React JSX icon components.",
      ],
      useCases: [
        "Inspect, tweak dimensions and recolor icons or logos without opening heavy desktop design apps.",
        "Rasterize vector SVG assets into crisp 2x/3x/4x transparent PNG or WebP files locally.",
        "Convert raw SVG markup into inline CSS background Data URIs or React JSX components.",
      ],
      steps: [
        "Paste SVG code, load a starter template, or open a local `.svg` file.",
        "Adjust zoom, canvas backdrop, dimensions or click detected color swatches to recolor.",
        "Export SVG/PNG/WebP or copy the generated CSS Data URI and React JSX component.",
      ],
      processingNote: "All SVG sanitization, previewing and rasterization happen locally in your browser.",
      limits: [
        "Local file import is capped at 2 MB and raster export dimensions are capped at 4096 px per side.",
        "External cross-origin images or web fonts referenced inside an SVG may not render in Canvas exports.",
      ],
      faq: [
        {
          q: "Is previewing untrusted SVG markup safe?",
          a: "Yes. The sanitizer strips <script>, <iframe>, <foreignObject>, inline on* handlers and javascript: URLs, and renders previews inside an isolated <img> Blob URL.",
        },
        {
          q: "What attributes does the React JSX converter transform?",
          a: "It converts class to className, transforms hyphenated SVG attributes like stroke-width, fill-rule and stop-color to camelCase, and spreads {...props} onto the root <svg>.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["svg-optimizer", "image-convert", "image-base64"],
    },
  },
  "color-palettes": {
    zh: {
      metaTitle: "中国传统色与日本传统色大全 - Web安全色、UI配色方案与WCAG对比度检测",
      metaDescription:
        "收录 100+ 中国传统色彩、60+ 日本传统和色、完整 216 Web 安全色及现代 UI 配色方案，支持按色系与拼音搜索、按 HEX 反查最接近传统色，并内置 WCAG 2.1 无障碍对比度检测器。",
      intro: [
        "一站式整合中国传统色（如胭脂、朱砂、竹青、天青、黛蓝、月白）、日本传统和色（桜、抹茶、紺青、藤紫）、完整 216 Web 安全色矩阵与 10 套现代 UI 配色方案，点击任意色卡即可一键复制 HEX、RGB、HSL 或 CMYK 色值。",
        "内置 WCAG 2.1 无障碍对比度检测器与 HEX 近似传统色反查：可将选中的传统色设为文字色或背景色实时校验 AA/AAA 可读性，或输入品牌色一键匹配色差最小的传统名色。",
      ],
      useCases: [
        "网页设计、海报排版、PPT 与国风/和风视觉创作时查阅经典传统色值与中文名称。",
        "前端开发快速挑选高协调度 UI 配色，一键导出 `:root` CSS Variables 变量表。",
        "设计评审阶段核验按钮、正文与卡片背景是否满足 WCAG 2.1 AA (4.5:1) / AAA (7:1) 无障碍对比度标准。",
      ],
      steps: [
        "在顶部切换“中国传统色”、“日本传统色”、“Web 216 安全色”或“精选 UI 配色方案”。",
        "通过关键词（中文名、拼音、英文或 HEX）与色系标签快速筛选，点击色卡即可查看详情并复制色值。",
        "点击“设为前景色/背景色”在右上角检测 WCAG 对比度，或在底部输入任意 HEX 查找最相近传统色。",
      ],
      processingNote: "完整色库数据、色差算法与 WCAG 2.1 相对亮度计算均在本地运行，无需联网请求。",
      limits: [
        "不同显示器色域（sRGB / Display P3）与校色状态会影响视觉观感，印刷场景请结合实际 CMYK 专色打样确认。",
        "传统色命名与色值参考常见公开文献与设计规范整理，不同古籍出处可能存在轻微色相差异。",
      ],
      faq: [
        {
          q: "WCAG 2.1 的 AA 和 AAA 对比度门槛分别是多少？",
          a: "常规正文要求 AA ≥ 4.5:1、AAA ≥ 7.0:1；大号文字（≥18pt 或加粗 ≥14pt）要求 AA ≥ 3.0:1、AAA ≥ 4.5:1。",
        },
        {
          q: "按 HEX 反查传统色是如何计算色差的？",
          a: "采用感知加权 RGB 距离（Redmean 公式），相比简单欧氏距离更贴合人眼对红绿蓝通道的敏感度，能准确找出视觉最接近的传统名色。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["color", "rgb-hex", "gradient-generator"],
    },
    en: {
      metaTitle: "Chinese & Japanese Traditional Colors, Web Safe 216 & WCAG Contrast Checker",
      metaDescription:
        "Browse 100+ Chinese traditional colors, 60+ Japanese traditional colors, the complete Web Safe 216 palette and curated UI color schemes with nearest-color lookup and a live WCAG 2.1 contrast checker.",
      intro: [
        "Explore curated Chinese traditional colors, Japanese traditional colors, the complete 216 Web Safe color cube and modern UI color schemes in one workspace. Click any swatch to copy HEX, RGB, HSL or CMYK instantly.",
        "Assign any swatch as foreground or background to evaluate WCAG 2.1 AA/AAA contrast ratios in real time, export CSS `:root` variables for curated schemes, or match any HEX code to its closest traditional colors.",
      ],
      useCases: [
        "Find authentic Chinese and Japanese traditional pigments for web design, branding and slides.",
        "Copy ready-to-use `:root` CSS variable palettes for SaaS, editorial or dark-mode interfaces.",
        "Audit text/background contrast ratios against WCAG 2.1 AA and AAA accessibility thresholds.",
      ],
      steps: [
        "Switch between Chinese Traditional, Japanese Traditional, Web Safe 216 or Curated UI Palettes.",
        "Filter by color family or search by name, pinyin or HEX, then click a swatch to inspect and copy.",
        "Test foreground/background pairs in the WCAG panel or enter any HEX at the bottom to find nearest traditional colors.",
      ],
      processingNote: "All color datasets, perceptual distance matching and WCAG luminance calculations run locally.",
      limits: [
        "Display gamut (sRGB vs P3) affects perceived hue; verify CMYK values with physical proofs for print work.",
        "Historical pigment values are curated from standard public references and may vary slightly across sources.",
      ],
      faq: [
        {
          q: "What contrast ratios are required by WCAG 2.1?",
          a: "Normal text requires at least 4.5:1 for AA and 7.0:1 for AAA; large text requires 3.0:1 for AA and 4.5:1 for AAA.",
        },
        {
          q: "How does nearest traditional color matching work?",
          a: "It computes Redmean perceptually weighted RGB distance so the closest matches align closely with human vision.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["color", "rgb-hex", "gradient-generator"],
    },
  },
  "mime-type-lookup": {
    zh: {
      metaTitle: "HTTP Content-Type / MIME Type 对照表与常用 HTTP Header 速查工具",
      metaDescription:
        "收录 100+ 常见文件扩展名对应 MIME Type（Content-Type）及 50+ 常用 HTTP 请求头与响应头速查，支持输入文件名或选择本地文件自动识别 Content-Type、下载头与 Nginx 配置片段。",
      intro: [
        "前后端接口联调、文件下载与 Nginx/CDN 静态资源配置必备速查表：涵盖文本源码、JSON/YAML/Protobuf、现代图片（WebP/AVIF/SVG）、音视频流媒体（MP4/HLS/DASH）、Office 文档（DOCX/XLSX/PDF）、压缩归档（WASM/ZIP/ZSTD）及网页字体（WOFF2）等 100+ 高频 MIME Type。",
        "顶部内置文件名与本地文件智能识别器，输入文件名或选择本地文件即可生成推荐的 `Content-Type`、`Content-Disposition` 下载头与 Nginx `types` 配置行；同时提供 50+ 常用 HTTP 缓存、CORS 跨域、安全策略与代理请求响应头速查。",
      ],
      useCases: [
        "编写文件上传校验（accept / MIME 白名单）或后端文件下载接口时快速查准 Content-Type。",
        "排查浏览器跨域（CORS）、缓存协商（ETag / Cache-Control）或安全响应头（CSP / HSTS）配置。",
        "在 Nginx 或对象存储（OSS/S3）为 `.wasm`、`.webp`、`.avif`、`.woff2`、`.m3u8` 配置正确的媒体类型。",
      ],
      steps: [
        "在顶部识别框输入文件名或扩展名（也可点击“选择本地文件检测”），一键复制 MIME、Header 或 Nginx 片段。",
        "切换“MIME Type 对照表”或“常用 HTTP 请求/响应头速查”标签页。",
        "通过搜索框和分类标签筛选条目，点击每行右侧按钮快速复制标准字符串。",
      ],
      processingNote: "全部字典检索与本地文件后缀/类型检测均在浏览器内存中完成，不上传任何文件内容。",
      limits: [
        "文件名识别基于扩展名映射标准 IANA/RFC 媒体类型，不读取二进制魔数（Magic Bytes）校验文件真实内容。",
        "部分历史文件后缀在不同系统上可能存在兼容别名（如 text/javascript 与 application/javascript），工具优先采用现行 RFC 标准。",
      ],
      faq: [
        {
          q: "JavaScript 文件现在应该用 text/javascript 还是 application/javascript？",
          a: "根据最新 RFC 9239 规范，官方推荐统一使用 text/javascript；不过现代浏览器同时兼容两者。",
        },
        {
          q: "不确定文件类型时应该返回什么 Content-Type？",
          a: "通用二进制下载流应使用 application/octet-stream，并配合 Content-Disposition: attachment 与 X-Content-Type-Options: nosniff 防止浏览器误嗅探。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["http-status", "header-formatter", "port-reference"],
    },
    en: {
      metaTitle: "HTTP Content-Type / MIME Type Lookup & Common HTTP Headers Reference",
      metaDescription:
        "Search 100+ file extension MIME types (Content-Type) and 50+ common HTTP request/response headers, plus instant filename and local file Content-Type, Content-Disposition and Nginx snippet detection.",
      intro: [
        "A fast developer reference for APIs, file downloads and Nginx/CDN configuration: browse 100+ MIME types across web code, API payloads, modern images (WebP/AVIF/SVG), streaming media (MP4/HLS/DASH), Office documents, archives, WebAssembly and web fonts.",
        "Detect recommended `Content-Type`, `Content-Disposition` download headers and Nginx `types` lines from any filename or local file, or switch tabs to search 50+ caching, CORS, security and proxy HTTP headers.",
      ],
      useCases: [
        "Verify exact Content-Type values for file upload allowlists and download endpoints.",
        "Reference CORS, caching (Cache-Control/ETag) and security headers (CSP/HSTS) with syntax examples.",
        "Generate Nginx MIME entries for modern assets like `.wasm`, `.avif`, `.woff2` and `.m3u8`.",
      ],
      steps: [
        "Type a filename or extension (or pick a local file) in the detector bar to copy MIME, Header or Nginx lines.",
        "Switch between the MIME / Content-Type Table and HTTP Headers Reference tabs.",
        "Filter by keyword, category or direction and click Copy on any row.",
      ],
      processingNote: "All lookups and local file inspections run entirely in browser memory; files are never uploaded.",
      limits: [
        "Filename detection maps extensions to standard IANA/RFC types and does not inspect binary magic bytes.",
        "When multiple historical aliases exist, current RFC recommendations (such as text/javascript per RFC 9239) are prioritized.",
      ],
      faq: [
        {
          q: "Should JavaScript be served as text/javascript or application/javascript?",
          a: "RFC 9239 standardizes text/javascript as the preferred media type for JavaScript modules and scripts.",
        },
        {
          q: "What MIME type should be used for unknown binary downloads?",
          a: "Use application/octet-stream paired with Content-Disposition: attachment and X-Content-Type-Options: nosniff.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["http-status", "header-formatter", "port-reference"],
    },
  },
  "robots-txt-generator": {
    zh: {
      metaTitle: "Robots.txt在线生成器与校验工具 - 可视化配置、屏蔽AI爬虫与URL抓取测试",
      metaDescription:
        "纯前端 robots.txt 在线生成、语法校验与 RFC 9309 URL 抓取权限模拟工具，内置全站收录、屏蔽后台、拦截 GPTBot/ClaudeBot 等 AI 爬虫预设模板，支持一键解析现有规则与下载 robots.txt。",
      intro: [
        "通过可视化表单快速生成规范的 `robots.txt` 文件：支持配置多组 User-agent 爬虫规则（内置 Googlebot、Baiduspider、Bingbot、GPTBot、ClaudeBot 等常见爬虫）、Allow/Disallow 路径、Crawl-delay 与多条 Sitemap 地址，并提供 5 套常见站长模板一键套用。",
        "右侧支持直接编辑或粘贴线上已有的 `robots.txt` 执行语法诊断与反向同步，内置符合 RFC 9309 标准（含 `*` 通配符、`$` 结尾锚点、最长前缀优先与同长度 Allow 优先）的 URL 抓取权限模拟器，部署前即可验证任意路径是否会被拦截。",
      ],
      useCases: [
        "新站上线或改版前快速生成规范的 robots.txt，防止后台管理页、API 与筛选参数页被误收录。",
        "配置针对 GPTBot、ClaudeBot、CCBot、Google-Extended 等 AI 训练爬虫的差异化抓取策略。",
        "排查线上页面为何未被搜索引擎抓取，通过 URL 模拟器立即定位命中的 Disallow 规则行。",
      ],
      steps: [
        "点选上方预设模板，或在左侧规则构建器中增删爬虫规则组、Allow/Disallow 路径与 Sitemap。",
        "也可以直接在右侧源码框粘贴现有 robots.txt，点击“同步到左侧表单”进行可视化修改。",
        "在右下角模拟器选择爬虫并输入站内 URL 验证是否允许抓取，确认无误后点击下载 robots.txt。",
      ],
      processingNote: "规则生成、语法检查与 RFC 9309 匹配测试均在浏览器本地完成，不会向目标网站发起任何抓取请求。",
      limits: [
        "robots.txt 属于爬虫自愿遵守的 Robots 排除协议，不能替代登录鉴权来保护敏感接口或隐私数据。",
        "部分搜索引擎（如 Googlebot）会忽略 Crawl-delay 指令，且不同爬虫对通配符的细节实现可能略有差异。",
      ],
      faq: [
        {
          q: "Allow 和 Disallow 规则同时匹配一个 URL 时谁生效？",
          a: "按照 RFC 9309 规范，先按匹配到的 User-agent 分组，再比较所有命中的路径规则长度——更长、更具体的规则胜出；若长度完全相同，则 Allow 优先于 Disallow。",
        },
        {
          q: "robots.txt 应该放在网站的哪个位置？",
          a: "必须放置在网站根目录（例如 https://example.com/robots.txt），并以 UTF-8 纯文本格式返回 HTTP 200 状态码。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["url-parser", "http-status", "regex"],
    },
    en: {
      metaTitle: "Robots.txt Generator & RFC 9309 URL Tester - Visual Builder & AI Bot Rules",
      metaDescription:
        "Generate, parse, validate and test robots.txt rules locally in your browser with presets for standard SEO and blocking AI crawlers (GPTBot, ClaudeBot) plus an RFC 9309 URL crawl simulator.",
      intro: [
        "Build standards-compliant `robots.txt` files visually with multiple User-agent groups (Googlebot, Bingbot, Baiduspider, GPTBot, ClaudeBot and more), Allow/Disallow path lists, Crawl-delay and Sitemap entries, or start from 5 ready-made presets.",
        "Edit or paste an existing `robots.txt` directly on the right to check for syntax warnings and sync back to the form, then test any URL against the built-in RFC 9309 simulator supporting `*` wildcards, `$` end anchors and longest-match precedence.",
      ],
      useCases: [
        "Generate a clean robots.txt before launching a site to keep admin, API and faceted search URLs out of crawlers.",
        "Allow search engines while selectively blocking AI training scrapers such as GPTBot, ClaudeBot and CCBot.",
        "Debug crawl blocks by testing URLs and seeing the exact winning Allow or Disallow rule.",
      ],
      steps: [
        "Pick a preset template or configure crawler groups, Allow/Disallow paths and Sitemap URLs on the left.",
        "Or paste an existing robots.txt into the right editor and click Sync to Builder.",
        "Verify specific paths in the RFC 9309 URL simulator, then copy or download robots.txt.",
      ],
      processingNote: "All generation, syntax linting and RFC 9309 matching happen locally; no network requests are sent.",
      limits: [
        "robots.txt is a voluntary crawler directive and does not provide access control or authentication for private data.",
        "Some crawlers such as Googlebot ignore Crawl-delay directives.",
      ],
      faq: [
        {
          q: "Which rule wins when both Allow and Disallow match a URL?",
          a: "Per RFC 9309, within the most specific matching User-agent group, the longest matching path rule wins; on a tie, Allow takes precedence over Disallow.",
        },
        {
          q: "Where must robots.txt be hosted?",
          a: "Place it at the root of your host (for example https://example.com/robots.txt) served as UTF-8 plain text with HTTP 200.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["url-parser", "http-status", "regex"],
    },
  },
};
