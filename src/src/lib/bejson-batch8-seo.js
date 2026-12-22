// Bilingual SEO metadata for Batch 8 BeJSON replica tools (15 tools).
// All tool pages keep faqSchema: false per repository SEO rules.

export const BEJSON_BATCH8_SEO = {
  "ip-int-converter": {
    zh: {
      metaTitle: "IP转数字与数字转IP在线工具 - IPv4/IPv6无符号整数、十六进制、二进制批量互转",
      metaDescription:
        "纯前端 IP 地址与数字互转工具，支持 IPv4 与 IPv6 双向转换十进制无符号/有符号整数（兼容 MySQL INET_ATON）、十六进制、二进制、反向 PTR 及私网归属识别，支持多行批量转换与 CSV 导出。",
      intro: [
        "在数据库存储 IP（如 MySQL `INET_ATON` / `INET_NTOA`）、防火墙策略与日志分析中，常需要将 IPv4/IPv6 转换为整数或十六进制。本工具支持自动识别点分 IPv4、压缩或完整 IPv6、十进制整数（含负数 int32）、`0x` 十六进制与 32 位二进制，一键输出全部等价格式。",
        "同时提供地址类别（A/B/C/D/E）、网络归属（RFC 1918 内网、CGNAT、回环、公网等）、IPv4 映射 IPv6 及反向解析 PTR 记录，并支持多行批量互转与 CSV 导出。",
      ],
      useCases: [
        "核对数据库中以无符号 INT 或 BIGINT 存储的 IPv4/IPv6 数值对应的真实 IP 地址。",
        "在网络排查与安全审计中快速将十六进制或二进制报文地址还原为点分十进制 IP。",
        "批量转换整批日志里的整数 IP 列表并导出为 CSV 报表。",
      ],
      steps: [
        "选择“单条双向互转”或“批量转换”模式。",
        "输入任意 IPv4、IPv6、十进制整数、0x 十六进制或二进制字符串。",
        "点击任意结果卡片右侧复制按钮，或在批量模式导出 CSV。",
      ],
      processingNote: "全部 BigInt 数值换算与地址分类均在浏览器本地完成，不会向外部服务器发送任何 IP 记录。",
      limits: [
        "有符号 32 位负数输入默认按补码还原为无符号 IPv4（范围 -2147483648 至 -1）。",
        "工具仅做地址进制与格式换算，不查询在线 GeoIP 地理位置数据库。",
      ],
      faq: [
        {
          q: "为什么有些数据库里看到的 IP 整数是负数？",
          a: "当数据库使用有符号 32 位整型（signed INT）存储最高位为 1（首段 ≥ 128，如 192.168.1.1）的 IPv4 时会溢出为负数；本工具支持直接粘贴负数并自动按 32 位补码还原。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["ip-validator", "subnet-calculator", "ip-generator"],
    },
    en: {
      metaTitle: "IP to Integer & Integer to IP Converter - IPv4/IPv6 Decimal, Hex & Binary",
      metaDescription:
        "Convert IPv4 and IPv6 addresses to and from 32-bit/128-bit integers (MySQL INET_ATON), signed int32, hexadecimal, binary and PTR records locally with batch CSV export.",
      intro: [
        "Convert IPv4 and IPv6 addresses bidirectionally with unsigned/signed decimal integers, hexadecimal (`0x`), 32-bit/128-bit binary, IPv4-mapped IPv6 and reverse DNS PTR records.",
        "Includes automatic address scope detection (RFC 1918 private, CGNAT, loopback, multicast, public) and a multi-line batch converter with CSV export.",
      ],
      useCases: [
        "Decode integer IP columns stored via MySQL INET_ATON or PostgreSQL/Java signed int32.",
        "Inspect binary and hex representations when debugging network packets or ACL rules.",
        "Batch convert log lists between IPs and numeric values and export CSV.",
      ],
      steps: [
        "Pick Single Converter or Batch Converter.",
        "Enter an IPv4, IPv6, decimal integer, 0x hex or binary value.",
        "Click any output card to copy or export the batch table as CSV.",
      ],
      processingNote: "All BigInt conversions run locally in your browser; no IP addresses are transmitted.",
      limits: [
        "Negative integers in the signed 32-bit range are interpreted as two's-complement IPv4 values.",
        "This tool performs format conversion only and does not query external GeoIP databases.",
      ],
      faq: [
        {
          q: "Why do some databases store IPv4 addresses as negative numbers?",
          a: "Storing an IPv4 address whose first octet is 128 or higher inside a signed 32-bit INT wraps around to a negative value; paste it directly here to decode back to dotted IPv4.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["ip-validator", "subnet-calculator", "ip-generator"],
    },
  },

  "bandwidth-calculator": {
    zh: {
      metaTitle: "带宽计算器与下载时间估算工具 - Mbps转MB/s、文件传输耗时与服务器并发流量",
      metaDescription:
        "纯前端网络带宽与传输速度计算器，支持 Mbps/Gbps 与 MB/s/KB/s 实时换算、文件下载/上传实际耗时估算（含 TCP/IP 协议损耗），以及网站 PV 与视频直播并发出口带宽与月流量规划。",
      intro: [
        "运营商标称的“300M 宽带”单位为 Mbps（兆比特/秒），而浏览器下载速度显示为 MB/s（兆字节/秒），二者相差 8 倍并受协议开销影响。本工具提供文件传输耗时估算、全单位带宽换算以及网站/视频流并发带宽规划三大模块。",
        "内置 4G、5G、100M/300M/1000M 光纤、万兆内网及 720p/1080p/4K 直播码率预设，一键即可评估大文件传输时间与云服务器月度出口流量。",
      ],
      useCases: [
        "估算备份镜像、视频素材或数据集在不同宽带/内网速度下的真实下载与上传耗时。",
        "快速换算 Mbps、Gbps、KB/s、MB/s、GB/s，区分十进制 SI (1000) 与二进制 IEC (1024)。",
        "根据日均 PV 或直播同时在线人数评估所需服务器出口带宽与月度 CDN 流量成本。",
      ],
      steps: [
        "在顶部切换“文件下载耗时”、“带宽速率单位换算”或“网站与视频流带宽估算”。",
        "点选常见宽带/视频码率预设或输入自定义数值。",
        "即时查看实际耗时、理论峰值与月流量结果，点击即可复制。",
      ],
      processingNote: "所有带宽与流量公式均在浏览器本地即时计算，不发送任何测速数据包。",
      limits: [
        "实际下载速度还受磁盘 I/O、对端限速、路由拥塞与 Wi-Fi 信号影响，默认按 94% TCP/IP 有效吞吐估算。",
        "本工具为理论与工程规划计算器，不执行在线网络测速。",
      ],
      faq: [
        {
          q: "为什么 100M 宽带实际下载速度只有 11–12 MB/s？",
          a: "因为 1 Byte = 8 bits，100 Mbps 理论极限为 12.5 MB/s，再扣除以太网、IP、TCP/TLS 协议头约 6% 的开销，实际有效下载速度约为 11.7 MB/s。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["storage-converter", "subnet-calculator", "physical-unit-converter"],
    },
    en: {
      metaTitle: "Network Bandwidth & File Transfer Time Calculator - Mbps to MB/s & Server Egress",
      metaDescription:
        "Calculate file download/upload transfer time with TCP/IP protocol overhead, convert Mbps/Gbps to MB/s, and estimate website PV or live video streaming egress bandwidth locally.",
      intro: [
        "Estimate real-world file transfer durations, convert across bps/Kbps/Mbps/Gbps and B/s–GB/s (SI 1000 or IEC 1024), and plan server egress bandwidth and monthly TB traffic for websites or video streams.",
        "Includes one-click presets for 4G/5G, 100M–1G fiber, 10G LAN and 720p/1080p/4K video bitrates.",
      ],
      useCases: [
        "Estimate backup, ISO or dataset upload/download times across broadband or 10G LAN links.",
        "Convert ISP Mbps ratings into real MB/s throughput including protocol overhead.",
        "Size cloud server bandwidth and monthly CDN egress for web traffic or live streams.",
      ],
      steps: [
        "Select File Transfer Time, Speed Unit Converter or Server & Stream Planner.",
        "Choose a preset or enter file size, bandwidth, PV or concurrent viewer counts.",
        "Review estimated durations, throughput and monthly TB usage immediately.",
      ],
      processingNote: "All calculations run locally in your browser without sending network probes.",
      limits: [
        "Actual transfer speeds also depend on disk I/O, server throttling and packet loss.",
        "This calculator provides engineering estimates rather than live speed testing.",
      ],
      faq: [
        {
          q: "Why does a 100 Mbps connection download at roughly 11.7 MB/s?",
          a: "1 byte equals 8 bits, so 100 Mbps is 12.5 MB/s theoretical max; after ~6% TCP/IP overhead, effective payload throughput is around 11.7 MB/s.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["storage-converter", "subnet-calculator", "physical-unit-converter"],
    },
  },

  "torrent-to-magnet": {
    zh: {
      metaTitle: "种子转磁力链在线工具 - 本地解析 .torrent 提取 Magnet 磁力链接与文件列表",
      metaDescription:
        "纯前端 BitTorrent 种子转磁力链工具，拖拽本地 .torrent 文件即可在浏览器本地解码 Bencode 并计算精准 SHA-1/SHA-256 InfoHash，生成纯净版与完整版 magnet:? 链接并预览文件清单与 Tracker。",
      intro: [
        "无需上传任何种子文件：工具直接在浏览器本地按 Bencode 规范解析 `.torrent` 元数据，保留原始 `info` 字典字节切片以计算 100% 准确的 SHA-1（BitTorrent v1）与 SHA-256（v2）InfoHash。",
        "一键生成标准 `magnet:?xt=urn:btih:...` 纯净版与含文件名/Tracker 完整版磁力链接，支持多文件批量解析，并完整展示种子内部文件清单、总大小、分块信息与私有 PT 标识。",
      ],
      useCases: [
        "把本地 `.torrent` 种子文件快速转为可直接粘贴到下载器或云盘的 `magnet:?` 磁力链接。",
        "下载前先在浏览器安全查看种子内包含哪些具体文件、目录结构与总大小。",
        "批量将多个种子文件一键转换为磁力链清单。",
      ],
      steps: [
        "拖拽或点击选择本地一个或多个 `.torrent` 文件（也可点“加载示例种子”体验）。",
        "按需勾选是否在磁力链接中附带文件名（dn）与 Tracker（tr）。",
        "一键复制单条或全部磁力链，并可展开查看种子内文件列表。",
      ],
      processingNote: "种子 Bencode 解码与 SHA-1/SHA-256 InfoHash 计算全部在本地浏览器内存完成，绝不上传种子文件。",
      limits: [
        "仅支持本地标准 `.torrent` 文件转磁力链；反向“磁力链转种子”需要接入公网 DHT 网络获取元数据，纯前端静态页无法完成。",
        "私有 PT 种子通常依赖个人 Passkey Tracker，去掉 Tracker 后可能无法通过 DHT 下载。",
      ],
      faq: [
        {
          q: "为什么这里计算的 InfoHash 不会出现偏差？",
          a: "部分工具会先解码再重新编码 info 字段导致键序变化；本工具在 Bencode 解析阶段直接记录原始 info 字典的精确字节偏移并直接做 SHA-1 哈希，与官方客户端结果完全一致。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["thunder-url", "file-hash", "file-magic-bytes"],
    },
    en: {
      metaTitle: "Torrent to Magnet Link Converter Online - Local .torrent Parser & File Inspector",
      metaDescription:
        "Convert local .torrent files to Magnet URIs entirely in your browser with exact Bencode info-slice SHA-1/SHA-256 hashing, batch conversion, tracker listing and file tree preview.",
      intro: [
        "Drop one or more local `.torrent` files to decode Bencode metadata and compute exact BitTorrent v1 (SHA-1) and v2 (SHA-256) InfoHashes directly in your browser without uploading anything.",
        "Copy short hash-only or full Magnet links with display name (`dn`) and trackers (`tr`), and inspect contained files, piece sizes and private torrent flags before downloading.",
      ],
      useCases: [
        "Convert `.torrent` files into copyable `magnet:?xt=urn:btih:...` links for download clients.",
        "Inspect the file tree, total size and trackers inside a torrent before opening it.",
        "Batch convert multiple `.torrent` files into a list of Magnet URIs.",
      ],
      steps: [
        "Drop or select `.torrent` files (or click Load Demo Torrent).",
        "Toggle whether to include display names and tracker URLs.",
        "Copy individual or all Magnet links and expand the file list as needed.",
      ],
      processingNote: "All Bencode decoding and SHA-1/SHA-256 hashing run strictly locally in your browser.",
      limits: [
        "Converting Magnet links back into `.torrent` files requires live DHT peer networking and cannot run purely client-side.",
        "Private tracker torrents may require their original announce URL to connect to peers.",
      ],
      faq: [
        {
          q: "How is InfoHash accuracy guaranteed?",
          a: "The parser captures the exact raw byte slice of the original `info` dictionary before hashing with SHA-1/SHA-256, avoiding re-encoding discrepancies.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["thunder-url", "file-hash", "file-magic-bytes"],
    },
  },

  "thunder-url": {
    zh: {
      metaTitle: "迅雷、快车、旋风链接在线加解密转换 - thunder:// 转普通真实下载地址",
      metaDescription:
        "纯前端迅雷（thunder://）、快车（Flashget://）、QQ旋风（qqdl://）专用下载链接在线解码与生成工具，自动识别协议并支持 UTF-8/GBK 编码兼容、ed2k 信息解析及多行批量转换。",
      intro: [
        "粘贴任意 `thunder://`、`Flashget://`、`qqdl://` 专用链或普通 `http/https/ftp/magnet/ed2k` 直链，工具自动识别协议并还原真实下载地址，同时生成全套专用链格式。",
        "内置 UTF-8 自动检测与 GBK/GB18030 中文文件名兼容解码，并支持多行批量一键互转，适合整理资源链接与批量还原直链。",
      ],
      useCases: [
        "把网页上的 `thunder://` 迅雷专用链还原为浏览器或 Aria2/IDM 可直接下载的普通 HTTP/HTTPS 直链。",
        "在迅雷、快车、QQ 旋风专用格式与原始地址之间批量互转。",
        "解析还原后的 `ed2k://` 链接中的文件名、字节大小与 MD4 校验值。",
      ],
      steps: [
        "选择“单条加解密互转”或“批量转换”标签。",
        "粘贴专用链或原始链接（若老旧中文链接乱码，可将字符集切换为强制 GBK）。",
        "点击目标格式卡片右侧按钮一键复制结果。",
      ],
      processingNote: "全部 Base64 编解码与字符集转换均在浏览器本地完成，不会向外部请求或记录链接。",
      limits: [
        "迅雷/快车/旋风专用链本质是带固定前后缀的 Base64 编码，不包含服务器端防盗链鉴权破解能力。",
        "若原始链接本身已失效或需要特定 Referer/Cookie，解码后的直链仍受源站访问规则限制。",
      ],
      faq: [
        {
          q: "迅雷链接 thunder:// 的编码规则是什么？",
          a: "迅雷链接会在原始地址前加上 `AA`、后加上 `ZZ`，然后对整体进行 Base64 编码，最后加上 `thunder://` 前缀。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["torrent-to-magnet", "base64", "url"],
    },
    en: {
      metaTitle: "Thunder / FlashGet / QQDL URL Converter - Decode & Encode Download Links",
      metaDescription:
        "Decode and encode Thunder (thunder://), FlashGet (Flashget://) and QQDownload (qqdl://) links to and from standard HTTP/HTTPS/FTP/Magnet/ed2k URLs locally with GBK fallback and batch mode.",
      intro: [
        "Paste any `thunder://`, `Flashget://`, `qqdl://` or standard download URL to automatically decode the real underlying link and generate all encoded variants simultaneously.",
        "Supports automatic UTF-8 with GBK/GB18030 fallback for legacy Chinese filenames, ed2k metadata parsing and multi-line batch conversion.",
      ],
      useCases: [
        "Convert `thunder://` links into clean HTTP/HTTPS URLs for standard browsers, curl or Aria2.",
        "Batch decode or re-encode lists of legacy download links.",
        "Inspect filename and file size embedded inside decoded `ed2k://` links.",
      ],
      steps: [
        "Choose Single URL Codec or Batch Converter.",
        "Paste your encoded link or raw URL and adjust charset if decoding legacy GBK links.",
        "Copy the decoded raw URL or any encoded format with one click.",
      ],
      processingNote: "All Base64 encoding and decoding run locally in your browser.",
      limits: [
        "This tool decodes the URL envelope only and cannot bypass upstream authentication or expired links.",
      ],
      faq: [
        {
          q: "How does thunder:// encoding work?",
          a: "It wraps the original URL with `AA` at the start and `ZZ` at the end, Base64-encodes the result, and prefixes `thunder://`.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["torrent-to-magnet", "base64", "url"],
    },
  },

  "htpasswd-generator": {
    zh: {
      metaTitle: "htpasswd在线生成器与密码校验 - Apache/Nginx Basic Auth (APR1-MD5/Bcrypt/SHA1)",
      metaDescription:
        "纯前端 Apache 与 Nginx .htpasswd 在线生成器，支持 APR1-MD5 ($apr1$)、Bcrypt ($2y$/$2b$)、SHA-1 ({SHA})、SSHA ({SSHA}) 多用户批量生成、现有哈希密码验证及一键导出 .htpasswd 与服务器配置模板。",
      intro: [
        "为 Nginx `auth_basic` 或 Apache `.htaccess` 快速生成 HTTP Basic Authentication 认证凭据：完整实现 Apache 官方 APR1-MD5（1000 轮加盐迭代）、高安全 Bcrypt（`$2y$` / `$2b$`）、`{SHA}` 与 `{SSHA}` 算法，所有密码均在本地浏览器加密，绝不上传。",
        "除单/多用户 `.htpasswd` 文件生成与下载外，还内置“校验密码与哈希”工具和开箱即用的 Nginx / Apache 配置片段。",
      ],
      useCases: [
        "给测试环境、管理后台、监控面板（如 Prometheus / Kibana）快速配置 Nginx Basic Auth 访问密码。",
        "无需在服务器安装 `apache2-utils` 即可本地批量生成 `.htpasswd` 文件。",
        "排查登录失败时本地验证既有 `username:hash` 条目与明文密码是否匹配。",
      ],
      steps: [
        "输入用户名与密码，选择加密算法（推荐 APR1-MD5 或 Bcrypt）。",
        "点击“生成条目”或“追加到多用户列表”，复制文本或直接下载 `.htpasswd` 文件。",
        "可切换至“Nginx / Apache 配置模板”复制对应的服务器鉴权配置。",
      ],
      processingNote: "密码加盐与哈希运算全部在本地浏览器中完成，不会通过网络发送任何明文密码或哈希。",
      limits: [
        "HTTP Basic Auth 必须配合 HTTPS 使用，切勿在明文 HTTP 下传输凭据。",
        "Bcrypt 高轮数（如 11–12 轮）在纯 JS 中计算可能需要数百毫秒至数秒。",
      ],
      faq: [
        {
          q: "Nginx 和 Apache 应该优先选择哪种 htpasswd 算法？",
          a: "APR1-MD5（`$apr1$`）在所有 Nginx 与 Apache 版本中兼容性最好；若服务器支持 Bcrypt（现代 Apache 2.4+ 与支持 libcrypt 的 Nginx），则推荐优先使用安全性更高的 `$2y$` / `$2b$`。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["bcrypt-tool", "password", "hash"],
    },
    en: {
      metaTitle: "Online htpasswd Generator & Verifier - APR1-MD5, Bcrypt & SHA1 for Nginx/Apache",
      metaDescription:
        "Generate and verify Apache and Nginx .htpasswd credentials locally in your browser using APR1-MD5 ($apr1$), Bcrypt ($2y$/$2b$), SHA-1 and SSHA with ready-to-use server config snippets.",
      intro: [
        "Create HTTP Basic Authentication `.htpasswd` entries directly in your browser using standards-compliant Apache APR1-MD5, Bcrypt (`$2y$`/`$2b$`), `{SHA}` or `{SSHA}` without sending passwords to any server.",
        "Build multi-user `.htpasswd` files for download, verify existing `username:hash` lines, and copy Nginx or Apache `.htaccess` configuration snippets.",
      ],
      useCases: [
        "Protect staging sites, admin panels or internal dashboards behind Nginx auth_basic.",
        "Generate `.htpasswd` files without installing `apache2-utils` locally.",
        "Verify whether a plaintext password matches an existing APR1-MD5, Bcrypt or SHA htpasswd line.",
      ],
      steps: [
        "Enter username and password and choose APR1-MD5, Bcrypt or SHA.",
        "Generate or append multiple users, then copy or download `.htpasswd`.",
        "Use Verify Hash or Nginx/Apache Snippets tabs for testing and deployment.",
      ],
      processingNote: "All salt generation and password hashing run strictly locally in your browser.",
      limits: [
        "Always serve HTTP Basic Authentication over HTTPS to protect credentials in transit.",
        "Higher Bcrypt cost factors (11–12) take longer to compute in pure JavaScript.",
      ],
      faq: [
        {
          q: "Which htpasswd algorithm should I choose?",
          a: "APR1-MD5 (`$apr1$`) offers universal compatibility across Nginx and Apache; Bcrypt (`$2y$`/`$2b$`) offers stronger offline brute-force resistance where supported.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["bcrypt-tool", "password", "hash"],
    },
  },

  "json-php-array": {
    zh: {
      metaTitle: "JSON转PHP数组与PHP数组转JSON在线互转工具 - 支持短数组[]与array()语法",
      metaDescription:
        "纯前端 JSON 与 PHP 数组代码双向互转工具，支持 PHP 5.4+ 短数组 [...] 与传统 array(...) 语法、单双引号、变量前缀与末尾逗号配置，并内置递归下降 PHP 数组解析器支持注释与嵌套结构转 JSON。",
      intro: [
        "PHP 后端开发与配置文件迁移高频工具：可将标准 JSON 一键转换为规范缩进的 PHP 数组代码（支持 `[...]` 短数组或 `array(...)` 传统写法、自定义变量名 `$data = ...;` 与末尾逗号）。",
        "反向“PHP 数组 → JSON”采用完整的词法与递归下降解析器，支持直接粘贴带 `<?php`、变量赋值、`return`、单双引号转义、`//` `#` `/* */` 注释与嵌套关联/索引数组的 PHP 代码，安全无执行地还原为标准 JSON。",
      ],
      useCases: [
        "将前端或第三方接口返回的 JSON 样例直接转为 PHP 单元测试 Fixture 或 Laravel/ThinkPHP 配置文件。",
        "把线上打印的 PHP 配置文件或数组字面量快速还原为标准 JSON 以便排查与分享。",
      ],
      steps: [
        "选择“JSON → PHP 数组”或“PHP 数组 → JSON”方向。",
        "按需调整数组语法（`[...]` / `array(...)`）、引号、缩进与变量前缀。",
        "粘贴源码即可实时预览结果，点击复制或下载 `.php` / `.json` 文件。",
      ],
      processingNote: "纯静态解析与格式化均在浏览器本地完成，不会执行 PHP 代码或上传数据。",
      limits: [
        "PHP 数组转 JSON 面向字面量数组结构，不求值动态函数调用、类常量或变量拼接表达式。",
      ],
      faq: [
        {
          q: "与 PHP 序列化工具（serialize/unserialize）有什么区别？",
          a: "PHP 序列化处理的是 `a:2:{s:4:\"name\";...}` 格式的序列化字符串，而本工具处理的是 PHP 源代码里的数组字面量（`['name' => '...']` / `array(...)`）。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["php-serialize", "php-editor", "json"],
    },
    en: {
      metaTitle: "JSON to PHP Array & PHP Array to JSON Converter Online",
      metaDescription:
        "Convert JSON to PHP short [] or classic array() syntax and parse PHP array literals (with comments, quotes and nested keys) back to clean JSON locally in your browser.",
      intro: [
        "Transform JSON payloads into formatted PHP array code with configurable short `[...]` or classic `array(...)` syntax, quote style, indentation, trailing commas and optional `$var =` assignment.",
        "Reverse conversion uses a safe recursive-descent parser supporting `<?php`, `return`, comments (`//`, `#`, `/* */`), escaped strings and nested associative or sequential arrays without evaluating code.",
      ],
      useCases: [
        "Turn API JSON responses into Laravel/Symfony config files or PHPUnit fixtures.",
        "Convert PHP array configuration snippets back into valid JSON.",
      ],
      steps: [
        "Choose JSON → PHP Array or PHP Array → JSON.",
        "Adjust syntax, quote style, indentation and optional variable prefix.",
        "Paste input and copy or download the converted `.php` or `.json` file.",
      ],
      processingNote: "Parsing and formatting happen locally without executing code.",
      limits: [
        "PHP → JSON parses static array literals only and does not evaluate dynamic PHP expressions or function calls.",
      ],
      faq: [
        {
          q: "How is this different from PHP Serialize / Unserialize?",
          a: "PHP Serialize handles serialized payloads like `a:1:{...}`, whereas this tool converts human-readable PHP source array literals (`['key' => 'val']`).",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["php-serialize", "php-editor", "json"],
    },
  },

  "csv-to-table": {
    zh: {
      metaTitle: "CSV/TSV转HTML表格与Markdown表格在线工具 - 支持Excel粘贴实时预览与LaTeX/ASCII导出",
      metaDescription:
        "纯前端 CSV/TSV 转 HTML <table>、Markdown 表格、ASCII 字符表格与 LaTeX tabular 工具，支持自动识别逗号/制表符/分号/竖线分隔符、直接从 Excel 复制粘贴、表格实时预览与一键美化样式导出。",
      intro: [
        "直接粘贴 CSV、TSV 或从 Excel / Google Sheets 复制的表格区域，工具自动探测分隔符（逗号、Tab、分号、竖线）并遵循 RFC 4180 引号转义规则，同步生成语义化 HTML `<table>`、GitHub Flavored Markdown 表格、ASCII 字符画表格与 LaTeX `tabular` 代码。",
        "下方提供实时渲染表格预览，支持切换首行表头、列对齐方式（左/中/右）、附带简洁 CSS 美化样式及单行 HTML 压缩。",
      ],
      useCases: [
        "把运营或财务发来的 CSV/Excel 数据快速转成可直接嵌入网页或邮件的 HTML `<table>`。",
        "将电子表格内容一键转为技术文档、README 或 PR 说明所需的 Markdown 表格。",
        "生成终端日志/注释使用的等宽 ASCII 表格或学术论文使用的 LaTeX 表格代码。",
      ],
      steps: [
        "粘贴 CSV/TSV 数据、从 Excel 直接复制粘贴，或点击“导入 CSV/TSV”读取本地文件。",
        "选择目标导出格式（HTML / Markdown / ASCII / LaTeX）与对齐、表头选项。",
        "检查下方表格实时预览后点击复制或下载生成的文件。",
      ],
      processingNote: "全部 CSV/TSV 解析与代码生成均在浏览器本地执行，不上传表格数据。",
      limits: [
        "预览区默认最多渲染前 100 行以保持页面流畅，代码输出区与导出文件保留全部行。",
      ],
      faq: [
        {
          q: "可以直接从 Excel 或飞书表格复制粘贴进来吗？",
          a: "可以。Excel 与在线表格复制后的剪贴板内容以制表符（Tab）分列，工具默认的“自动识别”模式会自动按 TSV 解析。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["table-json", "json-csv", "html-to-markdown"],
    },
    en: {
      metaTitle: "CSV / TSV to HTML & Markdown Table Converter Online - Live Preview, ASCII & LaTeX",
      metaDescription:
        "Convert CSV, TSV or pasted Excel cells into clean HTML <table>, GitHub Markdown, ASCII box or LaTeX tabular code locally with auto-delimiter detection and live table preview.",
      intro: [
        "Paste CSV, TSV or cells copied directly from Excel or Google Sheets to auto-detect delimiters and convert into semantic HTML `<table>`, Markdown (GFM), ASCII box tables or LaTeX `tabular` syntax.",
        "Configure header rows, column alignment, optional inline CSS styling and HTML minification with a live rendered table preview.",
      ],
      useCases: [
        "Embed spreadsheet data into web pages or newsletters as clean HTML tables.",
        "Turn CSV exports into Markdown tables for GitHub READMEs and docs.",
        "Format tabular data as monospaced ASCII tables or LaTeX code.",
      ],
      steps: [
        "Paste CSV/TSV text or import a local `.csv`/`.tsv` file.",
        "Select HTML, Markdown, ASCII or LaTeX output and adjust options.",
        "Inspect the live preview and copy or download the generated code.",
      ],
      processingNote: "All parsing and formatting run locally in your browser.",
      limits: [
        "The live HTML preview shows up to 100 rows for responsiveness while generated code includes all rows.",
      ],
      faq: [
        {
          q: "Can I paste directly from Excel or Google Sheets?",
          a: "Yes. Spreadsheet selections copy as tab-delimited text (TSV), which Auto Detect handles automatically.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["table-json", "json-csv", "html-to-markdown"],
    },
  },

  "html-to-js": {
    zh: {
      metaTitle: "HTML转JS与多语言字符串拼接在线工具 - document.writeln/模板字符串/SQL IN互转",
      metaDescription:
        "纯前端 HTML 转 JavaScript 与多语言字符串拼接工具，支持生成 document.writeln、ES6 模板字符串、数组 join、PHP、Python、Java StringBuilder、Go 及 SQL IN 列表，并支持 JS 字符串一键还原 HTML。",
      intro: [
        "需要将多行 HTML 片段、邮件模板或文本列表嵌入源码时，手动转义引号与换行既繁琐又容易出错。本工具支持一键将 HTML/多行文本转为 JS `document.writeln()`、ES6 模板字符串、数组 `.join('\\n')`、单引号拼接，以及 PHP、Python、Java `StringBuilder`、Go 与 SQL `IN ('a', 'b')` 格式。",
        "同时提供反向“JS 字符串 → 还原 HTML”功能，可将既有 `document.writeln` 或拼接字符串一键还原为可读 HTML。",
      ],
      useCases: [
        "将广告位或嵌入式组件 HTML 转换为可直接外链引入的 `document.writeln()` 脚本。",
        "将多行 SQL 模板、日志文本快速包装为 Java `StringBuilder`、Python 或 Go 字符串代码。",
        "把一批 ID 列表一键转为数据库查询语句所需的 `IN ('id1', 'id2', ...)` 子句。",
      ],
      steps: [
        "选择正向“HTML → 代码”或反向“JS 字符串 → HTML”。",
        "挑选目标语言与拼接形式，按需开启去首尾空白或忽略空行。",
        "实时查看并一键复制生成结果，也可点击“互换方向”验证还原效果。",
      ],
      processingNote: "所有字符转义与字符串拼接均在浏览器本地完成，不会上传代码片段。",
      limits: [
        "反向还原支持常见静态字符串字面量与 `document.write/writeln`，不执行动态 JS 表达式求值。",
      ],
      faq: [
        {
          q: "如何把一列订单号快速拼成 SQL 的 IN (...) 条件？",
          a: "将目标格式切换为“SQL · IN ('a', 'b', ...) 列表”，勾选“去除每行首尾空白”和“忽略空行”，粘贴多行数据即可自动转义单引号并输出标准 IN 子句。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["html-formatter", "javascript-formatter", "html-entity"],
    },
    en: {
      metaTitle: "HTML to JS & Multi-Language String Builder Online - Reverse JS to HTML",
      metaDescription:
        "Convert HTML or multiline text into JavaScript document.writeln, template literals, array join, PHP, Python, Java StringBuilder, Go or SQL IN clauses, and restore JS strings back to HTML.",
      intro: [
        "Escape and wrap HTML snippets or multiline text into ready-to-paste JavaScript (`document.writeln`, template literals, array `.join`), PHP, Python, Java `StringBuilder`, Go or SQL `IN (...)` clauses.",
        "Switch to reverse mode to extract clean HTML back out of existing `document.writeln` or concatenated JS strings.",
      ],
      useCases: [
        "Wrap HTML blocks into JavaScript template literals or `document.writeln` embed scripts.",
        "Generate properly escaped Java StringBuilder, Python or PHP string code.",
        "Turn line-separated IDs into a SQL `IN ('a', 'b')` clause in one click.",
      ],
      steps: [
        "Pick encode (HTML → Code) or decode (JS → HTML) mode.",
        "Select target language, variable name and line-trimming options.",
        "Copy the generated snippet immediately.",
      ],
      processingNote: "All escaping and string generation run locally in your browser.",
      limits: [
        "Reverse extraction parses static string literals and does not execute JavaScript code.",
      ],
      faq: [
        {
          q: "Can it build SQL IN clauses from a list of IDs?",
          a: "Yes—choose the SQL IN format, enable trim/skip empty lines, and paste one ID per line.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["html-formatter", "javascript-formatter", "html-entity"],
    },
  },

  "serial-number-generator": {
    zh: {
      metaTitle: "批量序列号与流水号生成器 - 订单号、激活码、兑换码/卡密在线生成与CSV导出",
      metaDescription:
        "纯前端批量序列号、流水号与随机兑换码生成器，支持自定义前后缀、日期占位符 {YYYY}{MM}{DD}、补零步长、Luhn 校验位与防混淆字符集卡密掩码（XXXX-XXXX），单批支持 10,000 条并导出 TXT/CSV/JSON。",
      intro: [
        "覆盖电商订单号、设备资产编号、活动优惠券与软件激活码两大高频场景：递增流水号模式支持 `{YYYY}{MM}{DD}` 日期动态占位、起始值、步长、补零宽度及可选 Luhn 校验位；随机激活码模式支持自定义掩码（`X`/`#`/`@`/`a`）与去除 `0/O/1/I/L` 防混淆安全字符集。",
        "采用浏览器加密随机源（Web Crypto CSPRNG）并支持严格去重，单次可批量生成多达 10,000 条并一键导出为 TXT、CSV 或 JSON。",
      ],
      useCases: [
        "为营销活动、会员卡或课程礼包批量生成不重复且不易看错的随机兑换码/卡密。",
        "生成带日期前缀和补零编号的测试订单号、批次号或资产标签流水号。",
        "为重要编号末尾自动附加 Luhn 校验位，降低人工抄录出错率。",
      ],
      steps: [
        "选择“递增流水号”或“随机激活码 / 兑换码”模式。",
        "配置前缀、后缀、编号步长或随机掩码与生成数量。",
        "点击“立即生成”，复制或导出为 TXT / CSV / JSON 文件。",
      ],
      processingNote: "所有随机卡密与流水号均在本地使用浏览器加密随机源生成，不会向任何服务器泄露。",
      limits: [
        "单次上限 10,000 条以保证浏览器流畅导出；若掩码组合空间小于请求数量，去重模式会按最大可用唯一数量输出。",
      ],
      faq: [
        {
          q: "为什么兑换码推荐使用“防混淆字符集”？",
          a: "去除数字 0 与字母 O、数字 1 与字母 I/L 后，用户肉眼阅读和手动输入激活码时的误输率可大幅降低。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["uuid", "password", "random-generator"],
    },
    en: {
      metaTitle: "Batch Serial Number & Promo Code Generator - Sequential IDs, License Keys & CSV",
      metaDescription:
        "Generate up to 10,000 sequential order/serial numbers (with date tokens & Luhn check digit) or CSPRNG unique promo/license keys with custom pattern masks and TXT/CSV/JSON export.",
      intro: [
        "Create formatted sequential serial/order IDs with dynamic date tokens (`{YYYY}`, `{MM}`, `{DD}`), custom start/step/zero-padding and optional Luhn check digits, or switch to Random Promo/License Codes with custom masks (`XXXX-XXXX-XXXX-XXXX`) and human-friendly charsets excluding ambiguous `0/O/1/I/L`.",
        "Powered by browser Web Crypto CSPRNG with strict deduplication and instant TXT, CSV and JSON export.",
      ],
      useCases: [
        "Generate unique coupon, voucher or software activation keys for campaigns.",
        "Create dated sequential batch IDs, invoice numbers or asset tags for testing.",
        "Export clean CSV lists directly into spreadsheets or databases.",
      ],
      steps: [
        "Select Sequential Serial IDs or Random License/Promo Codes.",
        "Configure prefix, suffix, mask or numeric step and batch count.",
        "Click Generate and copy or export as TXT, CSV or JSON.",
      ],
      processingNote: "All serials and random keys are generated locally using Web Crypto CSPRNG.",
      limits: [
        "Each batch generates up to 10,000 codes to keep browser memory responsive.",
      ],
      faq: [
        {
          q: "What does the Safe Uppercase charset exclude?",
          a: "It removes look-alike characters `0`, `O`, `1`, `I` and `L` so users rarely mistype printed or emailed codes.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["uuid", "password", "random-generator"],
    },
  },

  "emoji-picker": {
    zh: {
      metaTitle: "Emoji表情符号大全在线搜索与一键复制 - 含Unicode码点、HTML实体与CSS/JS转义",
      metaDescription:
        "纯前端常用 Emoji 表情符号大全，按笑脸、手势、动物自然、美食、旅行、办公科技、符号旗帜分类，支持中英文关键词检索、手势肤色切换、一键复制表情及查看 Unicode、HTML 实体、CSS 与 JS 转义编码。",
      intro: [
        "收录开发文档、社交媒体、GitHub Commit 与日常沟通最高频的 260+ Unicode Emoji 表情符号，按 9 大场景清晰分类，支持中英文双语模糊检索与手势肤色一键切换。",
        "点击任意 Emoji 即可立即复制并记入“最近复制”栏，上方详情面板同步展示其标准 Unicode 码点、HTML 十六进制/十进制实体、CSS 转义、ES6 `\\u{...}` 转义与 UTF-8 十六进制字节，方便前端与全栈直接粘贴到代码中。",
      ],
      useCases: [
        "写 Git Commit、GitHub README、更新日志或社交媒体文案时快速查找并复制合适的 Emoji。",
        "前端/客户端开发快速查询任意 Emoji 的 Unicode 码点、CSS `content` 转义与 HTML 实体。",
      ],
      steps: [
        "在搜索框输入中文或英文关键词（如“火箭”、“fire”、“点赞”），或点选分类标签。",
        "需要调整手势肤色时，点击右上角肤色圆点即时切换。",
        "点击任意 Emoji 卡片一键复制，并在详情栏复制对应编程转义码。",
      ],
      processingNote: "全部 Emoji 索引、搜索过滤与 Unicode 编码计算均在本地完成。",
      limits: [
        "Emoji 的实际图形样式取决于您当前操作系统与浏览器的系统表情字体（Apple / Windows / Android / Noto Color Emoji）。",
      ],
      faq: [
        {
          q: "如何在 CSS 伪元素 content 中安全使用 Emoji？",
          a: "点击目标 Emoji 后复制详情面板中的“CSS Escape”编码（如 `\\1F680`），粘贴至 `content: \"\\1F680\";` 即可避免文件编码异常。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["special-symbols", "unicode", "html-entity"],
    },
    en: {
      metaTitle: "Emoji Picker & Unicode Codepoint Lookup - Search, Skin Tones & HTML/CSS/JS Escape",
      metaDescription:
        "Search and copy 260+ categorized emojis in English or Chinese with skin tone modifiers, recent history, and instant Unicode, HTML entity, CSS escape, JS \\u{} and UTF-8 hex inspection.",
      intro: [
        "Browse and search 260+ essential emojis across 9 categories with instant click-to-copy, skin tone selectors and a recent-picks bar.",
        "Inspect exact Unicode codepoints, HTML hex/decimal entities, CSS escapes, ES6 `\\u{...}` escapes and UTF-8 bytes for any selected emoji.",
      ],
      useCases: [
        "Find and copy emojis quickly for Git commits, READMEs, changelogs and social posts.",
        "Get exact CSS, HTML entity or JavaScript Unicode escapes for code.",
      ],
      steps: [
        "Search by keyword or filter by category.",
        "Optionally select a skin tone modifier for gesture emojis.",
        "Click any emoji to copy it and view its developer escape codes above.",
      ],
      processingNote: "All search indexing and Unicode codepoint inspections run locally.",
      limits: [
        "Visual glyph rendering depends on your operating system's native emoji font.",
      ],
      faq: [
        {
          q: "How do I use an emoji safely in CSS content rules?",
          a: "Select the emoji and copy its CSS Escape value (for example `\\1F680`) into your stylesheet.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["special-symbols", "unicode", "html-entity"],
    },
  },

  "file-magic-bytes": {
    zh: {
      metaTitle: "文件真实格式识别与Magic Bytes文件魔数速查 - 本地检测二进制文件头与伪装后缀",
      metaDescription:
        "纯前端文件格式识别与 Magic Bytes 魔数对照工具，仅读取本地文件前 1 KB 字节头即可精准识别真实文件类型（PNG/JPEG/WebP/PDF/ZIP/SQLite/ELF/WASM/MP4 等）、检测后缀伪装并展示前 64 字节 Hex Dump。",
      intro: [
        "遇到无后缀文件、被改错扩展名的附件，或怀疑上传文件存在后缀伪装（例如把 EXE 改成 JPG）时，仅凭文件名无法判断真实类型。本工具在浏览器本地读取文件前 1 KB 原始二进制魔数（Magic Bytes），瞬间识别真实格式并高亮告警后缀不匹配。",
        "支持直接粘贴十六进制字节序列识别，同时内置 50+ 常见图片、归档、文档、音视频、可执行程序与字体 Magic Bytes 对照表供开发与安全人员检索。",
      ],
      useCases: [
        "快速鉴定丢失扩展名的未知文件或缓存文件到底是什么格式。",
        "安全排查与接口联调时检验文件头魔数，防范后缀伪装攻击。",
        "查阅 PNG、PDF、ZIP、GZIP、SQLite、WASM、ELF、Mach-O 等标准文件头字节特征。",
      ],
      steps: [
        "拖拽或选择本地任意文件（大文件也仅读取头部 1 KB，秒速完成），或直接输入 Hex 字节。",
        "查看识别出的真实格式、MIME Type、后缀匹配状态及前 64 字节 Hex Dump。",
        "切换到“Magic Bytes 魔数对照表”按分类或关键词检索标准文件头。",
      ],
      processingNote: "工具仅通过 File.slice(0, 1024) 在浏览器本地读取文件头部 1 KB，绝不上传文件内容。",
      limits: [
        "基于 ZIP 结构的格式（如 DOCX/XLSX/APK/JAR）共享相同的 `50 4B 03 04` 文件头，精确区分需进一步检查内部归档目录。",
        "纯文本格式（如 CSV/JSON/代码）没有固定二进制魔数，工具会基于 UTF-8 头部语法给出启发式判断。",
      ],
      faq: [
        {
          q: "检测几个 GB 的视频或镜像文件会卡顿吗？",
          a: "不会。工具只截取文件最前面的 1024 字节进行魔数匹配，无论文件是 10 KB 还是 20 GB 都能瞬间出结果。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["mime-type-lookup", "file-hash", "hex-codec"],
    },
    en: {
      metaTitle: "File Signature Detector & Magic Bytes Reference - Identify Real File Types Locally",
      metaDescription:
        "Identify any file's real format by reading its first 1 KB binary Magic Bytes locally in your browser, detect spoofed extensions, inspect a 64-byte hex dump and search 50+ signatures.",
      intro: [
        "Drop any local file—even without an extension or with a renamed extension—to inspect its binary file header (Magic Bytes), identify the true format, flag extension mismatches and view a 64-byte Hex/ASCII dump.",
        "Also supports pasting raw hex bytes and searching a curated 50+ Magic Bytes reference table covering images, archives, documents, media, executables and fonts.",
      ],
      useCases: [
        "Identify unknown or extensionless downloaded/cached files safely.",
        "Verify file upload headers and detect disguised or mismatched extensions.",
        "Look up standard binary signatures (PNG, PDF, ZIP, WASM, ELF, SQLite, MP4).",
      ],
      steps: [
        "Drop a local file or paste hex header bytes.",
        "Review the matched format, MIME type, mismatch warning and Hex Dump.",
        "Browse or search the Magic Bytes Reference Table tab.",
      ],
      processingNote: "Only the first 1 KB is read locally via File.slice; files are never uploaded.",
      limits: [
        "ZIP-based containers (DOCX, XLSX, APK, JAR) share the `50 4B 03 04` header and require archive entry inspection to differentiate.",
      ],
      faq: [
        {
          q: "Is it fast for multi-gigabyte files?",
          a: "Yes. The tool only reads the first 1,024 bytes of the file header, so inspection completes instantaneously regardless of total file size.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["mime-type-lookup", "file-hash", "hex-codec"],
    },
  },

  "disk-partition-calculator": {
    zh: {
      metaTitle: "硬盘整数分区计算器在线工具 - Windows NTFS/FAT32精准整数GB换算与多分区规划",
      metaDescription:
        "纯前端 Windows 硬盘整数分区计算器，支持 NTFS 柱面整数公式、FAT32 公式与 1024 MiB 换算，精准计算在磁盘管理中应输入的 MB 数值以显示完美整数 GB，并内置整盘实际可用容量多分区规划器。",
      intro: [
        "装机分盘时直接输入 `100 × 1024 = 102400 MB`，在 Windows 资源管理器中往往会显示为 `99.9 GB`。本工具内置经典的 NTFS 柱面整数分区公式与 FAT32 整数公式，输入目标 GB 即可给出应填写的精准 MB 数值。",
        "同时提供“整盘多分区规划器”，自动将硬盘厂商标称十进制容量（如 512GB / 1TB / 2TB）换算为系统实际可用 GiB，通过可视化进度条帮您规划 C/D/E 多盘容量并防止超额分配。",
      ],
      useCases: [
        "新装 Windows 10/11 系统或加装固态硬盘（SSD）分区时，让每个盘符显示整齐的整数 GB（如 100 GB、200 GB、500 GB）。",
        "提前规划 512GB / 1TB / 2TB 硬盘的多分区分配比例并查看剩余未分配空间。",
      ],
      steps: [
        "在顶部输入单个目标分区 GB，直接复制 NTFS 或 FAT32 对应的 MB 数值。",
        "如需整盘规划，在下方点选硬盘容量预设，增删各分区目标 GB 查看总分配条与逐盘 MB 数值。",
        "也可直接查阅底部的 20GB–1024GB 常用整数分区速查表。",
      ],
      processingNote: "全部柱面整数公式与容量换算均在浏览器本地完成。",
      limits: [
        "Windows 10/11 现代 GPT 分区使用 1 MiB 边界对齐，通常直接用 NTFS 柱面公式或稍大于 1024×G 的值即可显示整数 GB；系统安装时还会自动额外占用约 100–600 MB 的 EFI 与恢复分区。",
      ],
      faq: [
        {
          q: "为什么 1 TB 硬盘在电脑里只显示 931 GB？",
          a: "硬盘厂商按十进制（1 TB = 1000⁴ 字节）标称，而 Windows 按二进制 GiB（1024³ 字节）显示，1000⁴ ÷ 1024³ ≈ 931.32 GiB。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["storage-converter", "bandwidth-calculator", "unit-converter"],
    },
    en: {
      metaTitle: "Hard Disk Integer Partition Calculator - Windows NTFS/FAT32 Exact MB Planner",
      metaDescription:
        "Calculate the exact MB value to enter in Windows Disk Management so NTFS or FAT32 partitions display clean integer GB sizes, plus a multi-partition disk capacity planner.",
      intro: [
        "Entering `100 × 1024 = 102400 MB` in Windows often shows up as `99.9 GB` in File Explorer. This calculator computes exact NTFS cylinder-aligned MB, FAT32 MB and pure 1024 MiB values for any target GB size.",
        "Use the interactive multi-partition planner to convert vendor decimal drive sizes (512 GB, 1 TB, 2 TB) into actual usable GiB and allocate C:/D:/E: partitions without exceeding capacity.",
      ],
      useCases: [
        "Partition a new SSD or HDD during Windows setup so Explorer shows exact integer GB values.",
        "Plan multi-partition layouts while accounting for decimal-to-binary GiB capacity differences.",
      ],
      steps: [
        "Enter a single target GB value to copy its NTFS, FAT32 or exact MiB value.",
        "Use the Full Disk Planner to pick a disk preset and adjust each partition size.",
        "Reference the quick lookup table for common sizes from 20 GB to 1024 GB.",
      ],
      processingNote: "All partition math runs locally in your browser.",
      limits: [
        "Windows installation automatically reserves small EFI and recovery partitions (~100–600 MB) outside user drive letters.",
      ],
      faq: [
        {
          q: "Why does a 1 TB drive show about 931 GB in Windows?",
          a: "Drive manufacturers define 1 TB as 10^12 bytes, while Windows reports binary GiB (1024^3 bytes): 10^12 / 1024^3 ≈ 931.32 GiB.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["storage-converter", "bandwidth-calculator", "unit-converter"],
    },
  },

  "health-calculator": {
    zh: {
      metaTitle: "BMI与基础代谢率BMR/TDEE健康指数计算器 - 支持中国标准WS/T 428与WHO标准",
      metaDescription:
        "纯前端个人健康指数在线计算器，实时计算 BMI 身体质量指数（支持中国成人标准与 WHO 国际标准）、健康体重范围、Mifflin-St Jeor 与 Harris-Benedict 基础代谢率 BMR、每日总消耗 TDEE、减脂/增肌热量目标、三大营养素克数及腰臀比。",
      intro: [
        "输入性别、年龄、身高、体重与日常活动强度，一站式计算 BMI 指数、理想体重区间、基础代谢率（BMR）、每日总能量消耗（TDEE）、推荐饮水量及减脂/维持/增肌每日热量与蛋白质/碳水/脂肪克数。",
        "特别区分中国成人 BMI 标准（WS/T 428-2013：正常 18.5–23.9，超重 ≥24，肥胖 ≥28）与 WHO 国际标准，并支持选填腰围与臀围同步评估腰臀比（WHR）。",
      ],
      useCases: [
        "日常体检或身材管理时快速评估当前 BMI 所属区间及健康体重目标范围。",
        "制定科学减脂或增肌饮食计划时计算个人 BMR 基础代谢与 TDEE 每日热量缺口。",
        "通过腰臀比辅助评估中心型肥胖风险。",
      ],
      steps: [
        "填写性别、年龄、身高（cm）与体重（kg），选择日常运动强度与 BMI 标准。",
        "可选填写腰围与臀围以计算腰臀比（WHR）。",
        "实时查看 BMI 可视化标尺、BMR/TDEE、每日热量目标与营养素分配。",
      ],
      processingNote: "所有身体数据仅在您的浏览器本地计算，绝不上传或保存任何个人健康隐私信息。",
      limits: [
        "BMI 未区分肌肉量与体脂率，专业健身人群、青少年、孕妇及老年人应结合体成分仪或医生建议综合判断。",
        "计算结果仅供健康管理参考，不构成医疗诊断。",
      ],
      faq: [
        {
          q: "中国 BMI 标准与 WHO 国际标准有什么区别？",
          a: "东亚人群在相同 BMI 下体脂率相对偏高，因此中国成人标准（WS/T 428-2013）将正常上限设为 23.9、超重设为 24.0–27.9、肥胖设为 ≥28.0；WHO 标准对应为 24.9、25.0–29.9 和 ≥30.0。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["unit-converter", "basic-calculator", "timer-stopwatch"],
    },
    en: {
      metaTitle: "BMI, BMR & TDEE Health Calculator Online - WHO & Asian Standards + Macros",
      metaDescription:
        "Calculate BMI (WHO & China adult standards), healthy weight range, Mifflin-St Jeor & Harris-Benedict BMR, TDEE, daily fat-loss/maintenance/bulk calories, macros and waist-to-hip ratio locally.",
      intro: [
        "Compute your Body Mass Index (BMI) with a visual gauge under either WHO or Chinese adult cutoffs, healthy weight range, ideal weight, Basal Metabolic Rate (Mifflin-St Jeor & Harris-Benedict) and Total Daily Energy Expenditure (TDEE).",
        "Includes daily calorie targets for cutting, maintaining or lean bulking, balanced protein/carb/fat gram splits and optional Waist-to-Hip Ratio (WHR).",
      ],
      useCases: [
        "Track BMI and healthy target weight range under WHO or Asian standards.",
        "Calculate daily calorie and macro budgets for fat loss or muscle gain.",
        "Check Waist-to-Hip Ratio as an indicator of abdominal health.",
      ],
      steps: [
        "Enter gender, age, height (cm), weight (kg) and activity level.",
        "Optionally add waist and hip measurements for WHR.",
        "Review your BMI gauge, BMR, TDEE, calorie targets and macros instantly.",
      ],
      processingNote: "All health calculations run locally in your browser; personal data is never sent anywhere.",
      limits: [
        "BMI does not distinguish muscle mass from body fat and is intended for general wellness guidance rather than medical diagnosis.",
      ],
      faq: [
        {
          q: "Which BMR formula is more accurate?",
          a: "Mifflin-St Jeor is widely considered more accurate for modern populations, so TDEE and calorie targets default to it while also showing Harris-Benedict for comparison.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["unit-converter", "basic-calculator", "timer-stopwatch"],
    },
  },

  "image-rounded-corners": {
    zh: {
      metaTitle: "图片切圆角与圆形头像在线工具 - 支持四角独立半径、iOS超椭圆与透明PNG/WebP导出",
      metaDescription:
        "纯前端图片切圆角与圆形头像裁剪工具，支持自由圆角矩形（四角同步或独立调节）、正圆头像、iOS 超椭圆（Squircle）与胶囊形状，可选外描边与 1:1 居中裁剪，导出无损透明背景 PNG/WebP。",
      intro: [
        "无需打开 Photoshop 或 Figma，上传图片即可在浏览器本地实时切出平滑抗锯齿圆角、1:1 正圆头像、iOS 风格超椭圆（Squircle）App 图标或胶囊图。",
        "支持四角独立像素半径调节、自定义宽度与颜色的外描边边框、透明棋盘格/白底/深色底切换预览，以及无损透明 PNG、紧凑 WebP 或白底 JPEG 一键导出。",
      ],
      useCases: [
        "制作微信、GitHub、论坛或 PPT 汇报所需的透明底正圆头像与圆角配图。",
        "将方形产品图或 Logo 快速裁切为 iOS 风格超椭圆（Squircle）图标。",
        "给商品卡片或截图添加统一圆角与白色外描边边框。",
      ],
      steps: [
        "上传本地图片（或直接使用默认示例图体验效果）。",
        "选择形状模式（自由圆角 / 正圆头像 / 超椭圆 / 胶囊），调节圆角半径与描边。",
        "确认透明棋盘格预览无误后选择 PNG/WebP/JPEG 点击导出。",
      ],
      processingNote: "图片裁切、Canvas 路径蒙版与导出全部在本地浏览器完成，不上传任何图片。",
      limits: [
        "JPEG 格式本身不支持透明通道，选择 JPEG 导出时圆角外空白区域会自动填充为白色。",
      ],
      faq: [
        {
          q: "导出的圆角图片为什么在部分看图软件里显示黑底或白底？",
          a: "导出 PNG/WebP 时四个角是真正的 Alpha 全透明通道；某些看图软件默认用白底或黑底渲染透明像素，插入 PPT、网页或设计稿后即可看到透明效果。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["image-crop", "ico-generator", "image-convert"],
    },
    en: {
      metaTitle: "Online Image Rounded Corners & Circle Avatar Maker - Squircle & Transparent PNG",
      metaDescription:
        "Round image corners or cut perfect circle and iOS squircle avatars locally in your browser with independent corner radii, optional border stroke and lossless transparent PNG/WebP export.",
      intro: [
        "Clip any image into a rounded rectangle (uniform or independent corner radii), perfect circle avatar, iOS-style squircle icon or pill shape directly in your browser.",
        "Preview over checkerboard, light or dark backdrops, add an optional colored border, and export lossless transparent PNG, WebP or white-background JPEG.",
      ],
      useCases: [
        "Create transparent circle profile avatars for GitHub, Slack, slides or websites.",
        "Cut square icons into smooth iOS-style squircles.",
        "Add consistent rounded corners and clean borders to UI screenshots.",
      ],
      steps: [
        "Upload a local image or experiment with the built-in demo image.",
        "Pick a mask shape, adjust corner radius and optional border width/color.",
        "Choose PNG, WebP or JPEG and click Export Image.",
      ],
      processingNote: "All Canvas clipping and export run locally; images are never uploaded.",
      limits: [
        "JPEG does not support transparency, so corners outside the mask are filled with white when exporting JPEG.",
      ],
      faq: [
        {
          q: "Does it preserve transparent backgrounds?",
          a: "Yes. Exporting as PNG or WebP produces genuine alpha transparency outside the rounded or circular mask.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["image-crop", "ico-generator", "image-convert"],
    },
  },

  "signature-extractor": {
    zh: {
      metaTitle: "手写签名提取在线工具 - 纸质签名拍照去白底转透明背景电子签名PNG",
      metaDescription:
        "纯前端手写签名提取与去白底工具，上传白纸手写签名照片即可自动校准纸张亮度阈值去除背景阴影，支持边缘羽化抗锯齿、笔迹加深、重着色（纯黑/商务蓝黑/印章红）与自动裁切透明边距，一键导出透明 PNG 电子签名。",
      intro: [
        "在白纸上签字拍照后，上传即可自动识别纸面亮度并一键剥离灰白纸底，提取出干净、抗锯齿的透明背景电子签名 PNG，直接拖入 Word、WPS、PDF 电子合同或报销单即可无痕叠加。",
        "提供“自动去纸底校准”、边缘羽化平滑、笔迹加深力度、墨水重着色（保留原色/纯黑/商务蓝黑/签字蓝/朱红印章色）以及自动裁切多余透明白边功能，全程本地处理严保个人签名隐私。",
      ],
      useCases: [
        "将白纸手写签名拍照转为可直接插入 Word/PDF 合同与审批单的透明底电子签名。",
        "将红色印章、手绘线稿或黑白简笔画照片快速去底转为透明 PNG 素材。",
        "把偏淡或发灰的铅笔/圆珠笔签名照片一键加深并统一改为标准纯黑或商务蓝黑墨色。",
      ],
      steps: [
        "在光线均匀的白纸上签字并拍照，点击“上传手写签名照片”。",
        "微调去底亮度阈值、边缘羽化与笔迹加深滑块，按需选择纯黑或蓝黑墨水重着色。",
        "开启“自动裁切多余透明白边”后点击“导出透明 PNG”。",
      ],
      processingNote: "签名照片的像素提取、透明化与裁切全部在您的本地浏览器内存中完成，绝不上传云端，彻底保护个人笔迹隐私。",
      limits: [
        "若拍摄时纸面存在强烈单侧暗影或格子横线，建议先用图片裁剪切出签名区域，再调低去底阈值以获得最佳效果。",
        "输入图片单边超过 2200 px 时会自动等比缩放以保持滑块实时调节流畅。",
      ],
      faq: [
        {
          q: "上传个人手写签名照片安全吗？",
          a: "绝对安全。本工具是纯前端静态实现，所有像素运算均在您设备的浏览器内存中运行，不会向任何服务器上传或存储您的签名图片。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["image-crop", "image-watermark", "drawing-board"],
    },
    en: {
      metaTitle: "Handwritten Signature Extractor Online - Remove Paper Background to Transparent PNG",
      metaDescription:
        "Extract clean transparent PNG electronic signatures from paper photos locally in your browser with auto paper threshold calibration, smooth edge feathering, ink recoloring and auto-crop.",
      intro: [
        "Upload a photo of your handwritten signature on white paper to automatically remove the paper background and export a crisp, anti-aliased transparent PNG ready to insert into Word, PDFs or contracts.",
        "Fine-tune removal threshold, edge feathering, stroke darkness boost, ink recoloring (black, navy, blue, seal red or original) and automatic margin cropping—100% locally so your signature never leaves your device.",
      ],
      useCases: [
        "Turn a paper signature photo into a transparent PNG for PDF and Word documents.",
        "Clean up hand-drawn line art or ink stamps by removing white paper backgrounds.",
        "Darken faint pen strokes and recolor them into crisp black or navy ink.",
      ],
      steps: [
        "Upload a photo of your signature written on plain paper (or test with the demo).",
        "Adjust threshold, edge feathering, stroke darkness and ink color.",
        "Keep auto-crop enabled and click Export Transparent PNG.",
      ],
      processingNote: "All pixel extraction runs strictly locally in browser memory—your signature is never uploaded.",
      limits: [
        "Heavy uneven shadows or lined paper may require cropping close to the signature and lowering the threshold.",
        "Images larger than 2200 px on a side are downscaled proportionally for smooth real-time editing.",
      ],
      faq: [
        {
          q: "Is it safe to upload my personal handwritten signature?",
          a: "Yes. Everything is processed locally on your device using HTML5 Canvas; no image data is ever uploaded or stored on a server.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["image-crop", "image-watermark", "drawing-board"],
    },
  },
};
