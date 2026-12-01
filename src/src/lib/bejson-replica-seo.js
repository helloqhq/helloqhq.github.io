export const BEJSON_REPLICA_SEO = {
  "rsa-tool": {
    zh: {
      metaTitle: "RSA / RSA2 加解密与密钥生成在线工具 - PKCS#1 / PKCS#8",
      metaDescription:
        "纯前端 RSA 与 RSA2 在线工具，支持公钥加密、私钥解密（PKCS#1 v1.5 与 OAEP 自动分段）、私钥签名与公钥验签（SHA-256 / SHA-1），以及 1024/2048/4096 位 PEM 密钥生成与格式互转。所有密钥均在浏览器本地处理。",
      intro: [
        "在浏览器本地完成 RSA 非对称加密、解密、RSA/RSA2 签名验签以及 PEM 密钥对生成。工具自动识别并支持 PKCS#1（RSA PUBLIC/PRIVATE KEY）与 PKCS#8 / SPKI 格式互转。",
        "当明文长度超过单块 RSA 模长限制时，系统自动按块分片加解密并拼接结果，兼容 Java / OpenSSL 常见的 PKCS#1 v1.5 填充与更安全的 RSA-OAEP 填充。",
      ],
      useCases: [
        "接口联调时验证公钥加密、私钥解密流程，或核对支付宝/微信/开放平台常用的 RSA2（SHA-256）签名结果。",
        "在本地快速生成 2048 位测试密钥对，并将 PKCS#1 与 PKCS#8 格式相互转换，无需安装 OpenSSL。",
        "排查长文本 RSA 分段加解密与 Base64 / Hex 密文编码问题，同时避免将私钥上传到第三方服务器。",
      ],
      steps: [
        "选择“加解密”“RSA / RSA2 签名验签”或“密钥对生成”标签页；可直接点击“生成测试密钥对”快速试用。",
        "粘贴或导入 PEM 格式公钥与私钥，选择对应的填充方案（PKCS#1 v1.5 / OAEP）或摘要算法（SHA-256 / SHA-1）。",
        "点击加密、解密、签名或验签按钮查看结果，并一键复制或下载 .pem 密钥文件。",
      ],
      processingNote:
        "RSA 密钥生成、加解密与签名验签全部在浏览器本地通过 Web Crypto 与本地大数运算完成，绝不向服务器上传任何密钥或报文。",
      limits: [
        "支持 512–4096 位标准 RSA 密钥；生成密钥支持 1024、2048 和 4096 位。",
        "单次加解密或签名文本上限为 64 KB；仅用于开发联调与学习验证，生产私钥请勿在公共设备留存。",
        "不支持受口令加密保护的私钥（Encrypted PEM），请先解除口令后再导入。",
      ],
      faq: [
        {
          q: "PKCS#1 和 PKCS#8 / SPKI 密钥有什么区别？可以互转吗？",
          a: "PKCS#1 常见于 OpenSSL，头部为 BEGIN RSA PRIVATE KEY；PKCS#8 / SPKI 常见于 Java 与 Web Crypto，头部为 BEGIN PRIVATE KEY / BEGIN PUBLIC KEY。本工具自动兼容两种格式，并可在密钥卡片内一键互转。",
        },
        {
          q: "为什么很长的 JSON 也能直接加密成功？",
          a: "单个 RSA 块的最大明文受模长和填充开销限制（如 2048 位 PKCS#1 v1.5 单块最多 245 字节）。本工具会自动按块分片加密并拼接密文，解密时再按模长分块还原。",
        },
        {
          q: "RSA 和 RSA2 在签名上有什么区别？",
          a: "国内开放平台（如支付网关）通常把基于 SHA-1 的 RSA 签名称为 RSA，把基于 SHA-256 的 RSA 签名称为 RSA2。在签名摘要算法下拉框中即可切换。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["aes-des", "hash", "jwt"],
    },
    en: {
      metaTitle: "RSA / RSA2 Encrypt, Decrypt, Sign & Key Generator Online",
      metaDescription:
        "Local browser RSA and RSA2 tool for public-key encryption, private-key decryption (PKCS#1 v1.5 & OAEP with auto-chunking), RSA/RSA2 sign & verify, and 1024/2048/4096-bit PEM key generation and format conversion.",
      intro: [
        "Encrypt, decrypt, sign, verify, and generate RSA key pairs entirely inside your browser. Both PKCS#1 and PKCS#8 / SPKI PEM formats are detected automatically and can be converted between each other.",
        "Payloads larger than a single RSA modulus block are automatically split into chunks and reassembled, supporting both PKCS#1 v1.5 (Java / OpenSSL compatible) and RSA-OAEP.",
      ],
      useCases: [
        "Verify RSA public-key encryption and private-key decryption flows during API integration.",
        "Sign and verify payloads with RSA2 (SHA-256), SHA-1, SHA-384, or SHA-512 without uploading private keys.",
        "Generate 1024, 2048, or 4096-bit test key pairs locally and convert between PKCS#1 and PKCS#8 formats.",
      ],
      steps: [
        "Switch between Encrypt / Decrypt, Sign & Verify, and Key Generator, or click Generate test keys for instant testing.",
        "Paste or import PEM public and private keys, then pick padding (PKCS#1 v1.5 / OAEP) or hash algorithm.",
        "Run the operation and copy or download the resulting ciphertext, signature, or .pem key files.",
      ],
      processingNote:
        "All RSA key generation, encryption, decryption, and signing run locally in your browser. Keys and payloads are never uploaded.",
      limits: [
        "Supports 512–4096 bit RSA keys; key generation supports 1024, 2048, and 4096 bits.",
        "Single payload limit is 64 KB. Do not keep production private keys on shared machines.",
        "Passphrase-encrypted PEM private keys are not supported directly.",
      ],
      faq: [
        {
          q: "What is the difference between PKCS#1 and PKCS#8 / SPKI?",
          a: "PKCS#1 uses BEGIN RSA PRIVATE KEY / RSA PUBLIC KEY headers (common in OpenSSL), while PKCS#8 / SPKI uses BEGIN PRIVATE KEY / PUBLIC KEY (common in Java and Web Crypto). This tool accepts both and converts between them.",
        },
        {
          q: "How are long messages encrypted with RSA?",
          a: "When plaintext exceeds a single block limit (e.g., 245 bytes for 2048-bit PKCS#1 v1.5), the tool splits the UTF-8 bytes into chunks, encrypts each block, and concatenates the output.",
        },
        {
          q: "Are my private keys sent anywhere?",
          a: "No. Everything runs locally in your browser using Web Crypto APIs and local BigInt modular arithmetic.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["aes-des", "hash", "jwt"],
    },
  },
  "properties-yaml": {
    zh: {
      metaTitle: "Properties与YAML互转在线工具 - Spring配置格式转换",
      metaDescription:
        "Spring Boot application.properties 与 application.yml 在线双向转换工具，支持多级嵌套、方括号/点分数组展开、注释忽略、反斜杠续行、前导零保护与 Unicode 转义，纯前端本地转换。",
      intro: [
        "在同一工作区完成 Java Properties（.properties）与 YAML（.yml / .yaml）配置的双向转换，适合 Spring Boot、Spring Cloud 与 Nacos 配置迁移。",
        "Properties 转 YAML 时支持多行反斜杠续行、# / ! 注释跳过、\\uXXXX 解码以及智能类型识别（自动保护带前导零的编号和超长整数为字符串）；YAML 转 Properties 支持方括号 [0]、点分 .0 与逗号拼接三种数组展平方式。",
      ],
      useCases: [
        "把旧项目冗长的 application.properties 一键整理成层级清晰的 application.yml。",
        "将 YAML 微服务配置展平为键值对形式，用于环境变量模板或配置中心比对。",
        "快速检查配置键路径是否存在父子冲突或非法缩进错误。",
      ],
      steps: [
        "在左侧粘贴 Properties，或在右侧粘贴 YAML，也可以导入本地配置文件或加载 Spring Boot 示例。",
        "按需调整 YAML 缩进、数组展开格式、类型推断、Key 排序或 Unicode 转义选项。",
        "点击对应的转换方向按钮，核对结果后一键复制或下载 .properties / .yml 文件。",
      ],
      processingNote:
        "配置文件解析与生成全部在浏览器本地完成，不会上传任何敏感连接串或密钥配置。",
      limits: [
        "单次输入上限 200,000 字符、40 层嵌套与 20,000 个配置节点。",
        "Properties 不保留原注释到 YAML 中；同一路径既作为标量又作为对象父节点时会报错提示行号。",
        "不支持多文档 YAML（含 --- 分隔符的多个配置块），请拆分为单个文档后转换。",
      ],
      faq: [
        {
          q: "“00123” 或超长订单号转 YAML 会丢失前导零或精度吗？",
          a: "不会。类型推断仅转换标准布尔、null 及安全范围内的数字，带前导零的字符串（如 00123）和超出 JS 安全整数的编号会自动保留为字符串。",
        },
        {
          q: "YAML 中的列表转成 Properties 有哪些格式？",
          a: "默认采用 Spring Boot 标准方括号下标（如 items[0]=a），也可切换为点分下标（items.0=a）或纯标量逗号拼接（items=a,b）。",
        },
        {
          q: "包含数据库密码的配置安全吗？",
          a: "所有解析与转换都在您的浏览器内存中本地完成，关闭页面即销毁，不发送任何网络请求。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["yaml-editor", "json-yaml", "json-toml"],
    },
    en: {
      metaTitle: "Properties to YAML & YAML to Properties Converter Online",
      metaDescription:
        "Convert Java .properties and YAML (.yml / .yaml) configurations bidirectionally in your browser. Supports Spring Boot array indexing, line continuations, leading-zero preservation, key sorting, and Unicode escapes.",
      intro: [
        "Convert between Java .properties and YAML configurations in one dual-pane workspace, tailored for Spring Boot, Spring Cloud, and Nacos migrations.",
        "Properties to YAML handles # / ! comments, backslash line continuations, \\uXXXX escapes, and safe scalar inference (preserving leading-zero IDs as strings). YAML to Properties supports bracket [0], dotted .0, and comma-joined array flattening.",
      ],
      useCases: [
        "Migrate verbose application.properties files into readable hierarchical application.yml.",
        "Flatten nested YAML configurations into key=value pairs for legacy runners or config audits.",
        "Detect path conflicts (such as a key acting as both scalar and object) with exact line numbers.",
      ],
      steps: [
        "Paste Properties on the left or YAML on the right, import a file, or load the Spring Boot sample.",
        "Configure indentation, array flattening syntax, type inference, key sorting, or Unicode escaping.",
        "Click the conversion button and copy or download the resulting .properties or .yml file.",
      ],
      processingNote:
        "All parsing and serialization happen locally in your browser without uploading credentials or config files.",
      limits: [
        "Up to 200,000 characters, 40 nesting levels, and 20,000 nodes per conversion.",
        "Comments in .properties are skipped and not transferred into YAML; multi-document YAML (---) is not supported.",
      ],
      faq: [
        {
          q: "Will leading zeros like 00123 or long IDs be corrupted?",
          a: "No. Type inference keeps leading-zero values and integers outside JavaScript safe-integer bounds as strings.",
        },
        {
          q: "Which array formats are supported when flattening YAML?",
          a: "You can choose Spring bracket syntax (servers[0].host), dotted index syntax (servers.0.host), or comma-joined lists for scalar arrays.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["yaml-editor", "json-yaml", "json-toml"],
    },
  },
  "image-exif": {
    zh: {
      metaTitle: "图片EXIF信息查看与清除在线工具 - 照片GPS与拍摄参数检测",
      metaDescription:
        "在线查看照片 EXIF 拍摄参数（相机型号、镜头、光圈、快门、ISO、焦距、拍摄时间与 GPS 经纬度），并支持一键无损清除 JPEG/WebP/PNG 中的 EXIF/XMP/IPTC 隐私元数据，浏览器本地处理不上传照片。",
      intro: [
        "拖入本地照片，即可快速解析并展示相机设备、镜头参数、曝光组合（光圈、快门、ISO、焦距）、拍摄时间及 GPS 地理位置坐标等全部 EXIF 标签。",
        "针对发图隐私需求，工具提供纯前端二进制无损清除功能：直接剥离 JPEG（APP1 / APP13 / COM）、WebP（EXIF / XMP）及 PNG（eXIf / 文本块）中的元数据，不重新压缩图片像素，画质 100% 无损。",
      ],
      useCases: [
        "分享原图到社交平台、论坛或发送给他人前，检查并一键清除可能暴露家庭/公司地址的 GPS 坐标与设备序列号。",
        "摄影交流或前端调试时，快速核对样张的相机型号、镜头焦段、光圈快门与色彩空间信息。",
        "将解析出的完整 EXIF 字段导出为 JSON 报告，用于资产归档或排查图片方向（Orientation）异常。",
      ],
      steps: [
        "拖放或选择本地 JPG、WebP、PNG 或 TIFF 图片，也可点击“加载内置示例照片”直接体验。",
        "查看上方拍摄参数卡片与 GPS 隐私提示，在下方表格按分组筛选或搜索全部 EXIF 标签。",
        "点击“无损清除 EXIF 并下载”获取剔除隐私元数据后的原画质图片，或导出 JSON 报告。",
      ],
      processingNote:
        "图片解析、缩略图预览与无损元数据清除全部在您的浏览器本地内存中完成，照片绝不上传至任何服务器。",
      limits: [
        "单张图片上限 50 MB；无损剥离支持 JPEG、WebP 与 PNG。",
        "部分相机厂商私有 MakerNote 二进制块采用未公开格式，将保留原始标签 ID 提示或跳过。",
        "经微信/社交软件压缩转发后的图片通常已被平台剥离 EXIF，仅保留原图文件可读取完整信息。",
      ],
      faq: [
        {
          q: "“无损清除 EXIF”会降低照片画质吗？",
          a: "不会。工具直接按文件二进制段/块边界移除 EXIF、XMP、IPTC 与注释段，图像编码数据原封不动保留，因此像素画质与清晰度零损失。",
        },
        {
          q: "为什么有些手机拍的照片解析不到 GPS 信息？",
          a: "可能原因包括拍摄时关闭了相机位置权限、截图/修图软件保存时丢弃了 GPS 标签，或发送时勾选了“非原图”压缩。",
        },
        {
          q: "上传私人照片会有泄露风险吗？",
          a: "绝对不会。整个工作区没有任何网络上传请求，所有二进制解析和导出均在当前浏览器的本地内存中完成。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["image-compress", "image-convert", "image-watermark"],
    },
    en: {
      metaTitle: "Photo EXIF Viewer & Lossless Metadata Stripper Online",
      metaDescription:
        "Inspect camera make, lens, aperture, shutter speed, ISO, focal length, date taken, and GPS coordinates locally in your browser, and strip EXIF, XMP, and IPTC metadata losslessly without re-encoding.",
      intro: [
        "Drop a local photo to inspect camera model, lens, exposure settings (aperture, shutter, ISO, focal length), capture timestamp, GPS coordinates, and every raw EXIF tag.",
        "Before sharing original photos online, use one-click lossless stripping to remove EXIF, XMP, IPTC, and comment segments from JPEG, WebP, and PNG files without re-compressing image pixels.",
      ],
      useCases: [
        "Check whether a photo contains sensitive GPS coordinates or device serial numbers and remove them losslessly before sharing.",
        "Inspect camera and exposure metadata from sample shots during photography review or frontend orientation debugging.",
        "Export full EXIF metadata tables as JSON for asset cataloging.",
      ],
      steps: [
        "Drop or select a local JPG, WebP, PNG, or TIFF image, or click Load sample photo to try immediately.",
        "Review the camera HUD cards, GPS privacy alert, and filterable EXIF tag table.",
        "Click Strip EXIF & download to export a clean, pixel-identical image, or export the JSON report.",
      ],
      processingNote:
        "Image parsing, previewing, and lossless metadata removal run strictly in browser memory. Photos are never uploaded.",
      limits: [
        "Maximum file size is 50 MB; lossless segment stripping supports JPEG, WebP, and PNG.",
        "Proprietary vendor MakerNote blobs are not decoded into custom fields.",
      ],
      faq: [
        {
          q: "Does lossless EXIF stripping degrade image quality?",
          a: "No. It removes metadata containers (such as JPEG APP1/APP13/COM, WebP EXIF/XMP, and PNG eXIf/text chunks) directly at binary boundaries without re-encoding image pixels.",
        },
        {
          q: "Are my photos uploaded to a server?",
          a: "No. All binary inspection and stripping happen locally in your browser.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["image-compress", "image-convert", "image-watermark"],
    },
  },
};
