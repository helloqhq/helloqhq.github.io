// Ordered by GA4 page views for 2025-12-09 to 2026-12-08 (zh and en pages combined).
export const FEATURED_TOOL_IDS = [
  "xml-editor",
  "json",
  "json-editor",
  "mongodb-formatter",
  "plantuml-editor",
  "password",
  "word-to-pdf",
  "mermaid-editor",
];

export const HOME_IDENTITY = {
  en: "UTool and U途工具 are the English and Chinese names of the same toolbox. Each tool has a dedicated page with examples and processing details. Report a reproducible issue or request a tool through Contact Us.",
  zh: "UTool 与 U途工具是同一工具箱的英文和中文名称。每个工具都有独立页面，可查看使用说明及处理方式；遇到问题时，可通过联系我们页面提供复现步骤或提出工具建议。",
};

const mongoInput =
  '{_id:ObjectId("507f1f77bcf86cd799439011"),createdAt:ISODate("2026-01-01T00:00:00Z"),total:NumberLong("42")}';
const mongoOutput =
  '{\n  _id: ObjectId("507f1f77bcf86cd799439011"),\n  createdAt: ISODate("2026-01-01T00:00:00Z"),\n  total: NumberLong("42")\n}';
const uaExample =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1";
const plantSource =
  "@startuml\nAlice -> Bob: Hello\nBob --> Alice: Hi\n@enduml";

export const PRIORITY_CONTENT_REVIEWED_AT = "2026-09-30";

