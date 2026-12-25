export const INDEXING_SEO = {
  "html-entity": {
    zh: {
      metaTitle: "HTML实体编码解码工具 - 特殊字符转义与反转义",
      metaDescription:
        "在线 HTML 实体编码与解码工具，支持在浏览器本地将 <、>、&、引号等特殊字符转义为 HTML 实体，或将 &lt;、&amp;、数字字符引用还原为原始文本，适合前端模板调试与富文本排查。",
      intro: [
        "HTML 实体编码工具用于在原始文本与 HTML 转义字符串之间快速双向转换，将尖括号、& 符号与引号等保留字符转换为安全的 HTML 实体，防止内容被浏览器误解析为标签。",
        "解码模式可将接口返回的 &lt;、&gt;、&amp;、&quot; 以及常见命名或数字字符实体还原成可读文本，所有转换均在浏览器本地完成，复制即可直接使用。",
      ],
      useCases: [
        "在博客文章、技术文档或教程页面中展示 HTML/XML 代码片段前，先对标签字符进行安全转义。",
        "还原接口 JSON、RSS 订阅源或 CMS 富文本字段中夹带的 HTML 实体编码内容，方便阅读与排查。",
        "检查表单提交或模板渲染后的字符串是否存在重复转义（如 &amp;lt;）或漏转义问题。",
      ],
      steps: [
        "在输入框粘贴需要转义的原始文本或包含 HTML 实体的字符串。",
        "点击“编码”将保留字符转为 HTML 实体，或点击“解码”将实体还原为普通字符。",
        "核对输出结果后点击“复制结果”，或清空输入继续处理下一段内容。",
      ],
      processingNote: "所有编码与解码均在浏览器本地执行，不会向服务器发送任何文本内容。",
      limits: [
        "仅对字符做实体转义与还原，不会自动校验 HTML 标签嵌套结构或执行 XSS 过滤策略。",
        "如果输入文本已被多次转义（例如 &amp;quot;），单次解码只会还原一层，需要再次点击解码。",
      ],
      faq: [
        {
          q: "HTML 实体编码和 URL 编码有什么区别？",
          a: "HTML 实体编码用于避免字符被 HTML 解析器当成标签或属性分隔符（如 < 转为 &lt;）；URL 编码（百分号编码）用于安全传输网址参数和路径中的保留字符（如空格转为 %20）。",
        },
        {
          q: "为什么有些内容解码一次后仍然带有 &lt;？",
          a: "这通常是数据源发生了二次转义（原始字符串本身是 &amp;lt;）。把首次解码的输出粘贴回输入框再解码一次即可还原。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["url", "unicode", "base64"],
    },
    en: {
      metaTitle: "HTML Entity Encoder & Decoder - Escape and Unescape HTML Locally",
      metaDescription:
        "Encode reserved characters like <, >, &, and quotes into HTML entities or decode named and numeric HTML entities back to plain text locally in your browser.",
      intro: [
        "HTML Entity Encoder & Decoder converts between plain text and HTML-escaped strings so angle brackets, ampersands, and quotes can be displayed safely without being parsed as markup.",
        "Switch to Decode to turn escaped strings from APIs, RSS feeds, or CMS exports—such as &lt;, &amp;, &quot;, and numeric character references—back into readable text locally in your browser.",
      ],
      useCases: [
        "Escape HTML or XML code snippets before embedding them inside documentation, emails, or template literals.",
        "Decode escaped strings returned by APIs, RSS/Atom feeds, or legacy database fields for quick inspection.",
        "Spot double-escaped entities such as &amp;lt; when debugging template rendering pipelines.",
      ],
      steps: [
        "Paste raw text or an HTML-escaped string into the input box.",
        "Click Encode to convert reserved characters into entities, or click Decode to restore the original text.",
        "Review the output and click Copy result to reuse it in your code or document.",
      ],
      processingNote: "All encoding and decoding runs locally in your browser without uploading text.",
      limits: [
        "Performs entity escaping and unescaping only; it does not validate HTML markup or act as a full HTML sanitizer.",
        "Double-escaped inputs (such as &amp;quot;) decode one layer per run and require a second pass to fully unescape.",
      ],
      faq: [
        {
          q: "How is HTML entity encoding different from URL encoding?",
          a: "HTML entity encoding protects characters inside HTML markup (for example < becomes &lt;), while URL percent-encoding prepares characters for query strings and URL paths (for example space becomes %20).",
        },
        {
          q: "Why does decoded text still contain &lt; after one click?",
          a: "The source string was escaped twice (for example &amp;lt;). Paste the first output back into the input field and decode once more.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["url", "unicode", "base64"],
    },
  },

  "image-flip": {
    zh: {
      metaTitle: "图片翻转在线工具 - 水平镜像与垂直上下翻转导出",
      metaDescription:
        "纯前端图片水平翻转与垂直翻转工具，支持上传本地图片后一键左右镜像或上下翻转，实时预览效果并导出原分辨率结果，图片不上传服务器。",
      intro: [
        "图片翻转工具基于浏览器 Canvas 在本地完成图像的水平镜像（左右翻转）和垂直翻转（上下颠倒），保持原图宽高像素不变，无需安装桌面修图软件。",
        "适合快速修正前置摄像头自拍镜像、调整商品素材或图标朝向，以及制作对称视觉构图；处理完成后可直接预览并下载结果图片。",
      ],
      useCases: [
        "修正手机前置镜头自拍、扫码截图或扫描件中左右镜像颠倒的画面与文字。",
        "快速镜像翻转网页配图、箭头图标、人物朝向，使其与页面排版方向保持一致。",
        "批量准备素材前先对单张图片做上下或左右镜像预览并导出。",
      ],
      steps: [
        "上传一张本地图片，查看原图尺寸与预览画面。",
        "在“翻转方向”下拉框中选择“水平翻转”或“垂直翻转”。",
        "点击执行处理，在下方核对翻转后的预览图并下载保存。",
      ],
      processingNote: "图片读取与 Canvas 像素翻转完全在当前浏览器内存中执行，不会上传到任何服务器。",
      limits: [
        "每次处理单张静态图片；若上传动态 GIF，Canvas 仅保留当前帧而不会保留动画。",
        "重新经 Canvas 导出后会丢失原图的 EXIF 拍摄元数据；超高分辨率图片受设备内存影响。",
      ],
      faq: [
        {
          q: "水平翻转和旋转 180 度有什么区别？",
          a: "水平翻转是沿垂直中轴做左右镜像（文字会变成反字）；旋转 180 度则是同时上下和左右颠倒，如需任意角度旋转可使用本站“图片旋转”工具。",
        },
        {
          q: "翻转后的图片清晰度和尺寸会变化吗？",
          a: "工具会严格按照原图宽和高创建画布进行像素级翻转，不会主动缩放图片分辨率。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["image-rotate", "image-crop", "image-resize"],
    },
    en: {
      metaTitle: "Online Image Flip Tool - Mirror Horizontally or Flip Vertically",
      metaDescription:
        "Flip any image horizontally (left-to-right mirror) or vertically (top-to-bottom) directly in your browser at original dimensions without uploading files.",
      intro: [
        "Image Flip mirrors photos, icons, and screenshots horizontally or flips them vertically using local HTML5 Canvas rendering while preserving the original pixel width and height.",
        "Use it to fix mirrored front-camera selfies, align directional graphics with your layout, or prepare symmetrical design assets, then preview and download immediately.",
      ],
      useCases: [
        "Un-mirror front-camera photos or screenshots where text appears reversed left to right.",
        "Flip illustrations, product angles, or directional arrows to match a page layout.",
        "Create vertical reflections or symmetrical variants for mockups and social banners.",
      ],
      steps: [
        "Upload a local image file from your device.",
        "Choose Horizontal or Vertical in the Flip direction selector.",
        "Run the flip action, inspect the preview, and download the flipped image.",
      ],
      processingNote: "Image decoding and Canvas transformations run entirely inside your browser; no files are uploaded.",
      limits: [
        "Processes one static image at a time; animated GIFs are flattened to a single frame.",
        "Exporting through Canvas strips original EXIF metadata, and very large images depend on browser memory.",
      ],
      faq: [
        {
          q: "How is flipping different from rotating 180 degrees?",
          a: "Horizontal or vertical flip creates a mirror reflection along one axis, whereas a 180-degree rotation turns the image upside down without mirroring. Use Image Rotate for angular rotation.",
        },
        {
          q: "Does flipping reduce image resolution?",
          a: "No. The output canvas matches the source image's exact pixel dimensions without downscaling.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["image-rotate", "image-crop", "image-resize"],
    },
  },

  "header-formatter": {
    zh: {
      metaTitle: "HTTP Header格式化与解析工具 - 请求头响应头表格排查",
      metaDescription:
        "在线 HTTP Header 格式化与解析工具，支持原始请求头、响应头及带请求行/状态行的完整报文头，规范化字段大小写、保留重复头（如 Set-Cookie）并自动解码百分号编码值。",
      intro: [
        "Header 格式化工具可将从浏览器 DevTools、curl -i、代理抓包工具或服务端日志复制的 HTTP 请求头与响应头整理为结构化表格与紧凑文本。",
        "解析时会自动识别首行（请求行或 HTTP 状态行）、规范常见 Header 名称大小写、完整保留多个同名字段（例如多条 Set-Cookie），并在字段值包含百分号编码时额外展示解码值，方便核对 Location 跳转地址与中文参数。",
      ],
      useCases: [
        "排查接口鉴权、CORS 跨域、缓存策略（Cache-Control / ETag）和 Cookie 下发问题时，把杂乱的原始报文头整理成清晰表格。",
        "检查 301/302 重定向响应中的 Location 跳转链接或带 URL 编码的自定义头，直接查看解码后的明文。",
        "对比抓包记录中的多条 Set-Cookie、X-Forwarded-For 等重复 Header 字段，统计字段种类与重复数量。",
      ],
      steps: [
        "粘贴原始请求头、响应头或包含请求行/状态行的完整 Header 块（也可点击“示例”加载样例）。",
        "点击“格式化”，查看统计指标、首行信息以及包含原始值与解码值的 Header 表格。",
        "核对完成后点击“复制结果”导出规范化后的紧凑 Header 文本。",
      ],
      processingNote: "HTTP 报文头仅在本地浏览器内存中解析，包含 Authorization、Cookie 或 Token 的敏感请求头也不会外传。",
      limits: [
        "仅解析 HTTP 头部文本，不会发起真实网络请求，也不解析后续的 HTTP 响应体（Body）。",
        "每个字段需符合“字段名: 字段值”格式；缺少冒号的异常行会被跳过或按首行规则处理。",
      ],
      faq: [
        {
          q: "如果报文中有多条 Set-Cookie，格式化时会互相覆盖吗？",
          a: "不会。工具按输入顺序完整保留全部重复字段，并在顶部统计卡片中单独标出重复项数量。",
        },
        {
          q: "为什么某些 Header 会多出一列“解码值”？",
          a: "当 Header 值（如 Location 重定向地址或文件名头）包含 %XX 百分号编码时，工具会自动尝试 URL 解码并展示在解码列，同时保留原始值不变。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["cookie-formatter", "url-query-formatter", "http-status"],
    },
    en: {
      metaTitle: "HTTP Header Formatter & Parser - Inspect Request & Response Headers",
      metaDescription:
        "Format and inspect raw HTTP request headers, response headers, and full header blocks with start lines locally. Preserves duplicate headers like Set-Cookie and decodes percent-encoded values.",
      intro: [
        "HTTP Header Formatter parses raw request and response headers copied from browser DevTools, curl -i, proxy logs, or server traces into a structured table and normalized compact output.",
        "It detects request or status start lines, normalizes standard header casing, preserves repeated headers such as multiple Set-Cookie entries, and automatically displays decoded values whenever percent-encoded sequences appear.",
      ],
      useCases: [
        "Audit authentication, CORS, caching (Cache-Control, ETag), and proxy forwarding headers during API debugging.",
        "Inspect redirect Location headers or custom headers carrying URL-encoded parameters with automatic decoding.",
        "Review duplicate Set-Cookie or Link headers in order without losing repeated entries.",
      ],
      steps: [
        "Paste raw HTTP request headers, response headers, or a full block with a start line (or click Example).",
        "Click Format to inspect summary counts, start-line type, and the ordered header table with decoded values.",
        "Click Copy result to copy the normalized compact header text.",
      ],
      processingNote: "Headers are parsed locally in your browser so tokens, cookies, and auth credentials never leave your device.",
      limits: [
        "Parses HTTP header text only; it does not send network requests or parse HTTP response bodies.",
        "Header lines should follow standard Name: Value syntax; malformed lines without a colon are not parsed as headers.",
      ],
      faq: [
        {
          q: "Are duplicate headers like multiple Set-Cookie lines preserved?",
          a: "Yes. Every repeated header is kept in original order, and the summary bar reports both unique field names and duplicate count.",
        },
        {
          q: "When does the Decoded column show a value?",
          a: "Whenever a header value contains valid percent-encoded text (such as an encoded URL in Location), the decoded string is shown alongside the untouched raw value.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["cookie-formatter", "url-query-formatter", "http-status"],
    },
  },

  "nine-grid": {
    zh: {
      metaTitle: "九宫格切图在线工具 - 一键将图片等分为 3×3 九张小图",
      metaDescription:
        "免费在线九宫格切图工具，上传本地图片即可在浏览器内自动等分裁切为 3×3 共 9 张小图，按顺序预览并逐张下载，适合微信朋友圈、小红书与 Instagram 拼图排版。",
      intro: [
        "九宫格切图工具可将任意单张本地图片按 3 行 × 3 列均匀切割为 9 张尺寸一致的独立图片，无需手动计算像素坐标或借助专业修图软件。",
        "切割完成后页面会按从左到右、从上到下的发布顺序展示全部 9 张切片预览，方便确认构图并逐张保存，用于微信朋友圈、微博、小红书或 Instagram 主页网格排版。",
      ],
      useCases: [
        "制作微信朋友圈、小红书或微博九宫格大图海报，按 1–9 顺序发图拼接成完整画面。",
        "将正方形品牌主视觉或作品集封面拆分为 3×3 网格素材，用于 Instagram 主页排版。",
        "把游戏贴图、拼图小游戏素材或教学演示图快速等分为 9 块子图。",
      ],
      steps: [
        "上传一张本地图片（建议优先使用 1:1 正方形图片以获得正方形九宫格切片）。",
        "点击执行切图，工具会按原图宽高的 1/3 自动生成 9 张等分小图。",
        "在下方九宫格预览区检查每张切片效果，并按顺序保存所需图片。",
      ],
      processingNote: "图片读取与 3×3 Canvas 裁切均在浏览器本地完成，不会将照片上传到服务器。",
      limits: [
        "切片宽高按原图尺寸整除 3 向下取整计算；若原图宽高不能被 3 整除，最右侧或最底部最多会舍去 1–2 像素边缘。",
        "非 1:1 比例的长方形原图切出的每张小图仍保持原图宽高比；如需标准正方形九宫格，建议先用“图片裁剪”裁成正方形。",
      ],
      faq: [
        {
          q: "长方形图片可以直接切九宫格吗？",
          a: "可以，但切出的 9 张小图会保持原图的长宽比。发朋友圈或 Instagram 时建议先将原图裁剪为 1:1 正方形，再进行九宫格切图，拼图边缘会更对齐。",
        },
        {
          q: "切图后会压缩原图清晰度吗？",
          a: "工具按原图实际像素直接 1/3 裁切输出 PNG 数据，不会主动缩小分辨率，原图越清晰，单张切片越清晰。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["image-crop", "image-resize", "image-compress"],
    },
    en: {
      metaTitle: "9-Grid Image Splitter Online - Split a Photo into 3×3 Tiles",
      metaDescription:
        "Split any image into a 3×3 grid of 9 equal tiles locally in your browser. Preview every tile in posting order and download for Instagram, social feeds, and design layouts.",
      intro: [
        "Nine Grid Cutter divides a single image into 9 equal 3×3 tiles directly in your browser using HTML5 Canvas, saving you from manual pixel math in desktop editors.",
        "All 9 tiles are rendered in left-to-right, top-to-bottom order so you can review framing and save each tile for Instagram grids, social media posts, or puzzle assets.",
      ],
      useCases: [
        "Split a square banner or photo into a 3×3 grid for Instagram profile layouts or multi-photo posts.",
        "Create visual puzzles, game tiles, or presentation reveal grids from a single artwork.",
        "Quickly slice high-resolution graphics into 9 uniform sub-images without uploading private photos.",
      ],
      steps: [
        "Upload a local image (a 1:1 square image works best for square social grid tiles).",
        "Click the split button to slice the image into 3 rows by 3 columns.",
        "Inspect all 9 generated tiles in order and download them to your device.",
      ],
      processingNote: "All image slicing happens locally inside your browser Canvas; no files leave your device.",
      limits: [
        "Tile width and height are floored to integer thirds of the source dimensions, trimming at most 1–2 trailing pixels if dimensions are not divisible by 3.",
        "Rectangular images produce rectangular tiles matching the source aspect ratio; crop to 1:1 first with Image Crop if you need square tiles.",
      ],
      faq: [
        {
          q: "Should my source photo be square before splitting?",
          a: "A 1:1 square image produces square tiles that align cleanly on Instagram and social grids. Rectangular photos also work, producing rectangular tiles.",
        },
        {
          q: "Does the splitter downscale my image?",
          a: "No. Each tile is cropped at native source pixel resolution without forced downscaling.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["image-crop", "image-resize", "image-compress"],
    },
  },

  md5: {
    zh: {
      metaTitle: "MD5在线加密与哈希摘要生成工具 - 32位小写MD5校验",
      metaDescription:
        "纯前端 MD5 哈希摘要生成工具，输入任意文本即可在浏览器本地即时计算 32 位十六进制 MD5 值，适合接口签名联调、缓存键生成与文本指纹比对。",
      intro: [
        "MD5 工具在浏览器本地对输入文本计算标准的 128 位（32 位十六进制小写）MD5 消息摘要，适合开发联调、缓存 Key 生成以及快速对比两段文本是否完全一致。",
        "全程基于本地脚本运行，输入内容不会发往后端接口，计算完成后可一键复制 32 位摘要字符串或清空重算。",
      ],
      useCases: [
        "对接传统第三方 API、支付回调或开放平台时，快速验证拼装参数字符串的 MD5 签名结果。",
        "为配置文本、长 URL 或静态片段生成固定长度的 32 位 MD5 摘要，用作缓存键或去重指纹。",
        "检查两段看似相同的多行文本在空白字符或换行符上是否存在细微差异。",
      ],
      steps: [
        "在“输入文本”框中输入或粘贴需要计算摘要的字符串。",
        "点击“生成 MD5”，立即在下方输出框获得 32 位小写十六进制 MD5 值。",
        "点击“复制结果”直接复用；如需同时查看 SHA-1、SHA-256、SHA-512，可前往“哈希生成”工具。",
      ],
      processingNote: "MD5 摘要计算完全在浏览器本地完成，不会记录或上传任何输入文本。",
      limits: [
        "MD5 是单向不可逆哈希算法，本工具仅生成摘要，不提供所谓的“MD5 解密”或彩虹表反查。",
        "MD5 已存在已知碰撞风险，不应用于用户密码存储或高安全等级的数字签名（密码请使用 bcrypt / Argon2，校验推荐使用 SHA-256）。",
      ],
      faq: [
        {
          q: "为什么 MD5 无法直接解密？",
          a: "MD5 是单向摘要算法，会把任意长度输入不可逆地压缩为 128 位指纹，原始信息在计算过程中已丢失，因此不存在数学意义上的逆向解密函数。",
        },
        {
          q: "为什么同样的中文在不同工具算出的 MD5 不一样？",
          a: "本工具按 UTF-8 编码计算文本 MD5。如果目标系统使用 GBK 编码，或字符串末尾多了一个换行符/空格，最终 MD5 值都会完全不同。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["hash", "bcrypt-tool", "crc-calculator"],
    },
    en: {
      metaTitle: "Online MD5 Hash Generator - 32-Character Hex Checksum",
      metaDescription:
        "Compute a 32-character lowercase hexadecimal MD5 digest for any UTF-8 text locally in your browser. Ideal for legacy API signature checks, cache keys, and quick text fingerprinting.",
      intro: [
        "MD5 Tool calculates the standard 128-bit (32-character lowercase hexadecimal) MD5 message digest of your input text directly in the browser using UTF-8 encoding.",
        "It is designed for fast developer checks—such as verifying legacy API request signatures, generating fixed-length cache keys, or detecting subtle text differences—without sending strings to a server.",
      ],
      useCases: [
        "Verify MD5 request signatures when integrating with legacy webhooks, third-party APIs, or payment callbacks.",
        "Generate deterministic 32-character cache keys or deduplication fingerprints from long strings.",
        "Confirm whether two text snippets are byte-for-byte identical, including trailing spaces or line breaks.",
      ],
      steps: [
        "Type or paste the text you want to hash into the Input text box.",
        "Click Generate MD5 to compute the 32-character hex digest.",
        "Click Copy result to copy the hash, or open Hash Generator if you also need SHA-1, SHA-256, and SHA-512.",
      ],
      processingNote: "MD5 hashing runs locally in your browser; no input strings are transmitted or stored.",
      limits: [
        "MD5 is a one-way cryptographic hash and cannot be mathematically decrypted; this tool does not perform rainbow-table lookups.",
        "Because MD5 is vulnerable to collisions, do not use it for password storage or security-critical signatures (prefer bcrypt or SHA-256).",
      ],
      faq: [
        {
          q: "Can an MD5 hash be reversed back to the original string?",
          a: "No. MD5 is a one-way compression function that discards information, so there is no general decryption algorithm.",
        },
        {
          q: "Why does my MD5 differ from another tool for the same text?",
          a: "Check character encoding and trailing whitespace: this tool hashes UTF-8 text verbatim, and even a single extra newline or space changes the digest completely.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["hash", "bcrypt-tool", "crc-calculator"],
    },
  },

  "text-shuffle": {
    zh: {
      metaTitle: "文本打乱工具在线 - 随机重排多行列表与文本顺序",
      metaDescription:
        "免费在线文本随机打乱工具，粘贴多行名单、题库选项、关键词或测试样本即可一键随机重排顺序，支持反复打乱与一键复制，全程浏览器本地运行。",
      intro: [
        "文本打乱工具可将输入文本随机重新排序，方便在抽奖名单洗牌、题库选项乱序、A/B 测试样本抽样以及数据列表去序化等场景中快速获得随机顺序。",
        "无需编写脚本或打开表格软件，粘贴内容后每次点击“随机打乱”都会在本地重新洗牌，满意后一键复制即可使用。",
      ],
      useCases: [
        "对活动参与者名单、值班表或分组列表进行随机洗牌，消除按姓名或提交时间排列的顺序偏差。",
        "打乱考试题目、单词记忆清单、问卷选项或抽认卡顺序，快速生成新的练习序列。",
        "将测试数据集、URL 列表或关键词清单随机重排后再执行抽样测试。",
      ],
      steps: [
        "在输入框中粘贴需要打乱顺序的多行文本或列表。",
        "点击“随机打乱”生成新的随机排列结果，可多次点击重新洗牌。",
        "点击“复制结果”保存当前顺序，或搭配“文本去重”“文本排序”继续整理。",
      ],
      processingNote: "随机洗牌算法完全在浏览器本地执行，名单与文本数据不会上传到服务器。",
      limits: [
        "使用浏览器标准伪随机数生成器（Math.random），适合日常排班、学习与测试洗牌，不适用于高安全合规要求的官方彩票开奖。",
        "每次点击都会重新随机生成顺序，不保留固定随机种子（seed）。",
      ],
      faq: [
        {
          q: "打乱顺序会删掉重复项或修改原有内容吗？",
          a: "不会。工具只改变顺序，不主动删除重复条目；如需先去重再打乱，可先使用“文本去重”工具。",
        },
        {
          q: "多次点击“随机打乱”可以得到不同结果吗？",
          a: "可以。每次点击都会对当前输入重新执行一次洗牌，直到获得满意的顺序后再复制。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["text-sort", "text-dedup", "text-reverse"],
    },
    en: {
      metaTitle: "Online Text Shuffler - Randomly Reorder Lines & Lists",
      metaDescription:
        "Randomize the order of lists, names, study flashcards, quiz items, or test data locally in your browser with one click. Fast, private, and ready to copy.",
      intro: [
        "Text Shuffle randomizes the ordering of your input directly in the browser so you can shuffle participant lists, study cards, quiz options, or test datasets without writing a script.",
        "Each click produces a fresh random order locally on your device, and you can copy the shuffled output immediately or re-shuffle as many times as needed.",
      ],
      useCases: [
        "Randomize giveaway entries, team rosters, or presentation orders to remove alphabetical or submission-time bias.",
        "Shuffle vocabulary lists, quiz items, or flashcard prompts for fresh practice sessions.",
        "Reorder test fixtures, keywords, or sample inputs before running manual QA checks.",
      ],
      steps: [
        "Paste your list or text into the input box.",
        "Click Shuffle to generate a randomized arrangement; click again any time for a new order.",
        "Click Copy result to use the shuffled output, or combine with Text Dedup and Text Sort.",
      ],
      processingNote: "Shuffling runs locally in your browser; private lists and names are never uploaded.",
      limits: [
        "Uses standard browser pseudo-randomness suitable for everyday sorting, testing, and study—not audited cryptographic lotteries.",
        "Does not accept a fixed random seed, so each run produces an independent order.",
      ],
      faq: [
        {
          q: "Does shuffling remove duplicate entries?",
          a: "No. Every item from your input is preserved; use Text Dedup first if you want unique lines only.",
        },
        {
          q: "Can I shuffle the same input multiple times?",
          a: "Yes. Clicking Shuffle again re-randomizes the input immediately.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["text-sort", "text-dedup", "text-reverse"],
    },
  },

  markdown: {
    zh: {
      metaTitle: "Markdown在线编辑器与实时预览 - 分栏写作、语法工具栏",
      metaDescription:
        "免费在线 Markdown 编辑器与实时预览工具，支持编辑、分栏与纯预览三种模式切换，内置常用 Markdown 语法快捷工具栏与代码高亮，写作内容仅在浏览器本地渲染。",
      intro: [
        "Markdown 在线编辑器提供基于 CodeMirror 的流畅源码编辑体验与同步 HTML 渲染预览，支持在“仅编辑”“分栏模式”和“仅预览”之间自由切换，适合撰写 README、接口文档和技术笔记。",
        "顶部内置常用语法工具栏，可快速插入标题、粗体、斜体、列表、引用、链接与代码块，并支持一键恢复示例、清空或复制完整 Markdown 原文；如需交付文件，可直接衔接“Markdown 转 PDF”或“Markdown 转 Word”。",
      ],
      useCases: [
        "编写 GitHub README、更新日志（CHANGELOG）、架构笔记或博客草稿时实时核对排版效果。",
        "检查粘贴来的 Markdown 表格、嵌套列表、引用块和代码块渲染是否正确。",
        "在没有本地编辑器的设备上临时起草 Markdown 文档并一键复制源码。",
      ],
      steps: [
        "在左侧编辑器直接编写或粘贴 Markdown 内容，也可点击语法工具栏快速插入常用格式。",
        "在顶部切换“编辑 / 分栏 / 预览”模式，实时核对右侧渲染排版。",
        "完成后点击“复制 Markdown”保存源码，或前往导出工具转为 PDF / Word。",
      ],
      processingNote: "Markdown 解析与预览渲染全部在浏览器本地执行，文稿不会上传到服务器。",
      limits: [
        "当前页面专注于即时编辑与预览，不提供云端账号同步；刷新或关闭页面前请及时复制保存内容。",
        "预览区面向通用 Markdown 语法，不支持特定平台的私有扩展宏或外部脚本执行。",
      ],
      faq: [
        {
          q: "写完后想导出 PDF 或 Word 文档怎么操作？",
          a: "点击“复制 Markdown”后，可直接打开本站的“Markdown 转 PDF”或“Markdown 转 Word”工具粘贴并一键导出。",
        },
        {
          q: "编辑器支持只看预览或只看源码吗？",
          a: "支持。顶部提供“编辑”“分栏”“预览”三个标签页，随时可以全屏专注写作或全屏检查排版。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["markdown-to-pdf", "markdown-to-word", "html-to-markdown"],
    },
    en: {
      metaTitle: "Online Markdown Editor & Live Preview - Split View & Toolbar",
      metaDescription:
        "Write and preview Markdown live in your browser with edit, split, and preview modes, a formatting toolbar, syntax-aware editing, and one-click copy.",
      intro: [
        "Markdown Editor pairs a CodeMirror-powered source editor with instant HTML preview and flexible Edit, Split, and Preview modes for drafting README files, API docs, and technical notes.",
        "Use the built-in formatting toolbar to insert headings, emphasis, lists, blockquotes, links, and code blocks quickly, then copy your raw Markdown or continue to Markdown to PDF and Markdown to Word.",
      ],
      useCases: [
        "Draft GitHub READMEs, release notes, and technical blog posts while checking rendered layout side by side.",
        "Verify Markdown tables, nested lists, blockquotes, and fenced code blocks before publishing.",
        "Compose clean Markdown on any machine without installing a local desktop app.",
      ],
      steps: [
        "Type or paste Markdown in the editor, or use the toolbar buttons to insert syntax.",
        "Switch between Edit, Split, and Preview modes at the top to inspect the rendered document.",
        "Click Copy Markdown when finished, or use our PDF/Word export tools for deliverable files.",
      ],
      processingNote: "Markdown parsing and preview rendering run locally in your browser; drafts are never uploaded.",
      limits: [
        "Designed for fast local editing without cloud storage—copy your Markdown before closing or refreshing the tab.",
        "Renders standard Markdown syntax and does not execute embedded custom scripts or platform-specific macros.",
      ],
      faq: [
        {
          q: "How do I export my Markdown as a PDF or Word document?",
          a: "Click Copy Markdown and paste it into our Markdown to PDF or Markdown to Word tool for one-click export.",
        },
        {
          q: "Can I hide the preview while writing long documents?",
          a: "Yes. Use the mode switcher at the top to toggle between Edit-only, Split, and Preview-only layouts.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["markdown-to-pdf", "markdown-to-word", "html-to-markdown"],
    },
  },

  "markdown-to-pdf": {
    zh: {
      metaTitle: "Markdown转PDF在线工具 - 实时编辑排版并本地生成PDF",
      metaDescription:
        "免费在线 Markdown 转 PDF 工具，支持分栏实时编辑预览、快捷语法工具栏，并在浏览器本地直接将 Markdown 文档排版导出为可打印、可分享的 PDF 文件。",
      intro: [
        "Markdown 转 PDF 工具集成源码编辑、语法工具栏与实时排版预览，让你在导出前就能逐行核对标题层级、列表、表格与代码块样式。",
        "确认排版无误后点击“生成 PDF”，即可在浏览器本地将当前渲染文档输出为 PDF，适合交付接口说明、项目方案、个人简历和技术报告，无需上传敏感文稿。",
      ],
      useCases: [
        "将技术方案、API 接口文档或项目周报从 Markdown 快速整理并导出为版式统一的 PDF 交付给客户或团队。",
        "把 Markdown 格式的个人简历、学习笔记或会议纪要导出为适合打印和归档的 PDF 文件。",
        "导出前直接在分栏预览中调整标题与表格结构，避免反复在命令行工具和阅读器间切换。",
      ],
      steps: [
        "在编辑器中粘贴或撰写 Markdown 内容，可随时切换“编辑 / 分栏 / 预览”检查排版。",
        "使用顶部工具栏微调标题、代码块、引用或列表格式。",
        "点击“生成 PDF”在本地触发 PDF 导出与保存。",
      ],
      processingNote: "Markdown 解析与 PDF 生成均在当前浏览器本地执行，文档内容不会上传至任何服务器。",
      limits: [
        "依赖浏览器本地打印/PDF 导出能力，最终分页位置、页眉页脚与字体渲染会受当前浏览器与系统字体设置影响。",
        "若 Markdown 中引用了防盗链或跨域受限的外部图片链接，导出 PDF 时可能无法加载该图片。",
      ],
      faq: [
        {
          q: "导出 PDF 时如何去掉浏览器自动添加的页眉和页脚网址？",
          a: "在浏览器弹出的打印/另存为 PDF 对话框中，展开“更多设置”并取消勾选“页眉和页脚”，即可获得干净的文档版面。",
        },
        {
          q: "支持保留 Markdown 中的表格、引用和代码块样式吗？",
          a: "支持。预览区渲染的标题、表格、引用块、列表和代码块都会随文档样式一并输出到 PDF 中。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["markdown-to-word", "markdown", "word-to-pdf"],
    },
    en: {
      metaTitle: "Markdown to PDF Converter Online - Live Preview & Local Export",
      metaDescription:
        "Edit Markdown with a live split preview and export clean PDF documents directly in your browser. Ideal for specs, resumes, READMEs, and reports without uploading files.",
      intro: [
        "Markdown to PDF combines a live Markdown editor, formatting toolbar, and side-by-side preview so you can verify headings, tables, lists, and code blocks before exporting.",
        "When the layout looks right, click Export PDF to generate a print-ready PDF locally in your browser—keeping internal docs, proposals, and resumes private on your machine.",
      ],
      useCases: [
        "Turn engineering specs, API documentation, and project summaries written in Markdown into shareable PDFs.",
        "Export Markdown resumes, study notes, or meeting minutes for printing and archiving.",
        "Adjust headings, tables, and spacing in live preview before saving without running CLI toolchains.",
      ],
      steps: [
        "Paste or write your Markdown in the editor and review the live preview panel.",
        "Use the toolbar or Edit / Split / Preview switcher to refine formatting.",
        "Click Export PDF to save the rendered document as a PDF locally.",
      ],
      processingNote: "Rendering and PDF export happen locally in your browser; your Markdown content is never uploaded.",
      limits: [
        "Page breaks, fonts, and optional headers/footers depend on your browser's local print-to-PDF engine.",
        "External images blocked by CORS or hotlink protection may not appear in the exported PDF.",
      ],
      faq: [
        {
          q: "How do I remove the URL header and date footer from the exported PDF?",
          a: "In your browser's Save as PDF dialog, open More settings and uncheck Headers and footers before saving.",
        },
        {
          q: "Are tables and fenced code blocks preserved in the PDF?",
          a: "Yes. Rendered headings, lists, blockquotes, tables, and code blocks are included in the exported PDF.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["markdown-to-word", "markdown", "word-to-pdf"],
    },
  },

  "markdown-to-word": {
    zh: {
      metaTitle: "Markdown转Word在线工具 - 本地预览并一键导出Word文档",
      metaDescription:
        "免费在线 Markdown 转 Word 工具，支持实时分栏预览和语法工具栏编辑，在浏览器本地直接将 Markdown 转换为可由 Word、WPS 打开编辑的文档文件。",
      intro: [
        "Markdown 转 Word 工具让你无需安装 Pandoc 或在线上传隐私文档，只需在浏览器中粘贴或编写 Markdown，实时核对标题、列表、表格和代码块预览，即可一键导出 Word 文档。",
        "适合开发者将 Markdown 格式的接口文档、需求说明、周报和知识库文章快速转换为 Word/WPS 可继续批注和排版的文件，方便与非技术同事协作。",
      ],
      useCases: [
        "把技术团队编写的 Markdown 需求文档、接口规范或部署手册转换为 Word 文件，交付业务方审阅批注。",
        "将 AI 生成的 Markdown 报告或方案整理预览后一键导出，方便在 Word 或 WPS 中继续调整页眉页脚与模板。",
        "快速把博客草稿、读书笔记或会议纪要转为可离线分享的 Word 办公文档。",
      ],
      steps: [
        "在编辑器中输入或粘贴 Markdown 源码，也可点击“恢复示例”查看排版效果。",
        "在右侧预览区检查标题层级、表格、引用与列表是否准确。",
        "点击“导出 Word”直接在浏览器本地下载生成好的 Word 文件。",
      ],
      processingNote: "文档渲染与 Word 导出完全在浏览器本地完成，不会向任何服务器上传文稿。",
      limits: [
        "导出内容基于渲染后的结构化 HTML 生成 Word 兼容文档，在 Word 或 WPS 打开后如需使用 `.docx` 专属协作功能，可另存为 `.docx`。",
        "复杂的第三方 Markdown 插件语法（如自定义公式宏或交互脚本）不会被自动转换。",
      ],
      faq: [
        {
          q: "导出的 Word 文件可以用 Microsoft Word 和 WPS 打开吗？",
          a: "可以。导出文件兼容 Microsoft Word、WPS Office 以及 LibreOffice Writer，打开后可直接编辑标题、段落与表格。",
        },
        {
          q: "如何把 AI 输出的 Markdown 表格完整转成 Word 表格？",
          a: "直接复制包含标准 Markdown 表格语法的原文粘贴到编辑器，确认右侧预览区已正常渲染为表格后点击“导出 Word”即可保留表格结构。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["markdown-to-pdf", "markdown", "word-to-pdf"],
    },
    en: {
      metaTitle: "Markdown to Word Converter Online - Export Editable Word Docs",
      metaDescription:
        "Convert Markdown to Word documents locally in your browser with live split preview and formatting toolbar. Preserve headings, lists, and tables without uploading files.",
      intro: [
        "Markdown to Word lets you write or paste Markdown, inspect the live formatted preview, and download a Word-compatible document locally in your browser—no Pandoc setup or server uploads required.",
        "It bridges developer Markdown workflows with office teams by keeping headings, lists, blockquotes, code blocks, and tables intact so colleagues can review and comment in Microsoft Word or LibreOffice.",
      ],
      useCases: [
        "Convert Markdown technical specs, SOPs, or API guides into editable Word documents for non-technical stakeholders.",
        "Turn AI-generated Markdown outlines and tables into Word files ready for corporate templates.",
        "Export meeting notes, proposals, or drafts for offline sharing and tracked changes.",
      ],
      steps: [
        "Paste or write Markdown in the editor (or click Restore example to test the layout).",
        "Check headings, tables, and lists in the live preview panel.",
        "Click Export Word to download the generated document directly from your browser.",
      ],
      processingNote: "All conversion runs locally in your browser; your documents are never sent to a server.",
      limits: [
        "Exports a Word-compatible HTML document; open it in Word and re-save as .docx if you need modern .docx-only features.",
        "Standard Markdown elements are supported, while proprietary plugin macros or custom scripts are not evaluated.",
      ],
      faq: [
        {
          q: "Will the exported file open in Microsoft Word, WPS, and LibreOffice?",
          a: "Yes. The exported document opens cleanly in Microsoft Word, WPS Office, and LibreOffice Writer for further editing.",
        },
        {
          q: "Are Markdown tables preserved when exporting to Word?",
          a: "Yes. Standard pipe tables rendered in the preview panel are exported as editable tables inside the Word document.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["markdown-to-pdf", "markdown", "word-to-pdf"],
    },
  },

  "invisible-chars": {
    zh: {
      metaTitle: "不可见字符检测与清除工具 - 零宽空格、BOM、NBSP高亮排查",
      metaDescription:
        "在线不可见字符检测与可视化高亮工具，快速定位文本中隐藏的零宽空格（ZWSP）、BOM 标记、不换行空格（NBSP）、制表符与特殊空白符，解决代码报错和字符串匹配失败。",
      intro: [
        "不可见字符检测工具可以扫描并高亮显示文本中肉眼看不见的特殊 Unicode 空白符与控制字符，包括零宽空格、零宽连接符、BOM 字节序标记、不换行空格（NBSP）、制表符及换行符，并分类统计出现次数。",
        "当代码莫名报语法错误、JSON 解析失败、两个看起来完全一样的字符串却无法匹配，或从网页/聊天软件复制的文本藏有零宽水印时，用它一眼就能定位具体字符位置与 Unicode 码点。",
      ],
      useCases: [
        "排查从网页、PDF、Word 或聊天工具复制的代码、SQL、JSON 中夹带的零宽空格（U+200B）或 BOM（U+FEFF）导致的解析异常。",
        "定位字符串比对失败、正则不匹配或表单校验异常中隐藏的不换行空格（U+00A0）与方向控制符。",
        "检查发布文案、接口配置或环境变量中是否混入异常制表符、多余尾随空白或零宽字符水印。",
      ],
      steps: [
        "将疑似包含异常空白或隐藏字符的文本粘贴到输入区。",
        "查看统计图例与可视化高亮预览，悬停任意高亮标记即可查看字符名称与 Unicode 码点。",
        "根据检测结果定位清理异常字符，或复制整理后的文本继续使用。",
      ],
      processingNote: "文本扫描与 Unicode 字符分析全部在浏览器本地完成，不会上传任何敏感日志或配置。",
      limits: [
        "聚焦检测常见不可见空白符、零宽字符、BOM 与换行符，不会自动替你判断业务上是否应保留常规空格或制表符。",
        "对于特别长的日志文本（数万行以上），高亮渲染节点较多，建议截取异常片段排查。",
      ],
      faq: [
        {
          q: "为什么从网页复制的 JSON 看起来完全正确却解析报错？",
          a: "最常见的原因是混入了零宽空格（U+200B）、BOM 标记（U+FEFF）或不换行空格（U+00A0）。在普通编辑器里它们看不出来，但 JSON 解析器会直接报错。",
        },
        {
          q: "如何查看某个高亮标记对应的具体 Unicode 编码？",
          a: "开启高亮预览后，将鼠标悬停在任意彩色标记符号上，提示信息会显示该字符的中文/英文名称和 U+XXXX 码点。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["text-diff", "unicode", "text-lines"],
    },
    en: {
      metaTitle: "Invisible Character Detector - Highlight Zero-Width, BOM & NBSP",
      metaDescription:
        "Inspect and highlight hidden Unicode characters such as zero-width spaces (ZWSP), BOM, non-breaking spaces (NBSP), tabs, and control characters locally in your browser.",
      intro: [
        "Invisible Characters scans pasted text and visually highlights hidden Unicode characters—including zero-width spaces, zero-width joiners, UTF-8 BOM markers, non-breaking spaces (NBSP), tabs, and line endings—along with per-category counts.",
        "Use it whenever valid-looking code, JSON, SQL, or config files fail to parse, when two visually identical strings do not match, or when pasted text may contain hidden zero-width watermarks.",
      ],
      useCases: [
        "Debug syntax errors in JSON, SQL, YAML, or source code caused by stray zero-width spaces (U+200B) or BOM markers (U+FEFF).",
        "Identify non-breaking spaces (U+00A0) or directional control characters breaking regexes and string equality checks.",
        "Inspect copied articles, logs, or prompts for hidden whitespace and zero-width tracking characters.",
      ],
      steps: [
        "Paste the suspicious text, code snippet, or config block into the input area.",
        "Review the character category counts and highlighted tokens; hover over any marker to see its name and Unicode code point.",
        "Remove or replace the unwanted characters and copy the clean text.",
      ],
      processingNote: "Character inspection runs entirely inside your browser; pasted code and secrets are never uploaded.",
      limits: [
        "Highlights common whitespace, zero-width, BOM, and line-break characters without guessing which spaces are intentional in your domain.",
        "For very large files with tens of thousands of lines, inspect smaller excerpts for smoother DOM highlighting.",
      ],
      faq: [
        {
          q: "Why does visually valid JSON or code fail to parse after copying from chat or docs?",
          a: "Chat apps and rich-text editors often insert non-breaking spaces (U+00A0), zero-width spaces (U+200B), or a leading BOM (U+FEFF), which parsers reject even though they look invisible.",
        },
        {
          q: "How can I check the exact Unicode code point of a highlighted symbol?",
          a: "Hover over any highlighted token in the preview to see its label and U+XXXX code point.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["text-diff", "unicode", "text-lines"],
    },
  },

  "hex-calc": {
    zh: {
      metaTitle: "十六进制计算器在线 - Hex加减乘除取模实时演算",
      metaDescription:
        "免费在线十六进制计算器，支持十六进制（Hex）整数的加、减、乘、除与取模（+、-、*、/、%）运算并直接输出十六进制结果，适合内存地址偏移、寄存器与协议字节调试。",
      intro: [
        "十六进制计算器专为底层开发、嵌入式调试与网络协议分析设计，输入左右两个十六进制操作数并选择运算符（+、-、*、/、%），即可即时得到同进制结果，免去反复先转十进制再转回十六进制的繁琐步骤。",
        "适合计算内存地址偏移量、校验缓冲区长度、核对报文帧字节数以及颜色通道差值，所有计算均在浏览器本地完成并支持一键复制结果。",
      ],
      useCases: [
        "在汇编、C/C++、嵌入式固件或反编译分析中快速计算内存基址与偏移量之和（如 0x1A00 + 0x2F0）。",
        "解析二进制协议、文件头结构或寄存器地址映射时核算字节跨度与对齐取模。",
        "计算机组成原理与编译课程作业中校验十六进制四则运算中间步骤。",
      ],
      steps: [
        "在“左操作数”和“右操作数”中输入十六进制数值（如 FF、1A00，不区分大小写）。",
        "在“运算符”下拉框中选择 +、-、*、/ 或 %。",
        "点击“计算”查看十六进制输出结果，并可一键复制或继续结合“进制转换”核对十进制/二进制。",
      ],
      processingNote: "所有进制解析与运算均在浏览器本地即时完成，不依赖后端接口。",
      limits: [
        "面向整数十六进制算术运算（+、-、*、/、%），不支持十六进制浮点数或复数表达式。",
        "超大整数可能受 JavaScript 数值精度限制；如需按位与/或/异或与移位，请使用“二进制位运算”工具。",
      ],
      faq: [
        {
          q: "输入十六进制数时字母大小写有影响吗？",
          a: "没有影响，A–F 与 a–f 均可正常识别，输出会统一保持清晰的十六进制格式。",
        },
        {
          q: "除法结果有小数时如何处理？",
          a: "工具按整数进制运算处理；如需同时知道余数，可将运算符切换为 %（取模）查看余数的十六进制值。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["binary-calc", "base-convert", "bitwise"],
    },
    en: {
      metaTitle: "Hex Calculator Online - Hexadecimal Add, Subtract, Multiply & Divide",
      metaDescription:
        "Perform hexadecimal arithmetic (+, -, *, /, %) directly in your browser and view results in base 16. Built for memory address offsets, register debugging, and protocol byte math.",
      intro: [
        "Hex Calculator lets you add, subtract, multiply, divide, and compute modulo directly on base-16 operands without manually converting to decimal and back.",
        "It is built for systems programmers, embedded engineers, and reverse-engineering workflows that frequently compute memory offsets, buffer sizes, and register ranges locally in the browser.",
      ],
      useCases: [
        "Calculate memory base addresses plus offsets (such as 1A00 + 2F0) during firmware or binary debugging.",
        "Compute byte lengths, block counts, and alignment remainders when inspecting binary protocols or file headers.",
        "Double-check hexadecimal arithmetic exercises for computer architecture coursework.",
      ],
      steps: [
        "Enter the left and right hexadecimal values (digits 0–9 and A–F, case-insensitive).",
        "Select an operator (+, -, *, /, or %) from the dropdown.",
        "Click Calculate to inspect and copy the hexadecimal result.",
      ],
      processingNote: "All base-16 arithmetic runs locally in your browser with zero network calls.",
      limits: [
        "Supports integer hexadecimal arithmetic (+, -, *, /, %); hexadecimal floating-point literals are not supported.",
        "Very large values are subject to JavaScript numeric limits; use Bitwise Operations for AND, OR, XOR, and shifts.",
      ],
      faq: [
        {
          q: "Are uppercase and lowercase hex letters both accepted?",
          a: "Yes. Both A–F and a–f are accepted interchangeably.",
        },
        {
          q: "How do I find the remainder of a hexadecimal division?",
          a: "Choose the % (modulo) operator with the same left and right operands to get the remainder in hexadecimal.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["binary-calc", "base-convert", "bitwise"],
    },
  },

  "scientific-notation": {
    zh: {
      metaTitle: "科学记数法转换工具在线 - 普通数字与e指数形式双向互转",
      metaDescription:
        "免费在线科学记数法转换工具，自动识别输入格式：普通十进制数一键转为科学记数法（e 指数形式），带 e/E 的科学记数法一键展开为标准十进制数字。",
      intro: [
        "科学记数法转换工具支持自动判断输入方向：输入普通十进制极大数或极小数时，会自动转换为标准科学记数法（如 1.25e+6）；输入带有 e 或 E 的科学记数法数值时，则自动展开为常规十进制数字。",
        "适合科研数据处理、财务/报表导出排查（避免表格软件自动转成 E+ 科学记数法后难以阅读）以及工程计算中快速核对数量级。",
      ],
      useCases: [
        "将接口 JSON、CSV 表格或日志中出现的 1.23e-7、6.02e+23 等指数形式数值展开成直观的十进制小数或整数。",
        "把超长整数或微小测量值整理为规范的科学记数法，便于写入实验报告或工程文档。",
        "核对科学计算和物理化学换算中的小数点移动位数与正负指数符号。",
      ],
      steps: [
        "在输入框中填写普通数字（如 0.00045 或 1250000）或带 e 的科学记数法（如 4.5e-4）。",
        "点击“计算”，工具会根据输入是否包含 e/E 自动选择转换方向。",
        "查看并复制输出结果，或清空输入继续换算下一个数值。",
      ],
      processingNote: "数值解析与格式转换在浏览器本地执行，不会上传任何数据。",
      limits: [
        "受 JavaScript IEEE 754 双精度浮点数（约 15–17 位有效数字）限制，超过双精度有效位数的极大整数在转换时可能出现末位舍入。",
        "仅支持单个数值转换，不支持带千分位逗号（如 1,000,000）或带单位的字符串直接输入。",
      ],
      faq: [
        {
          q: "输入 1e-6 和 1E-6 都可以识别吗？",
          a: "可以。工具不区分大小写，小写 e 和大写 E 均会被识别为科学记数法并展开为十进制。",
        },
        {
          q: "为什么输入超过 16 位的超长数字末尾几位会变？",
          a: "浏览器默认采用 IEEE 754 双精度浮点表示数值，最多精确保存约 15–17 位十进制有效数字，超出部分会被四舍五入。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["base-convert", "unit-converter", "physical-unit-converter"],
    },
    en: {
      metaTitle: "Scientific Notation Converter Online - Decimal & E-Notation",
      metaDescription:
        "Convert plain decimal numbers into scientific E-notation or expand values like 4.5e-4 back into standard decimal form automatically in your browser.",
      intro: [
        "Scientific Notation Converter detects the direction automatically: enter a standard decimal number to format it in E-notation, or paste an E-notation value (with e or E) to expand it into plain decimal form.",
        "It is handy when inspecting scientific datasets, spreadsheet exports, JSON payloads, or physics calculations where verifying the exact order of magnitude matters.",
      ],
      useCases: [
        "Expand E-notation numbers such as 1.23e-7 or 3.5E+8 from logs, CSV exports, or API responses into readable decimals.",
        "Format very large or very small measurements into compact scientific notation for lab notes and engineering docs.",
        "Double-check decimal shifts and exponent signs during unit conversions and coursework.",
      ],
      steps: [
        "Enter either a plain number (for example 0.00045) or an E-notation string (for example 4.5e-4).",
        "Click Calculate—values containing e/E expand to decimal, while plain numbers convert to scientific notation.",
        "Review and copy the converted value.",
      ],
      processingNote: "All conversions run locally in your browser without sending data to any server.",
      limits: [
        "Uses JavaScript IEEE 754 double-precision numbers (~15–17 significant digits), so numbers with more significant digits may round.",
        "Accepts one plain number at a time without thousands commas or unit suffixes.",
      ],
      faq: [
        {
          q: "Do both lowercase e and uppercase E work?",
          a: "Yes. Both e and E (such as 2.5e+5 and 2.5E+5) are recognized and expanded automatically.",
        },
        {
          q: "Why do very long numbers lose precision past 15–17 digits?",
          a: "Standard JavaScript floating-point math uses IEEE 754 64-bit doubles, which accurately represent up to 15–17 significant decimal digits.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["base-convert", "unit-converter", "physical-unit-converter"],
    },
  },

  "gray-code": {
    zh: {
      metaTitle: "格雷码转换工具在线 - 二进制与格雷码(Gray Code)转换",
      metaDescription:
        "在线二进制与格雷码（Gray Code）转换工具，输入二进制串快速生成对应格雷码，适合数字逻辑电路、FPGA 跨时钟域指针、旋转编码器及通信编码调试。",
      intro: [
        "格雷码（Gray Code，循环二进制单位距离码）的相邻两个数值之间仅有一位二进制发生变化，广泛用于消除硬件采样瞬态毛刺、旋转编码器读数以及异步 FIFO 跨时钟域读写指针传递。",
        "本工具在浏览器本地完成二进制串到格雷码的逐位异或转换（保留前导零与位宽），输入后点击“计算”即可获得结果并一键复制。",
      ],
      useCases: [
        "在 FPGA / Verilog / 数字电路设计中核对异步 FIFO 指针或状态机的格雷码编码表。",
        "调试光电旋转编码器、位置传感器输出时验证二进制位置值对应的格雷码。",
        "数字逻辑、通信原理课程中验证多比特二进制与格雷码之间的手工转换作业。",
      ],
      steps: [
        "在输入框中填写需要转换的二进制位串（例如 10110，保留所需位宽）。",
        "点击“计算”，立即获得对应位宽的格雷码输出。",
        "点击“复制结果”复用，或搭配“进制转换”“二进制位运算”做进一步核对。",
      ],
      processingNote: "编码运算完全在浏览器本地完成，不发起任何网络请求。",
      limits: [
        "输入框遇到仅由 0 和 1 组成的纯二进制串时，默认按“二进制 → 格雷码”方向计算（按相邻位异或保留原位宽）。",
        "仅处理标准无符号二进制位串，不包含前导 0b 前缀或负数补码符号位解释。",
      ],
      faq: [
        {
          q: "为什么异步 FIFO 和旋转编码器要使用格雷码而不是普通二进制？",
          a: "普通二进制在进位时可能多位同时翻转（如 0111 → 1000 四位全变），采样时机稍有偏差就会读出错误中间值；格雷码每次递增只变 1 位，极大降低亚稳态和误读风险。",
        },
        {
          q: "二进制转格雷码的计算公式是什么？",
          a: "最高位（MSB）保持不变，其余每一位等于该位二进制与左邻高一位二进制做异或（XOR），等价于 G = B ^ (B >> 1)。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["base-convert", "binary-calc", "complement-calc"],
    },
    en: {
      metaTitle: "Gray Code Converter Online - Binary to Gray Code Encoder",
      metaDescription:
        "Convert binary bitstrings into reflected Gray code locally in your browser. Ideal for digital logic design, FPGA clock-domain crossing pointers, and rotary encoder debugging.",
      intro: [
        "Reflected binary Gray code ensures that consecutive values differ by only a single bit, preventing transient multi-bit glitch states in rotary encoders, asynchronous FIFOs, and hardware state machines.",
        "Enter a binary bitstring to compute its equal-width Gray code locally in your browser via adjacent-bit XOR, then copy the output for verification or documentation.",
      ],
      useCases: [
        "Verify Gray-coded read/write pointers when designing asynchronous FIFOs in Verilog, VHDL, or FPGA projects.",
        "Check expected Gray code bit patterns while debugging optical rotary encoders and position sensors.",
        "Validate manual binary-to-Gray conversions for digital logic and computer engineering coursework.",
      ],
      steps: [
        "Enter a binary string containing 0s and 1s (such as 10110) in the input field.",
        "Click Calculate to generate the corresponding Gray code preserving bit width.",
        "Click Copy result or pair with Base Converter and Bitwise Operations for further checks.",
      ],
      processingNote: "All bit conversions execute locally in your browser with no server requests.",
      limits: [
        "Pure 0/1 bitstrings are encoded from binary to Gray code; omit prefixes such as 0b.",
        "Operates on unsigned bitstrings without two's-complement sign interpretation.",
      ],
      faq: [
        {
          q: "Why do hardware encoders and async FIFOs use Gray code?",
          a: "In standard binary, transitions like 0111 to 1000 flip multiple bits at once and can be sampled mid-transition. Gray code changes only one bit per step, minimizing invalid intermediate states.",
        },
        {
          q: "What is the formula for converting binary to Gray code?",
          a: "Keep the most significant bit unchanged, then XOR each remaining bit with the bit immediately to its left: G = B ^ (B >> 1).",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["base-convert", "binary-calc", "complement-calc"],
    },
  },

  bitwise: {
    zh: {
      metaTitle: "二进制位运算在线计算器 - AND、OR、XOR、NOT与移位运算",
      metaDescription:
        "在线位运算计算器，输入两个整数 A 和 B 即可同步计算按位与（AND）、按位或（OR）、按位异或（XOR）、左移（<< 1）、右移（>> 1）与按位取反（NOT），适合权限掩码与标志位调试。",
      intro: [
        "二进制位运算工具面向权限掩码（Bitmask）、状态标志位（Flags）、网络掩码和底层算法调试场景：输入数值 A 和 B 后点击运行，即可一次性输出 and、or、xor、leftShift、rightShift、not 全部 6 项运算结果。",
        "结果以结构化 JSON 格式呈现，便于快速核对权限组合、位掩码开关和位移倍增逻辑，全程在浏览器本地执行。",
      ],
      useCases: [
        "调试 Linux 文件权限、角色权限位掩码（Read/Write/Execute）或功能开关 Flags 的按位组合与判断。",
        "验证加密算法、哈希混合函数或嵌入式寄存器配置中的 AND、OR、XOR 与移位结果。",
        "辅助理解 32 位有符号整数按位取反（~A = -(A + 1)）与算术右移的补码行为。",
      ],
      steps: [
        "在 A 和 B 输入框中分别填写两个整数（默认示例为 24 和 36）。",
        "点击“运行”，立即在下方查看 and、or、xor、leftShift、rightShift 与 not 的完整结果。",
        "复制所需结果，或结合“进制转换”“补码反码计算”查看对应二进制位展开。",
      ],
      processingNote: "所有按位运算都在浏览器本地 JavaScript 引擎中即时完成。",
      limits: [
        "遵循 JavaScript 按位运算规范，操作数会被转换为 32 位有符号整数（范围 -2,147,483,648 至 2,147,483,647），超出 32 位的整数会发生截断。",
        "其中 leftShift、rightShift 和 not 均作用于操作数 A（分别对应 A << 1、A >> 1、~A）。",
      ],
      faq: [
        {
          q: "为什么对正数 24 执行 NOT（~24）得到的是 -25？",
          a: "JavaScript 的按位取反 ~ 按 32 位有符号补码执行，全部 32 位翻转后的数值恒等于 -(A + 1)，因此 ~24 = -25。",
        },
        {
          q: "如果要对 64 位大整数做位运算适用本工具吗？",
          a: "不适用。标准 JS 按位运算符只支持 32 位有符号整数，超过 32 位的高位会被截断。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["binary-calc", "complement-calc", "base-convert"],
    },
    en: {
      metaTitle: "Bitwise Operations Calculator Online - AND, OR, XOR, NOT & Shift",
      metaDescription:
        "Compute bitwise AND, OR, XOR, NOT, left shift (<< 1), and right shift (>> 1) for two integers locally in your browser. Handy for bitmasks, feature flags, and register debugging.",
      intro: [
        "Bitwise Operations Calculator evaluates six core bitwise operations—AND, OR, XOR, left shift, right shift, and NOT—at once from two integer inputs A and B.",
        "Results are displayed in clean JSON so developers can verify permission bitmasks, flag toggles, and low-level binary logic locally without opening a REPL.",
      ],
      useCases: [
        "Verify permission bitmasks, feature flags, and enum combinations using AND, OR, and XOR.",
        "Check register mask operations, hash mixing steps, and power-of-two shifts during debugging.",
        "Observe 32-bit signed two's-complement behavior for NOT (~A) and arithmetic right shift.",
      ],
      steps: [
        "Enter integer values in fields A and B (defaults to 24 and 36).",
        "Click Run to output and, or, xor, leftShift, rightShift, and not.",
        "Review the JSON output or open Base Converter / Complement Calculator to inspect binary bits.",
      ],
      processingNote: "All bitwise calculations execute locally inside your browser.",
      limits: [
        "Follows JavaScript 32-bit signed integer bitwise semantics (-2,147,483,648 to 2,147,483,647); values outside 32 bits are truncated.",
        "leftShift (A << 1), rightShift (A >> 1), and not (~A) operate on operand A.",
      ],
      faq: [
        {
          q: "Why does bitwise NOT of 24 equal -25?",
          a: "In 32-bit signed two's-complement arithmetic, inverting all bits of integer A always produces -(A + 1), so ~24 equals -25.",
        },
        {
          q: "Does this calculator support 64-bit integers?",
          a: "No. Standard JavaScript bitwise operators convert operands to 32-bit signed integers before computing.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["binary-calc", "complement-calc", "base-convert"],
    },
  },

  "prime-generator": {
    zh: {
      metaTitle: "质数生成器在线工具 - 指定上限一键列出全部素数",
      metaDescription:
        "免费在线质数（素数）生成器，输入最大值上限即可在浏览器本地快速筛出 2 到该上限之间的全部质数列表，适合数学教学、算法练习与哈希桶容量选值。",
      intro: [
        "质数生成器用于在浏览器本地快速列出 2 到指定上限之间的所有质数（素数），输入上限数值并点击“运行”，即可得到逗号分隔的有序素数列表。",
        "在算法竞赛、哈希表容量选型（选择接近目标大小的素数以减少冲突）以及数论教学演示中，都可以直接用它查阅区间内的全部质数。",
      ],
      useCases: [
        "为自定义哈希表、布隆过滤器或取模分片挑选合适的素数容量。",
        "准备数学课堂练习、数论规律观察或编程算法题的素数测试数据集。",
        "快速核对某个上限内包含哪些质数以及最大素数是多少。",
      ],
      steps: [
        "在“最大值”输入框中填写需要筛选的上限整数（例如 100 或 1000）。",
        "点击“运行”，在结果框中生成 2 至该上限之间的完整质数序列。",
        "全选复制列表内容用于代码常量、文档或练习题。",
      ],
      processingNote: "素数筛选算法完全在浏览器本地主线程运行，不依赖网络接口。",
      limits: [
        "上限小于 2 时没有质数，结果为空；仅支持整数上限。",
        "在浏览器主线程计算超大上限（如数百万以上）会消耗较多 CPU 与渲染时间，建议在常规教学与工程范围内使用。",
      ],
      faq: [
        {
          q: "1 为什么不在生成的质数列表里？",
          a: "按数论标准定义，质数是大于 1 且只能被 1 和自身整除的自然数，因此最小的质数是 2，1 既不是质数也不是合数。",
        },
        {
          q: "为什么哈希表大小常选质数？",
          a: "当键分布存在固定步长或周期规律时，对素数取模能显著降低哈希碰撞聚集的概率，使槽位分布更均匀。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["gcd-lcm", "fibonacci", "random-generator"],
    },
    en: {
      metaTitle: "Prime Number Generator Online - List All Primes Up to a Limit",
      metaDescription:
        "Generate every prime number from 2 up to your chosen upper limit locally in your browser. Useful for math study, algorithm testing, and picking prime hash table sizes.",
      intro: [
        "Prime Generator lists all prime numbers from 2 up to any chosen upper limit directly in your browser, returning a clean comma-separated sequence you can copy straight into code or notes.",
        "Use it to pick prime bucket counts for hash tables, prepare math exercises, or verify prime-sieve outputs during algorithm practice.",
      ],
      useCases: [
        "Choose prime capacities for hash tables, modular sharding, or pseudo-random parameters.",
        "Generate prime number lists for math lessons, worksheets, or algorithm test cases.",
        "Quickly verify all primes below a given threshold without writing a script.",
      ],
      steps: [
        "Enter the desired integer in the Upper limit field (for example 100 or 1000).",
        "Click Run to compute all primes from 2 up to that limit.",
        "Copy the comma-separated output from the Result box.",
      ],
      processingNote: "Prime generation runs locally inside your browser with no external calls.",
      limits: [
        "Values below 2 yield no primes because 2 is the smallest prime number.",
        "Very large limits (millions+) run on the browser main thread and may take noticeable time or memory to render.",
      ],
      faq: [
        {
          q: "Why is 1 excluded from the prime list?",
          a: "By mathematical definition, a prime number must be greater than 1 and have exactly two distinct positive divisors (1 and itself). Therefore 2 is the smallest prime.",
        },
        {
          q: "Why do developers often choose prime numbers for hash table sizes?",
          a: "Taking modulo by a prime reduces clustering when input keys share common factors or regular strides.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["gcd-lcm", "fibonacci", "random-generator"],
    },
  },

  variance: {
    zh: {
      metaTitle: "方差与标准差计算器在线 - 一键计算均值、方差和标准差",
      metaDescription:
        "免费在线方差计算器，输入逗号或空格分隔的数字列表即可实时展示平均值（Mean）、方差（Variance）与标准差（Std. dev），支持一键输出结构化 JSON 结果。",
      intro: [
        "方差计算器面向统计学练习、实验数据整理与接口性能耗时波动分析：在输入框中填写用逗号、空格或换行分隔的一组数字，页面即可实时展示平均值、方差和标准差三项核心指标。",
        "点击“运行”还可将完整统计结果导出为结构化 JSON 文本，方便记录到测试报告或开发日志中，全程浏览器本地计算。",
      ],
      useCases: [
        "分析接口响应耗时、压测采样数据或实验测量值的离散程度与波动幅度。",
        "在统计学作业、成绩分布或质量控制核对中快速计算均值、总体方差与标准差。",
        "将临时采样的多组数字一键转为可读统计指标与 JSON 摘要。",
      ],
      steps: [
        "在“数字列表”输入框中填写一组数值，支持英文逗号、空格或换行分隔（如 1, 2, 3, 4, 5）。",
        "上方统计卡片会实时更新平均值、方差与标准差。",
        "点击“运行”生成完整 JSON 结果以便复制留档。",
      ],
      processingNote: "所有统计计算均在浏览器本地实时完成，不会上传任何业务或实验数据。",
      limits: [
        "按总体方差公式（分母为数据个数 N）计算方差及对应标准差；若需无偏样本方差（分母 N-1），可将方差乘以 N/(N-1)。",
        "输入项需为有效数字，包含无法解析的纯文字或中文逗号时将无法产出统计结果。",
      ],
      faq: [
        {
          q: "方差和标准差有什么关系？",
          a: "标准差是方差的算术平方根（StdDev = √Variance）。标准差与原始数据量纲一致，更直观反映数据相对平均值的平均偏离幅度。",
        },
        {
          q: "这里计算的是总体方差还是样本方差？",
          a: "当前按总体方差（除以 N）计算。例如输入 1, 2, 3, 4, 5，均值为 3，总体方差为 2，标准差约 1.4142。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["basic-calculator", "gcd-lcm", "random-generator"],
    },
    en: {
      metaTitle: "Variance & Standard Deviation Calculator - Mean, Variance & Std Dev",
      metaDescription:
        "Calculate mean, population variance, and standard deviation from a comma- or space-separated list of numbers live in your browser, with JSON summary export.",
      intro: [
        "Variance Calculator computes the mean, variance, and standard deviation of a dataset as you type, accepting numbers separated by commas, spaces, or line breaks.",
        "It is useful for checking latency jitter, benchmark consistency, lab measurements, and statistics homework—click Run anytime to export the full statistics as structured JSON.",
      ],
      useCases: [
        "Measure spread and jitter across API response times, benchmark runs, or sensor readings.",
        "Verify mean, variance, and standard deviation quickly for statistics coursework and reports.",
        "Convert raw numeric lists into structured JSON metrics for debugging logs.",
      ],
      steps: [
        "Paste or type numbers separated by commas, spaces, or newlines in the Number list box.",
        "Check the live Mean, Variance, and Std. dev summary cards immediately below.",
        "Click Run to output the full statistics object in JSON format for easy copying.",
      ],
      processingNote: "All statistical calculations run locally inside your browser; datasets are never uploaded.",
      limits: [
        "Computes population variance (dividing by N) and its square root for standard deviation; multiply by N/(N-1) if you need Bessel-corrected sample variance.",
        "Non-numeric tokens or invalid separators prevent calculation until removed.",
      ],
      faq: [
        {
          q: "How are variance and standard deviation related?",
          a: "Standard deviation is the square root of variance. Because it shares the same unit as your original measurements, it is easier to interpret directly.",
        },
        {
          q: "Does this tool compute population or sample variance?",
          a: "It computes population variance (dividing squared deviations by N). For 1, 2, 3, 4, 5, mean is 3, population variance is 2, and std. dev is about 1.4142.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["basic-calculator", "gcd-lcm", "random-generator"],
    },
  },

  "image-to-pdf": {
    zh: {
      metaTitle: "图片转PDF在线合并工具 - 多张JPG/PNG/WebP本地合成单个PDF",
      metaDescription:
        "纯前端多图合并 PDF 工具，支持批量上传 JPG、PNG、WebP 图片，拖拽/上下移动调整页面顺序，自定义纸张尺寸、横纵方向、页边距、JPEG 质量与透明底色，在浏览器本地合成单个 PDF。",
      intro: [
        "图片转 PDF 工具支持一次选择或分批添加多张图片，将每张图片排布为 PDF 中的独立一页，并在导出前提供清晰缩略图队列，支持上移、下移与移除单页。",
        "提供纸张尺寸预设、自动/纵向/横向页面方向、0–40mm 页边距、1–100 JPEG 压缩质量以及透明像素底色填充等精细控制，全程在本地浏览器打包合成 PDF，保护合同、证件扫描件与截图隐私。",
      ],
      useCases: [
        "将手机拍摄的合同页、发票、报销凭证或证件照片按顺序合并为一份标准 A4 PDF 文档。",
        "把多张产品截图、设计稿或讲义图片统一边距与方向后，打包成一个方便邮件发送的 PDF。",
        "调整 JPEG 压缩质量，在清晰度与 PDF 文件体积之间取得平衡后再导出。",
      ],
      steps: [
        "点击“上传图片”选择多张本地图片（可多次追加），在右侧队列中用“上移/下移”调整页序。",
        "按需设置输出文件名、纸张尺寸、页面方向、页边距（mm）、JPEG 质量与透明底色。",
        "点击“导出 PDF”，等待本地进度完成后即可自动下载合并好的 PDF 文件。",
      ],
      processingNote: "图片解码、排版与 PDF 二进制封装全部在本地浏览器中执行，证件与扫描件绝不上传服务器。",
      limits: [
        "透明 PNG/WebP 图片在嵌入 PDF 前会先按所选“透明区域底色”平铺为不透明画布再以 JPEG 压缩写入。",
        "单次合并几十张超高分辨率照片会占用较多浏览器内存，若设备内存紧张可适当降低 JPEG 质量或分批合并。",
      ],
      faq: [
        {
          q: "多张图片合并时怎么调整哪张在第一页？",
          a: "上传后右侧会展示带“第 1 页 / 第 2 页”编号的队列卡片，点击每张图片下方的“上移”或“下移”按钮即可调整最终 PDF 的页码顺序。",
        },
        {
          q: "透明背景的 PNG 转成 PDF 后变黑怎么办？",
          a: "本工具默认会先用“透明区域底色”（通常为白色）铺底后再嵌入 PDF，不会出现黑底问题；你也可以按需修改底色。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["pdf-to-image", "image-compress", "batch-image-compress"],
    },
    en: {
      metaTitle: "Image to PDF Converter Online - Merge JPG, PNG & WebP Locally",
      metaDescription:
        "Combine multiple JPG, PNG, or WebP images into one PDF locally in your browser. Reorder pages, pick paper size, orientation, margins, JPEG quality, and transparency background.",
      intro: [
        "Image to PDF lets you upload multiple images at once or in batches, reorder pages with Move up / Move down controls, and merge every image into its own page inside a single PDF file.",
        "Customize the filename, paper size preset, Auto/Portrait/Landscape orientation, 0–40 mm margins, JPEG quality (1–100), and background fill for transparent pixels—all processed locally so scans and receipts stay private.",
      ],
      useCases: [
        "Combine photographed contract pages, receipts, or ID scans into one clean multi-page PDF.",
        "Package UI mockups, design slides, or screenshots with consistent margins for sharing.",
        "Control output file size by tuning JPEG compression quality before exporting.",
      ],
      steps: [
        "Upload one or more local images and reorder them in the page queue.",
        "Configure filename, paper size, orientation, page margin (mm), JPEG quality, and transparent background color.",
        "Click Export PDF to build and download the combined PDF locally.",
      ],
      processingNote: "All image rendering and PDF packaging run inside your browser; no files are uploaded to a server.",
      limits: [
        "Transparent PNG/WebP pixels are flattened onto your chosen background color before embedding as JPEG inside the PDF.",
        "Merging dozens of very high-resolution images consumes browser RAM; reduce quality or split into batches if needed.",
      ],
      faq: [
        {
          q: "Can I change the page order before creating the PDF?",
          a: "Yes. Every uploaded image appears in the numbered queue where you can click Move up, Move down, or Remove before exporting.",
        },
        {
          q: "Why does the tool ask for a transparent background color?",
          a: "PDF JPEG streams do not support alpha transparency, so transparent areas are flattened onto the selected background color (white by default) to avoid black backgrounds.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["pdf-to-image", "image-compress", "batch-image-compress"],
    },
  },

  "pdf-to-image": {
    zh: {
      metaTitle: "PDF转图片在线工具 - 本地逐页导出PNG/JPG/WebP支持页码范围",
      metaDescription:
        "免费纯前端 PDF 转图片工具，基于 PDF.js 在浏览器本地解析 PDF 文档，支持自定义页码范围（如 1-3,5）、0.5–3 倍高清渲染倍率与 PNG/JPEG/WebP 格式导出，文件不上传服务器。",
      intro: [
        "PDF 转图片工具使用浏览器本地 PDF 渲染引擎逐页将 PDF 文档转换为位图图片，上传后即时展示总页数、首页尺寸和文件大小，无需把机密合同、论文或账单上传到第三方网站。",
        "支持指定页码范围（留空导出全部，或填写如 1-3,5 精确提取指定页）、调整 0.5–3 倍渲染清晰度、切换当前浏览器支持的图片格式与压缩质量，方便逐张预览与保存。",
      ],
      useCases: [
        "把 PDF 演示文稿、产品手册或电子发票中的指定页面导出为高清 PNG/JPG，用于微信、公众号或 PPT 插图。",
        "按页码范围只提取报告中的关键图表页，避免转换整份上百页文档浪费时间。",
        "处理含隐私信息的合同、简历或财务 PDF 时，在本地浏览器安全转为图片而不外传原件。",
      ],
      steps: [
        "点击“上传 PDF”选择本地 `.pdf` 文件，等待加载出页数与首页尺寸信息。",
        "按需选择输出图片格式、渲染倍率（0.5–3）、压缩质量，并在“页码范围”中输入目标页（如 1-3,5，留空为全部）。",
        "点击开始转换，预览生成的每页图片并按需下载。",
      ],
      processingNote: "PDF 解析与 Canvas 渲染全部在浏览器本地完成，文档不会离开你的设备。",
      limits: [
        "加密受密码保护或文件损坏的 PDF 无法直接解析；输出格式列表取决于当前浏览器 Canvas 支持的编码器。",
        "渲染倍率越高（如 2.5–3 倍），单页像素与内存占用越大；页数较多的文档建议通过“页码范围”分批导出。",
      ],
      faq: [
        {
          q: "如何只转换 PDF 中的第 1 到 3 页和第 5 页？",
          a: "在“页码范围”输入框中填写 `1-3,5` 即可，支持区间与逗号组合；留空则会导出全部页面。",
        },
        {
          q: "导出的图片不够清晰怎么办？",
          a: "将“渲染倍率”从默认值调高到 2 或 3，并选择 PNG 格式（或较高的 JPEG/WebP 质量）重新渲染即可显著提升文字清晰度。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["image-to-pdf", "word-to-pdf", "image-compress"],
    },
    en: {
      metaTitle: "PDF to Image Converter Online - Export Pages to PNG, JPG & WebP",
      metaDescription:
        "Convert PDF pages into high-resolution PNG, JPEG, or WebP images locally in your browser with custom page ranges (e.g. 1-3,5), 0.5–3x render scale, and quality controls.",
      intro: [
        "PDF to Image parses PDF files directly inside your browser using a local PDF renderer, showing total page count, first-page dimensions, and file size without uploading confidential documents.",
        "Specify exact page ranges (such as 1-3,5, or leave empty for all pages), adjust render scale from 0.5x to 3x for crisp text, choose an output format supported by your browser, and download the rendered pages.",
      ],
      useCases: [
        "Turn slides, invoices, brochures, or spec sheets from PDF into crisp PNG or JPEG images for presentations and social posts.",
        "Extract only specific pages from long reports using custom page ranges instead of rendering the entire document.",
        "Convert private contracts, statements, or resumes locally without sending files to cloud converters.",
      ],
      steps: [
        "Upload a local .pdf file and check the detected page count and dimensions.",
        "Select output format, render scale (0.5–3), optional quality, and page range (leave blank for all pages).",
        "Run the conversion, preview each rendered page, and download the images.",
      ],
      processingNote: "PDF parsing and Canvas rendering execute locally in your browser; files are never uploaded.",
      limits: [
        "Password-protected or corrupted PDFs cannot be rendered directly; available export formats depend on browser Canvas support.",
        "Higher render scales (2x–3x) produce sharper images but use more memory; use page ranges to batch large PDFs.",
      ],
      faq: [
        {
          q: "How do I export only selected pages from a PDF?",
          a: "Enter a range such as 1-3,5 in the Page range field. Leaving the field empty exports every page.",
        },
        {
          q: "How can I make small text sharper in the exported images?",
          a: "Increase Render scale to 2 or 3 and choose PNG (or high JPEG/WebP quality) before rendering.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["image-to-pdf", "word-to-pdf", "image-compress"],
    },
  },

  "image-crop": {
    zh: {
      metaTitle: "图片裁剪在线工具 - 按像素坐标精准裁切图片区域",
      metaDescription:
        "免费在线图片裁剪工具，上传本地图片并输入起点坐标 x、y 及裁切宽高 width、height，在浏览器本地精准截取目标像素区域并预览下载，不上传原图。",
      intro: [
        "图片裁剪工具基于浏览器本地 Canvas，通过指定左上角起始坐标（x、y）以及裁切区域宽度（width）和高度（height），精准截取原图中的任意矩形区域。",
        "非常适合对像素尺寸有严格要求的场景，例如截取固定宽高封面、制作 1:1 头像、裁去截图多余留白或从精灵图中提取固定坐标区块。",
      ],
      useCases: [
        "按精确像素宽高（如 1200×630、800×800）裁切商品主图、分享封面或正方形头像。",
        "去除长截图顶部状态栏、底部任务栏或四周多余黑边白边。",
        "从界面截图或素材图中按固定 x、y 偏移坐标精准抠出子区域，随后衔接九宫格切图或图片压缩。",
      ],
      steps: [
        "上传一张本地图片，查看原图预览与尺寸信息。",
        "设置裁切起点的 x、y 像素坐标以及目标裁切区域的 width、height。",
        "点击执行裁剪，检查输出预览图并下载裁切后的图片。",
      ],
      processingNote: "所有图片加载与像素区域裁切都在本地浏览器中运行，原图不会上传至服务器。",
      limits: [
        "当前采用数值坐标（x、y、width、height）方式进行精确像素裁切，请确保 x + width 与 y + height 不超出原图实际宽高范围。",
        "动态 GIF 经 Canvas 裁切后仅保留静态帧；导出结果不会保留原图 EXIF 元数据。",
      ],
      faq: [
        {
          q: "x 和 y 坐标是从图片的哪个角开始计算的？",
          a: "遵循标准图像像素坐标系，(0, 0) 位于图片左上角，x 向右递增，y 向下递增。",
        },
        {
          q: "如果裁剪后还想调整最终分辨率大小怎么办？",
          a: "下载裁切后的图片后，可以继续使用本站“图片缩放”工具将其等比缩放到目标像素尺寸。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["image-resize", "nine-grid", "image-rounded-corners"],
    },
    en: {
      metaTitle: "Online Image Crop Tool - Exact Pixel X, Y, Width & Height Cropping",
      metaDescription:
        "Crop local images by exact pixel coordinates (x, y, width, height) directly in your browser. Preview and download clean pixel-accurate cutouts without uploading files.",
      intro: [
        "Image Crop extracts a precise rectangular region from any local image using exact top-left origin coordinates (x, y) and target dimensions (width, height) on an HTML5 Canvas.",
        "It is ideal whenever pixel accuracy matters—such as creating exact-size social thumbnails, trimming screenshot borders, or cutting fixed-coordinate regions from UI captures.",
      ],
      useCases: [
        "Crop exact-pixel banners, thumbnails, or 1:1 square avatars (for example 1200×630 or 800×800).",
        "Trim status bars, window chrome, or empty margins off screenshots cleanly.",
        "Extract deterministic sub-regions from design assets before running Nine Grid Cutter or Image Compress.",
      ],
      steps: [
        "Upload a local image from your device.",
        "Enter the pixel coordinates x and y along with the target width and height.",
        "Run the crop action, inspect the preview, and download the cropped output.",
      ],
      processingNote: "All pixel cropping runs locally in your browser; source photos are never uploaded.",
      limits: [
        "Uses numeric pixel inputs (x, y, width, height); keep x + width and y + height within the original image bounds.",
        "Animated GIFs flatten to a single static frame and original EXIF metadata is not preserved.",
      ],
      faq: [
        {
          q: "Where is the origin (0, 0) located?",
          a: "Following standard image coordinates, (0, 0) is the top-left corner, with x increasing rightward and y increasing downward.",
        },
        {
          q: "How can I resize the image after cropping?",
          a: "Download the cropped result and open Image Resize to scale it to your final pixel dimensions.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["image-resize", "nine-grid", "image-rounded-corners"],
    },
  },

  "drawing-board": {
    zh: {
      metaTitle: "在线涂鸦绘画板 - 浏览器手绘草图与一键导出PNG",
      metaDescription:
        "免费轻量在线涂鸦绘画板，打开网页即可在 900×480 画布上自由手绘草图、切换画笔颜色、一键清空画布并将作品本地导出为 PNG 图片。",
      intro: [
        "涂鸦绘画板提供一块开箱即用的 900×480 HTML5 Canvas 画布，无需登录或下载任何绘画软件，使用鼠标即可自由绘制草图、示意图、流程涂鸦或临时手写记录。",
        "上方工具栏支持实时挑选任意画笔颜色、随时清空重画，并一键将当前画布保存为本地 PNG 图片文件，所有绘制过程均停留在本地浏览器中。",
      ],
      useCases: [
        "远程讨论需求、讲题或头脑风暴时，快速勾画草图和布局示意图并下载分享。",
        "临时手写草稿、绘制简单图标轮廓或测试鼠标/手写板轨迹响应。",
        "需要一张快速手绘 PNG 素材插入文档或聊天消息时即开即画。",
      ],
      steps: [
        "点击颜色选择器挑选喜欢的画笔颜色。",
        "在下方 900×480 画布中按住鼠标拖动即可自由绘制，可多次切换颜色叠加创作。",
        "如需重画可点击“清空画布”；完成后点击“下载 PNG”即可保存为 drawing.png。",
      ],
      processingNote: "所有绘画轨迹与 PNG 导出都在浏览器本地 Canvas 中完成，不会上传任何作品。",
      limits: [
        "定位为轻量即时手绘板，画布分辨率固定为 900×480 像素，不含多图层、历史撤销栈或矢量路径编辑功能。",
        "刷新页面会重置当前画布，重要草图请及时点击“下载 PNG”保存到本地。",
      ],
      faq: [
        {
          q: "画好的涂鸦可以导出什么格式？",
          a: "点击“下载 PNG”即可将画布直接导出为无损 PNG 图片（drawing.png），如需转换格式或压缩体积可继续使用本站图片工具。",
        },
        {
          q: "画板内容会自动保存在浏览器里吗？",
          a: "不会。为了保持轻量与隐私，画布仅保存在当前页面内存中，关闭或刷新前请先下载保存。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["signature-extractor", "text-to-image", "placeholder-image"],
    },
    en: {
      metaTitle: "Online Drawing Board - Free Browser Sketchpad with PNG Export",
      metaDescription:
        "Sketch ideas, diagrams, or quick doodles on a 900×480 browser canvas with custom brush colors, one-click clear, and instant local PNG download.",
      intro: [
        "Drawing Board opens an instant 900×480 HTML5 Canvas sketchpad right in your browser—no login or desktop app needed—so you can draw quick diagrams, rough wireframes, or freehand notes with your mouse.",
        "Pick any brush color, clear the canvas anytime, and export your sketch as a local PNG file (`drawing.png`) with one click.",
      ],
      useCases: [
        "Sketch rough UI layouts, quick diagrams, or visual explanations during meetings and brainstorming.",
        "Jot down quick freehand shapes or test pointer tracking directly in the browser.",
        "Create a quick hand-drawn PNG graphic to drop into chats, notes, or slides.",
      ],
      steps: [
        "Choose a brush color using the color picker at the top.",
        "Click and drag on the 900×480 canvas to draw; switch colors anytime.",
        "Click Clear canvas to start fresh, or click Download PNG to save `drawing.png` locally.",
      ],
      processingNote: "All strokes and PNG exports stay inside your browser Canvas; drawings are never uploaded.",
      limits: [
        "Built as a lightweight sketchpad with a fixed 900×480 canvas; it does not include layers, undo history, or vector paths.",
        "Refreshing or closing the page clears the canvas, so download your PNG before leaving.",
      ],
      faq: [
        {
          q: "What file format does Drawing Board export?",
          a: "Clicking Download PNG saves your canvas directly as a lossless PNG file named `drawing.png`.",
        },
        {
          q: "Are my sketches saved if I refresh the browser?",
          a: "No. Canvas drawings live in current tab memory only—click Download PNG to keep a copy.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["signature-extractor", "text-to-image", "placeholder-image"],
    },
  },

  "ip-info": {
    zh: {
      metaTitle: "浏览器环境与设备信息检测工具 - 语言、时区、视口与UA查看",
      metaDescription:
        "纯本地浏览器环境信息检测工具，即时展示当前设备的浏览器语言、时区、窗口视口尺寸及完整环境 JSON（含 User-Agent 等），不请求外部 IP 数据库，隐私安全。",
      intro: [
        "IP 与浏览器信息工具直接从当前设备和浏览器窗口上下文读取环境信息，页面顶部直观展示浏览器语言（Language）、时区（Timezone）与当前视口尺寸（Viewport），点击“解析 / 查看”即可生成完整的结构化 JSON 报告。",
        "与依赖第三方探针的在线检测页不同，本工具坚持零外部请求原则，不查询外部 IP 归属地数据库，适合前端响应式适配排查、国际化时区核对与提交 Bug 环境报告。",
      ],
      useCases: [
        "排查网页响应式断点或移动端/桌面端布局问题时，快速确认当前真实窗口视口宽高。",
        "复现国际化（i18n）语言回退、日期时间偏差或跨时区显示 Bug 时，核对浏览器语言与 IANA 时区。",
        "向研发团队提报前端问题时，一键复制当前设备环境 JSON 附在工单中。",
      ],
      steps: [
        "打开页面即可在顶部指标卡片中查看当前浏览器语言、时区与视口尺寸。",
        "点击“解析 / 查看”，在下方结果区输出完整的浏览器环境 JSON 信息。",
        "点击“复制结果”将环境信息粘贴至排查记录或 Bug 报告中。",
      ],
      processingNote: "所有信息仅从当前浏览器本地 API 读取，不会向任何外部 IP 查询服务或第三方统计接口发送请求。",
      limits: [
        "为保护隐私并保持纯本地运行，本工具不会查询公网出口 IP 地址或物理地理位置归属地。",
        "视口尺寸反映打开页面时的窗口大小，如果拖拽缩放了浏览器窗口，可刷新后重新查看最新数值。",
      ],
      faq: [
        {
          q: "为什么这个页面不显示我的公网 IP 和所在城市？",
          a: "本工具设计为纯本地浏览器上下文检测，不连接任何第三方公网 IP 数据库，从而避免向外部服务暴露你的网络与设备信息。",
        },
        {
          q: "视口（Viewport）和显示器物理分辨率有什么区别？",
          a: "视口尺寸是浏览器内容区的逻辑 CSS 像素宽高，受缩放比例、浏览器工具栏和窗口大小影响，正是前端响应式媒体查询（@media）实际生效的依据。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["ua-parser", "ua-generator", "ip-validator"],
    },
    en: {
      metaTitle: "Browser & Environment Info Inspector - Language, Timezone & Viewport",
      metaDescription:
        "Inspect your local browser language, timezone, viewport dimensions, and environment JSON without querying external IP databases. Built for responsive, i18n, and bug-report diagnostics.",
      intro: [
        "IP and Browser Info reads live context directly from your current browser window, displaying language, IANA timezone, and viewport dimensions upfront and exporting a full structured JSON snapshot on click.",
        "Unlike remote IP-lookup sites, it makes zero calls to external IP geolocation databases—making it a fast, privacy-first helper for responsive debugging, i18n checks, and QA bug reports.",
      ],
      useCases: [
        "Check exact CSS viewport width and height while testing responsive breakpoints across desktop and mobile windows.",
        "Verify browser locale and IANA timezone when reproducing i18n or date-formatting bugs.",
        "Copy a structured JSON browser-environment snapshot directly into issue trackers and QA tickets.",
      ],
      steps: [
        "Open the page to immediately see your browser language, timezone, and viewport size.",
        "Click Analyze to generate the full browser environment JSON in the Result box.",
        "Click Copy result to paste the details into a bug report or debugging log.",
      ],
      processingNote: "Reads local browser APIs only and never queries external IP lookup or geolocation services.",
      limits: [
        "Does not look up your public IP address or geographic location because it performs no external network requests.",
        "Viewport dimensions reflect the window state when loaded; refresh if you resize the window and want updated figures.",
      ],
      faq: [
        {
          q: "Why doesn't this tool show my public IP address or city?",
          a: "It intentionally runs 100% locally without calling third-party IP databases so your network metadata is never sent to external endpoints.",
        },
        {
          q: "How is viewport size different from screen resolution?",
          a: "Viewport size measures the browser's CSS pixel area available to the web page—accounting for window size and display scaling—which is what CSS media queries evaluate.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["ua-parser", "ua-generator", "ip-validator"],
    },
  },

  "rgb-hsv": {
    zh: {
      metaTitle: "RGB与HSV颜色互转在线工具 - 色块预览与JSON色值输出",
      metaDescription:
        "免费在线 RGB 转 HSV 颜色换算工具，输入 R、G、B（0–255）分量即可实时预览色块并换算为 HSV（色相 H、饱和度 S、明度 V）及 HEX 色值，适合 UI 设计与图像处理调试。",
      intro: [
        "RGB 与 HSV 转换工具用于把显示器常用的 RGB（红、绿、蓝，0–255）色值换算为更贴近人类视觉直觉的 HSV/HSB（色相 H 0–360°、饱和度 S 0–100%、明度 V 0–100%）模型。",
        "输入 R、G、B 数值时会同步更新大面积颜色预览条以及对应的 HEX 色值，点击“计算 / 生成”即可输出包含 RGB 与 HSV 数据的结构化 JSON，方便在设计稿、OpenCV 视觉阈值调试和前端样式之间快速核对。",
      ],
      useCases: [
        "在 OpenCV、游戏着色器或图像处理脚本中配置颜色阈值范围时，将目标 RGB 色值快速换算为 HSV 色相与饱和度。",
        "在 UI/UX 设计与前端开发之间核对品牌色、按钮悬停高亮色或暗色主题明度梯度。",
        "实时输入 R、G、B 分量预览色块外观并同步读取对应的 HEX 十六进制色码。",
      ],
      steps: [
        "在 R、G、B 输入框中填写 0–255 之间的整数分量，下方色块会实时预览对应颜色。",
        "点击“计算 / 生成”，在输出框中查看包含 rgb 与 hsv（h、s、v）的完整换算结果。",
        "点击“复制结果”复用 JSON 色值，或直接参考下方指标卡的 HEX / RGB 值。",
      ],
      processingNote: "所有色彩空间换算与预览渲染均在浏览器本地实时完成。",
      limits: [
        "当前输入面板聚焦 RGB → HSV 换算，R、G、B 应位于标准 8 位色深范围 0–255 内。",
        "换算基于标准 sRGB 空间，不包含 Adobe RGB 或 Display P3 等宽色域 ICC 色彩配置文件映射。",
      ],
      faq: [
        {
          q: "HSV 和 HSL 颜色模型是一样的吗？",
          a: "不一样。HSV（也称 HSB）的 V 代表明度（纯色时 V=100%），常用于取色器和图像处理；HSL 的 L 代表亮度（纯色时 L=50%，L=100% 为纯白），常用于 CSS。",
        },
        {
          q: "OpenCV 里的 H 通道为什么范围是 0–179，而这里是 0–360？",
          a: "标准 HSV 的色相 H 是 0–360 度圆周角；OpenCV 8 位图像为了把 H 存进单个字节（0–255），习惯将 H 除以 2 映射到 0–179，使用时将本工具的 H 除以 2 即可对应。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["color", "hex-hsv", "rgb-hex"],
    },
    en: {
      metaTitle: "RGB to HSV Color Converter Online - Live Swatch & HEX Preview",
      metaDescription:
        "Convert RGB (0–255) color values into HSV/HSB (Hue, Saturation, Value) locally in your browser with a live color swatch, HEX preview, and copyable JSON output.",
      intro: [
        "RGB and HSV Converter translates RGB channel values (0–255) into the HSV/HSB color model—Hue (0–360°), Saturation (0–100%), and Value (0–100%)—while updating a live swatch and HEX readout.",
        "Click Convert / Generate to export both RGB and HSV values in clean JSON, useful for computer-vision thresholding, shader tuning, and UI palette calibration.",
      ],
      useCases: [
        "Convert target RGB colors to HSV ranges when tuning OpenCV color masks, shaders, or image filters.",
        "Compare brand colors and brightness steps between design tools (HSB/HSV) and frontend RGB/HEX specs.",
        "Preview RGB inputs visually and grab the matching HEX code at the same time.",
      ],
      steps: [
        "Enter integer R, G, and B values from 0 to 255 and watch the live swatch update.",
        "Click Convert / Generate to compute the HSV values alongside the RGB input.",
        "Click Copy result to copy the JSON output, or read the HEX/RGB cards below.",
      ],
      processingNote: "Color space math and swatch rendering happen locally inside your browser.",
      limits: [
        "Takes standard 8-bit sRGB channels (0–255) as input; wide-gamut ICC profiles like Display P3 are not applied.",
        "Input controls convert RGB to HSV; use Color Converter for full multi-format bidirectional editing.",
      ],
      faq: [
        {
          q: "Is HSV the same as HSL?",
          a: "No. HSV (also called HSB) uses Value/Brightness where pure saturated colors sit at V=100%, whereas HSL uses Lightness where pure colors sit at L=50% and L=100% is white.",
        },
        {
          q: "How do I map this Hue (0–360) to OpenCV's 8-bit HSV range?",
          a: "OpenCV stores 8-bit Hue in 0–179 to fit a single byte, so divide the standard Hue value here by 2 (and scale S and V from 0–100 to 0–255).",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["color", "hex-hsv", "rgb-hex"],
    },
  },

  "url-query-formatter": {
    zh: {
      metaTitle: "URL GET参数格式化与解析工具 - 重复参数统计、解码与压缩输出",
      metaDescription:
        "在线 URL GET 参数格式化与解析工具，支持粘贴完整 URL、? 开头查询串或裸 query string，本地解析为有序表格与结构化 JSON，保留重复参数并自动解码百分号编码和 + 空格。",
      intro: [
        "URL GET 参数格式化工具用于把完整 URL、? 开头的查询串或裸 query string（如 a=1&b=2）整理成按输入顺序排列的可读表格与结构化 JSON。",
        "它会完整保留重复参数名、统计参数总数与重复项数量、同步显示原始值与解码值（支持百分号编码与 + 空格），并提供“压缩输出”一键生成紧凑 query string，适合接口联调、埋点排查和跳转链接核对。",
      ],
      useCases: [
        "整理带有大量 GET 参数的接口请求地址，快速核对参数名、参数值和多值重复参数。",
        "排查 OAuth 回调地址、重定向链接或广告埋点 URL 中的百分号编码内容是否符合预期。",
        "把零散的 query string 转为结构化 JSON 或紧凑查询串，方便复制写入测试用例与调试文档。",
      ],
      steps: [
        "粘贴完整 URL、? 开头的查询串，或直接粘贴 a=1&b=2 形式的裸 GET 参数（可点击“示例”体验）。",
        "点击“格式化”查看参数表格、重复项统计和结构化 JSON 输出。",
        "按需点击“压缩输出”生成紧凑 query string，再点击“复制结果”带走当前输出。",
      ],
      processingNote: "所有 URL 与查询参数解析均在浏览器本地执行，不会上传包含 token、签名或回调地址的链接。",
      limits: [
        "专注于查询参数（Query String）的解析、解码与重排，不会发起 HTTP 请求验证目标网址是否可访问。",
        "遇到非法的百分号编码片段（例如残缺的 %E6）时会在解码列标出解码异常提示，同时完整保留原始值。",
      ],
      faq: [
        {
          q: "URL 中同一个参数出现多次（例如 page=1&page=2）会被覆盖吗？",
          a: "不会。工具按输入顺序逐条列出全部参数，并在统计卡片中标出参数总数、字段种类与重复项数量。",
        },
        {
          q: "“格式化”和“压缩输出”复制出来的内容有什么区别？",
          a: "点击“格式化”后复制按钮导出结构化 JSON，便于写入文档或对比；点击“压缩输出”后复制按钮导出标准紧凑 query string，可直接拼接到 URL 后方使用。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["url-parser", "url", "header-formatter"],
    },
    en: {
      metaTitle: "URL Query String Formatter & Parser - Decode, Count Duplicates & Compact",
      metaDescription:
        "Parse and format full URLs, ?-prefixed queries, or raw GET parameter strings locally in your browser. Preserves parameter order and duplicates, decodes percent-encoding, and outputs JSON or compact queries.",
      intro: [
        "URL Query Formatter turns a full URL, a leading-question-mark query, or raw GET parameters (such as a=1&b=2) into an ordered parameter table and structured JSON.",
        "It preserves duplicate parameter names, counts unique vs. repeated keys, displays both raw and decoded values (handling percent-encoding and plus-space sequences), and lets you switch to Compact mode for a clean query string.",
      ],
      useCases: [
        "Inspect long API URLs with dozens of GET parameters and spot repeated keys immediately.",
        "Audit OAuth callback URLs, redirect targets, and UTM tracking links with automatic percent-decoding.",
        "Convert messy query strings into structured JSON for bug reports or compact query strings for curl requests.",
      ],
      steps: [
        "Paste a full URL, a query string starting with ?, or raw GET parameters (or click Example).",
        "Click Format to inspect the ordered table, duplicate counts, and structured JSON output.",
        "Click Compact if you want a clean query string, then click Copy result.",
      ],
      processingNote: "All URL parsing and decoding runs locally in your browser; signed URLs and tokens stay private.",
      limits: [
        "Parses and formats query strings only without making network requests to check the URL.",
        "Malformed percent-encoded sequences show a decode error note while keeping the original raw value intact.",
      ],
      faq: [
        {
          q: "Are repeated query parameters like page=1&page=2 preserved?",
          a: "Yes. Every occurrence is listed in original input order, and the summary grid reports total parameters, unique names, and duplicate count.",
        },
        {
          q: "What is the difference between Format and Compact when copying?",
          a: "After clicking Format, Copy result exports structured JSON; after clicking Compact, Copy result exports a normalized query string ready to append to a URL.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["url-parser", "url", "header-formatter"],
    },
  },
};
