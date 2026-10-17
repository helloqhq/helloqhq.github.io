export const LOCAL_TOOL_SEO = {
  "sql-formatter": {
    zh: {
      metaTitle: "SQL格式化与语法检测 - MySQL、PostgreSQL、SQLite",
      metaDescription:
        "本地 SQL 格式化与语法检测工具，支持 MySQL、PostgreSQL、SQLite，提供高亮、行号、错误位置、查找替换、撤销和下载。代码不上传、不执行。",
      intro: [
        "粘贴 SQL，选择数据库方言、缩进和关键字大小写，使用语法高亮、行号与查找替换完成编辑。可分别格式化与检测语法、定位解析问题，再复制、下载或应用结果。所有处理在浏览器本地完成。",
      ],
      useCases: [
        "整理日志或接口调试中复制的 SQL，阅读关联查询与子查询。",
        "统一文档和代码评审中 SQL 的缩进及关键字大小写。",
        "按方言检测输入中的语法问题，并根据行列提示定位修改。",
      ],
      steps: [
        "输入 SQL，并选择 MySQL、PostgreSQL 或 SQLite 方言。",
        "点击格式化，或使用 Shift + Alt + F；按 Ctrl/Cmd + F 查找替换。点击检测语法，可查看解析状态及行列位置。",
        "复制或下载 .sql 文件，或应用结果回输入区并按需撤销。每次最多处理 200,000 个字符。",
      ],
      faq: [
        {
          q: "会连接数据库或执行 SQL 吗？",
          a: "不会。格式化只在浏览器本地处理文本，不上传 SQL，也不连接数据库。",
        },
        {
          q: "语法检测通过是否代表 SQL 能执行？",
          a: "不代表。检测只说明当前方言解析器能识别语句，不验证表、字段、权限或执行结果。部分数据库扩展语法可能无法识别，因此检测与格式化独立。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["json", "text-diff", "php-editor"],
    },
    en: {
      metaTitle: "SQL Formatter and Syntax Checker - MySQL, PostgreSQL, SQLite",
      metaDescription:
        "Format and check SQL locally for MySQL, PostgreSQL and SQLite with highlighting, line numbers, error locations, find and replace, undo, and download. No uploads.",
      intro: [
        "Edit SQL with syntax highlighting, line numbers, and find and replace. Choose a database dialect, indentation, and keyword case, independently format or check syntax, then copy, download, or apply results. Processing stays in your browser.",
      ],
      useCases: [
        "Read joins and subqueries copied from logs or API debugging sessions.",
        "Standardize indentation and keyword case for documentation and code reviews.",
        "Check syntax for the selected dialect and jump to reported source positions.",
      ],
      steps: [
        "Enter SQL and select MySQL, PostgreSQL, or SQLite.",
        "Select Format or press Shift + Alt + F. Use Ctrl/Cmd + F to find and replace; select Check syntax to see parsing status and error locations.",
        "Copy or download a .sql file, or apply results to the input with undo support. Each run supports up to 200,000 characters.",
      ],
      faq: [
        {
          q: "Does this connect to a database or execute SQL?",
          a: "No. Formatting runs locally on text without uploading SQL or connecting to a database.",
        },
        {
          q: "Does a successful syntax check mean my SQL will execute?",
          a: "No. It means the selected dialect parser recognizes the statements, without validating tables, columns, permissions, or execution. Some database extensions may be unsupported, so syntax checking and formatting remain independent.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["json", "text-diff", "php-editor"],
    },
  },
  cron: {
    zh: {
      metaTitle: "Cron表达式生成与解析 - Unix与Quartz执行时间预览",
      metaDescription:
        "本地生成、解析和校验 Cron 表达式，区分 Unix 5 字段与 Quartz 6/7 字段，支持常用模板、时区选择及未来 10 次执行时间预览。",
      intro: [
        "选择 Unix 或 Quartz 模式，通过字段编辑和常用模板生成 Cron 表达式，查看字段含义，并按指定时区预览未来 10 次执行时间。只在本地计算，不创建定时任务。",
      ],
      useCases: [
        "核对 Linux crontab 或 Quartz 定时任务的字段和星期编号。",
        "检查月末、工作日和不同时区的运行时间，定位配置错误。",
      ],
      steps: [
        "选择模式：Unix 为 5 字段；Quartz 为 6 字段或含年份的 7 字段。切换模式会加载默认模板。",
        "编辑表达式或单个字段，设置 IANA 时区和带时区偏移的 ISO 起算时间。",
        "点击解析并预览，查看字段解释及未来时刻，按需复制表达式或时间。",
      ],
      faq: [
        {
          q: "Unix 和 Quartz 有什么区别？",
          a: "Unix 从分钟开始，星期 0 或 7 表示周日，日与星期同时受限时按或匹配。Quartz 从秒开始，星期 1 表示周日，日和星期必须恰好一个为 ?，可选年份为 1970–2199。",
        },
        {
          q: "支持哪些特殊日期？",
          a: "Quartz 日字段支持 L、LW、nW，星期字段支持 nL、n#1–5；暂不支持 L-n。月份和星期可使用英文名称。",
        },
        {
          q: "夏令时如何处理？",
          a: "不存在的当地时刻会跳过，重复时刻只列首次。实际调度器可能采用不同策略，预览不会执行任务。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["timestamp", "shell-editor", "sql-formatter"],
    },
    en: {
      metaTitle: "Cron Generator and Parser - Unix and Quartz Time Preview",
      metaDescription:
        "Generate, parse, and validate Cron expressions locally. Separate Unix 5-field and Quartz 6/7-field modes, choose timezones and templates, and preview the next 10 times.",
      intro: [
        "Select Unix or Quartz, build an expression using individual fields or templates, read field explanations, and preview the next 10 times in a chosen timezone. Calculations are local and do not create tasks.",
      ],
      useCases: [
        "Check field order and weekday numbering in Linux crontab or Quartz schedules.",
        "Review month-end, weekday, and cross-timezone schedules before configuring a task.",
      ],
      steps: [
        "Select Unix with 5 fields or Quartz with 6 fields, optionally 7 including a year. Switching modes loads a default template.",
        "Edit the expression or individual fields, select an IANA timezone, and enter an ISO start instant including an offset.",
        "Select Parse and preview, review field meanings and future times, then copy the expression or times.",
      ],
      faq: [
        {
          q: "How do Unix and Quartz differ?",
          a: "Unix starts with minutes, uses 0 or 7 for Sunday, and combines restricted day fields with OR. Quartz starts with seconds, uses 1 for Sunday, requires exactly one day field to be ?, and optionally accepts years 1970–2199.",
        },
        {
          q: "Which calendar modifiers are supported?",
          a: "Quartz day supports L, LW, and nW; weekday supports nL and n#1–5. L-n is not supported. English month and weekday names are accepted.",
        },
        {
          q: "How does daylight saving time work?",
          a: "Nonexistent local times are skipped and repeated times list the first occurrence only. Your scheduler may differ. This tool never executes tasks.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["timestamp", "shell-editor", "sql-formatter"],
    },
  },
  "file-hash": {
    zh: {
      metaTitle: "文件哈希校验 - MD5、SHA-1、SHA-256、SHA-512",
      metaDescription:
        "本地计算文件 MD5、SHA-1、SHA-256、SHA-512 摘要，支持拖拽文件、分块计算、进度与取消、期望摘要比对。文件不上传。",
      intro: [
        "选择或拖入本地文件，按原始字节计算 MD5、SHA-1、SHA-256 或 SHA-512。支持分块处理、进度和取消，可粘贴期望摘要进行比对，文件不上传。",
      ],
      useCases: [
        "核对下载的软件包或压缩包与发布方提供的摘要是否一致。",
        "比较不同文件副本的内容摘要，排查传输或存储中的变化。",
      ],
      steps: [
        "选择或拖入一个文件，勾选至少一种哈希算法。",
        "点击计算文件哈希，查看进度；大文件可随时取消。",
        "复制结果，或粘贴期望的十六进制摘要以比对。忽略摘要大小写和首尾空白。",
      ],
      faq: [
        {
          q: "与文本哈希有什么区别？",
          a: "此工具读取文件原始字节，不做文本解码，也不把文件名作为输入。非文本文件、编码及换行差异都会按实际字节反映在摘要中。",
        },
        {
          q: "文件会上传吗？",
          a: "不会。文件在浏览器 Worker 中分块计算，取消会终止当前计算。",
        },
        {
          q: "摘要一致代表文件可信吗？",
          a: "摘要用于完整性比对，不能单独证明文件来源可信。应从可信来源取得期望摘要。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["hash", "md5", "base64"],
    },
    en: {
      metaTitle: "File Hash Checker - MD5, SHA-1, SHA-256 and SHA-512",
      metaDescription:
        "Calculate file MD5, SHA-1, SHA-256 and SHA-512 locally. Drag in a file, track chunked calculation progress, cancel, and compare an expected digest. No uploads.",
      intro: [
        "Choose or drop a file to calculate MD5, SHA-1, SHA-256, or SHA-512 from the original bytes. Chunked processing includes progress and cancellation; compare an expected digest without uploading your file.",
      ],
      useCases: [
        "Compare downloaded software or archives with a publisher's expected digest.",
        "Compare file copies to identify changes during transfer or storage.",
      ],
      steps: [
        "Choose or drop one file and select at least one hash algorithm.",
        "Select Calculate file hashes and monitor progress; cancel large calculations at any time.",
        "Copy results or paste an expected hexadecimal digest. Case and surrounding whitespace are ignored.",
      ],
      faq: [
        {
          q: "How is this different from text hashing?",
          a: "This tool reads original file bytes without text decoding or including the filename. Binary data, encodings, and line endings are hashed as stored.",
        },
        {
          q: "Is my file uploaded?",
          a: "No. A browser Worker hashes the file in chunks; cancellation terminates that calculation.",
        },
        {
          q: "Does a matching digest prove a file is trustworthy?",
          a: "A digest supports integrity comparisons but cannot establish trust in a file's source. Obtain the expected digest from a trusted source.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["hash", "md5", "base64"],
    },
  },
};
