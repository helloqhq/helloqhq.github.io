export const SOURCE_TOOL_SEO = {
  "yaml-editor": {
    zh: {
      metaTitle: "YAML校验与格式化 - YML编辑与YAML转JSON",
      metaDescription:
        "本地 YAML/YML 语法校验、格式化与 YAML 转 JSON，支持错误行列、缩进设置、复制及下载。采用 YAML 1.2 Core 单文档规则，内容不上传。",
      intro: [
        "编辑 YAML 或 YML 配置，检查缩进、重复键和语法问题，再格式化或转换为 JSON。支持 2/4 空格缩进、错误定位、复制与下载；所有处理均在浏览器本地完成。",
      ],
      useCases: [
        "排查 Docker Compose、Kubernetes 和 CI 配置中的 YAML 语法问题。",
        "整理配置片段，或将 YAML 数据转为 JSON 供接口调试使用。",
      ],
      steps: [
        "粘贴单个 YAML 1.2 Core 文档，或加载示例。每次最多 200,000 个字符。",
        "选择缩进，点击校验语法、格式化或转为 JSON；按错误行列修正输入。",
        "复制或下载 .yaml/.json 结果。输入变化会清除旧结果，处理期间可取消。",
      ],
      faq: [
        {
          q: "校验通过代表配置可以部署吗？",
          a: "不代表。这里只检查 YAML 语法及支持范围，不校验 Kubernetes 资源字段、Docker Compose 版本、CI 平台规则或部署结果。",
        },
        {
          q: "哪些内容不能转换成 JSON？",
          a: "循环引用、非字符串映射键、超出安全精度的整数、NaN、Infinity 和负零会报错；需保留为文本的编号应加引号。别名展开、嵌套深度和输出体积均有限制。",
        },
        {
          q: "支持多个文档、特殊标签和日期吗？",
          a: "首版仅支持 YAML 1.2 Core 单文档，不支持自定义标签或扩展类型。普通日期文本保持字符串，格式化会保留注释和锚点含义。",
        },
      ],
      relatedToolIds: ["json-yaml", "json", "table-json"],
      faqSchema: false,
    },
    en: {
      metaTitle: "YAML Validator & Formatter - YML Editor and YAML to JSON",
      metaDescription:
        "Validate and format YAML/YML locally, locate syntax errors and convert YAML to JSON. Choose indentation, copy and download. Supports one YAML 1.2 Core document with no uploads.",
      intro: [
        "Edit YAML or YML, check indentation, duplicate keys and syntax, then format or convert to JSON. Choose 2/4-space indentation, locate errors, copy and download. All processing stays in your browser.",
      ],
      useCases: [
        "Find YAML syntax issues in Docker Compose, Kubernetes and CI configuration files.",
        "Tidy configuration snippets or convert YAML data to JSON for API debugging.",
      ],
      steps: [
        "Paste one YAML 1.2 Core document or load the example. Each run supports 200,000 characters.",
        "Choose indentation, then validate, format or convert to JSON. Correct issues using reported line and column positions.",
        "Copy or download .yaml/.json output. Input changes clear old results, and processing can be cancelled.",
      ],
      faq: [
        {
          q: "Does valid syntax mean the configuration can be deployed?",
          a: "No. This checks YAML syntax and the supported feature set, without validating Kubernetes resource fields, Docker Compose versions, CI platform rules or deployments.",
        },
        {
          q: "What cannot be converted to JSON?",
          a: "Cycles, non-string mapping keys, unsafe integers, NaN, Infinity and negative zero report errors. Quote identifiers that must remain text. Alias expansion, nesting depth and output size are limited.",
        },
        {
          q: "Are multiple documents, custom tags and dates supported?",
          a: "This release supports one YAML 1.2 Core document, without custom tags or extended types. Plain date text remains a string; formatting retains comments and anchor meaning.",
        },
      ],
      relatedToolIds: ["json-yaml", "json", "table-json"],
      faqSchema: false,
    },
  },
  "html-formatter": {
    zh: {
      metaTitle: "HTML格式化与压缩 - 本地HTML美化工具",
      metaDescription:
        "在浏览器本地格式化或保守压缩 HTML 文档和片段，支持缩进设置、UTF-8体积对比、复制与下载，不执行源码、不上传内容。",
      intro: [
        "将 HTML 文档或片段整理为可读的缩进格式，或保守压缩空白与普通注释。查看输入输出的 UTF-8 字节数和体积变化，再复制或下载 .html 文件。",
      ],
      useCases: [
        "阅读压缩网页源码，整理静态页面和文档中的 HTML 示例。",
        "在保留内联文本间空格和预格式化内容的前提下精简 HTML。",
      ],
      steps: [
        "粘贴标准 HTML 文档或片段，选择 2/4 空格或 Tab 缩进。",
        "点击格式化或压缩，查看处理结果及体积变化。每次最多 200,000 个字符，可取消。",
        "检查关键文本空白后，复制或下载 .html 文件。输入源码不会执行或加载外部资源。",
      ],
      faq: [
        {
          q: "会压缩内嵌 JavaScript 和 CSS 吗？",
          a: "压缩时保留 script/style 内部代码，避免联动优化。格式化采用默认 HTML 显示规则，不提供运行预览。",
        },
        {
          q: "文本空白如何处理？",
          a: "保守压缩将普通空白折叠为单个空格，保留内联文本间的分隔、pre/textarea 内容和许可或条件注释。自定义 white-space 样式可能改变空白含义，交付前请核对结果。",
        },
        {
          q: "支持框架模板和完整校验吗？",
          a: "首版面向标准 HTML，不承诺 JSX、Vue/Svelte 或服务端模板。解析诊断不等于完整的 HTML 标准、可访问性或运行结果校验。",
        },
      ],
      relatedToolIds: ["javascript-formatter", "css-formatter", "html-entity"],
      faqSchema: false,
    },
    en: {
      metaTitle: "HTML Formatter & Minifier - Local HTML Beautifier",
      metaDescription:
        "Format or conservatively minify HTML documents and fragments locally. Choose indentation, compare UTF-8 sizes, copy and download. No source execution or uploads.",
      intro: [
        "Beautify HTML documents and fragments with readable indentation, or conservatively minify whitespace and ordinary comments. Compare UTF-8 byte counts and size changes, then copy or download .html output.",
      ],
      useCases: [
        "Read minified page source and tidy HTML examples for static pages or documentation.",
        "Reduce HTML while retaining inline text separation and preformatted content.",
      ],
      steps: [
        "Paste a standard HTML document or fragment and choose 2/4 spaces or Tab indentation.",
        "Select Format or Minify, then inspect the output and size change. Each run supports 200,000 characters and can be cancelled.",
        "Check meaningful text spacing, then copy or download .html output. Source is never executed and external resources are not loaded.",
      ],
      faq: [
        {
          q: "Are embedded JavaScript and CSS also minified?",
          a: "Minification retains code inside script/style elements without optimizing it. Formatting uses default HTML display rules. There is no execution preview.",
        },
        {
          q: "How is text whitespace handled?",
          a: "Conservative minification collapses ordinary whitespace to one space, retaining inline text separation, pre/textarea content, and license or conditional comments. Custom white-space styles may change meaning, so review the result before delivery.",
        },
        {
          q: "Are framework templates and full validation supported?",
          a: "This release targets standard HTML, without guarantees for JSX, Vue/Svelte or server templates. Parser diagnostics do not establish complete HTML compliance, accessibility or runtime correctness.",
        },
      ],
      relatedToolIds: ["javascript-formatter", "css-formatter", "html-entity"],
      faqSchema: false,
    },
  },
  "css-formatter": {
    zh: {
      metaTitle: "CSS格式化与压缩 - 本地CSS美化工具",
      metaDescription:
        "本地 CSS 格式化与保守压缩，支持缩进设置、语法错误行列、UTF-8字节数及体积变化、复制下载，保留声明顺序和回退规则，样式不上传。",
      intro: [
        "格式化标准 CSS，或精简语法空白和普通注释。压缩保持规则和声明顺序、重复回退声明、自定义属性及属性值；可比较 UTF-8 字节数，复制或下载 .css 文件。",
      ],
      useCases: [
        "阅读压缩样式，整理代码评审和文档中的 CSS 片段。",
        "在保留回退声明和 calc() 表达式的前提下缩小样式文件。",
      ],
      steps: [
        "粘贴标准 CSS，选择 2/4 空格或 Tab 缩进。",
        "点击格式化或压缩；语法错误会提示行列位置。单次上限 200,000 字符，可取消。",
        "比较体积、检查结果，再复制或下载 .css 文件。不会加载 @import 或 url() 中的资源。",
      ],
      faq: [
        {
          q: "压缩会合并规则或改变属性值吗？",
          a: "不会。首版使用保守压缩，只整理语法空白和普通注释，保留许可注释、声明顺序、重复声明、自定义属性及 calc() 所需空白。",
        },
        {
          q: "语法解析通过代表样式有效吗？",
          a: "不代表。解析可以发现未闭合结构、缺少冒号等问题，不检查所有属性名、属性值或浏览器兼容性，也不运行样式。",
        },
        {
          q: "支持 SCSS 和 Less 吗？",
          a: "首版只支持标准 CSS。请先在项目中编译预处理语言，再粘贴 CSS 结果。",
        },
      ],
      relatedToolIds: [
        "html-formatter",
        "javascript-formatter",
        "gradient-generator",
      ],
      faqSchema: false,
    },
    en: {
      metaTitle: "CSS Formatter & Minifier - Local CSS Beautifier",
      metaDescription:
        "Format and conservatively minify CSS locally with indentation options, syntax error positions, UTF-8 byte counts, size changes, copy and download. No uploads.",
      intro: [
        "Format standard CSS or reduce syntax spacing and ordinary comments. Minification retains rule and declaration order, fallback declarations, custom properties and values. Compare UTF-8 sizes, then copy or download .css output.",
      ],
      useCases: [
        "Read minified styles and tidy CSS snippets for code reviews and documentation.",
        "Reduce stylesheet size while preserving fallback declarations and calc() expressions.",
      ],
      steps: [
        "Paste standard CSS and choose 2/4-space or Tab indentation.",
        "Select Format or Minify. Syntax errors report source positions. Each run supports 200,000 characters and can be cancelled.",
        "Compare sizes and inspect the output, then copy or download .css. Resources in @import or url() are never loaded.",
      ],
      faq: [
        {
          q: "Does minification merge rules or change values?",
          a: "No. This release conservatively reduces syntax spacing and ordinary comments, retaining license comments, declaration order, duplicate fallbacks, custom properties and required calc() spacing.",
        },
        {
          q: "Does successful parsing establish valid styles?",
          a: "No. Parsing can identify unclosed structures and missing colons, without checking every property, value or browser compatibility. Styles are never executed.",
        },
        {
          q: "Are SCSS and Less supported?",
          a: "Only standard CSS is supported. Compile preprocessors in your project, then paste the resulting CSS.",
        },
      ],
      relatedToolIds: [
        "html-formatter",
        "javascript-formatter",
        "gradient-generator",
      ],
      faqSchema: false,
    },
  },
};