export const PRIORITY_TOOL_SEO = {
  "mongodb-formatter": {
    en: {
      metaTitle: "MongoDB Query Formatter Online – BSON Snippets",
      metaDescription:
        "Format MongoDB filter and document snippets with ObjectId, ISODate and NumberLong. Preserve constructor notation, minify and copy locally; no query execution.",
      intro: [
        "Format a MongoDB filter, document or result snippet without losing shell-style BSON constructors. Format adds indentation; Minify removes unnecessary whitespace; Validate checks whether the supported snippet can be parsed.",
        "This is a text formatter for individual values, documents and arrays. It does not connect to MongoDB or run db.collection.find() scripts.",
      ],
      useCases: [
        "Review a filter document before using it in a database client.",
        "Make BSON-style result snippets readable while retaining type notation.",
      ],
      steps: [
        "Paste one document, array or supported value into the input, or use the sample shown on opening the tool.",
        "Choose Format, Minify or Validate. Resolve parser errors before using the output.",
        "Copy the result or download the text file. Run any database operation separately in your own client.",
      ],
      examples: [
        {
          title: "Format shell-style BSON constructors",
          input: mongoInput,
          output: mongoOutput,
          explanation:
            "Format preserves ObjectId, ISODate and NumberLong as constructor expressions. This output is not strict JSON or canonical Extended JSON.",
        },
      ],
      limits: [
        "Supports common constructors including ObjectId, ISODate, NumberLong and BinData; it is not a complete mongosh interpreter.",
        "Validation checks supported syntax, not database field types, query correctness or BSON value ranges. Use MongoDB's tools to validate database operations.",
      ],
      processingNote:
        "Formatting runs in your browser. No database connection is created and your snippet is not sent to MongoDB. Analytics, if accepted, records operation types rather than snippet content.",
      faq: [
        {
          q: "Can I format a MongoDB query?",
          a: 'Yes, paste the filter document, for example {status: "active"}. Complete query scripts and database execution are outside this formatter\'s scope.',
        },
        {
          q: "Why does JSON.parse reject ObjectId(...)?",
          a: "A constructor call is not a JSON value. MongoDB Extended JSON uses JSON objects to represent BSON types; preserving shell notation here does not convert it to Extended JSON.",
        },
      ],
      references: [
        {
          label: "MongoDB: Extended JSON and BSON representations",
          href: "https://www.mongodb.com/docs/manual/reference/mongodb-extended-json/",
        },
      ],
      relatedToolIds: ["json", "json-editor", "json-sort"],
    },
    zh: {
      metaTitle: "MongoDB在线格式化：BSON文档与查询片段",
      metaDescription:
        "格式化 MongoDB 文档及筛选条件片段，保留 ObjectId、ISODate、NumberLong 等构造器写法，支持压缩、语法校验、复制和下载，不连接或执行数据库查询。",
      intro: [
        "用于整理 MongoDB 筛选条件、文档或结果片段，保留 shell 风格的 BSON 构造器。格式化增加缩进，压缩移除多余空白，校验检查当前片段是否符合支持的语法。",
        "页面处理单个值、对象或数组，不连接数据库，也不执行 db.collection.find() 等脚本。",
      ],
      useCases: [
        "在数据库客户端执行前，检查筛选条件文档的结构。",
        "整理带有 BSON 类型写法的结果片段，保留类型标识。",
      ],
      steps: [
        "粘贴单个文档、数组或支持的值，或使用打开工具时显示的样例。",
        "选择格式化、压缩或校验；出现解析错误时先修正输入。",
        "复制结果或下载文本，再到自己的数据库客户端执行查询。",
      ],
      examples: [
        {
          title: "格式化 BSON 构造器片段",
          input: mongoInput,
          output: mongoOutput,
          explanation:
            "格式化会保留 ObjectId、ISODate 和 NumberLong。输出不是严格 JSON，也不是规范化 Extended JSON。",
        },
      ],
      limits: [
        "支持 ObjectId、ISODate、NumberLong、BinData 等常见构造器，不是完整的 mongosh 解释器。",
        "校验检查支持的语法，不验证字段类型、查询逻辑或 BSON 值范围；数据库操作仍需在 MongoDB 工具中验证。",
      ],
      processingNote:
        "格式化在浏览器内完成，不连接 MongoDB，也不向数据库发送片段。开启统计后只记录操作类型，不记录输入或输出内容。",
      faq: [
        {
          q: "可以格式化 MongoDB 查询吗？",
          a: '可以处理查询的筛选条件文档，例如 {status: "active"}。完整查询脚本和数据库执行不在此工具的能力范围内。',
        },
        {
          q: "为什么 JSON.parse 不能解析 ObjectId(...)？",
          a: "构造器调用不是 JSON 值。MongoDB 的 Extended JSON 用 JSON 对象表示 BSON 类型；本工具保留 shell 写法，并不将其转换为 Extended JSON。",
        },
      ],
      references: [
        {
          label: "MongoDB：Extended JSON 与 BSON 类型表示",
          href: "https://www.mongodb.com/docs/manual/reference/mongodb-extended-json/",
        },
      ],
      relatedToolIds: ["json", "json-editor", "json-sort"],
    },
  },
  "ua-generator": {
    en: {
      metaTitle: "User Agent Generator – Browser String Samples",
      metaDescription:
        "Generate and copy a User-Agent sample for Mac Chrome, Windows Edge or iPhone Safari. Three preset strings for parser tests; versions are fixed examples.",
      intro: [
        "Choose Generate to randomly select one of three built-in User-Agent samples: Mac Chrome, Windows Edge or iPhone Safari. Copy the string for fixtures, documentation or a parser test.",
        "The samples contain fixed version numbers. The generator does not detect your current browser, provide a version database or let you configure individual browser fields.",
      ],
      useCases: [
        "Create browser-string fixtures for tests.",
        "Illustrate how platform, engine and browser tokens appear in a User-Agent header.",
      ],
      steps: [
        "Click Generate to select a preset sample.",
        "Review the platform and version tokens; generate again if you need another sample.",
        "Use Copy result to copy the string into your test fixture.",
      ],
      examples: [
        {
          title: "One possible result: iPhone Safari",
          output: uaExample,
          explanation:
            "iPhone describes the device family; AppleWebKit describes the engine token; Version/18.2 and Safari/604.1 are example browser tokens. Generate may return either of the other two presets.",
        },
      ],
      limits: [
        "Only three presets are available; random selection can return the same string twice.",
        "Changing a header does not reproduce the browser's engine, features or device. User-Agent strings may be reduced or spoofed; use feature detection when testing capabilities.",
      ],
      processingNote:
        "Samples are selected locally. Nothing is fetched from a browser-version service.",
      faq: [
        {
          q: "Can I choose a browser or version?",
          a: "This generator currently has three fixed presets selected at random. Edit the copied fixture yourself if your test needs another version.",
        },
        {
          q: "Can a User-Agent prove a browser supports a feature?",
          a: "No. A header is a reported string, not a capability test. Test the required feature directly.",
        },
      ],
      references: [
        {
          label: "MDN: Browser detection using the user agent",
          href: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Browser_detection_using_the_user_agent",
        },
      ],
      relatedToolIds: ["header-formatter", "ip-info", "url-parser"],
    },
    zh: {
      metaTitle: "User Agent生成器：浏览器标识样例与复制",
      metaDescription:
        "从 Mac Chrome、Windows Edge、iPhone Safari 三个预设中随机生成 User-Agent 字符串，便于复制到解析器测试和文档。版本为固定样例，不代表最新浏览器。",
      intro: [
        "点击生成，从 Mac Chrome、Windows Edge 和 iPhone Safari 三个内置 User-Agent 样例中随机选取一个，可复制到测试数据或文档。",
        "样例版本固定；工具不检测当前浏览器，不维护实时版本库，也不提供浏览器字段配置。",
      ],
      useCases: [
        "为浏览器标识解析器准备测试样例。",
        "说明 User-Agent 中的平台、引擎和浏览器标识字段。",
      ],
      steps: [
        "点击生成，随机选择预设样例。",
        "检查平台和版本字段；需要其他样例时再次生成。",
        "点击复制结果，将字符串放入测试数据。",
      ],
      examples: [
        {
          title: "可能的输出：iPhone Safari",
          output: uaExample,
          explanation:
            "iPhone 表示设备系列，AppleWebKit 为引擎标识，Version/18.2 与 Safari/604.1 为样例浏览器字段。运行也可能返回另外两个预设。",
        },
      ],
      limits: [
        "只有三个固定预设，连续运行可能返回同一个字符串。",
        "修改请求头不能模拟浏览器内核或设备。UA 可以被简化或伪装，能力判断应使用特性检测。",
      ],
      processingNote: "样例在浏览器内选取，不请求外部浏览器版本服务。",
      faq: [
        {
          q: "能指定浏览器或版本吗？",
          a: "当前只有三个随机选取的固定预设。测试需要其他版本时，请编辑复制后的样例。",
        },
        {
          q: "UA 能证明浏览器支持某个功能吗？",
          a: "不能。请求头只是字符串，判断能力应直接检测所需功能。",
        },
      ],
      references: [
        {
          label: "MDN：通过 User-Agent 判断浏览器的局限",
          href: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Browser_detection_using_the_user_agent",
        },
      ],
      relatedToolIds: ["header-formatter", "ip-info", "url-parser"],
    },
  },
  "pi-calculator": {
    en: {
      metaTitle: "Pi Tool – Round and Copy π to 15 Decimal Places",
      metaDescription:
        "Round JavaScript Math.PI to 0–15 decimal places and copy the result. See reproducible examples and the floating-point precision limit of this pi tool.",
      intro: [
        "Display π rounded to a chosen number of decimal places, from 0 to 15. This tool uses the browser's Math.PI constant and toFixed() formatting, rather than an arbitrary-precision digit algorithm.",
      ],
      useCases: [
        "Copy a rounded π value for a small calculation or code example.",
        "Compare how decimal-place rounding changes a displayed constant.",
      ],
      steps: [
        "Enter an integer from 0 to 15 in Decimal places.",
        "Click Run to round Math.PI to the selected precision.",
        "Copy the result. Keep the original numeric value in calculations when premature rounding would affect accuracy.",
      ],
      examples: [
        {
          title: "Round π to six decimal places",
          input: "6",
          output: "3.141593",
          explanation:
            "The output is rounded, not truncated: the seventh decimal digit rounds the sixth up.",
        },
      ],
      limits: [
        "Supports 0–15 decimal places. Higher requested precision is rejected rather than displaying misleading floating-point digits.",
        "This tool does not compute hundreds of exact digits, and rounded results are approximations of π.",
      ],
      processingNote:
        "Rounding and copying are performed locally in the browser.",
      faq: [
        {
          q: "Is this calculating new digits of π?",
          a: "No. It formats Math.PI, the JavaScript floating-point constant. More decimal places do not create more mathematical precision.",
        },
        {
          q: "Does six mean six significant digits?",
          a: "No. It means six digits after the decimal point. The result 3.141593 has seven significant digits.",
        },
      ],
      references: [
        {
          label: "MDN: JavaScript Math.PI",
          href: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math/PI",
        },
      ],
      relatedToolIds: ["basic-calculator", "base-convert"],
    },
    zh: {
      metaTitle: "圆周率π工具：0–15位小数舍入与复制",
      metaDescription:
        "将 JavaScript Math.PI 按 0–15 位小数舍入并复制，提供可复现示例和浮点精度说明。适合日常数值引用，不生成任意精度圆周率。",
      intro: [
        "按指定的小数位数显示圆周率，范围为 0–15 位。使用浏览器 Math.PI 常量和 toFixed() 舍入，不采用任意精度的圆周率计算算法。",
      ],
      useCases: [
        "为日常计算或代码示例复制舍入后的 π。",
        "比较不同小数位数对显示结果的影响。",
      ],
      steps: [
        "在小数位数中输入 0–15 的整数。",
        "点击运行，查看 Math.PI 按该位数舍入的结果。",
        "复制结果；计算中如需避免提前舍入，请保留原始数值。",
      ],
      examples: [
        {
          title: "舍入到六位小数",
          input: "6",
          output: "3.141593",
          explanation: "输出为舍入结果，不是直接截断；第七位小数使第六位进一。",
        },
      ],
      limits: [
        "只支持 0–15 位小数；更高精度会被拒绝，避免显示没有真实精度保障的浮点尾数。",
        "不生成数百位精确数字；舍入结果是 π 的近似值。",
      ],
      processingNote: "数值舍入和复制均在浏览器内完成。",
      faq: [
        {
          q: "工具在计算新的圆周率数字吗？",
          a: "没有。它格式化 JavaScript 的浮点常量 Math.PI，增加显示位数不会增加数学精度。",
        },
        {
          q: "输入 6 是六位有效数字吗？",
          a: "不是，它表示小数点后六位。结果 3.141593 有七位有效数字。",
        },
      ],
      references: [
        {
          label: "MDN：JavaScript Math.PI",
          href: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math/PI",
        },
      ],
      relatedToolIds: ["basic-calculator", "base-convert"],
    },
  },
  "xml-editor": {
    en: {
      metaTitle: "XML Editor Online – Format, Validate and Inspect",
      metaDescription:
        "Edit and format XML in your browser, check well-formed syntax, inspect node paths, and copy or download the document. No XSD or DTD validation.",
      intro: [
        "Edit XML with syntax highlighting, formatting, minification and a node-path browser. Validate checks whether the document is well-formed XML; invalid input reports an error location when available.",
        "Select a node path to copy it and inspect its value. The path list describes the parsed document structure; it is not a general XPath query engine.",
      ],
      useCases: [
        "Inspect a configuration file or XML response.",
        "Find unmatched tags before handing a document to another system.",
      ],
      steps: [
        "Paste XML, import a file or load the built-in example.",
        "Choose Format or Validate, and resolve syntax errors before continuing.",
        "Filter node paths and select a result to inspect its value. Copy or download the current document.",
      ],
      examples: [
        {
          title: "Format a well-formed XML document",
          input: '<root><item id="1">Hello</item></root>',
          output: '<root>\n  <item id="1">Hello</item>\n</root>',
          explanation:
            "The tag structure is valid. In contrast, <root><item></root> has a missing closing item tag and fails validation.",
        },
      ],
      limits: [
        "Checks well-formed XML syntax, not conformance to XSD, DTD or a business schema.",
        "Node-path browsing is not full XPath evaluation. Formatting changes whitespace; review documents where text spacing matters before exporting.",
      ],
      processingNote:
        "XML parsing and editing run in the browser. Draft persistence requires your preference consent; imported file contents are not included in analytics.",
      faq: [
        {
          q: "Does Validate check my XSD?",
          a: "No. It checks XML parsing and tag structure. Use a schema validator for XSD or DTD constraints.",
        },
        {
          q: "Why does an XML document fail validation?",
          a: "Common causes include unmatched tags, unquoted attributes, multiple root elements or unescaped ampersands. Review the reported location and surrounding markup.",
        },
      ],
      references: [
        {
          label: "MDN: DOMParser XML parsing and errors",
          href: "https://developer.mozilla.org/en-US/docs/Web/API/DOMParser/parseFromString",
        },
      ],
      relatedToolIds: ["json-xml", "json-editor", "html-entity"],
    },
    zh: {
      metaTitle: "XML在线编辑器：格式化、语法校验与节点查看",
      metaDescription:
        "在浏览器内编辑、格式化和压缩 XML，检查标签语法、定位错误、筛选节点路径，支持文件导入、复制与下载。不提供 XSD 或 DTD 校验。",
      intro: [
        "支持 XML 语法高亮、格式化、压缩和节点路径浏览。校验用于检查文档是否符合 XML 基本语法；解析失败时尽可能提示错误位置。",
        "选择路径可复制路径并预览节点值。路径列表展示解析后的结构，不是完整 XPath 查询引擎。",
      ],
      useCases: [
        "检查配置文件或 XML 接口响应。",
        "在交付文档前定位没有闭合的标签。",
      ],
      steps: [
        "粘贴 XML、导入文件或加载内置示例。",
        "选择格式化或校验，先修正语法错误。",
        "筛选路径并选择节点预览内容；复制或下载当前文档。",
      ],
      examples: [
        {
          title: "格式化语法正确的 XML",
          input: '<root><item id="1">Hello</item></root>',
          output: '<root>\n  <item id="1">Hello</item>\n</root>',
          explanation:
            "此结构标签闭合正确。<root><item></root> 缺少 item 的结束标签，会校验失败。",
        },
      ],
      limits: [
        "只检查 XML 基本语法，不验证 XSD、DTD 或业务数据约束。",
        "节点路径查看不是完整 XPath 执行。格式化会改变空白；文本空格有语义时，请检查输出再导出。",
      ],
      processingNote:
        "XML 解析和编辑在浏览器内完成；持久保存草稿需要偏好同意，文件内容不会进入统计参数。",
      faq: [
        {
          q: "能用 XSD 校验文档吗？",
          a: "不能。此处检查 XML 解析与标签结构，XSD 或 DTD 约束需要专门的模式校验器。",
        },
        {
          q: "常见 XML 校验错误有哪些？",
          a: "包括标签不配对、属性值未加引号、多个根元素或未转义的 &。请结合报错位置检查附近内容。",
        },
      ],
      references: [
        {
          label: "MDN：DOMParser 的 XML 解析与错误",
          href: "https://developer.mozilla.org/en-US/docs/Web/API/DOMParser/parseFromString",
        },
      ],
      relatedToolIds: ["json-xml", "json-editor", "html-entity"],
    },
  },
  "plantuml-editor": {
    en: {
      metaTitle: "PlantUML Editor Online – Live PNG and SVG Preview",
      metaDescription:
        "Edit PlantUML with templates and automatic PNG or SVG preview through the public PlantUML server. Copy source or preview links; see external rendering details.",
      intro: [
        "Edit a single PlantUML diagram block and preview it as PNG or SVG. Templates help you start a diagram; paired start/end markers are checked before a preview request.",
        "Preview rendering uses the public plantuml.com server. Your diagram source is encoded in the requested URL; encoding does not make it confidential.",
      ],
      useCases: [
        "Sketch a sequence diagram for a technical explanation.",
        "Preview a template and share its rendered image URL.",
      ],
      steps: [
        "Choose a template or paste one matching @start... / @end... diagram block.",
        "After a valid block is detected, wait for the automatic external preview. Choose PNG or SVG as needed.",
        "Copy the source or preview URL. Open the image to save it using your browser.",
      ],
      examples: [
        {
          title: "Two-message sequence diagram",
          input: plantSource,
          explanation:
            "Preview shows Alice and Bob with a Hello arrow and a Hi return arrow. Copy this block into the editor; PNG and SVG render the same diagram.",
        },
      ],
      limits: [
        "Previews one diagram block at a time. The local marker check is not a full PlantUML syntax validator.",
        "A successful image load confirms delivery of an image, not that every PlantUML statement is correct; the server may return an error diagram.",
        "Preview availability depends on the external service and your network. Avoid entering confidential diagram content in a public rendering workflow.",
      ],
      processingNote:
        "Source editing is local. Automatic preview sends an encoded representation of the source in a URL to https://www.plantuml.com/plantuml. The browser and service may retain that URL. This page is not an entirely local renderer.",
      faq: [
        {
          q: "Is preview rendering local?",
          a: "No. The editor requests PNG or SVG from the public PlantUML server using an encoded source URL.",
        },
        {
          q: "Why does a paired diagram block still show an error?",
          a: "The local check covers block markers, not all PlantUML instructions. The remote renderer can still report a syntax error in its image.",
        },
      ],
      references: [
        {
          label: "PlantUML: Server rendering and image URLs",
          href: "https://plantuml.com/server",
        },
        {
          label: "PlantUML: Sequence diagram syntax",
          href: "https://plantuml.com/sequence-diagram",
        },
      ],
      relatedToolIds: ["mermaid-editor", "markdown"],
    },
    zh: {
      metaTitle: "PlantUML在线编辑器：PNG与SVG实时预览",
      metaDescription:
        "编辑 PlantUML 单个图块，使用模板并通过公共 PlantUML 服务自动预览 PNG 或 SVG，支持复制源码和图像链接。预览需要发送编码后的源码到外部服务。",
      intro: [
        "编辑单个 PlantUML 图块并预览 PNG 或 SVG。可选择模板开始绘图；预览前会检查开始与结束标记是否配对。",
        "图像由 plantuml.com 公共服务渲染，源码会编码到请求 URL 中；编码不等于保密。",
      ],
      useCases: ["为技术说明绘制时序图。", "预览模板并分享渲染图像链接。"],
      steps: [
        "选择模板，或粘贴一组类型相匹配的 @start... / @end... 图块。",
        "识别有效图块后等待自动外部预览，按需选择 PNG 或 SVG。",
        "复制源码或预览链接，也可打开图像后使用浏览器保存。",
      ],
      examples: [
        {
          title: "包含两条消息的时序图",
          input: plantSource,
          explanation:
            "预览中 Alice 向 Bob 发送 Hello，Bob 返回 Hi。将此图块粘贴到编辑器；PNG 与 SVG 表示同一张图。",
        },
      ],
      limits: [
        "一次预览一个图块，本地标记检查不等于完整 PlantUML 语法校验。",
        "图像加载成功只表示收到图像，服务也可能返回错误图；请检查实际内容。",
        "预览依赖外部服务和网络，不应在公共渲染流程中输入机密图表内容。",
      ],
      processingNote:
        "源码编辑在本地进行；自动预览会将编码后的源码通过 URL 发送到 https://www.plantuml.com/plantuml，浏览器或服务可能保留该地址，因此不是全部本地渲染。",
      faq: [
        {
          q: "预览在本地渲染吗？",
          a: "不是。编辑器通过包含编码源码的 URL 向公共 PlantUML 服务请求 PNG 或 SVG。",
        },
        {
          q: "标记配对正确，为什么仍显示错误图？",
          a: "本地检查仅覆盖图块标记，不验证全部 PlantUML 指令。外部渲染器仍可能在图像中报告语法错误。",
        },
      ],
      references: [
        {
          label: "PlantUML：服务端渲染与图像地址",
          href: "https://plantuml.com/server",
        },
        {
          label: "PlantUML：时序图语法",
          href: "https://plantuml.com/sequence-diagram",
        },
      ],
      relatedToolIds: ["mermaid-editor", "markdown"],
    },
  },
};
