export const JAVA_JSON_TOOL_SEO = {
  "java-formatter": {
    zh: {
      metaTitle: "Java代码格式化在线工具 - Java美化与缩进",
      metaDescription: "Java 代码在线格式化工具，支持 2/4 空格与 Tab 缩进、语法高亮、错误提示、复制和下载。基于 Prettier Java 在浏览器本地处理，不上传源码，不编译或执行代码。",
      intro: [
        "粘贴 Java 类、接口或方法片段，在浏览器中统一整理缩进、运算符空格和换行。左右编辑器均提供 Java 语法高亮，右侧结果只读，便于对照检查。",
        "可选择 2 空格、4 空格或 Tab。格式化由独立 Worker 执行，修改输入或缩进会取消旧任务并清除旧结果，避免迟到结果覆盖当前内容。",
      ],
      useCases: [
        "整理从文档、聊天或代码片段中复制的 Java 源码，使其更易阅读。",
        "在代码评审前快速统一缩进与空格，突出真正的逻辑改动。",
        "为 Java 示例生成风格一致的展示代码，再复制到文档或项目中。",
      ],
      steps: [
        "在左侧粘贴 Java 源码，或点击示例载入演示内容。",
        "选择缩进方式并点击格式化；语法错误会显示在处理状态中。",
        "对照左右结果，确认后复制内容或下载 .java 文件。",
      ],
      processingNote: "Java 解析与格式化全部在当前浏览器的独立 Worker 中完成，不上传、保存或执行源码。",
      limits: [
        "单次最多 200,000 个输入字符和 2,000,000 个输出字符，20 秒未完成会停止任务。",
        "格式化不等于编译、类型检查或业务语义校验，也不保证符合特定团队规范。",
        "支持范围取决于 Prettier Java 解析器；导入项目前请核对 Java 版本、依赖和构建结果。",
      ],
      faq: [
        { q: "Java 源码会被上传吗？", a: "不会。解析和格式化均在当前浏览器内完成，源码不会发送到服务器，也不会被保存。" },
        { q: "格式化能检查代码是否可以编译吗？", a: "不能。工具只整理源码格式，不执行 javac、类型检查或项目构建；语法通过也不代表业务逻辑正确。" },
        { q: "为什么修改输入后结果消失了？", a: "这是为了防止旧结果与新输入不一致。输入或缩进变化会取消之前的 Worker 任务并清空旧结果。" },
      ],
      faqSchema: false,
      relatedToolIds: ["javascript-formatter", "json-java", "sql-formatter"],
    },
    en: {
      metaTitle: "Java Formatter Online - Beautify Java Code Locally",
      metaDescription: "Format Java code online with 2/4 spaces or tabs, syntax highlighting, error feedback, copy and download. Prettier Java runs locally in your browser with no source uploads, compilation or execution.",
      intro: [
        "Paste a Java class, interface or method fragment and normalize indentation, operator spacing and line breaks in your browser. Both editors highlight Java syntax, and the result pane is read-only for easy comparison.",
        "Choose 2 spaces, 4 spaces or tabs. Formatting runs in a dedicated Worker; changing the input or indentation cancels the previous job and clears its result so late output cannot replace current data.",
      ],
      useCases: [
        "Make Java source copied from documentation, chat or snippets easier to read.",
        "Normalize indentation and spacing before a review so logical changes stand out.",
        "Prepare consistently styled Java examples for documentation or a project.",
      ],
      steps: [
        "Paste Java source on the left or load the example.",
        "Choose an indentation style and select Format; syntax errors appear in the status message.",
        "Compare both panes, then copy the result or download a .java file.",
      ],
      processingNote: "Java parsing and formatting run in a dedicated Worker in your current browser. Source is never uploaded, stored or executed.",
      limits: [
        "Up to 200,000 input characters and 2,000,000 output characters per run; jobs stop after 20 seconds.",
        "Formatting is not compilation, type checking or semantic validation and does not guarantee compliance with a team style guide.",
        "Language support depends on the Prettier Java parser. Review Java version, dependencies and build output before importing.",
      ],
      faq: [
        { q: "Is my Java source uploaded?", a: "No. Parsing and formatting run entirely in your current browser. Source is not sent to a server or stored." },
        { q: "Can this check whether Java code compiles?", a: "No. The tool only formats source. It does not run javac, type checking or a project build, and valid syntax does not prove correct business logic." },
        { q: "Why does the result clear when I edit the input?", a: "This prevents stale output from being mistaken for the current input. Input or indentation changes cancel the previous Worker job and clear its result." },
      ],
      faqSchema: false,
      relatedToolIds: ["javascript-formatter", "json-java", "sql-formatter"],
    },
  },
  "json-generator": {
    zh: {
      metaTitle: "JSON随机生成器 - 在线生成模拟JSON测试数据",
      metaDescription: "在线随机生成合法 JSON 对象或数组，可设置最大嵌套深度、每层元素数和美化/紧凑输出。支持节点限制、语法高亮、复制和下载，全部在浏览器本地完成。",
      intro: [
        "为前端页面、接口示例和测试演示快速生成随机 JSON。可指定根节点为对象或数组，并控制嵌套深度、每个容器的元素数量以及输出格式。",
        "生成内容覆盖对象、数组、字符串、数字、布尔值和 null。总节点预算会限制组合增长，达到上限时提前结束当前层，确保输出始终可被 JSON 解析。",
      ],
      useCases: [
        "为列表、详情页或空状态制作不同结构的模拟数据。",
        "检查前端解析、折叠、搜索和格式化功能是否能处理嵌套 JSON。",
        "生成可重复调整的演示样例，用于教学、截图或接口文档草稿。",
      ],
      steps: [
        "选择根节点类型、最大深度、每层最大元素数和输出格式。",
        "点击生成 JSON，在只读高亮编辑器中查看结果与数据节点统计。",
        "调整参数可重新生成，随后复制结果或下载 .json 文件。",
      ],
      processingNote: "参数校验、随机数据生成、复制和下载均在浏览器本地完成，不依赖后端，也不上传任何内容。",
      limits: [
        "最大深度为 1–8，根容器计为第 1 层；每个对象或数组包含 1–10 个元素。",
        "每次最多生成 5,000 个数据节点和 500,000 个输出字符。",
        "结果仅用于测试和演示，不包含真实个人信息，也不适合作为安全令牌或密码。",
      ],
      faq: [
        { q: "生成的数据一定是合法 JSON 吗？", a: "是。工具使用 JSON.stringify 输出对象、数组和标准 JSON 值，不会生成注释、函数、undefined 或循环引用。" },
        { q: "深度和元素数都调大后会不会卡住？", a: "工具有 5,000 个总节点和 500,000 个字符的硬限制，达到节点预算会停止继续扩展当前层，以避免指数增长。" },
        { q: "随机内容适合做密码或安全令牌吗？", a: "不适合。这里使用普通随机数生成演示数据，没有密码学安全保证，请使用专门的密码或令牌生成工具。" },
      ],
      faqSchema: false,
      relatedToolIds: ["json", "json-to-schema", "json-get"],
    },
    en: {
      metaTitle: "Random JSON Generator - Create Mock JSON Data Online",
      metaDescription: "Generate valid random JSON objects or arrays with configurable nesting depth, elements per container and pretty/compact output. Includes node limits, syntax highlighting, copy and download. Runs locally.",
      intro: [
        "Quickly create random JSON for frontend pages, API examples and test demos. Choose an object or array root, then control nesting depth, elements per container and output style.",
        "Values include objects, arrays, strings, numbers, booleans and null. A total node budget prevents combinatorial growth and ends the current level early at the limit, keeping every result valid JSON.",
      ],
      useCases: [
        "Create differently shaped mock data for lists, detail pages and empty states.",
        "Check whether frontend parsing, folding, search and formatting handle nested JSON.",
        "Prepare adjustable demo samples for teaching, screenshots or API documentation drafts.",
      ],
      steps: [
        "Choose the root type, maximum depth, maximum elements per container and output style.",
        "Select Generate JSON and inspect the read-only highlighted result and node count.",
        "Adjust the options to generate another sample, then copy or download a .json file.",
      ],
      processingNote: "Option validation, random generation, copying and downloading all run locally in your browser without a backend or uploads.",
      limits: [
        "Depth is limited to 1–8 with the root container at level 1; each object or array contains 1–10 elements.",
        "Each run is limited to 5,000 data nodes and 500,000 output characters.",
        "Results are for tests and demos, contain no real personal data and are not suitable for security tokens or passwords.",
      ],
      faq: [
        { q: "Is the generated data always valid JSON?", a: "Yes. JSON.stringify emits objects, arrays and standard JSON values, never comments, functions, undefined or circular references." },
        { q: "Can large depth and branch values freeze the page?", a: "A hard limit of 5,000 nodes and 500,000 characters prevents exponential growth. The current level stops expanding when the node budget is reached." },
        { q: "Is the random output suitable for passwords or security tokens?", a: "No. It uses ordinary random numbers for demo data without cryptographic security guarantees. Use a dedicated password or token generator instead." },
      ],
      faqSchema: false,
      relatedToolIds: ["json", "json-to-schema", "json-get"],
    },
  },
};
