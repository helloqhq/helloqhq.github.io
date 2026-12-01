export const BEJSON_TEN_SEO = {
  "sql-to-entity": {
    zh: {
      metaTitle: "SQL转实体类在线工具 - DDL建表语句转Java/Go/TS/C#/Python",
      metaDescription:
        "纯前端 SQL CREATE TABLE DDL 转实体类工具，支持 MySQL、PostgreSQL 与 SQLite 建表语句一键生成 Java（Lombok / JPA / MyBatis-Plus）、Go Struct、TypeScript、C# 与 Python Dataclass 代码。",
      intro: [
        "粘贴 MySQL、PostgreSQL 或 SQLite 的 CREATE TABLE 建表 DDL，即可在浏览器本地实时解析表名、字段类型、主键、空值约束与 COMMENT 注释，生成规范的后端实体类与前端类型定义。",
        "Java 输出支持 Lombok @Data、MyBatis-Plus（@TableName / @TableId / @TableField）、JPA（@Entity / @Column）与标准 POJO 四种风格，并可按需剥离 t_ / tbl_ 表前缀或附加 Swagger @Schema 注解。",
      ],
      useCases: [
        "后端新建数据表后，将数据库 DDL 快速转为 Spring Boot、MyBatis-Plus 或 Go GORM 实体模型，避免手工逐字段抄写。",
        "前后端联调时把建表 SQL 直接转为 TypeScript Interface，保证字段命名与可空类型与数据库一致。",
        "同时粘贴多张表的 CREATE TABLE 脚本，批量生成整套实体代码并一键下载。",
      ],
      steps: [
        "在顶部切换目标语言（Java / Go / TypeScript / C# / Python），按需调整表前缀移除规则或注解风格。",
        "在左侧粘贴 CREATE TABLE DDL 语句或导入 .sql 文件，也可点击“加载示例”预览格式。",
        "在右侧实时核对生成的实体类代码，点击复制或下载对应源码文件。",
      ],
      processingNote:
        "SQL 词法解析与代码生成全部在浏览器本地完成，不会向任何服务器发送数据库表结构。",
      limits: [
        "单次最多解析 200,000 字符、50 张表与 500 个字段。",
        "仅解析 CREATE TABLE 与 PostgreSQL COMMENT ON 语句，不执行 SQL 查询，也不校验线上数据库真实连接。",
      ],
      faq: [
        {
          q: "支持哪些数据库方言的建表语句？",
          a: "支持常见的 MySQL（反引号与内联 COMMENT）、PostgreSQL（双引号、SERIAL/TIMESTAMPTZ 与 COMMENT ON）及 SQLite DDL 语法。",
        },
        {
          q: "DECIMAL 与 BIGINT 会映射成什么类型？",
          a: "在 Java 中 DECIMAL 默认映射为 BigDecimal、BIGINT 映射为 Long；TypeScript 中 BIGINT 映射为 number | string 以避免精度丢失。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["json-to-sql", "sql-formatter", "json-java"],
    },
    en: {
      metaTitle: "SQL to Entity Generator Online - DDL to Java, Go, TypeScript, C#, Python",
      metaDescription:
        "Convert MySQL, PostgreSQL, and SQLite CREATE TABLE DDL into Java (Lombok, JPA, MyBatis-Plus), Go structs, TypeScript interfaces, C# classes, or Python dataclasses locally in your browser.",
      intro: [
        "Paste MySQL, PostgreSQL, or SQLite CREATE TABLE DDL to parse columns, primary keys, nullability, and comments locally and generate clean entity definitions in real time.",
        "Java output supports Lombok @Data, MyBatis-Plus, JPA @Entity, and plain POJO styles with optional prefix stripping and Swagger @Schema annotations.",
      ],
      useCases: [
        "Turn database schema scripts into Spring Boot, MyBatis-Plus, or Go GORM models without manual boilerplate.",
        "Generate TypeScript interfaces directly from SQL DDL to keep frontend types aligned with database columns.",
        "Process multi-table DDL files in one pass inside your browser.",
      ],
      steps: [
        "Choose a target language (Java, Go, TypeScript, C#, or Python) and adjust prefix or annotation options.",
        "Paste CREATE TABLE SQL on the left or import a .sql file.",
        "Copy or download the generated entity code on the right.",
      ],
      processingNote:
        "All DDL parsing and code generation run locally in your browser; schemas are never uploaded.",
      limits: [
        "Supports up to 200,000 characters, 50 tables, and 500 columns per run.",
        "Parses CREATE TABLE and PostgreSQL COMMENT ON statements only without executing queries.",
      ],
      faq: [
        {
          q: "Which SQL dialects are supported?",
          a: "Common MySQL, PostgreSQL, and SQLite CREATE TABLE syntax including comments, unsigned integers, and table-level primary keys.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["json-to-sql", "sql-formatter", "json-java"],
    },
  },
  "php-serialize": {
    zh: {
      metaTitle: "PHP序列化与反序列化在线工具 - PHP Serialize转JSON",
      metaDescription:
        "纯前端 PHP serialize() 与 unserialize() 在线双向转换工具，按 UTF-8 字节长度精确解析 s:<len> 中文字符串、索引/关联数组与 O: 类对象结构，并支持一键与 JSON 互转。",
      intro: [
        "在调试 Redis 缓存、WordPress wp_options、Laravel 队列或老系统数据库字段时，经常会遇到 a:2:{s:4:\"name\";...} 形式的 PHP 序列化字符串。本工具可在浏览器内将其反序列化为格式化 JSON，或把 JSON 重新编码为标准 PHP serialize() 字符串。",
        "解析器严格按 UTF-8 字节数切片读取 PHP 字符串长度，彻底避免中文或多字节字符导致的偏移错位问题。",
      ],
      useCases: [
        "查看 Redis 或 MySQL 中保存的 PHP 序列化配置与会话缓存数据。",
        "修改反序列化后的 JSON 字段，再一键重新序列化写回测试环境。",
        "检查 PHP O: 类对象或混合关联/索引数组的结构。",
      ],
      steps: [
        "在左侧粘贴 PHP serialize 字符串并点击“PHP 反序列化 → JSON”，或在右侧粘贴 JSON 点击“JSON → PHP 序列化”。",
        "按需勾选是否保留 __phpClass 对象类名或将纯数字键编码为 PHP 整型键。",
        "复制或下载转换后的 JSON / PHP 文本。",
      ],
      processingNote:
        "解析与序列化完全基于本地 UTF-8 字节流解析器完成，不会把缓存或会话数据上传到外部服务器，也不会执行 PHP 代码。",
      limits: [
        "单次输入上限 200,000 字符、最大 64 层嵌套与 50,000 个节点。",
        "PHP 关联数组与对象均映射为 JSON 键值对；循环引用（r:/R:）暂不支持。",
      ],
      faq: [
        {
          q: "为什么有些 JS 工具反序列化含中文的 PHP 字符串会报错？",
          a: "PHP serialize() 中 s:<长度> 记录的是 UTF-8 字节长度而非字符个数（一个中文占 3 字节）。本工具以 UTF-8 字节偏移解析，因此可准确处理中文和 Emoji。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["php-editor", "json", "base64"],
    },
    en: {
      metaTitle: "PHP Serialize & Unserialize Converter Online - PHP to JSON",
      metaDescription:
        "Bidirectional PHP serialize() and unserialize() to JSON converter running locally in your browser with exact UTF-8 byte-length handling for strings, arrays, and PHP objects.",
      intro: [
        "Inspect PHP serialized payloads from Redis, WordPress, or database columns by converting them into readable JSON, or serialize JSON back into PHP format locally.",
        "String lengths in s:<len>:\"...\"; are decoded strictly by UTF-8 byte length so multibyte characters never misalign offsets.",
      ],
      useCases: [
        "Decode PHP serialized cache or session payloads into formatted JSON.",
        "Edit structured JSON and re-serialize it for local testing.",
      ],
      steps: [
        "Paste a PHP serialized string on the left or JSON on the right.",
        "Click Unserialize → JSON or JSON → Serialize.",
        "Copy or download the converted result.",
      ],
      processingNote:
        "All parsing runs locally in your browser without executing PHP or uploading session data.",
      limits: [
        "Up to 200,000 characters, 64 nesting levels, and 50,000 nodes; backreferences (r:/R:) are not supported.",
      ],
      faq: [
        {
          q: "How are multibyte UTF-8 strings handled?",
          a: "The parser operates on UTF-8 byte arrays so declared byte lengths match PHP's native strlen behavior.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["php-editor", "json", "base64"],
    },
  },
  "hex-codec": {
    zh: {
      metaTitle: "Hex十六进制编解码在线工具 - 16进制与字符串互转",
      metaDescription:
        "纯前端十六进制（Hex）与文本字符串双向互转工具，支持 UTF-8、GBK 与 ISO-8859-1 字符集，支持空格、0x、\\x 分隔与大小写切换及字节数统计。",
      intro: [
        "将文本按指定字符集（UTF-8、GBK 或 Latin1）编码为十六进制字节流，或将各种分隔格式（空格、无分隔、0x、\\x、冒号）的十六进制串还原为可读文本。",
        "相比普通仅支持 ASCII 码点的转换器，本工具支持完整多字节 UTF-8 与 GBK 中文编码，适合网络抓包、串口通信与乱码排查。",
      ],
      useCases: [
        "把 Wireshark / Tcpdump 或嵌入式日志中的 Hex 字节流还原为 UTF-8 或 GBK 中文文本。",
        "生成带 0x 或 \\x 转义前缀的字节序列用于 C/Python/JS 测试用例。",
      ],
      steps: [
        "选择目标字符集（UTF-8 / GBK / Latin1）、分隔符与前缀大小写格式。",
        "输入文本或十六进制字节流，点击“文本 → Hex”或“Hex → 文本”。",
        "查看字节与字符统计并复制输出结果。",
      ],
      processingNote:
        "全部编码与字节解码均在浏览器本地完成，不会向服务器发送任何调试报文。",
      limits: [
        "单次文本输入上限 200,000 字符；解码要求有效十六进制字符数为偶数。",
      ],
      faq: [
        {
          q: "解码时是否需要手动删掉 0x 或空格？",
          a: "不需要。解码会自动清理空格、换行、逗号、冒号、0x 与 \\x 前缀后再校验并还原字节。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["ascii-converter", "base64", "unicode"],
    },
    en: {
      metaTitle: "Hex String Converter Online - Text to Hex & Hex to Text",
      metaDescription:
        "Convert text to hexadecimal bytes and hex strings back to text in your browser with UTF-8, GBK, and ISO-8859-1 support plus flexible separators (space, 0x, \\x).",
      intro: [
        "Encode strings into hexadecimal bytes or decode hex dumps back into readable text using UTF-8, GBK, or Latin1.",
        "Decoding automatically strips spaces, colons, commas, 0x, and \\x prefixes while validating even byte lengths.",
      ],
      useCases: [
        "Decode packet captures or serial logs into readable UTF-8 or GBK text.",
        "Format byte arrays with 0x or \\x escapes for code fixtures.",
      ],
      steps: [
        "Pick the charset, separator, and prefix style.",
        "Enter text or hex bytes and click Text → Hex or Hex → Text.",
        "Review byte counts and copy the result.",
      ],
      processingNote:
        "All conversions run locally in your browser without uploading payloads.",
      limits: [
        "Up to 200,000 characters; hex decoding requires an even number of hex digits.",
      ],
      faq: [],
      faqSchema: false,
      relatedToolIds: ["ascii-converter", "base64", "unicode"],
    },
  },
  "base58-codec": {
    zh: {
      metaTitle: "Base58 / Base62 编解码在线工具 - Base58Check与短链ID转换",
      metaDescription:
        "纯前端 Base58（Bitcoin / IPFS / Flickr）、Base58Check（双 SHA-256 校验码）与 Base62（字节流 / 雪花大整数短链编码）双向编解码工具。",
      intro: [
        "Base58 剔除了容易混淆的 0、O、I、l 等字符，广泛用于比特币地址、IPFS CID 与密钥编码；Base58Check 在此基础上附加 4 字节双 SHA-256 校验码以防输入错误。",
        "工具同时提供 Base62 字节流与十进制大整数（如雪花 ID 转短链接）双向转换，基于 BigInt 精确计算，严格保留前导零字节。",
      ],
      useCases: [
        "验证或生成 Base58 / Base58Check 编码，核对前导 0x00 字节对应的 '1' 字符。",
        "将 64 位雪花 ID 或超大订单号压缩为紧凑的 Base62 短链标识并反向还原。",
      ],
      steps: [
        "选择编码方案（Base58 / Base58Check / Base62 字节 / Base62 大整数）及输入格式（UTF-8 或 Hex）。",
        "输入原始数据或编码串，点击“编码”或“解码”。",
        "核对结果或一键交换输入输出进行往返验证。",
      ],
      processingNote:
        "Base58/Base62 计算与 Web Crypto SHA-256 校验全部在浏览器本地完成，不上传任何密钥或地址。",
      limits: [
        "单次字节输入上限 64 KB；Base58Check 需浏览器支持 Web Crypto SHA-256。",
      ],
      faq: [
        {
          q: "Base58 和 Base64 有什么区别？",
          a: "Base58 去除了视觉易混字符 0/O/I/l 以及 + 和 / 符号，更适合人工抄写和 URL 场景；Base62 则保留 0-9A-Za-z 共 62 个字符常用于短链生成。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["base64", "base32", "hex-codec"],
    },
    en: {
      metaTitle: "Base58, Base58Check & Base62 Encoder / Decoder Online",
      metaDescription:
        "Encode and decode Base58 (Bitcoin / Flickr alphabets), Base58Check (double SHA-256 checksum), and Base62 (bytes or BigInt short IDs) locally in your browser.",
      intro: [
        "Base58 avoids visually ambiguous characters (0, O, I, l) and preserves leading zero bytes, while Base58Check appends a 4-byte double SHA-256 checksum.",
        "Base62 mode supports both arbitrary byte payloads and large decimal integers (such as Snowflake IDs for short URLs) using exact BigInt arithmetic.",
      ],
      useCases: [
        "Encode or verify Base58 / Base58Check identifiers locally.",
        "Convert large numeric IDs to compact Base62 short codes and back.",
      ],
      steps: [
        "Select Base58, Base58Check, or Base62 mode and your input format.",
        "Paste input and click Encode or Decode.",
        "Copy or swap the output for round-trip checks.",
      ],
      processingNote:
        "All encoding and double SHA-256 checksum checks run locally in your browser.",
      limits: [
        "Maximum payload size is 64 KB per run.",
      ],
      faq: [],
      faqSchema: false,
      relatedToolIds: ["base64", "base32", "hex-codec"],
    },
  },
  "file-base64": {
    zh: {
      metaTitle: "任意文件与Base64互转在线工具 - Base64还原文件下载",
      metaDescription:
        "支持任意本地文件（字体 woff2/ttf、音频、PDF、SVG、二进制）转 Base64 / Data URI / CSS @font-face，以及粘贴 Base64 自动识别 Magic Bytes 文件头并还原下载。",
      intro: [
        "不仅支持图片，还支持字体文件（WOFF2 / WOFF / TTF / OTF）、音频（MP3 / WAV）、PDF、ZIP、SVG 等任意二进制文件在浏览器本地编码为 Base64 或 Data URI。",
        "切换到“Base64 还原为文件”后，工具会读取解码后字节的 Magic Bytes 文件魔数，自动推断真实 MIME 类型与扩展名，支持图片/文本即时预览和一键下载还原。",
      ],
      useCases: [
        "将小型图标字体（woff2）、SVG 或音频转为 Data URI 内嵌到 CSS / HTML 单页应用中。",
        "把接口抓包或日志中的 Base64 字符串直接还原成 PDF、压缩包或图片文件查看。",
      ],
      steps: [
        "在“任意文件 → Base64”标签拖入本地文件，选择 Data URI、纯 Base64 或 CSS @font-face 等输出模板。",
        "或在“Base64 还原为文件”标签粘贴 Base64 字符串，点击“识别并还原文件”预览并下载。",
      ],
      processingNote:
        "文件读取、Base64 编解码与 Magic Bytes 识别全部在浏览器内存完成，文件不上传至任何服务器。",
      limits: [
        "单个文件编码上限 10 MB，以防超大字符串导致浏览器标签页卡顿。",
        "纯 Base64 无扩展名声明时，依据常见文件魔数启发式识别 MIME，未知二进制默认导出为 .bin。",
      ],
      faq: [
        {
          q: "没有 data:xxx;base64, 前缀的纯 Base64 能还原成正确格式吗？",
          a: "可以。工具会检测解码后的文件头 Magic Bytes，自动识别 PNG、JPEG、GIF、WebP、PDF、ZIP、MP3、WOFF2、SVG、JSON 等常见格式并补全扩展名。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["image-base64", "base64", "file-hash"],
    },
    en: {
      metaTitle: "File to Base64 & Base64 to File Converter Online",
      metaDescription:
        "Convert any local file (fonts, audio, PDF, SVG, binaries) to Base64, Data URI, or CSS @font-face, and decode Base64 back to downloadable files with automatic Magic Bytes MIME detection.",
      intro: [
        "Encode arbitrary local files up to 10 MB into Base64, Data URIs, or ready-to-paste CSS/HTML snippets right in your browser.",
        "When decoding Base64 back into a file, the tool inspects Magic Bytes signatures to detect the true MIME type and file extension automatically.",
      ],
      useCases: [
        "Embed small WOFF2 fonts, audio clips, or SVGs directly into CSS or single-file HTML apps.",
        "Restore raw Base64 blobs from API logs back into downloadable PDFs, ZIPs, or images.",
      ],
      steps: [
        "Drop a file in File → Base64 and pick your preferred output template.",
        "Or paste Base64 / Data URI in Base64 → File, click Detect & Decode File, and download.",
      ],
      processingNote:
        "Files and Base64 payloads stay completely inside your browser memory and are never uploaded.",
      limits: [
        "File size is capped at 10 MB to keep browser rendering responsive.",
      ],
      faq: [],
      faqSchema: false,
      relatedToolIds: ["image-base64", "base64", "file-hash"],
    },
  },
  "bcrypt-tool": {
    zh: {
      metaTitle: "Bcrypt加密与密码校验在线工具 - Cost Factor盐值生成",
      metaDescription:
        "纯前端 Bcrypt 密码哈希生成与验证工具，兼容 $2b$、$2a$ 与 $2y$ 版本，可自定义 Cost Factor（4–12 轮），本地使用 Blowfish EksBlowfishSetup 运算并校验密码是否匹配。",
      intro: [
        "在浏览器本地生成标准 Bcrypt 密码哈希（支持 $2b$、$2a$ 与 PHP password_hash 常用的 $2y$ 前缀），并可自由调节 Cost Factor（计算轮数 2^N，4–12 轮）。",
        "右侧校验面板支持对比明文密码与任意 Bcrypt Hash 是否匹配，并拆解展示版本前缀、Cost 轮数与 22 位随机盐值。",
      ],
      useCases: [
        "后端开发或测试时快速生成管理员初始化密码的 Bcrypt 密文写入数据库。",
        "排查登录密码校验失败问题，验证明文与库中存储的 $2a$/$2b$/$2y$ 哈希是否匹配。",
      ],
      steps: [
        "在左侧输入明文密码，选择版本前缀与 Cost Factor（默认 8–10），点击“生成 Bcrypt Hash”。",
        "在右侧输入待验证的明文与 Bcrypt Hash，点击“立即校验”查看匹配结果与耗时。",
      ],
      processingNote:
        "Bcrypt 随机盐值生成（Web Crypto getRandomValues）与 EksBlowfish 密钥派生全部在您的浏览器本地执行，绝不上传明文密码。",
      limits: [
        "遵循 Bcrypt 规范，密码超过 72 字节 UTF-8 时仅前 72 字节参与哈希运算。",
        "为防止浏览器主线程长时间阻塞，前端生成限制 Cost Factor 为 4–12，校验上限为 15。",
      ],
      faq: [
        {
          q: "为什么同一密码每次生成的 Bcrypt Hash 都不一样？",
          a: "因为每次加密都会通过 crypto.getRandomValues 生成全新的 16 字节随机盐值并嵌入密文中，校验时会从 Hash 中自动提取该盐值重新计算。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["hash", "password", "rsa-tool"],
    },
    en: {
      metaTitle: "Bcrypt Hash Generator & Password Verifier Online",
      metaDescription:
        "Generate and verify Bcrypt password hashes ($2b$, $2a$, $2y$) locally in your browser with configurable cost factor (rounds 4–12) and zero server uploads.",
      intro: [
        "Create standard Bcrypt password hashes locally using EksBlowfishSetup and crypto.getRandomValues, supporting $2b$, $2a$, and $2y$ prefixes.",
        "Verify candidate passwords against existing Bcrypt hashes and inspect embedded version, cost rounds, and 22-character salts.",
      ],
      useCases: [
        "Generate seed password hashes for local databases or integration tests.",
        "Verify whether a plaintext password matches a stored Bcrypt hash.",
      ],
      steps: [
        "Enter a plaintext password, pick a prefix version and cost factor, and click Generate Hash.",
        "Use the right panel to verify a password against any Bcrypt hash.",
      ],
      processingNote:
        "All password hashing and verification execute strictly inside your browser without network requests.",
      limits: [
        "Passwords are truncated at 72 UTF-8 bytes per the Bcrypt specification; generation cost is capped at 12 in-browser.",
      ],
      faq: [],
      faqSchema: false,
      relatedToolIds: ["hash", "password", "rsa-tool"],
    },
  },
  "crc-calculator": {
    zh: {
      metaTitle: "CRC32 / CRC16 校验计算器在线工具 - Modbus / CCITT / 文件CRC",
      metaDescription:
        "在线计算 CRC-32、CRC-32C（Castagnoli）、CRC-16/MODBUS、CCITT-FALSE、XMODEM 与 IBM（ARC），支持 UTF-8 文本、Hex 字节流与本地文件校验。",
      intro: [
        "一次性计算常用 6 种循环冗余校验值：CRC-32（IEEE 802.3）、CRC-32C（Castagnoli）、CRC-16/MODBUS、CRC-16/CCITT-FALSE、CRC-16/XMODEM 与 CRC-16/IBM。",
        "支持 UTF-8 文本、十六进制字节流（自动忽略空格与 0x）以及本地文件输入，同时输出 0x 十六进制与无符号十进制结果。",
      ],
      useCases: [
        "嵌入式、PLC 与物联网 Modbus RTU 串口协议帧校验码计算与核对。",
        "后端分库分表路由调试时核对 CRC32 取模数值，或快速核对本地固件文件 CRC32。",
      ],
      steps: [
        "选择输入模式（UTF-8 文本或 Hex 字节），输入数据或点击“计算本地文件 CRC”。",
        "在结果表格中对照多标准算法的 Hex 与十进制值，点击对应按钮一键复制。",
      ],
      processingNote:
        "所有查表法 CRC 计算均在浏览器本地完成，文件和报文不会上传。",
      limits: [
        "文本输入上限 500,000 字符，本地文件上限 50 MB。",
      ],
      faq: [
        {
          q: "不同 CRC-16 算法（如 MODBUS 和 XMODEM）结果为什么不同？",
          a: "它们使用的生成多项式、初始值（0xFFFF vs 0x0000）以及输入输出位序反转（RefIn/RefOut）参数不同，表格中已列出每种算法的核心参数供核对。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["file-hash", "hash", "hex-codec"],
    },
    en: {
      metaTitle: "CRC32 & CRC16 Checksum Calculator Online (MODBUS / CCITT / XMODEM)",
      metaDescription:
        "Calculate CRC-32, CRC-32C, CRC-16/MODBUS, CCITT-FALSE, XMODEM, and IBM checksums locally for UTF-8 text, hex byte streams, or files.",
      intro: [
        "Compute six standard CRC-32 and CRC-16 variants side by side from UTF-8 text, hex byte streams, or local files up to 50 MB.",
        "Displays uppercase/prefixed Hex and unsigned decimal integers alongside polynomial and reflection parameters.",
      ],
      useCases: [
        "Verify Modbus RTU and embedded serial protocol frame checksums.",
        "Check CRC-32 sharding keys or local binary file checksums.",
      ],
      steps: [
        "Choose Text or Hex input mode, enter data, or pick a local file.",
        "Copy the Hex or decimal checksum for the desired CRC variant.",
      ],
      processingNote:
        "All checksum calculations run locally in your browser without file uploads.",
      limits: [
        "Up to 500,000 text characters or 50 MB per local file.",
      ],
      faq: [],
      faqSchema: false,
      relatedToolIds: ["file-hash", "hash", "hex-codec"],
    },
  },
  "ua-parser": {
    zh: {
      metaTitle: "UserAgent在线解析分析工具 - 浏览器内核系统与设备识别",
      metaDescription:
        "纯前端 User-Agent 字符串解析器，精准识别浏览器及版本、渲染引擎（Blink/WebKit/Gecko）、操作系统（Windows/macOS/iOS/Android/HarmonyOS）、设备类型与爬虫标识，支持批量解析。",
      intro: [
        "粘贴任意 HTTP 请求日志或移动端 WebView 的 User-Agent 字符串，快速拆解出浏览器名称与版本号、渲染引擎、操作系统、设备类型（桌面/手机/平板/爬虫/CLI）及 CPU 架构。",
        "内置当前浏览器 UA 一键读取、微信/鸿蒙/iOS/爬虫常见预设样本，并支持切换至“批量多行解析”模式一次性分析最多 200 条 UA 日志。",
      ],
      useCases: [
        "前端兼容性排障或灰度埋点分析时，快速确认用户的系统版本、微信内核或 Chrome 主版本号。",
        "日志审计与反爬排查时批量识别 Googlebot、Bytespider 等爬虫或 curl/Postman 请求客户端。",
      ],
      steps: [
        "点击“读取当前浏览器 UA”、选择预设样本，或粘贴自定义 User-Agent 字符串。",
        "查看结构化卡片与 Token 拆解标签；如需分析多条日志，切换“批量多行解析”模式。",
      ],
      processingNote:
        "User-Agent 解析规则全部在浏览器本地运行，不上传访问日志。",
      limits: [
        "单条 UA 上限 4,000 字符，批量模式最多支持 200 行。",
        "基于标准 UA 特征词匹配；若客户端开启 UA-CH 降级冻结（User-Agent Reduction），系统/设备细节可能仅显示通用平台信息。",
      ],
      faq: [
        {
          q: "为什么 Windows 11 的 UA 仍显示 Windows NT 10.0？",
          a: "微软与主流浏览器为保持向后兼容，在 Windows 10 和 Windows 11 上均沿用 Windows NT 10.0 标识，因此工具会标注为 10 / 11。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["ua-generator", "ip-info", "header-formatter"],
    },
    en: {
      metaTitle: "User-Agent Parser Online - Inspect Browser, Engine, OS & Device",
      metaDescription:
        "Parse User-Agent strings locally in your browser to identify browser version, rendering engine, OS (Windows, macOS, iOS, Android, HarmonyOS), device type, architecture, and bots.",
      intro: [
        "Break down User-Agent strings into browser name/version, rendering engine (Blink, WebKit, Gecko), operating system, device type, CPU architecture, and product tokens.",
        "Supports one-click reading of your current browser UA plus batch multiline parsing for up to 200 log lines.",
      ],
      useCases: [
        "Inspect mobile WebView, WeChat, iOS, or HarmonyOS browser versions during debugging.",
        "Classify crawlers, API clients, and desktop/mobile traffic from server logs.",
      ],
      steps: [
        "Paste a User-Agent string, load your browser UA, or switch to Batch mode.",
        "Review parsed cards and copy the structured JSON output.",
      ],
      processingNote:
        "All User-Agent parsing executes locally in your browser without sending logs anywhere.",
      limits: [
        "Up to 4,000 characters per UA and 200 lines in batch mode.",
      ],
      faq: [],
      faqSchema: false,
      relatedToolIds: ["ua-generator", "ip-info", "header-formatter"],
    },
  },
  "css-flex-generator": {
    zh: {
      metaTitle: "CSS Flex布局可视化生成器 - Flexbox在线调试工具",
      metaDescription:
        "在线 CSS Flexbox 布局可视化编辑与代码生成器，支持调节容器 flex-direction、justify-content、align-items、flex-wrap、gap 及子元素 flex/order/align-self，实时预览并一键复制 CSS。",
      intro: [
        "通过直观的交互面板实时调节 Flexbox 容器属性与单个子元素属性，右侧画布即时渲染排布效果，无需反复刷新页面试错。",
        "内置“水平垂直居中”“导航栏两端对齐”“多行流式卡片”等常见布局预设，支持增删最多 12 个子元素并导出规范 CSS 与 HTML 结构。",
      ],
      useCases: [
        "快速验证复杂多行 Flex 换行对齐（align-content 与 align-items 差异）及 gap 间距表现。",
        "调试单个子项的 flex-grow、flex-shrink、flex-basis 伸缩比例或 order 排序。",
      ],
      steps: [
        "选择布局预设或调节左侧容器属性（flex-direction / justify-content / align-items / flex-wrap / gap）。",
        "点击预览区中的任意子项卡片，单独调整其 flex-grow、flex-shrink、flex-basis 与 align-self。",
        "切换 CSS 或 HTML 标签页，一键复制生成代码粘贴到项目中。",
      ],
      processingNote:
        "布局渲染与 CSS 生成全部在浏览器本地完成。",
      limits: [
        "交互画布最多支持 12 个子元素，方便在桌面与移动端视口清晰预览。",
      ],
      faq: [
        {
          q: "为什么 align-content 选项有时是禁用状态？",
          a: "CSS 规范中 align-content 仅在多行弹性容器（flex-wrap 为 wrap 或 wrap-reverse）中生效，单行 nowrap 状态下不起作用。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["css-formatter", "css-shadow-glass", "gradient-generator"],
    },
    en: {
      metaTitle: "CSS Flexbox Visual Generator Online - Interactive Flex Layout Builder",
      metaDescription:
        "Visually configure CSS Flexbox container and item properties (flex-direction, justify-content, align-items, flex-wrap, gap, flex-grow/shrink/basis, align-self) and copy clean CSS/HTML.",
      intro: [
        "Experiment with CSS Flexbox container and per-item properties interactively, preview alignment changes live, and export clean CSS and HTML markup.",
      ],
      useCases: [
        "Prototype centered layouts, navbars, and wrapping card grids visually.",
        "Test flex-grow, flex-shrink, flex-basis, and align-self behavior on individual items.",
      ],
      steps: [
        "Pick a layout preset or adjust container properties on the left.",
        "Click any flex item in the stage to customize its item-level flex rules.",
        "Copy the generated CSS or HTML code.",
      ],
      processingNote:
        "All layout rendering and code generation run locally in your browser.",
      limits: [
        "Preview stage supports up to 12 flex items.",
      ],
      faq: [],
      faqSchema: false,
      relatedToolIds: ["css-formatter", "css-shadow-glass", "gradient-generator"],
    },
  },
  "css-shadow-glass": {
    zh: {
      metaTitle: "CSS毛玻璃、多层阴影与圆角生成器 - Glassmorphism & Box-Shadow",
      metaDescription:
        "三合一 CSS 视觉效果生成器：支持 Glassmorphism 毛玻璃（backdrop-filter blur/saturate）、多层 box-shadow 叠加与四角独立 border-radius，支持多种背景画布实时预览与 CSS 导出。",
      intro: [
        "将前端高频使用的三项视觉调参工具集成在同一工作区：毛玻璃效果（backdrop-filter: blur + saturate 半透明边框）、多层 box-shadow 阴影叠加（支持内阴影 inset）以及四角独立 border-radius 圆角调节。",
        "提供炫彩渐变、浅色、深色三种预览画布切换，方便真实评估毛玻璃透视质感与深浅底色下的阴影层次。",
      ],
      useCases: [
        "调试现代卡片、弹窗或悬浮导航栏的毛玻璃玻璃拟态 CSS 参数。",
        "通过叠加多层细腻阴影替代生硬的单层投影，并一键复制标准 CSS。",
      ],
      steps: [
        "在顶部选择“毛玻璃 Glassmorphism”、“多层阴影 Box Shadow”或“圆角 Border Radius”模式。",
        "拖动滑块或调整颜色参数，必要时切换预览画布背景观察对比效果。",
        "在右下方复制生成好的完整 CSS 代码。",
      ],
      processingNote:
        "样式计算与实时渲染全部在浏览器本地完成。",
      limits: [
        "多层阴影最多支持叠加 6 层；backdrop-filter 效果需现代浏览器支持。",
      ],
      faq: [
        {
          q: "为什么页面里加了 backdrop-filter 却看不到毛玻璃模糊？",
          a: "背景颜色必须带有透明度（rgba 且 alpha < 1），如果背景是不透明纯色就会完全遮挡底层元素，看不到模糊透视效果。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["css-flex-generator", "gradient-generator", "color"],
    },
    en: {
      metaTitle: "CSS Glassmorphism, Box-Shadow & Border-Radius Generator Online",
      metaDescription:
        "Interactive CSS generator for Glassmorphism (backdrop-filter blur & saturation), multi-layer box-shadow (including inset), and independent 4-corner border-radius with live stage switching.",
      intro: [
        "Design Glassmorphism cards, layered box-shadows, and custom border-radius values with instant live previews on gradient mesh, light, or dark stages.",
      ],
      useCases: [
        "Tune frosted glass backdrop-filter blur, opacity, and border highlights visually.",
        "Combine up to 6 subtle box-shadow layers and copy clean CSS.",
      ],
      steps: [
        "Pick Glassmorphism, Box Shadow, or Border Radius mode.",
        "Adjust sliders, colors, and stage background, then copy the generated CSS.",
      ],
      processingNote:
        "All visual previews and CSS generation run locally in your browser.",
      limits: [
        "Supports up to 6 stacked box-shadow layers.",
      ],
      faq: [],
      faqSchema: false,
      relatedToolIds: ["css-flex-generator", "gradient-generator", "color"],
    },
  },
};
