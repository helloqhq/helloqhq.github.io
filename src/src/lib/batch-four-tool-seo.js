export const BATCH_FOUR_TOOL_SEO = {
  "qr-reader": {
    zh: {
      metaTitle: "二维码识别 - 本地图片二维码解码工具",
      metaDescription:
        "从 PNG、JPEG、WebP 图片或截图中识别二维码，支持选择、拖拽和粘贴图片，复制识别文本。图片在浏览器本地处理，不上传，不自动打开链接。",
      intro: [
        "选择、拖拽或粘贴一张二维码图片，在浏览器本地读取其中的链接或文字。本站同时提供二维码生成工具，本页专门用于识别已有图片中的二维码。",
      ],
      useCases: [
        "读取电脑截图、文档配图或已保存图片中的二维码内容。",
        "在打开链接之前核对二维码内的原始文本。",
      ],
      steps: [
        "选择、拖拽或粘贴一张静态 PNG、JPEG 或 WebP 图片。上限 20 MiB、2,400 万像素，单边最多 8,192 像素。",
        "图片读取后自动识别一个二维码；需要时可取消、重新识别或更换图片。",
        "检查识别内容并复制；链接只显示为文本，不会自动访问。",
      ],
      faq: [
        {
          q: "识别后的链接安全吗？",
          a: "识别仅还原编码内容，不判断内容可信度或链接安全性。结果不会自动打开。",
        },
        {
          q: "为什么清晰图片也可能识别失败？",
          a: "过小、遮挡、模糊或高密度二维码可能失败。长边超过 2,500 像素时会缩放，请尝试裁剪到二维码附近。本工具不承诺识别所有二维码。",
        },
        {
          q: "支持摄像头、条形码或批量识别吗？",
          a: "首版仅从单张静态图片读取一个二维码，不支持摄像头、条形码、动画图片或批量处理。",
        },
      ],
      relatedToolIds: ["qrcode", "image-crop", "image-resize"],
      faqSchema: false,
    },
    en: {
      metaTitle: "QR Code Reader - Decode QR Images Locally",
      metaDescription:
        "Decode a QR code from a PNG, JPEG or WebP image or screenshot. Choose, drop or paste an image and copy the decoded text locally without uploads or opening links.",
      intro: [
        "Choose, drop or paste a QR image to read its link or text locally in your browser. This page reads existing QR images; use the separate QR generator to create a code.",
      ],
      useCases: [
        "Read a QR code in a screenshot, document image or saved picture.",
        "Inspect the original text encoded in a QR code before opening a link.",
      ],
      steps: [
        "Choose, drop or paste one static PNG, JPEG or WebP image. Limits: 20 MiB, 24 megapixels and 8,192 pixels per side.",
        "The image is scanned automatically for one QR code. Cancel, scan again or choose another image as needed.",
        "Inspect and copy the decoded content. Links remain text and are never opened automatically.",
      ],
      faq: [
        {
          q: "Are decoded links safe?",
          a: "Decoding only recovers encoded content; it does not verify trust or link safety. Links never open automatically.",
        },
        {
          q: "Why might scanning fail?",
          a: "Tiny, obscured, blurred or dense QR codes may fail. Images longer than 2,500 pixels are scaled down; crop closer to the code and try again. Not every QR code can be read.",
        },
        {
          q: "Are cameras, barcodes or batches supported?",
          a: "This release reads one QR code from one static image, without camera, barcode, animation or batch support.",
        },
      ],
      relatedToolIds: ["qrcode", "image-crop", "image-resize"],
      faqSchema: false,
    },
  },
  "subnet-calculator": {
    zh: {
      metaTitle: "IPv4子网计算器 - CIDR与子网掩码计算",
      metaDescription:
        "输入 IPv4 地址和 CIDR 前缀或连续子网掩码，本地计算网络地址、广播地址、主机范围、地址数量和通配符掩码，支持 /0、/31、/32 边界。",
      intro: [
        "输入 IPv4 地址及 CIDR 前缀或连续子网掩码，查看所属网段、网络地址、广播地址、主机范围和地址数量。所有计算在浏览器本地完成，不扫描网络。",
      ],
      useCases: [
        "核对局域网或服务器配置中的网段和地址边界。",
        "将 CIDR 前缀与子网掩码互相核对，复制计算结果用于记录。",
      ],
      steps: [
        "输入纯 IPv4 地址，例如 192.168.1.42。",
        "输入 0–32 的前缀，例如 24 或 /24，也可输入 255.255.255.0 这样的连续子网掩码。",
        "点击计算，查看网络地址、广播地址、主机范围及数量，并复制结果。",
      ],
      faq: [
        {
          q: "/31 和 /32 如何解释？",
          a: "/31 按点对点网络解释，两个地址均为端点，不设置广播地址；/32 表示一个主机地址，也不设置广播地址。",
        },
        {
          q: "主机范围里的所有地址都能使用吗？",
          a: "这里只计算数值边界；特殊用途、保留地址及实际分配规则需另行核对，计算不代表地址可连接。",
        },
        {
          q: "支持 IPv6 或非连续掩码吗？",
          a: "本页仅支持 IPv4，非连续掩码明确报错。不会展开或扫描整个地址列表。",
        },
      ],
      relatedToolIds: ["ip-validator", "ip-generator", "ip-info"],
      faqSchema: false,
    },
    en: {
      metaTitle: "IPv4 Subnet Calculator - CIDR and Subnet Masks",
      metaDescription:
        "Calculate IPv4 network and broadcast addresses, host ranges, address counts, subnet and wildcard masks locally from an IP and CIDR prefix or contiguous mask, including /31 and /32.",
      intro: [
        "Enter an IPv4 address and CIDR prefix or contiguous subnet mask to inspect network boundaries, broadcast and host ranges, and address counts. Calculations stay local without network scanning.",
      ],
      useCases: [
        "Check subnet boundaries when configuring a LAN or server.",
        "Compare CIDR prefixes with dotted subnet masks and copy the results for documentation.",
      ],
      steps: [
        "Enter a bare IPv4 address such as 192.168.1.42.",
        "Enter a prefix from 0 to 32, such as 24 or /24, or a contiguous mask such as 255.255.255.0.",
        "Calculate and inspect the network, broadcast, host range and address counts, then copy the results.",
      ],
      faq: [
        {
          q: "How are /31 and /32 handled?",
          a: "/31 is interpreted as a point-to-point network with two endpoints and no broadcast address. /32 represents a single host with no broadcast address.",
        },
        {
          q: "Can all addresses in the host range be assigned?",
          a: "This calculates numeric boundaries. Special-use, reserved and allocation rules still apply; a calculated address is not necessarily reachable.",
        },
        {
          q: "Are IPv6 or non-contiguous masks supported?",
          a: "This page supports IPv4 only and rejects non-contiguous masks. It never enumerates or scans the entire address list.",
        },
      ],
      relatedToolIds: ["ip-validator", "ip-generator", "ip-info"],
      faqSchema: false,
    },
  },
  "html-to-markdown": {
    zh: {
      metaTitle: "HTML转Markdown - 本地HTML文档转换工具",
      metaDescription:
        "将 HTML 源码或 UTF-8 文件转换为 Markdown，保留标题、列表、链接、引用、代码块和常规表格，支持高亮查看、复制及下载，不执行脚本、不加载远程资源。",
      intro: [
        "粘贴 HTML 源码或导入 UTF-8 HTML 文件，将文章和富文本片段整理为 Markdown。输入输出均支持语法高亮，结果可复制或下载为 .md 文件。",
      ],
      useCases: [
        "将 HTML 文章或富文本导出片段整理为 Markdown 文档。",
        "提取标题、列表、引用、代码块和常规表格用于知识库。",
      ],
      steps: [
        "粘贴 HTML 或导入 UTF-8 文件。最多 200,000 字符、10,000 节点和 80 层嵌套，文件上限 1 MiB。",
        "点击转为 Markdown，检查右侧只读结果和转换提示。",
        "复制或下载 .md 文件；修改输入后旧结果会清除。",
      ],
      faq: [
        {
          q: "能还原原网页的样式吗？",
          a: "转换保留支持的内容结构，不保留 CSS 布局、样式或脚本交互。合并单元格、不规则和嵌套表格会转为可读文本并提示。",
        },
        {
          q: "会执行 HTML 或请求图片吗？",
          a: "不会。源码在惰性文档中处理，不插入当前页面，不执行脚本或加载外部资源。图片只转换为引用文本。",
        },
        {
          q: "没有表头的表格如何转换？",
          a: "使用空 Markdown 表头，并保留所有原始数据行，不会将首行数据改成标题。结果上限为 2,000,000 字符。",
        },
      ],
      relatedToolIds: ["markdown", "html-formatter", "markdown-to-word"],
      faqSchema: false,
    },
    en: {
      metaTitle: "HTML to Markdown - Local Document Converter",
      metaDescription:
        "Convert HTML source or UTF-8 files to Markdown with headings, lists, links, quotes, code blocks and simple tables. Highlight, copy and download locally without scripts or resource loading.",
      intro: [
        "Paste HTML or import a UTF-8 HTML file to turn articles and rich-text fragments into Markdown. Inspect highlighted input and output, then copy or download an .md file.",
      ],
      useCases: [
        "Turn HTML articles or rich-text exports into Markdown documents.",
        "Extract headings, lists, quotes, code blocks and simple tables for a knowledge base.",
      ],
      steps: [
        "Paste HTML or import a UTF-8 file. Limits: 200,000 characters, 10,000 nodes, 80 nesting levels and 1 MiB per file.",
        "Convert to Markdown, then inspect the read-only output and any conversion notices.",
        "Copy or download an .md file. Editing input clears old output.",
      ],
      faq: [
        {
          q: "Is the original page styling retained?",
          a: "Supported content structure is retained, without CSS layout, styling or script interactions. Merged, irregular and nested tables become readable text with a notice.",
        },
        {
          q: "Does conversion execute HTML or fetch images?",
          a: "No. Source is processed in an inert document without insertion into the live page, script execution or external resource loading. Images become reference text only.",
        },
        {
          q: "How are tables without headings converted?",
          a: "An empty Markdown header is added and every original data row is preserved. The first data row is not promoted to a heading. Output is limited to 2,000,000 characters.",
        },
      ],
      relatedToolIds: ["markdown", "html-formatter", "markdown-to-word"],
      faqSchema: false,
    },
  },
};
