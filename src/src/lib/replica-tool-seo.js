export const REPLICA_TOOL_SEO = {
  "xml-json-converter": {
    zh: {
      metaTitle: "XML与JSON互转在线工具 - XML转JSON、JSON转XML",
      metaDescription: "XML与JSON双向转换在线工具，支持属性、文本、重复节点和数组映射，提供引号转义、复制与下载。所有转换均在浏览器本地完成，不上传数据。",
      intro: [
        "在同一工作区完成 XML 转 JSON 与 JSON 转 XML。XML 属性映射为 -属性名，文本映射为 #text，重复子节点自动合并为数组，便于接口联调、配置迁移和数据样例整理。",
        "JSON 中的数组会生成同名 XML 节点，对象中的 -属性名会写成 XML 属性。文本中的 &、<、> 等字符会正确转义，也可选择将双引号转为 &quot;。",
      ],
      useCases: [
        "把 XML 接口响应整理成 JSON，继续用于前端调试或测试数据。",
        "将 JSON 配置或对象数组转成 XML，检查标签、属性和层级结构。",
        "在迁移旧系统数据时快速生成结构样例，再由开发或测试人员复核。",
      ],
      steps: [
        "在左侧粘贴 JSON，或在右侧粘贴 XML，也可以加载示例。",
        "点击 JSON → XML 或 XML → JSON，另一侧会显示转换结果。",
        "核对属性、文本和数组映射，随后复制或下载对应格式的文件。",
      ],
      processingNote: "解析、转换、复制和下载均在浏览器本地完成，不上传、保存或执行输入内容。",
      limits: [
        "单次最多 200,000 字符、40 层嵌套和 20,000 个节点。",
        "JSON 顶层必须是对象；XML 属性值仅支持字符串、数字、布尔值或 null。",
        "不支持 DTD 与实体声明；XML 标签名需符合 XML 命名规则。",
      ],
      faq: [
        { q: "XML 属性和文本会怎么转换？", a: "属性使用 - 前缀，例如 id=\"7\" 转为 \"-id\": \"7\"；元素文本使用 #text。没有属性或子节点的空元素会保留为空字符串。" },
        { q: "重复的 XML 节点会丢失吗？", a: "不会。同名子节点会自动合并为数组；JSON 数组转 XML 时会生成多个同名标签。" },
        { q: "转换会上传数据吗？", a: "不会。XML 解析和 JSON 生成全部在当前浏览器内完成，不依赖后端接口。" },
      ],
      faqSchema: false,
      relatedToolIds: ["xml-editor", "json-xml", "json"],
    },
    en: {
      metaTitle: "XML to JSON & JSON to XML Converter Online",
      metaDescription: "Convert XML to JSON and JSON to XML locally with attribute, text, repeated-node and array mapping. Includes optional quote escaping, copy and download. No uploads.",
      intro: [
        "Convert XML to JSON and JSON to XML in one workspace. Attributes use a - prefix, text uses #text, and repeated child elements become arrays for API debugging, configuration migration and sample preparation.",
        "JSON arrays generate repeated XML elements, while -prefixed object keys become XML attributes. Special text characters are escaped correctly, with optional conversion of double quotes to &quot;.",
      ],
      useCases: [
        "Turn XML API responses into JSON for frontend debugging or test fixtures.",
        "Convert JSON configuration or object arrays into XML and inspect tags, attributes and nesting.",
        "Draft migrated data structures for review by developers or testers.",
      ],
      steps: [
        "Paste JSON on the left or XML on the right, or load the examples.",
        "Choose JSON → XML or XML → JSON to update the other editor.",
        "Review attributes, text and array mappings, then copy or download the result.",
      ],
      processingNote: "Parsing, conversion, copying and downloading run entirely in your browser. Input is never uploaded, stored or executed.",
      limits: [
        "Up to 200,000 characters, 40 nesting levels and 20,000 nodes per conversion.",
        "The top-level JSON value must be an object; XML attribute values must be strings, numbers, booleans or null.",
        "DTD and entity declarations are not supported, and XML names must follow XML naming rules.",
      ],
      faq: [
        { q: "How are XML attributes and text represented?", a: "Attributes use a - prefix, so id=\"7\" becomes \"-id\": \"7\". Element text uses #text, and empty elements without attributes or children are preserved as empty strings." },
        { q: "Are repeated XML elements lost?", a: "No. Child elements with the same name are grouped into arrays. JSON arrays become repeated XML elements with the same tag name." },
        { q: "Is any data uploaded?", a: "No. XML parsing and JSON generation run entirely in the current browser without backend requests." },
      ],
      faqSchema: false,
      relatedToolIds: ["xml-editor", "json-xml", "json"],
    },
  },
  "json-csharp": {
    zh: {
      metaTitle: "JSON转C#实体类在线工具 - 生成嵌套类与JsonProperty特性",
      metaDescription: "将 JSON 转换为 C# 实体类，递归生成嵌套类与 List 集合，综合数组全部元素推断类型，支持 Newtonsoft.Json 与 System.Text.Json 特性、可空类型标注。浏览器本地生成，不上传数据。",
      intro: [
        "粘贴接口返回的 JSON 样例，即可生成可直接使用的 C# 实体类。嵌套对象递归生成独立类，数组生成 List<T> 集合，并综合数组中全部元素合并字段与类型，缺失字段自动标注可空。",
        "支持 Newtonsoft.Json 的 [JsonProperty] 与 System.Text.Json 的 [JsonPropertyName] 两种映射特性，属性名默认 PascalCase，也可保留原始键名；整数按范围映射 int/long，小数映射 double。",
      ],
      useCases: [
        "把接口文档或抓包得到的 JSON 快速转成 C# 反序列化模型。",
        "为 .NET 项目起草 DTO、实体类或配置模型。",
        "对照 JSON 样例检查字段类型与可空性，减少手写遗漏。",
      ],
      steps: [
        "粘贴 JSON 对象或数组，页面已预置示例。",
        "填写根类型名称，选择序列化特性、属性命名与可空类型选项。",
        "点击“生成 C#”，核对生成代码后复制或下载 .cs 文件。",
      ],
      processingNote: "JSON 解析与代码生成全部在浏览器本地完成，不上传或保存数据。",
      limits: [
        "JSON 最多 40 层嵌套、20,000 个节点；根节点需为对象或数组。",
        "数字使用 JavaScript 精度，超出安全整数范围的大整数请用字符串表示。",
        "类型推断仅基于当前样本，混合类型字段回退为 object，导入项目前请结合业务复核。",
      ],
      faq: [
        { q: "数组里字段不一致的对象怎么处理？", a: "工具会合并数组中全部对象的字段：共同字段保留，部分对象缺失的字段标注为可空（如 int?），类型冲突时自动拓宽（int→long→double）或回退为 object。" },
        { q: "应该选 Newtonsoft.Json 还是 System.Text.Json？", a: "项目使用 Json.NET（Newtonsoft.Json）时选 [JsonProperty]；.NET Core 3.0+ 内置序列化器选 [JsonPropertyName]。两者只在属性名与 JSON 键不一致时生成。" },
        { q: "JSON 数据会被上传吗？", a: "不会。解析与代码生成全部在浏览器本地运行，关闭页面后不留存任何输入。" },
      ],
      faqSchema: false,
      relatedToolIds: ["json-java", "json-ts", "json-to-schema"],
    },
    en: {
      metaTitle: "JSON to C# Class Generator - Nested Classes & JsonProperty Attributes",
      metaDescription: "Convert JSON to C# classes with recursive nested types, List<T> collections, type merging across array items, Newtonsoft.Json or System.Text.Json attributes and nullable annotations. Runs locally in your browser.",
      intro: [
        "Paste a JSON API sample and get ready-to-use C# classes. Nested objects become separate classes, arrays become List<T>, and fields are merged across every array element, with missing fields marked nullable.",
        "Choose Newtonsoft.Json [JsonProperty] or System.Text.Json [JsonPropertyName] mapping attributes. Properties default to PascalCase or keep original keys; integers map to int/long by range and decimals to double.",
      ],
      useCases: [
        "Turn JSON from API docs or network captures into C# deserialization models.",
        "Draft DTOs, entity classes or configuration models for .NET projects.",
        "Verify field types and nullability against a JSON sample instead of writing classes by hand.",
      ],
      steps: [
        "Paste a JSON object or array; a sample is preloaded.",
        "Set the root type name and choose serializer attributes, naming and nullable options.",
        "Select Generate C#, review the code, then copy or download the .cs file.",
      ],
      processingNote: "Parsing and code generation run entirely in your browser. Nothing is uploaded or stored.",
      limits: [
        "Up to 40 nesting levels and 20,000 nodes; the root must be an object or an array.",
        "Numbers use JavaScript precision; encode integers beyond the safe range as strings.",
        "Types are inferred from the sample only. Mixed-type fields fall back to object; review before shipping.",
      ],
      faq: [
        { q: "How are array objects with different fields handled?", a: "Fields are merged across all array elements: common fields stay, fields missing in some objects become nullable (e.g. int?), and conflicting types widen (int→long→double) or fall back to object." },
        { q: "Newtonsoft.Json or System.Text.Json?", a: "Pick [JsonProperty] for Json.NET projects and [JsonPropertyName] for the built-in serializer in .NET Core 3.0+. Attributes are emitted only when the property name differs from the JSON key." },
        { q: "Is my JSON uploaded?", a: "No. Parsing and generation run locally in your browser, and nothing is retained after you close the page." },
      ],
      faqSchema: false,
      relatedToolIds: ["json-java", "json-ts", "json-to-schema"],
    },
  },
  "fullwidth-converter": {
    zh: {
      metaTitle: "全角半角转换在线工具 - 全角字符与半角字符互转",
      metaDescription: "全角半角在线互转工具，支持字母、数字、标点与空格分类转换，按 Unicode 标准映射实时处理，汉字与 。，、 等标点不受影响，可交换反向转换、复制或下载，浏览器本地运行。",
      intro: [
        "输入或粘贴文本，在全角字符（ＡＢＣ１２３！）与半角字符（ABC123!）之间实时互转。转换按 Unicode 标准映射：ASCII !-~ 对应全角 ！-～，半角空格对应全角空格 U+3000。",
        "可按字母、数字、标点符号、空格四类分别勾选转换范围，未勾选的类别原样保留；汉字与中文标点（。，、等）不在映射范围内，始终保持不变。",
      ],
      useCases: [
        "把日文输入法或旧系统产生的全角字母数字规范化为半角。",
        "将表格、表单中的半角字符转为全角，满足排版或录入规范。",
        "清理混合宽度文本，统一代码、单号、金额中的字符宽度。",
      ],
      steps: [
        "选择转换方向（半角→全角或全角→半角）。",
        "勾选需要转换的字符类别，输入文本后结果实时更新。",
        "核对结果，可交换反向转换检查，然后复制或下载 TXT。",
      ],
      processingNote: "文本仅在浏览器本地处理，不上传服务器。",
      limits: [
        "单次最多 100,000 字符，超长内容请分段转换。",
        "仅转换 Unicode 标准全角/半角映射区字符；中文标点与汉字不参与转换。",
      ],
      faq: [
        { q: "全角和半角有什么区别？", a: "半角字符占一个标准字符宽度（如 ABC123），全角字符占两个宽度（如 ＡＢＣ１２３）。全角形式常见于中日韩排版与旧式输入法。" },
        { q: "中文标点会被转换吗？", a: "，！？：；（）等全角形式有半角对应，会参与转换；。，、等没有半角映射，保持不变。汉字始终不受影响。" },
        { q: "转换会上传我的文本吗？", a: "不会。全部转换在浏览器本地实时完成，文本不会发送到服务器。" },
      ],
      faqSchema: false,
      relatedToolIds: ["chinese-converter", "case-convert", "word-count"],
    },
    en: {
      metaTitle: "Full-width ⇄ Half-width Converter Online",
      metaDescription: "Convert between full-width and half-width characters live. Filter by letters, digits, punctuation and spaces using the standard Unicode mapping; Chinese text stays untouched. Copy, download and reverse-convert locally.",
      intro: [
        "Type or paste text and convert between full-width forms (ＡＢＣ１２３！) and half-width forms (ABC123!) instantly. The tool uses the standard Unicode mapping: ASCII !-~ maps to ！-～, and space maps to U+3000.",
        "Toggle letters, digits, punctuation and spaces independently; unchecked categories pass through unchanged. Chinese characters and CJK punctuation without half-width counterparts are never modified.",
      ],
      useCases: [
        "Normalize full-width letters and digits produced by CJK input methods or legacy systems.",
        "Convert half-width text to full-width to meet typography or data-entry conventions.",
        "Clean mixed-width text so IDs, amounts and codes use a consistent character width.",
      ],
      steps: [
        "Choose a direction: half-width to full-width, or full-width to half-width.",
        "Check the character categories to convert; results update live as you type.",
        "Review the output, swap to verify the round trip, then copy or download TXT.",
      ],
      processingNote: "Text is processed locally in your browser and never uploaded.",
      limits: [
        "Up to 100,000 characters per conversion; split longer content into parts.",
        "Only characters in the standard Unicode full-width/half-width mapping are converted.",
      ],
      faq: [
        { q: "What is the difference between full-width and half-width?", a: "Half-width characters occupy one standard character cell (ABC123); full-width characters occupy two (ＡＢＣ１２３). Full-width forms are common in CJK typography and legacy input methods." },
        { q: "Is Chinese punctuation converted?", a: "Full-width forms such as ，！？：；（） have half-width counterparts and are converted. Characters like 。，、 have no half-width mapping and stay unchanged. Han characters are never modified." },
        { q: "Is my text uploaded?", a: "No. Conversion runs entirely in your browser in real time." },
      ],
      faqSchema: false,
      relatedToolIds: ["chinese-converter", "case-convert", "word-count"],
    },
  },
  "morse-code": {
    zh: {
      metaTitle: "摩斯密码在线转换工具 - 摩尔斯电码加密解密与试听",
      metaDescription: "摩斯密码在线转换器，支持文本与摩尔斯电码互转、中文转拼音后编码、标准时序音频试听（速度/音调/音量可调）、逐字母高亮与电码对照表，浏览器本地处理。",
      intro: [
        "输入文本或摩尔斯电码，实时完成双向转换。采用国际电信联盟（ITU）国际摩斯电码，覆盖 A-Z、0-9 与常用标点；字母间用空格分隔，单词间用 / 或三个空格分隔。",
        "中文可先按无声调拼音编码（如“你好”→ NI HAO），多音字按词组语境匹配。生成的电码可按标准时序试听：点 1 单位、划 3 单位、字母间隔 3 单位、单词间隔 7 单位，速度、音调、音量均可调，播放时逐字母高亮。",
      ],
      useCases: [
        "把文字转成摩斯电码，用于游戏解谜、暗号或趣味创作。",
        "解码收到的摩尔斯电码，核对点划与分隔是否规范。",
        "通过音频试听学习摩斯电码的节奏与听辨。",
      ],
      steps: [
        "选择转换方向，输入文本或电码，结果实时生成。",
        "编码时可选中文处理方式、单词分隔符与不支持字符的处理策略。",
        "点击播放试听电码，调节速度、音调与音量，然后复制或下载结果。",
      ],
      processingNote: "转换与音频合成全部在浏览器本地完成，不上传内容。",
      limits: [
        "单次最多 20,000 字符；试听最多 500 个字母，更长电码请分段播放。",
        "电码表不含汉字，中文按拼音编码后不可无损还原为原汉字。",
        "解码默认输出大写字母；未知电码可报错或替换为 ?。",
      ],
      faq: [
        { q: "中文怎么转摩斯密码？", a: "国际摩斯电码没有汉字。工具默认先把中文转成无声调拼音再编码，例如“你好世界”→ NI HAO SHI JIE；也可以选择忽略汉字只编码其余字符。" },
        { q: "点和划用什么符号输入？", a: "点支持 . · • * ．，划支持 - — – −，解码时会自动规范化。字母之间用空格分隔，单词之间用 / 或三个及以上空格分隔。" },
        { q: "SOS 的摩斯电码是什么？", a: "SOS 编码为 ... --- ...，即三短、三长、三短，是国际通用的求救信号。" },
      ],
      faqSchema: false,
      relatedToolIds: ["base64", "unicode", "pinyin"],
    },
    en: {
      metaTitle: "Morse Code Translator Online - Encode, Decode & Listen",
      metaDescription: "Translate text to Morse code and back with ITU international codes, Chinese-to-pinyin encoding, standard-timing audio playback with adjustable speed, tone and volume, letter highlighting and a reference chart. Local processing.",
      intro: [
        "Type text or Morse code and convert both ways in real time. The tool uses ITU International Morse code covering A-Z, 0-9 and common punctuation; letters are separated by spaces and words by / or three spaces.",
        "Chinese can be encoded via toneless pinyin (你好 → NI HAO) with phrase-context polyphone handling. Listen to the result with standard timing — dot 1 unit, dash 3 units, letter gap 3 units, word gap 7 units — with adjustable speed, tone and volume and per-letter highlighting.",
      ],
      useCases: [
        "Encode messages as Morse code for puzzles, games or creative projects.",
        "Decode received Morse code and verify dots, dashes and separators.",
        "Learn Morse rhythm and recognition through timed audio playback.",
      ],
      steps: [
        "Choose a direction and type text or code; results update live.",
        "When encoding, pick Chinese handling, the word separator and unsupported-character policy.",
        "Press Play to listen, adjust speed, tone and volume, then copy or download the result.",
      ],
      processingNote: "Conversion and audio synthesis run entirely in your browser. Nothing is uploaded.",
      limits: [
        "Up to 20,000 characters per conversion; playback is limited to 500 letters.",
        "Morse has no Han characters; pinyin-encoded Chinese cannot be restored losslessly.",
        "Decoded text is uppercase; unknown codes can raise an error or become ?.",
      ],
      faq: [
        { q: "How is Chinese converted to Morse code?", a: "International Morse has no Han characters. By default the tool converts Chinese to toneless pinyin first, e.g. 你好世界 → NI HAO SHI JIE, or you can ignore Han characters and encode the rest." },
        { q: "Which symbols are accepted as dots and dashes?", a: "Dots: . · • * ． Dashes: - — – −. Symbols are normalized automatically. Separate letters with spaces and words with / or three or more spaces." },
        { q: "What is SOS in Morse code?", a: "SOS encodes as ... --- ... — three short, three long, three short — the international distress signal." },
      ],
      faqSchema: false,
      relatedToolIds: ["base64", "unicode", "pinyin"],
    },
  },
  "json-toml": {
    zh: {
      metaTitle: "JSON与TOML互转在线工具 - JSON转TOML、TOML转JSON",
      metaDescription: "JSON与TOML双向转换在线工具，支持嵌套对象、数组、表格、数组表格、注释与日期时间，提供校验、复制和下载。所有转换均在浏览器本地完成，不上传数据。",
      intro: [
        "在同一个工作区完成 JSON 转 TOML 与 TOML 转 JSON。JSON 对象可生成 TOML 键值、表格和数组表格，适合整理配置、迁移样例和检查接口数据。",
        "TOML 解析覆盖注释、点分键、引号键、内联表与标准日期时间。日期时间输出为 ISO 字符串；TOML 不支持 null，工具会明确报错而不是静默删除字段。",
      ],
      useCases: [
        "把 JSON 配置样例转成 TOML，检查键名、层级和数组表格是否符合预期。",
        "把现有 TOML 配置转成 JSON，继续用于接口调试、测试数据或文档展示。",
        "在迁移配置文件时快速生成目标格式，再由开发人员复核类型和边界值。",
      ],
      steps: [
        "在左侧粘贴 JSON，或在右侧粘贴 TOML，也可以加载示例。",
        "点击 JSON → TOML 或 TOML → JSON，另一侧会显示转换结果。",
        "核对表格、数组和日期时间，随后复制或下载对应格式的文件。",
      ],
      processingNote: "解析、转换、复制和下载均在浏览器本地完成，不上传、保存或执行输入内容。",
      limits: [
        "JSON 顶层必须是对象；TOML 文档本身也只支持根表格。",
        "单次最多 200,000 字符、40 层嵌套和 20,000 个节点。",
        "TOML 不支持 null；超出 JSON 安全整数范围的大整数会提示改用字符串。",
      ],
      faq: [
        { q: "JSON 数组可以直接作为 TOML 根节点吗？", a: "不可以。TOML 根节点必须是表格，因此 JSON 顶层需要是对象；对象内部的数组可以正常转换，对象数组会生成数组表格。" },
        { q: "JSON 中的 null 会怎么处理？", a: "TOML 没有 null 类型。工具会停止转换并指出该问题，请移除字段或改成明确的字符串，避免静默丢数据。" },
        { q: "转换会上传配置吗？", a: "不会。TOML 解析和 JSON 转换全部在当前浏览器内完成，不依赖后端接口。" },
      ],
      faqSchema: false,
      relatedToolIds: ["json-yaml", "json", "table-json"],
    },
    en: {
      metaTitle: "JSON to TOML & TOML to JSON Converter Online",
      metaDescription: "Convert JSON to TOML and TOML to JSON locally with nested objects, arrays, tables, arrays of tables, comments and date/time support. Validate, copy and download without uploads.",
      intro: [
        "Convert JSON to TOML and TOML to JSON in one workspace. JSON objects become TOML keys, tables and arrays of tables for configuration preparation, sample migration and API data inspection.",
        "The TOML parser supports comments, dotted and quoted keys, inline tables and standard date/time values. Dates become ISO strings. Because TOML has no null, null values are reported instead of silently dropped.",
      ],
      useCases: [
        "Turn JSON configuration samples into TOML and inspect keys, nesting and arrays of tables.",
        "Convert existing TOML configuration to JSON for API debugging, fixtures or documentation.",
        "Draft a target configuration format during migration, then review types and edge values.",
      ],
      steps: [
        "Paste JSON on the left or TOML on the right, or load the examples.",
        "Choose JSON → TOML or TOML → JSON to update the other editor.",
        "Review tables, arrays and date/time values, then copy or download the result.",
      ],
      processingNote: "Parsing, conversion, copying and downloading run entirely in your browser. Input is never uploaded, stored or executed.",
      limits: [
        "The top-level JSON value must be an object because a TOML document has a root table.",
        "Up to 200,000 characters, 40 nesting levels and 20,000 nodes per conversion.",
        "TOML has no null. Integers outside JSON's safe range are reported so they can be represented as strings.",
      ],
      faq: [
        { q: "Can a JSON array be the TOML root?", a: "No. A TOML document starts with a table, so the top-level JSON value must be an object. Arrays inside objects are supported, and arrays of objects become arrays of tables." },
        { q: "What happens to JSON null?", a: "TOML has no null type. Conversion stops with a clear error so you can remove the field or use an explicit string instead of silently losing data." },
        { q: "Is my configuration uploaded?", a: "No. TOML parsing and JSON conversion run entirely in the current browser without backend requests." },
      ],
      faqSchema: false,
      relatedToolIds: ["json-yaml", "json", "table-json"],
    },
  },
  "json-dart": {
    zh: {
      metaTitle: "JSON转Dart在线工具 - 生成Dart类与Flutter模型",
      metaDescription: "将 JSON 转换为 Dart 类，递归生成嵌套类与 List 集合，综合数组元素推断类型，支持 null 与缺失字段可空标注、自定义根类名和私有字段。浏览器本地生成，不上传数据。",
      intro: [
        "粘贴 JSON 样例，快速生成 Dart 类定义。嵌套对象会生成独立类，数组生成 List<T>，并综合数组中全部对象合并字段，便于起草 Flutter 模型、接口数据类型和测试样例。",
        "出现 null 或在部分数组元素中缺失的字段会标注为可空类型；整数、小数、布尔值与字符串分别映射为 int、double、bool 和 String，混合类型回退为 Object?。",
      ],
      useCases: [
        "把接口返回的 JSON 快速转成 Dart 或 Flutter 数据模型。",
        "为 Dart 项目起草 DTO、配置模型或测试数据结构。",
        "对照 JSON 样例检查字段类型、集合结构和可空性，减少手写遗漏。",
      ],
      steps: [
        "粘贴 JSON 对象或对象数组，页面提供示例。",
        "填写根类名，并按需勾选私有字段。",
        "点击“生成 Dart”，核对代码后复制或下载 .dart 文件。",
      ],
      processingNote: "JSON 解析与 Dart 代码生成全部在浏览器本地完成，不上传或保存数据。",
      limits: [
        "单次最多 200,000 字符、40 层嵌套和 20,000 个节点；根节点需为对象或数组。",
        "数字使用 JavaScript 精度，超出安全整数范围的数值请在 JSON 中使用字符串。",
        "类型推断仅基于当前样例；生成代码不包含 JSON 序列化逻辑，导入项目前请结合业务复核。",
      ],
      faq: [
        { q: "数组里字段不一致的对象怎么处理？", a: "工具会合并全部数组元素的字段。部分元素缺失的字段标注为可空类型；数值冲突会拓宽为 double，其他类型冲突回退为 Object?。" },
        { q: "私有字段选项会改变什么？", a: "生成字段会添加下划线前缀，例如 userName 变为 _userName。类名与构造参数会同步调整，便于控制 Dart 类内部的字段可见性。" },
        { q: "JSON 数据会被上传吗？", a: "不会。解析和代码生成全部在浏览器本地运行，关闭页面后不会保留输入。" },
      ],
      faqSchema: false,
      relatedToolIds: ["json-csharp", "json-ts", "json-java"],
    },
    en: {
      metaTitle: "JSON to Dart Class Generator - Dart & Flutter Models",
      metaDescription: "Convert JSON to Dart classes with recursive nested types, List collections, merged array fields, nullable annotations, custom root class names and private fields. Runs locally in your browser.",
      intro: [
        "Paste a JSON sample to generate Dart class definitions. Nested objects become classes, arrays become List<T>, and fields are merged across array items for Flutter models, API data types and fixtures.",
        "Null or missing fields become nullable. Integers, decimals, booleans and strings map to int, double, bool and String, while mixed types fall back to Object?.",
      ],
      useCases: [
        "Turn JSON API responses into Dart or Flutter data models.",
        "Draft Dart DTOs, configuration models or test data structures.",
        "Review field types, collection shapes and nullability against a JSON sample.",
      ],
      steps: [
        "Paste a JSON object or an array of objects; an example is available.",
        "Set the root class name and optionally enable private fields.",
        "Select Generate Dart, review the code, then copy or download the .dart file.",
      ],
      processingNote: "JSON parsing and Dart code generation run entirely in your browser. Nothing is uploaded or stored.",
      limits: [
        "Up to 200,000 characters, 40 nesting levels and 20,000 nodes; the root must be an object or an array.",
        "Numbers use JavaScript precision. Represent integers beyond the safe range as strings.",
        "Types are inferred from the sample only. JSON serialization code is not generated; review before importing into a project.",
      ],
      faq: [
        { q: "How are inconsistent objects in an array handled?", a: "Fields are merged across every array element. Fields missing from some items become nullable, numeric conflicts widen to double, and other type conflicts fall back to Object?." },
        { q: "What does private fields change?", a: "Field names receive an underscore prefix, such as userName becoming _userName. Class constructors are updated to match the private field names." },
        { q: "Is my JSON uploaded?", a: "No. Parsing and generation run locally in your browser, and input is not retained after you close the page." },
      ],
      faqSchema: false,
      relatedToolIds: ["json-csharp", "json-ts", "json-java"],
    },
  },
  gzip: {
    zh: {
      metaTitle: "Gzip压缩解压在线工具 - 文本转Base64与Gzip还原",
      metaDescription: "Gzip 在线压缩与解压工具，将文本压缩为 Base64 Gzip 数据，或把 Base64 还原为 UTF-8 文本。支持中文、Emoji、示例、复制与 .gz 下载，全部在浏览器本地完成。",
      intro: [
        "在浏览器中将文本压缩为 Gzip，并以 Base64 文本展示结果；也可以粘贴 Base64 压缩数据，还原为 UTF-8 文本。适合压缩 JSON、日志、配置和较长的文本样例，便于复制、传输与调试。",
        "工具直接使用浏览器原生 CompressionStream 与 DecompressionStream，不依赖后端接口。输入内容不会上传或保存，解压时会校验 Base64、Gzip 数据与 UTF-8 编码。",
      ],
      useCases: [
        "压缩重复较多的 JSON、日志或配置文本，减小粘贴与传输体积。",
        "还原接口文档、抓包结果或其它工具生成的 Base64 Gzip 文本。",
        "在本地核对压缩前后内容，并下载标准 .gz 文件或解压后的 TXT 文件。",
      ],
      steps: [
        "选择“文本 → Gzip”或“Gzip → 文本”，输入对应内容，也可以加载示例。",
        "点击压缩或解压，在结果区查看 Base64 或还原后的文本。",
        "核对原始大小、压缩大小与压缩比，随后复制结果或下载文件。",
      ],
      processingNote: "压缩、解压、复制与下载均在浏览器本地完成，不上传或保存输入内容。",
      limits: [
        "原始文本最多 2 MB，Base64 对应的压缩数据最多 4 MB，解压结果最多 10 MB。",
        "仅支持标准 Base64 Gzip 数据；自动忽略空白，也接受省略末尾补位的 Base64。",
        "解压内容必须是有效 UTF-8 文本；Gzip 只压缩数据，不提供加密或保密性。",
      ],
      faq: [
        { q: "为什么压缩结果还要使用 Base64？", a: "Gzip 的原始输出是二进制数据，不能安全地直接粘贴到文本框或 JSON 字符串中。工具将 Gzip 字节编码为 Base64，方便复制和传输；下载 .gz 时则保存原始二进制。" },
        { q: "Gzip 可以用来加密敏感内容吗？", a: "不可以。Gzip 只减少数据体积，任何人都能解压，不提供机密性或完整性保护。敏感内容应使用专门的加密方案，并避免粘贴到不受信任的在线服务。" },
        { q: "支持中文和 Emoji 吗？", a: "支持。文本先按 UTF-8 编码再压缩，解压后按 UTF-8 还原，因此中文、Emoji 和换行可以无损往返。" },
      ],
      faqSchema: false,
      relatedToolIds: ["base64", "hash", "url"],
    },
    en: {
      metaTitle: "Gzip Compressor & Decompressor Online - Text to Base64",
      metaDescription: "Compress text to Base64-encoded Gzip data or restore Base64 Gzip content as UTF-8 text. Supports Chinese, emoji, examples, copy and .gz downloads entirely in your browser.",
      intro: [
        "Compress text to Gzip and display the result as Base64, or paste Base64 Gzip data to restore UTF-8 text. It is useful for reducing repetitive JSON, logs, configuration and long text samples before copying or transferring them.",
        "The tool uses native CompressionStream and DecompressionStream APIs without a backend. Nothing is uploaded or stored, and Base64, Gzip and UTF-8 validation helps identify damaged or incompatible input.",
      ],
      useCases: [
        "Reduce the size of repetitive JSON, logs or configuration text for easier copying and transfer.",
        "Restore Base64 Gzip text from API documentation, network captures or other tools.",
        "Verify compressed content locally, then download a standard .gz file or the decompressed TXT file.",
      ],
      steps: [
        "Choose Text → Gzip or Gzip → Text, enter the matching content, or load the example.",
        "Compress or decompress to view Base64 or the restored text.",
        "Review original size, compressed size and ratio, then copy the result or download a file.",
      ],
      processingNote: "Compression, decompression, copying and downloading run entirely in your browser. Nothing is uploaded or stored.",
      limits: [
        "Up to 2 MB of source text, 4 MB of compressed data represented by Base64, and 10 MB of decompressed output.",
        "Standard Base64 Gzip data is supported; whitespace is ignored and omitted trailing padding is accepted.",
        "Decompressed content must be valid UTF-8 text. Gzip reduces size but does not encrypt or protect confidentiality.",
      ],
      faq: [
        { q: "Why is the compressed result shown as Base64?", a: "Gzip output is binary and cannot be pasted safely into text fields or JSON strings. Base64 makes the bytes portable for copying and transfer, while the .gz download preserves the original binary data." },
        { q: "Can Gzip encrypt sensitive content?", a: "No. Gzip only reduces data size; anyone can decompress it. It provides neither confidentiality nor integrity protection. Use a dedicated encryption solution for sensitive content and avoid untrusted online services." },
        { q: "Are Chinese and emoji supported?", a: "Yes. Text is encoded as UTF-8 before compression and decoded as UTF-8 after decompression, so Chinese, emoji and line breaks round trip without loss." },
      ],
      faqSchema: false,
      relatedToolIds: ["base64", "hash", "url"],
    },
  },
  "json-get": {
    zh: {
      metaTitle: "JSON与GET请求参数互转 - JSON转Query String在线工具",
      metaDescription: "JSON 与 GET 请求参数双向转换在线工具，支持点号与方括号嵌套、URL 编码解码、完整 URL 解析、重复参数数组合并、复制与下载。全部在浏览器本地完成，不上传数据。",
      intro: [
        "在 JSON 对象与 GET 请求参数之间双向转换。JSON 嵌套对象使用点号展开，数组使用 [0]、[1] 索引，生成适合接口联调的 query string；反向转换时可还原嵌套对象与数组。",
        "支持粘贴完整 URL、? 开头的查询串或裸参数。参数名和值默认进行 URL 编码，转换时自动处理中文、空格、&、= 等字符；重复参数保留为数组，避免静默丢失。",
      ],
      useCases: [
        "把接口文档中的 JSON 请求样例快速转成 GET 参数，用于浏览器、cURL 或调试工具验证。",
        "把抓包或日志中的完整请求 URL 还原为 JSON，检查参数层级、重复值和空参数。",
        "整理前端埋点、搜索条件与分页参数，生成可复制的 query string。",
      ],
      steps: [
        "在 JSON 或 GET 参数区域粘贴内容，也可以点击示例同时查看两种格式。",
        "需要时切换 URL 编码与嵌套还原选项，然后点击 JSON → GET 或 GET → JSON。",
        "核对参数数量、重复参数和跳过的空容器，随后复制或下载对应内容。",
      ],
      processingNote: "JSON 解析、URL 编解码、结构还原、复制与下载均在浏览器本地完成，不上传、保存或执行输入内容。",
      limits: [
        "单次最多 200,000 个字符、40 层嵌套和 20,000 个参数。",
        "GET 参数值默认保留为字符串；JSON 中的数字、布尔值和 null 会转成对应文本。",
        "空对象与空数组会跳过并计数；数组索引必须从 0 连续填写，冲突路径会明确报错。",
      ],
      faq: [
        { q: "嵌套对象和数组怎么表示？", a: "默认使用 filter.status=ok 表示嵌套对象，使用 tags[0]=json 表示数组；GET 转 JSON 时会按点号和方括号还原结构。JSON 键名中的字面点号与方括号会被编码，避免与路径语法混淆。" },
        { q: "重复参数会丢失吗？", a: "不会。同一个参数出现多次时，JSON 中会保存为字符串数组，例如 dup=1&dup=2 转为 \"dup\": [\"1\", \"2\"]。若同一路径同时作为值和容器，则停止转换并提示冲突。" },
        { q: "数据会上传吗？", a: "不会。解析、编码、嵌套还原与文件生成全部在当前浏览器内完成，不依赖后端接口。" },
      ],
      faqSchema: false,
      relatedToolIds: ["json", "url-query-formatter", "json-to-schema"],
    },
    en: {
      metaTitle: "JSON & GET Query Converter - JSON to Query String Online",
      metaDescription: "Convert JSON objects and GET query parameters both ways locally. Supports dot/bracket nesting, URL encoding, full URLs, duplicate arrays, copy and download. No uploads or backend required.",
      intro: [
        "Convert between JSON objects and GET query parameters in one workspace. Nested JSON objects use dot notation and arrays use indexes such as [0] and [1]; the reverse conversion restores objects and arrays.",
        "Paste a full URL, a query string with a ? prefix or bare parameters. Names and values are URL-encoded by default, including Chinese, spaces, & and =. Repeated parameters become arrays instead of being silently overwritten.",
      ],
      useCases: [
        "Turn JSON request samples from API documentation into GET parameters for browsers, cURL or debugging tools.",
        "Restore captured URLs and log entries to JSON to inspect nesting, repeated values and empty parameters.",
        "Prepare analytics, search and pagination parameters as a copy-ready query string.",
      ],
      steps: [
        "Paste content into the JSON or GET parameters editor, or load the example to see both formats.",
        "Adjust URL encoding and nested restoration if needed, then select JSON → GET or GET → JSON.",
        "Review parameter counts, duplicates and skipped empty containers, then copy or download the result.",
      ],
      processingNote: "JSON parsing, URL encoding and decoding, structure restoration, copying and downloading run entirely in your browser. Input is never uploaded, stored or executed.",
      limits: [
        "Up to 200,000 characters, 40 nesting levels and 20,000 parameters per conversion.",
        "Query values remain strings; JSON numbers, booleans and null become their textual forms.",
        "Empty objects and arrays are skipped and counted. Array indexes must be continuous from 0, and conflicting paths report an error.",
      ],
      faq: [
        { q: "How are nested objects and arrays represented?", a: "By default, filter.status=ok represents a nested object and tags[0]=json represents an array. Reverse conversion restores the structure from dots and brackets. Literal dots and brackets in JSON keys are encoded so they cannot be confused with path syntax." },
        { q: "Are repeated parameters lost?", a: "No. Repeated parameters become arrays of strings, so dup=1&dup=2 becomes \"dup\": [\"1\", \"2\"]. If the same path is used as both a value and a container, conversion stops with a conflict error." },
        { q: "Is any data uploaded?", a: "No. Parsing, encoding, nested restoration and file generation run entirely in the current browser without backend requests." },
      ],
      faqSchema: false,
      relatedToolIds: ["json", "url-query-formatter", "json-to-schema"],
    },
  },
  "json-merge": {
    zh: {
      metaTitle: "JSON合并工具 - 多份JSON对象深度合并在线",
      metaDescription: "JSON 合并在线工具，按顺序深度合并 2–20 份 JSON 对象，支持数组覆盖、拼接与结构去重、冲突来源报告、撤销、复制和下载。全部在浏览器本地完成，不上传数据。",
      intro: [
        "将多份 JSON 对象按文档顺序合并为一个结果。嵌套对象会逐层合并，新增字段保留，同名标量由后续文档覆盖；每一步都可查看冲突路径、前后来源与处理方式。",
        "数组可作为整体覆盖，也可拼接或拼接后按结构去重。去重忽略对象键顺序，保留数组顺序、首次出现的值与数字、字符串、布尔值等类型差异。",
      ],
      useCases: [
        "合并接口文档、环境配置或多层配置片段，快速生成完整 JSON。",
        "整理 Mock 数据与测试 fixture，合并公共字段和场景差异。",
        "核对多份配置的同名字段，确认最终值来自哪一份文档。",
      ],
      steps: [
        "在 2–20 个文档框中粘贴 JSON 对象，可调整文档顺序或加载示例。",
        "选择数组覆盖、拼接或去重，点击“合并 JSON”。",
        "检查合并结果与冲突报告，可撤销文档操作、复制结果或下载 .json 文件。",
      ],
      processingNote: "JSON 解析、校验、合并、复制与下载均在浏览器本地完成，不上传、保存或执行输入内容。",
      limits: [
        "支持 2–20 份文档；每份最多 200,000 字符，所有文档合计最多 2,000,000 字符。",
        "每份最多 40 层嵌套、20,000 个节点，所有文档合计最多 100,000 个节点。",
        "顶层必须是对象；拒绝 __proto__、prototype 和 constructor 等危险键，冲突报告最多展示 500 条。",
      ],
      faq: [
        { q: "嵌套对象和数组分别怎么合并？", a: "对象会递归合并，同名标量由后续文档覆盖。数组不按索引深度合并，而是按所选策略整体覆盖、拼接或拼接后去重。" },
        { q: "数组去重会去掉哪些重复项？", a: "按完整结构判断重复，对象键顺序不同仍视为相同；数组顺序与值类型不同则保留。结果保留首次出现的项。" },
        { q: "冲突报告中的来源怎么理解？", a: "来源使用当前文档编号。前置来源是冲突前最近提供该值的文档，后置来源是本次触发覆盖、拼接或去重的文档。" },
        { q: "JSON 数据会上传吗？", a: "不会。解析、校验与合并全部在当前浏览器内完成，不依赖后端接口。" },
      ],
      faqSchema: false,
      relatedToolIds: ["json", "json-diff", "json-editor", "json-sort"],
    },
    en: {
      metaTitle: "JSON Merge Tool - Deep Merge Multiple JSON Objects Online",
      metaDescription: "Merge 2–20 JSON objects in sequence with deep object merging, array overwrite, concatenation or structural deduplication, conflict source reports, undo, copy and download. Runs locally in your browser.",
      intro: [
        "Combine multiple JSON objects in document order. Nested objects merge recursively, new fields are retained, and later scalar values win. The conflict report shows each path, its previous and incoming sources, and the applied resolution.",
        "Arrays can be replaced, concatenated, or concatenated with structural deduplication. Deduplication ignores object key order while preserving array order, first occurrences and differences between value types.",
      ],
      useCases: [
        "Combine API documentation, environment settings or layered configuration fragments into one JSON document.",
        "Organize Mock data and test fixtures by merging shared fields with scenario-specific values.",
        "Review same-name fields across configurations and identify which document supplied each final value.",
      ],
      steps: [
        "Paste JSON objects into 2–20 document editors, reorder them if needed, or load the example.",
        "Choose array overwrite, concatenation or deduplication, then select Merge JSON.",
        "Review the result and conflict report, undo document changes, copy the output or download a .json file.",
      ],
      processingNote: "JSON parsing, validation, merging, copying and downloading run entirely in your browser. Input is never uploaded, stored or executed.",
      limits: [
        "Supports 2–20 documents with up to 200,000 characters each and 2,000,000 characters in total.",
        "Each document supports 40 nesting levels and 20,000 nodes, with 100,000 nodes across all documents.",
        "Roots must be objects. Unsafe keys such as __proto__, prototype and constructor are rejected; the conflict preview shows up to 500 entries.",
      ],
      faq: [
        { q: "How are nested objects and arrays merged?", a: "Objects merge recursively and later scalar values win. Arrays are not merged by index; the selected policy replaces, concatenates or deduplicates the whole array." },
        { q: "What counts as a duplicate during array deduplication?", a: "Duplicates are based on complete structure. Object key order is ignored, while array order and value types remain significant. The first occurrence is kept." },
        { q: "What do conflict sources mean?", a: "Sources use the current document numbers. The previous source last supplied the value before the conflict; the incoming source triggered the overwrite, concatenation or deduplication." },
        { q: "Is my JSON uploaded?", a: "No. Parsing, validation and merging run entirely in the current browser without backend requests." },
      ],
      faqSchema: false,
      relatedToolIds: ["json", "json-diff", "json-editor", "json-sort"],
    },
  },
  runjs: {
    zh: {
      metaTitle: "RunJS在线编辑器 - HTML CSS JS在线运行与预览",
      metaDescription: "RunJS 在线编辑器支持 HTML、CSS、JavaScript 三栏编写、手动或自动运行、沙箱预览、控制台、全屏与 ZIP 下载。代码仅在浏览器本地执行，不上传。",
      intro: [
        "在同一个工作区编写 HTML、CSS 和 JavaScript，立即查看页面效果。支持手动运行、停止改动后的自动运行、全屏预览以及 console.log 等控制台输出，适合快速验证前端片段。",
        "预览运行在禁用同源访问的沙箱 iframe 中，并通过内容安全策略限制外部资源、网络请求、弹窗和表单提交。代码不会发送到服务器，也不需要安装本地运行环境。",
      ],
      useCases: [
        "快速验证 HTML 结构、CSS 样式和 JavaScript 事件是否按预期配合。",
        "复现页面布局或交互问题，缩小为可分享、可下载的最小示例。",
        "编写教学演示和临时原型，检查控制台输出与运行时异常。",
      ],
      steps: [
        "分别编辑 HTML、CSS 与 JavaScript，也可以加载完整示例。",
        "点击运行，或开启自动运行；在全屏预览中检查桌面与窄屏效果。",
        "在控制台排查错误，随后下载包含 index.html、style.css 和 script.js 的 ZIP。",
      ],
      processingNote: "代码在浏览器沙箱内执行，控制台通过 postMessage 返回。预览默认阻止外部资源和网络请求，代码不会上传、保存或依赖后端。",
      limits: [
        "每个编辑器最多 100,000 字符，三个编辑器合计最多 300,000 字符。",
        "外部图片、字体、接口请求与跨域脚本默认被阻止；需要这些资源时请在本地环境运行。",
        "同步死循环可能阻塞浏览器页面，请避免 while(true) 等无法让出执行线程的代码。",
      ],
      faq: [
        { q: "RunJS 会把代码上传到服务器吗？", a: "不会。HTML、CSS 和 JavaScript 都在当前浏览器的沙箱 iframe 中执行，控制台消息通过本地 postMessage 返回，不依赖后端。" },
        { q: "为什么图片或接口请求没有加载？", a: "预览默认限制外部资源和网络请求，以降低示例代码带来的风险。请在本地开发环境中验证需要外部资源的功能。" },
        { q: "自动运行和手动运行有什么区别？", a: "手动运行只在点击运行时更新预览；自动运行会在停止编辑约 0.7 秒后执行最新代码。" },
      ],
      faqSchema: false,
      relatedToolIds: ["javascript-formatter", "html-formatter", "css-formatter"],
    },
    en: {
      metaTitle: "RunJS Online Editor - Run HTML, CSS & JavaScript",
      metaDescription: "Write HTML, CSS and JavaScript side by side with manual or auto-run, sandboxed preview, console output, fullscreen view and ZIP download. Code runs locally and is never uploaded.",
      intro: [
        "Write HTML, CSS and JavaScript in one workspace and inspect the result immediately. Manual run, auto-run, fullscreen preview and console output make it useful for quick frontend experiments and reproducible demos.",
        "The preview runs in a sandboxed iframe without same-origin access. A content security policy blocks external resources, network requests, popups and form submissions by default. Nothing is sent to a server.",
      ],
      useCases: [
        "Check how HTML structure, CSS styling and JavaScript events work together.",
        "Reduce a layout or interaction bug to a small, downloadable example.",
        "Build teaching demos and temporary prototypes while inspecting console errors.",
      ],
      steps: [
        "Edit HTML, CSS and JavaScript separately, or load the complete example.",
        "Select Run or enable auto-run, then inspect the preview in normal or fullscreen view.",
        "Use the console to investigate errors, then download a ZIP containing index.html, style.css and script.js.",
      ],
      processingNote: "Code executes in a browser sandbox and console messages return through postMessage. External resources and network requests are blocked by default; code is not uploaded, stored or sent to a backend.",
      limits: [
        "Up to 100,000 characters per editor and 300,000 characters across all three editors.",
        "External images, fonts, API requests and cross-origin scripts are blocked by default. Test those features in a local development environment.",
        "Synchronous infinite loops can block the browser page. Avoid code such as while(true) that never yields execution.",
      ],
      faq: [
        { q: "Is my code uploaded?", a: "No. HTML, CSS and JavaScript execute in a sandboxed iframe in your browser. Console messages return through local postMessage without a backend." },
        { q: "Why did an image or API request fail?", a: "The preview restricts external resources and network requests by default to reduce risk. Verify features that need those resources in a local development environment." },
        { q: "How does auto-run differ from manual run?", a: "Manual run updates the preview only when selected. Auto-run executes the latest code about 0.7 seconds after you stop editing." },
      ],
      faqSchema: false,
      relatedToolIds: ["javascript-formatter", "html-formatter", "css-formatter"],
    },
  },
  xpath: {
    zh: {
      metaTitle: "XPath在线测试 - HTML XML节点与表达式验证",
      metaDescription: "在线测试 XPath 1.0 表达式，支持 HTML/XML 文档、可选上下文节点、元素、属性、文本以及 count()、string()、boolean() 标量结果。本地解析，可复制和下载。",
      intro: [
        "粘贴 HTML 或 XML 文档，输入 XPath 表达式并立即查看匹配结果。工具使用浏览器原生 XPath 1.0 引擎，支持节点集合、属性、文本、注释以及 count()、string()、boolean() 等标量返回值。",
        "可以通过另一个 XPath 表达式指定上下文节点，再用相对路径查询。输入文档不会注入当前页面，脚本不会执行，匹配内容只以文本形式展示。",
      ],
      useCases: [
        "验证从网页或 XML 接口复制的节点路径，检查属性与文本提取结果。",
        "在爬虫、数据转换或自动化脚本编写前确认 XPath 表达式是否正确。",
        "对比节点数量和标量返回值，快速定位条件筛选与上下文路径问题。",
      ],
      steps: [
        "选择 HTML 或 XML 模式，粘贴文档并加载对应示例。",
        "输入 XPath 表达式；需要相对查询时，可选填上下文节点表达式。",
        "点击测试匹配，核对节点或标量结果，然后复制或下载文本。",
      ],
      processingNote: "文档解析与 XPath 求值均通过浏览器原生 DOMParser 和 document.evaluate 在本地完成。文档不上传，脚本不会执行，结果以安全文本展示。",
      limits: [
        "文档最多 200,000 字符，每个表达式最多 4,000 字符，最多展示 200 个匹配节点。",
        "仅支持浏览器提供的 XPath 1.0，不支持 XPath 2.0/3.0 函数与自定义命名空间解析器。",
        "XML 模式拒绝 DTD 与实体声明；单个节点内容过长时会截断显示。",
      ],
      faq: [
        { q: "为什么表达式没有匹配到节点？", a: "请检查文档类型、标签大小写、命名空间、路径起点以及上下文节点。HTML 模式会按 HTML 规则解析，XML 模式要求文档格式正确。" },
        { q: "上下文节点怎么使用？", a: "先输入一个只匹配单个节点的 XPath，例如 //catalog，再让主表达式使用 book/title 这样的相对路径。上下文没有匹配到节点时会明确提示。" },
        { q: "文档中的脚本会执行吗？", a: "不会。文档只用于本地 XPath 求值，不会注入当前页面，匹配结果也只作为文本展示。" },
      ],
      faqSchema: false,
      relatedToolIds: ["xml-editor", "xml-json-converter", "html-formatter"],
    },
    en: {
      metaTitle: "XPath Tester Online - Test HTML & XML Expressions",
      metaDescription: "Test XPath 1.0 expressions against HTML or XML with optional context nodes, element, attribute and text matches, plus count(), string() and boolean() results. Parses locally with copy and download.",
      intro: [
        "Paste an HTML or XML document, enter an XPath expression and inspect the matches immediately. The browser's native XPath 1.0 engine supports node sets, attributes, text, comments and scalar results such as count(), string() and boolean().",
        "Select a context node with a second XPath before running relative queries. Input is never injected into the current page, scripts are not executed, and matched content is displayed as text.",
      ],
      useCases: [
        "Verify node paths copied from a webpage or XML API before using them in a script.",
        "Confirm extraction expressions for crawlers, data conversion and browser automation.",
        "Compare node counts and scalar return values while debugging filters and context paths.",
      ],
      steps: [
        "Choose HTML or XML mode, paste a document and load the matching example if needed.",
        "Enter an XPath expression and optionally provide a context-node expression for relative queries.",
        "Test the expression, review node or scalar results, then copy or download the text output.",
      ],
      processingNote: "Parsing and XPath evaluation use native DOMParser and document.evaluate in your browser. Documents are not uploaded, scripts are not executed, and results are rendered as safe text.",
      limits: [
        "Up to 200,000 document characters, 4,000 characters per expression and 200 displayed node matches.",
        "Supports browser-provided XPath 1.0 only, without XPath 2.0/3.0 functions or a custom namespace resolver.",
        "XML mode rejects DTD and entity declarations. Very large individual node values are truncated for display.",
      ],
      faq: [
        { q: "Why does my expression match nothing?", a: "Check the document type, tag case, namespaces, absolute or relative path and context node. HTML mode follows HTML parsing rules, while XML mode requires well-formed XML." },
        { q: "How do I use a context node?", a: "Enter an XPath that selects one node, such as //catalog, then use a relative main expression such as book/title. A missing context match is reported explicitly." },
        { q: "Are scripts in the document executed?", a: "No. The document is used only for local XPath evaluation, is not injected into the current page, and matches are displayed as text." },
      ],
      faqSchema: false,
      relatedToolIds: ["xml-editor", "xml-json-converter", "html-formatter"],
    },
  },
};
