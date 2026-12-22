// HTTP Content-Type / MIME Type 对照库与常用 HTTP Header 速查引擎（纯 JS，无 DOM 依赖）

export const MIME_CATEGORIES = [
  { id: "all", zh: "全部分类", en: "All" },
  { id: "text", zh: "文本与源码", en: "Text & Code" },
  { id: "data", zh: "数据与表单", en: "Data & API" },
  { id: "image", zh: "图片与矢量", en: "Images" },
  { id: "audio", zh: "音频媒体", en: "Audio" },
  { id: "video", zh: "视频与流媒体", en: "Video & Stream" },
  { id: "document", zh: "办公与文档", en: "Documents" },
  { id: "archive", zh: "压缩与二进制", en: "Archives & Bin" },
  { id: "font", zh: "网页字体", en: "Fonts" },
];

export const MIME_TYPES = [
  // Text & Code
  { ext: ".html", aliases: [".htm", ".shtml"], mime: "text/html", category: "text", zh: "HTML 网页文档", en: "HTML Document" },
  { ext: ".css", aliases: [], mime: "text/css", category: "text", zh: "层叠样式表", en: "Cascading Style Sheets" },
  { ext: ".js", aliases: [".mjs"], mime: "text/javascript", category: "text", zh: "JavaScript 脚本 (RFC 9239)", en: "JavaScript Module / Script" },
  { ext: ".cjs", aliases: [], mime: "application/javascript", category: "text", zh: "CommonJS 脚本", en: "CommonJS JavaScript" },
  { ext: ".ts", aliases: [".tsx"], mime: "text/typescript", category: "text", zh: "TypeScript 源码", en: "TypeScript Source" },
  { ext: ".txt", aliases: [".text", ".log"], mime: "text/plain", category: "text", zh: "纯文本文件", en: "Plain Text" },
  { ext: ".md", aliases: [".markdown"], mime: "text/markdown", category: "text", zh: "Markdown 文档", en: "Markdown Document" },
  { ext: ".csv", aliases: [], mime: "text/csv", category: "text", zh: "逗号分隔值表格", en: "Comma-Separated Values" },
  { ext: ".tsv", aliases: [], mime: "text/tab-separated-values", category: "text", zh: "制表符分隔表格", en: "Tab-Separated Values" },
  { ext: ".ics", aliases: [], mime: "text/calendar", category: "text", zh: "iCalendar 日历事件", en: "iCalendar Format" },
  { ext: ".vcf", aliases: [".vcard"], mime: "text/vcard", category: "text", zh: "电子名片 vCard", en: "vCard Contact" },
  { ext: ".vtt", aliases: [], mime: "text/vtt", category: "text", zh: "WebVTT 视频字幕", en: "WebVTT Captions" },
  { ext: ".srt", aliases: [], mime: "application/x-subrip", category: "text", zh: "SubRip 字幕文件", en: "SubRip Subtitles" },
  { ext: ".sh", aliases: [".bash"], mime: "application/x-sh", category: "text", zh: "Shell 脚本", en: "Bourne Shell Script" },
  { ext: ".php", aliases: [], mime: "application/x-httpd-php", category: "text", zh: "PHP 服务端脚本", en: "PHP Script" },
  { ext: ".py", aliases: [], mime: "text/x-python", category: "text", zh: "Python 源码", en: "Python Source" },
  { ext: ".java", aliases: [], mime: "text/x-java-source", category: "text", zh: "Java 源码", en: "Java Source" },
  { ext: ".c", aliases: [".h"], mime: "text/x-c", category: "text", zh: "C 语言源码", en: "C Source" },
  { ext: ".sql", aliases: [], mime: "application/sql", category: "text", zh: "SQL 数据库脚本", en: "SQL Script" },
  { ext: ".diff", aliases: [".patch"], mime: "text/x-diff", category: "text", zh: "代码差异补丁", en: "Unified Diff / Patch" },

  // Data & API
  { ext: ".json", aliases: [".map"], mime: "application/json", category: "data", zh: "JSON 数据交换格式", en: "JSON Data" },
  { ext: ".jsonld", aliases: [], mime: "application/ld+json", category: "data", zh: "JSON-LD 结构化数据", en: "JSON-LD Linked Data" },
  { ext: ".ndjson", aliases: [".jsonl"], mime: "application/x-ndjson", category: "data", zh: "按行分隔 JSON 流", en: "Newline-Delimited JSON" },
  { ext: ".xml", aliases: [], mime: "application/xml", category: "data", zh: "XML 标记数据", en: "XML Document" },
  { ext: ".xhtml", aliases: [], mime: "application/xhtml+xml", category: "data", zh: "XHTML 文档", en: "XHTML Document" },
  { ext: ".rss", aliases: [], mime: "application/rss+xml", category: "data", zh: "RSS 订阅源", en: "RSS Feed" },
  { ext: ".atom", aliases: [], mime: "application/atom+xml", category: "data", zh: "Atom 订阅源", en: "Atom Feed" },
  { ext: ".yaml", aliases: [".yml"], mime: "application/yaml", category: "data", zh: "YAML 配置文件 (RFC 9512)", en: "YAML Configuration" },
  { ext: ".toml", aliases: [], mime: "application/toml", category: "data", zh: "TOML 配置文件", en: "TOML Configuration" },
  { ext: ".graphql", aliases: [".gql"], mime: "application/graphql", category: "data", zh: "GraphQL 查询语句", en: "GraphQL Query" },
  { ext: ".proto", aliases: [], mime: "application/x-protobuf", category: "data", zh: "Protocol Buffers 协议", en: "Protocol Buffers" },
  { ext: ".form", aliases: [], mime: "application/x-www-form-urlencoded", category: "data", zh: "URL 编码表单提交", en: "URL-Encoded Form Body" },
  { ext: ".multipart", aliases: [], mime: "multipart/form-data", category: "data", zh: "文件上传多段表单", en: "Multipart Form Upload" },
  { ext: ".sse", aliases: [], mime: "text/event-stream", category: "data", zh: "Server-Sent Events 推送流", en: "Server-Sent Events Stream" },
  { ext: ".manifest", aliases: [".webmanifest"], mime: "application/manifest+json", category: "data", zh: "PWA 应用清单", en: "Web App Manifest" },
  { ext: ".geojson", aliases: [], mime: "application/geo+json", category: "data", zh: "GeoJSON 地理数据", en: "GeoJSON Geographic Data" },
  { ext: ".problem", aliases: [], mime: "application/problem+json", category: "data", zh: "RFC 7807 API 错误响应", en: "RFC 7807 Problem Details" },

  // Images
  { ext: ".png", aliases: [], mime: "image/png", category: "image", zh: "PNG 无损透明图片", en: "PNG Image" },
  { ext: ".jpg", aliases: [".jpeg", ".jpe", ".jfif"], mime: "image/jpeg", category: "image", zh: "JPEG 有损照片格式", en: "JPEG Image" },
  { ext: ".gif", aliases: [], mime: "image/gif", category: "image", zh: "GIF 动图 / 索引色图", en: "GIF Image" },
  { ext: ".webp", aliases: [], mime: "image/webp", category: "image", zh: "WebP 现代网页图片", en: "WebP Image" },
  { ext: ".avif", aliases: [], mime: "image/avif", category: "image", zh: "AVIF 新一代高效图片", en: "AVIF Image" },
  { ext: ".svg", aliases: [".svgz"], mime: "image/svg+xml", category: "image", zh: "SVG 矢量图形", en: "Scalable Vector Graphics" },
  { ext: ".ico", aliases: [".cur"], mime: "image/x-icon", category: "image", zh: "网站 Favicon 图标", en: "Icon File" },
  { ext: ".bmp", aliases: [], mime: "image/bmp", category: "image", zh: "Windows 位图", en: "Bitmap Image" },
  { ext: ".tif", aliases: [".tiff"], mime: "image/tiff", category: "image", zh: "TIFF 高保真印刷图像", en: "TIFF Image" },
  { ext: ".heic", aliases: [".heif"], mime: "image/heic", category: "image", zh: "Apple HEIC 照片", en: "HEIC Image" },
  { ext: ".apng", aliases: [], mime: "image/apng", category: "image", zh: "APNG 动态透明图片", en: "Animated PNG" },
  { ext: ".psd", aliases: [], mime: "image/vnd.adobe.photoshop", category: "image", zh: "Adobe Photoshop 工程图", en: "Photoshop Document" },
  { ext: ".jxl", aliases: [], mime: "image/jxl", category: "image", zh: "JPEG XL 图片", en: "JPEG XL Image" },

  // Audio
  { ext: ".mp3", aliases: [], mime: "audio/mpeg", category: "audio", zh: "MP3 音频", en: "MP3 Audio" },
  { ext: ".wav", aliases: [], mime: "audio/wav", category: "audio", zh: "WAV 无损波形音频", en: "WAV Waveform Audio" },
  { ext: ".ogg", aliases: [".oga"], mime: "audio/ogg", category: "audio", zh: "Ogg Vorbis 音频", en: "Ogg Audio" },
  { ext: ".m4a", aliases: [], mime: "audio/mp4", category: "audio", zh: "MPEG-4 / AAC 音频", en: "M4A / MP4 Audio" },
  { ext: ".aac", aliases: [], mime: "audio/aac", category: "audio", zh: "AAC 高效压缩音频", en: "AAC Audio" },
  { ext: ".flac", aliases: [], mime: "audio/flac", category: "audio", zh: "FLAC 无损音频", en: "FLAC Lossless Audio" },
  { ext: ".weba", aliases: [], mime: "audio/webm", category: "audio", zh: "WebM 音频流", en: "WebM Audio" },
  { ext: ".opus", aliases: [], mime: "audio/opus", category: "audio", zh: "Opus 低延迟语音音频", en: "Opus Audio" },
  { ext: ".mid", aliases: [".midi"], mime: "audio/midi", category: "audio", zh: "MIDI 乐器数字接口", en: "MIDI Audio" },
  { ext: ".amr", aliases: [], mime: "audio/amr", category: "audio", zh: "AMR 移动语音音频", en: "AMR Voice Audio" },

  // Video & Stream
  { ext: ".mp4", aliases: [".m4v"], mime: "video/mp4", category: "video", zh: "MP4 视频封装", en: "MP4 Video" },
  { ext: ".webm", aliases: [], mime: "video/webm", category: "video", zh: "WebM 网页视频", en: "WebM Video" },
  { ext: ".mov", aliases: [".qt"], mime: "video/quicktime", category: "video", zh: "Apple QuickTime 视频", en: "QuickTime Video" },
  { ext: ".avi", aliases: [], mime: "video/x-msvideo", category: "video", zh: "AVI 视频", en: "AVI Video" },
  { ext: ".mkv", aliases: [], mime: "video/x-matroska", category: "video", zh: "Matroska MKV 视频", en: "Matroska Video" },
  { ext: ".flv", aliases: [], mime: "video/x-flv", category: "video", zh: "Flash FLV 流视频", en: "Flash Video" },
  { ext: ".ogv", aliases: [], mime: "video/ogg", category: "video", zh: "Ogg Theora 视频", en: "Ogg Video" },
  { ext: ".ts", aliases: [".m2ts"], mime: "video/mp2t", category: "video", zh: "MPEG-TS 传输流切片", en: "MPEG Transport Stream" },
  { ext: ".m3u8", aliases: [], mime: "application/vnd.apple.mpegurl", category: "video", zh: "HLS 流媒体播放列表", en: "HLS Playlist" },
  { ext: ".mpd", aliases: [], mime: "application/dash+xml", category: "video", zh: "MPEG-DASH 流清单", en: "MPEG-DASH Manifest" },
  { ext: ".3gp", aliases: [], mime: "video/3gpp", category: "video", zh: "3GPP 移动视频", en: "3GPP Video" },
  { ext: ".wmv", aliases: [], mime: "video/x-ms-wmv", category: "video", zh: "Windows Media 视频", en: "Windows Media Video" },

  // Documents
  { ext: ".pdf", aliases: [], mime: "application/pdf", category: "document", zh: "PDF 便携文档", en: "PDF Document" },
  { ext: ".doc", aliases: [], mime: "application/msword", category: "document", zh: "Word 97-2003 文档", en: "Microsoft Word (Legacy)" },
  { ext: ".docx", aliases: [], mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", category: "document", zh: "Word 文档 (OOXML)", en: "Microsoft Word (DOCX)" },
  { ext: ".xls", aliases: [], mime: "application/vnd.ms-excel", category: "document", zh: "Excel 97-2003 表格", en: "Microsoft Excel (Legacy)" },
  { ext: ".xlsx", aliases: [], mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", category: "document", zh: "Excel 表格 (OOXML)", en: "Microsoft Excel (XLSX)" },
  { ext: ".ppt", aliases: [], mime: "application/vnd.ms-powerpoint", category: "document", zh: "PowerPoint 97-2003", en: "Microsoft PowerPoint (Legacy)" },
  { ext: ".pptx", aliases: [], mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation", category: "document", zh: "PowerPoint 演示文稿", en: "Microsoft PowerPoint (PPTX)" },
  { ext: ".rtf", aliases: [], mime: "application/rtf", category: "document", zh: "RTF 富文本文档", en: "Rich Text Format" },
  { ext: ".epub", aliases: [], mime: "application/epub+zip", category: "document", zh: "EPUB 电子书", en: "EPUB E-Book" },
  { ext: ".odt", aliases: [], mime: "application/vnd.oasis.opendocument.text", category: "document", zh: "OpenDocument 文本文档", en: "OpenDocument Text" },
  { ext: ".ods", aliases: [], mime: "application/vnd.oasis.opendocument.spreadsheet", category: "document", zh: "OpenDocument 电子表格", en: "OpenDocument Spreadsheet" },
  { ext: ".odp", aliases: [], mime: "application/vnd.oasis.opendocument.presentation", category: "document", zh: "OpenDocument 演示文稿", en: "OpenDocument Presentation" },
  { ext: ".wps", aliases: [], mime: "application/vnd.ms-works", category: "document", zh: "WPS / Works 文档", en: "WPS Document" },

  // Archives & Binaries
  { ext: ".zip", aliases: [], mime: "application/zip", category: "archive", zh: "ZIP 压缩归档", en: "ZIP Archive" },
  { ext: ".gz", aliases: [".gzip"], mime: "application/gzip", category: "archive", zh: "Gzip 压缩文件", en: "Gzip Archive" },
  { ext: ".tar", aliases: [], mime: "application/x-tar", category: "archive", zh: "TAR 打包归档", en: "TAR Archive" },
  { ext: ".7z", aliases: [], mime: "application/x-7z-compressed", category: "archive", zh: "7-Zip 高压缩归档", en: "7-Zip Archive" },
  { ext: ".rar", aliases: [], mime: "application/vnd.rar", category: "archive", zh: "RAR 压缩包", en: "RAR Archive" },
  { ext: ".bz2", aliases: [], mime: "application/x-bzip2", category: "archive", zh: "BZip2 压缩归档", en: "BZip2 Archive" },
  { ext: ".xz", aliases: [], mime: "application/x-xz", category: "archive", zh: "XZ 压缩文件", en: "XZ Archive" },
  { ext: ".zst", aliases: [], mime: "application/zstd", category: "archive", zh: "Zstandard 高速压缩", en: "Zstandard Archive" },
  { ext: ".wasm", aliases: [], mime: "application/wasm", category: "archive", zh: "WebAssembly 二进制模块", en: "WebAssembly Binary" },
  { ext: ".bin", aliases: [".exe", ".dll", ".dmg", ".iso"], mime: "application/octet-stream", category: "archive", zh: "通用二进制字节流", en: "Arbitrary Binary Stream" },
  { ext: ".apk", aliases: [], mime: "application/vnd.android.package-archive", category: "archive", zh: "Android 安装包", en: "Android Package (APK)" },
  { ext: ".jar", aliases: [".war"], mime: "application/java-archive", category: "archive", zh: "Java JAR 归档", en: "Java Archive" },
  { ext: ".deb", aliases: [], mime: "application/vnd.debian.binary-package", category: "archive", zh: "Debian / Ubuntu 安装包", en: "Debian Package" },
  { ext: ".rpm", aliases: [], mime: "application/x-rpm", category: "archive", zh: "RPM Linux 安装包", en: "RPM Package" },
  { ext: ".pem", aliases: [".crt", ".cer"], mime: "application/x-x509-ca-cert", category: "archive", zh: "X.509 SSL/TLS 证书", en: "X.509 Certificate" },
  { ext: ".p12", aliases: [".pfx"], mime: "application/x-pkcs12", category: "archive", zh: "PKCS#12 证书密钥包", en: "PKCS#12 Keystore" },
  { ext: ".torrent", aliases: [], mime: "application/x-bittorrent", category: "archive", zh: "BitTorrent 种子文件", en: "BitTorrent Metadata" },
  { ext: ".sqlite", aliases: [".db"], mime: "application/vnd.sqlite3", category: "archive", zh: "SQLite 数据库文件", en: "SQLite Database" },

  // Fonts
  { ext: ".woff2", aliases: [], mime: "font/woff2", category: "font", zh: "WOFF2 现代网页字体", en: "Web Open Font Format 2" },
  { ext: ".woff", aliases: [], mime: "font/woff", category: "font", zh: "WOFF 网页字体", en: "Web Open Font Format" },
  { ext: ".ttf", aliases: [], mime: "font/ttf", category: "font", zh: "TrueType 字体", en: "TrueType Font" },
  { ext: ".otf", aliases: [], mime: "font/otf", category: "font", zh: "OpenType 字体", en: "OpenType Font" },
  { ext: ".eot", aliases: [], mime: "application/vnd.ms-fontobject", category: "font", zh: "IE 旧版嵌入式字体", en: "Embedded OpenType Font" },
];

export const HEADER_GROUPS = [
  { id: "all", zh: "全部标头", en: "All Headers" },
  { id: "content", zh: "内容与协商", en: "Content & Negotiation" },
  { id: "cache", zh: "缓存与条件请求", en: "Caching" },
  { id: "cors", zh: "CORS 跨域", en: "CORS" },
  { id: "security", zh: "安全策略", en: "Security" },
  { id: "auth", zh: "认证与会话", en: "Auth & Cookies" },
  { id: "proxy", zh: "代理与路由", en: "Proxy & Routing" },
];

export const HTTP_HEADERS = [
  // Content
  { name: "Content-Type", direction: "both", group: "content", example: "Content-Type: application/json; charset=utf-8", zh: "声明请求体或响应体的媒体类型（MIME Type）与字符编码", en: "Media type and charset of the resource body" },
  { name: "Content-Length", direction: "both", group: "content", example: "Content-Length: 4096", zh: "指示消息体的字节长度", en: "Exact byte size of the message body" },
  { name: "Content-Disposition", direction: "response", group: "content", example: "Content-Disposition: attachment; filename=\"report.pdf\"", zh: "指示浏览器内联展示或以指定文件名下载附件", en: "Controls inline display vs download filename" },
  { name: "Content-Encoding", direction: "both", group: "content", example: "Content-Encoding: br", zh: "指示实体所采用的压缩编码（gzip / br / zstd / deflate）", en: "Compression encoding applied to the body" },
  { name: "Accept", direction: "request", group: "content", example: "Accept: application/json, text/plain, */*", zh: "告知服务器客户端可接收的响应 MIME 类型", en: "MIME types the client understands" },
  { name: "Accept-Encoding", direction: "request", group: "content", example: "Accept-Encoding: gzip, deflate, br, zstd", zh: "告知服务器客户端支持的压缩算法", en: "Compression encodings supported by the client" },
  { name: "Accept-Language", direction: "request", group: "content", example: "Accept-Language: zh-CN,zh;q=0.9,en;q=0.8", zh: "声明客户端偏好的自然语言及权重", en: "Preferred human languages with quality weights" },
  { name: "Transfer-Encoding", direction: "response", group: "content", example: "Transfer-Encoding: chunked", zh: "指示分块流式传输等逐跳编码方式", en: "Hop-by-hop transfer encoding such as chunked" },
  { name: "Range", direction: "request", group: "content", example: "Range: bytes=0-1048575", zh: "请求资源的局部字节范围（断点续传、视频拖动）", en: "Requests a byte range for partial downloads" },
  { name: "Accept-Ranges", direction: "response", group: "content", example: "Accept-Ranges: bytes", zh: "声明服务器是否支持按字节范围分段请求", en: "Advertises byte-range support" },

  // Cache
  { name: "Cache-Control", direction: "both", group: "cache", example: "Cache-Control: public, max-age=31536000, immutable", zh: "控制浏览器及 CDN 的强缓存、重新验证与禁止缓存指令", en: "Directives for browser and CDN caching" },
  { name: "ETag", direction: "response", group: "cache", example: "ETag: \"65756c43d-1024\"", zh: "资源特定版本的实体校验标签，用于协商缓存", en: "Opaque version identifier for conditional validation" },
  { name: "If-None-Match", direction: "request", group: "cache", example: "If-None-Match: \"65756c43d-1024\"", zh: "携带上次 ETag 校验资源是否变化，未变化返回 304", en: "Conditional request matching ETag for 304 responses" },
  { name: "Last-Modified", direction: "response", group: "cache", example: "Last-Modified: Tue, 22 Dec 2026 12:00:00 GMT", zh: "资源最后修改的 GMT 时间戳", en: "Last modification timestamp of the resource" },
  { name: "If-Modified-Since", direction: "request", group: "cache", example: "If-Modified-Since: Tue, 22 Dec 2026 12:00:00 GMT", zh: "配合 Last-Modified 做协商缓存校验", en: "Conditional check against Last-Modified" },
  { name: "Vary", direction: "response", group: "cache", example: "Vary: Accept-Encoding, Origin", zh: "指示缓存键需区分哪些请求头，防止压缩或跨域响应串缓存", en: "Lists request headers that vary the cached response" },
  { name: "Age", direction: "response", group: "cache", example: "Age: 142", zh: "对象在代理/CDN 缓存中已停留的秒数", en: "Seconds the response has been stored in a cache" },
  { name: "Expires", direction: "response", group: "cache", example: "Expires: Wed, 23 Dec 2026 12:00:00 GMT", zh: "HTTP/1.0 兼容的绝对过期时间（优先级低于 Cache-Control max-age）", en: "Legacy HTTP date after which response is stale" },

  // CORS
  { name: "Origin", direction: "request", group: "cors", example: "Origin: https://utool.top", zh: "发起跨域请求的源（协议+域名+端口）", en: "Origin scheme, host and port initiating the request" },
  { name: "Access-Control-Allow-Origin", direction: "response", group: "cors", example: "Access-Control-Allow-Origin: https://utool.top", zh: "允许访问该资源的跨域源或 *", en: "Specifies allowed origin(s) for CORS" },
  { name: "Access-Control-Allow-Methods", direction: "response", group: "cors", example: "Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS", zh: "预检响应中允许的 HTTP 请求方法", en: "Allowed HTTP methods in CORS preflight response" },
  { name: "Access-Control-Allow-Headers", direction: "response", group: "cors", example: "Access-Control-Allow-Headers: Authorization, Content-Type, X-Request-Id", zh: "预检响应中允许携带的自定义请求头", en: "Allowed custom request headers in CORS" },
  { name: "Access-Control-Allow-Credentials", direction: "response", group: "cors", example: "Access-Control-Allow-Credentials: true", zh: "是否允许跨域请求携带 Cookie/认证凭据（此时 Allow-Origin 不能为 *）", en: "Permits cookies/credentials on cross-origin requests" },
  { name: "Access-Control-Expose-Headers", direction: "response", group: "cors", example: "Access-Control-Expose-Headers: Content-Disposition, X-Total-Count", zh: "允许前端 JS 读取的非简单响应头列表", en: "Exposes extra response headers to browser JS" },
  { name: "Access-Control-Max-Age", direction: "response", group: "cors", example: "Access-Control-Max-Age: 86400", zh: "浏览器缓存 OPTIONS 预检结果的秒数", en: "Seconds preflight results can be cached" },

  // Security
  { name: "Content-Security-Policy", direction: "response", group: "security", example: "Content-Security-Policy: default-src 'self'; img-src 'self' data:", zh: "限制脚本、样式、图片与接口加载来源，有效防御 XSS", en: "Restricts allowed resource origins to mitigate XSS" },
  { name: "Strict-Transport-Security", direction: "response", group: "security", example: "Strict-Transport-Security: max-age=63072000; includeSubDomains; preload", zh: "HSTS 强制浏览器在指定时间内仅使用 HTTPS 访问", en: "Forces HTTPS connections (HSTS)" },
  { name: "X-Content-Type-Options", direction: "response", group: "security", example: "X-Content-Type-Options: nosniff", zh: "禁止浏览器 MIME 类型嗅探，防止伪装脚本执行", en: "Prevents browser MIME-type sniffing" },
  { name: "X-Frame-Options", direction: "response", group: "security", example: "X-Frame-Options: DENY", zh: "控制页面是否允许被 iframe 嵌入，防范点击劫持", en: "Controls iframe embedding to prevent clickjacking" },
  { name: "Referrer-Policy", direction: "response", group: "security", example: "Referrer-Policy: strict-origin-when-cross-origin", zh: "控制跳转或请求时 Referer 头携带的来源信息粒度", en: "Controls how much referrer info is sent" },
  { name: "Permissions-Policy", direction: "response", group: "security", example: "Permissions-Policy: camera=(), microphone=(), geolocation=()", zh: "控制页面及子帧能否调用摄像头、麦克风等浏览器特权 API", en: "Restricts browser APIs like camera and geolocation" },
  { name: "Cross-Origin-Opener-Policy", direction: "response", group: "security", example: "Cross-Origin-Opener-Policy: same-origin", zh: "隔离跨源窗口上下文（启用 SharedArrayBuffer 必备）", en: "Isolates browsing context group (COOP)" },
  { name: "Cross-Origin-Embedder-Policy", direction: "response", group: "security", example: "Cross-Origin-Embedder-Policy: require-corp", zh: "要求嵌入跨源资源显式声明 CORP/CORS 许可（COEP）", en: "Requires CORP/CORS for embedded resources (COEP)" },

  // Auth & Cookies
  { name: "Authorization", direction: "request", group: "auth", example: "Authorization: Bearer eyJhbGciOiJIUzI1NiIs...", zh: "携带 Bearer Token、Basic 等身份认证凭据", en: "Authentication credentials (Bearer, Basic, etc.)" },
  { name: "WWW-Authenticate", direction: "response", group: "auth", example: "WWW-Authenticate: Bearer realm=\"api\", error=\"invalid_token\"", zh: "配合 401 状态码指示客户端应采用的认证方式", en: "Defines authentication method required on 401" },
  { name: "Cookie", direction: "request", group: "auth", example: "Cookie: session_id=abc123; theme=dark", zh: "向服务器发送浏览器存储的同源 Cookie", en: "Sends stored HTTP cookies to the server" },
  { name: "Set-Cookie", direction: "response", group: "auth", example: "Set-Cookie: sid=abc123; Path=/; HttpOnly; Secure; SameSite=Lax", zh: "服务器下发 Cookie 及安全属性（HttpOnly/Secure/SameSite）", en: "Sets cookies with security attributes" },
  { name: "X-API-Key", direction: "request", group: "auth", example: "X-API-Key: sk_live_xxxxxxxx", zh: "常见的自定义 API 密钥请求头", en: "Common custom header for API key auth" },

  // Proxy & Routing
  { name: "Host", direction: "request", group: "proxy", example: "Host: utool.top", zh: "HTTP/1.1 必填，指定目标虚拟主机域名及端口", en: "Target host and port for virtual hosting" },
  { name: "Location", direction: "response", group: "proxy", example: "Location: https://utool.top/tools/json/", zh: "配合 301/302/307/308 重定向或 201 新建资源 URL", en: "Redirect target URL or newly created resource URL" },
  { name: "User-Agent", direction: "request", group: "proxy", example: "User-Agent: Mozilla/5.0 ...", zh: "标识客户端浏览器、操作系统或爬虫程序", en: "Identifies client browser, OS, or crawler" },
  { name: "Referer", direction: "request", group: "proxy", example: "Referer: https://utool.top/", zh: "指示当前请求的来源页面 URL", en: "URL of the page that linked to this request" },
  { name: "X-Forwarded-For", direction: "request", group: "proxy", example: "X-Forwarded-For: 203.0.113.195, 70.41.3.18", zh: "反向代理/负载均衡链路追加的真实客户端 IP 列表", en: "Originating client IP chain through proxies" },
  { name: "X-Forwarded-Proto", direction: "request", group: "proxy", example: "X-Forwarded-Proto: https", zh: "指示客户端与网关之间实际使用的协议（http / https）", en: "Original protocol used by client before proxy" },
  { name: "X-Real-IP", direction: "request", group: "proxy", example: "X-Real-IP: 203.0.113.195", zh: "Nginx 等反代透传的单个客户端真实 IP", en: "Single client IP forwarded by reverse proxy" },
  { name: "Retry-After", direction: "response", group: "proxy", example: "Retry-After: 60", zh: "配合 429/503 告知客户端等待多少秒后再重试", en: "Wait duration before retrying after 429/503" },
  { name: "X-Request-Id", direction: "both", group: "proxy", example: "X-Request-Id: req_01J9XYZ89ABCDE", zh: "分布式全链路日志追踪请求唯一 ID", en: "Correlation ID for distributed request tracing" },
  { name: "Link", direction: "response", group: "proxy", example: "Link: <https://utool.top/app.css>; rel=preload; as=style", zh: "声明预加载、分页或 canonical 关联链接", en: "Declares preload, pagination, or canonical links" },
];

export function filterMimeTypes({ query = "", category = "all" } = {}) {
  const q = String(query ?? "").trim().toLowerCase();
  return MIME_TYPES.filter((item) => {
    if (category && category !== "all" && item.category !== category) return false;
    if (!q) return true;
    const extList = [item.ext, ...(item.aliases || [])].join(" ");
    const hay = `${extList} ${item.mime} ${item.zh} ${item.en}`.toLowerCase();
    return hay.includes(q);
  });
}

export function filterHttpHeaders({ query = "", group = "all", direction = "all" } = {}) {
  const q = String(query ?? "").trim().toLowerCase();
  return HTTP_HEADERS.filter((item) => {
    if (group && group !== "all" && item.group !== group) return false;
    if (direction && direction !== "all" && item.direction !== direction && item.direction !== "both") {
      return false;
    }
    if (!q) return true;
    const hay = `${item.name} ${item.example} ${item.zh} ${item.en}`.toLowerCase();
    return hay.includes(q);
  });
}

/**
 * 根据文件名、路径或扩展名自动识别对应 MIME Type 与推荐响应头。
 */
export function detectMimeByFilename(rawInput) {
  const clean = String(rawInput ?? "").trim().split(/[?#]/)[0];
  if (!clean) return null;

  const baseName = clean.split(/[/\\]/).pop() || clean;
  let ext = "";
  if (baseName.startsWith(".") && !baseName.slice(1).includes(".")) {
    ext = baseName.toLowerCase();
  } else if (baseName.includes(".")) {
    ext = `.${baseName.split(".").pop().toLowerCase()}`;
  } else {
    ext = `.${baseName.toLowerCase()}`;
  }

  const matched = MIME_TYPES.find(
    (item) => item.ext === ext || (item.aliases || []).includes(ext),
  );

  const isTextLike = matched
    ? matched.mime.startsWith("text/") ||
      matched.mime === "application/json" ||
      matched.mime === "application/xml" ||
      matched.mime === "application/javascript" ||
      matched.mime === "image/svg+xml"
    : false;

  const mime = matched ? matched.mime : "application/octet-stream";
  const contentTypeHeader = isTextLike ? `Content-Type: ${mime}; charset=utf-8` : `Content-Type: ${mime}`;
  const safeDownloadName = baseName.includes(".") ? baseName : `download${ext}`;
  const dispositionHeader = `Content-Disposition: attachment; filename="${safeDownloadName.replace(/"/g, "")}"`;

  return {
    filename: baseName,
    ext,
    matched: Boolean(matched),
    entry: matched || null,
    mime,
    contentTypeHeader,
    dispositionHeader,
    nginxLine: `${mime}  ${ext.replace(/^\./, "")};`,
  };
}
