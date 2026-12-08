export const BEJSON_SEVEN_SEO = {
  "port-reference": {
    zh: {
      metaTitle: "常用端口对照表在线查询 - TCP/UDP 端口号与对应服务",
      metaDescription:
        "常用端口对照表，按端口号、协议、服务名或说明检索常见 TCP/UDP 端口，包含 21、22、25、53、80、443、3306、6379、27017 等，支持协议筛选与一键复制，浏览器本地查询。",
      intro: [
        "整理常见 TCP/UDP 端口的默认分配，包含端口号、协议、服务名与用途说明，覆盖文件传输、远程登录、邮件、DNS、HTTP/HTTPS、数据库与常见中间件。",
        "支持按端口号、协议、服务名或说明搜索，多个关键词用空格分隔时按“同时包含”匹配；可按协议筛选，并一键复制“端口 协议 服务名”。",
      ],
      useCases: [
        "排查连接被拒绝或防火墙规则时，确认目标服务默认使用的端口。",
        "编写部署文档、端口映射或安全组规则时，核对端口与服务的对应关系。",
        "看到陌生端口号时，快速判断它通常属于哪类服务。",
      ],
      steps: [
        "在搜索框中输入端口号、协议或服务名，例如 443、HTTPS、MySQL。",
        "选择协议筛选（TCP / UDP）以缩小范围。",
        "点击行尾的复制按钮，复制“端口 协议 服务名”。",
      ],
      processingNote: "查询与筛选完全在浏览器本地完成，不发起任何网络请求。",
      limits: [
        "端口为 IANA 常见默认分配，实际服务可以配置为任意端口，以实际配置为准。",
        "本工具只做对照查询，不进行端口扫描、连通性检测或服务探测。",
      ],
      faq: [
        {
          q: "为什么文档里写的端口和我机器上的不一样？",
          a: "表中是常见默认分配。多数服务允许自定义端口，例如 MySQL 可以改为 3307，实际以服务配置为准。",
        },
        {
          q: "TCP 和 UDP 的端口是分开分配的吗？",
          a: "是。同一个端口号在 TCP 与 UDP 下可以分别对应不同服务，表中会标注协议。",
        },
        {
          q: "这个工具能检测某个端口是否开放吗？",
          a: "不能。工具只提供静态对照，不发起任何网络请求。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["http-status", "ip-validator", "subnet-calculator"],
    },
    en: {
      metaTitle: "Common Port Reference Online - TCP/UDP Ports and Services",
      metaDescription:
        "Look up common TCP and UDP ports with their services and descriptions, including 21, 22, 25, 53, 80, 443, 3306, 6379 and 27017. Search, filter by protocol and copy in one click; runs locally in your browser.",
      intro: [
        "Browse the default assignments of common TCP and UDP ports with port number, protocol, service name and description, covering file transfer, remote access, mail, DNS, HTTP/HTTPS, databases and common middleware.",
        "Search by port number, protocol, service name or description. Separate keywords with spaces to require all of them, filter by protocol, and copy “port protocol service” in one click.",
      ],
      useCases: [
        "Confirm the default port of a service when a connection is refused or a firewall rule needs checking.",
        "Verify port-to-service mapping when writing deployment docs, port mappings or security group rules.",
        "Identify what an unfamiliar port number usually belongs to.",
      ],
      steps: [
        "Type a port number, protocol or service name in the search box, for example 443, HTTPS or MySQL.",
        "Pick a protocol filter (TCP / UDP) to narrow the list.",
        "Use the copy button at the end of a row to copy “port protocol service”.",
      ],
      processingNote: "Search and filtering run entirely in your browser; no network requests are made.",
      limits: [
        "Ports are common default assignments. Services can be configured on any port, so check the actual configuration.",
        "This tool only looks up references. It does not scan ports, test connectivity or probe services.",
      ],
      faq: [
        {
          q: "Why does the port in my setup differ from the table?",
          a: "The table lists common defaults. Most services allow custom ports, for example MySQL on 3307, so the actual configuration wins.",
        },
        {
          q: "Are TCP and UDP ports assigned separately?",
          a: "Yes. The same number can map to different services over TCP and UDP, and the table labels the protocol.",
        },
        {
          q: "Can this tool check whether a port is open?",
          a: "No. It only provides a static reference and makes no network requests.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["http-status", "ip-validator", "subnet-calculator"],
    },
  },
  stopwatch: {
    zh: {
      metaTitle: "在线秒表计时器 - 毫秒计次与在线倒计时",
      metaDescription:
        "在线秒表与倒计时工具，支持毫秒级计时、多次计次并标出最快与最慢圈、暂停后继续，以及 1 分钟、5 分钟、10 分钟、25 分钟等倒计时预设，浏览器本地运行，无需安装。",
      intro: [
        "秒表模式提供毫秒级计时，支持开始、暂停、继续、计次与重置；计次列表会显示每圈用时与总用时，并标出最快与最慢的一圈。",
        "倒计时模式支持手动输入时长或使用常用预设，暂停后可继续，结束时给出明确提示。计时在浏览器本地完成，不上传任何数据。",
      ],
      useCases: [
        "演讲、答辩或会议发言时控制时长，随时查看已用时间。",
        "对比多次操作或训练动作的耗时，用计次记录每一轮。",
        "学习、番茄工作或短时休息时使用倒计时。",
      ],
      steps: [
        "选择秒表或倒计时模式；倒计时可输入时长或点击预设。",
        "点击开始，计时过程中可暂停、继续或计次。",
        "需要重新开始时点击重置；秒表计次结果可复制留档。",
      ],
      processingNote: "计时在浏览器本地完成，不发起网络请求；关闭或刷新页面后未保存的计时会被清除。",
      limits: [
        "计时依赖页面保持打开，标签页被系统挂起时可能出现偏差。",
        "倒计时结束时只给出页面内提示，不会发送系统通知。",
      ],
      faq: [
        {
          q: "暂停后继续会不会丢精度？",
          a: "不会。工具按暂停时刻累计已用时间，继续时从暂停处接续。",
        },
        {
          q: "计次和分段有什么区别？",
          a: "本工具的计次记录的是从上一次计次到当前的用时，同时保留总用时，便于对比每一轮。",
        },
        {
          q: "关闭页面后计时还在吗？",
          a: "不在。计时状态只保存在当前页面，刷新或关闭后需要重新开始。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["timestamp", "cron", "unit-converter"],
    },
    en: {
      metaTitle: "Online Stopwatch and Countdown Timer - Millisecond Laps",
      metaDescription:
        "Online stopwatch and countdown timer with millisecond precision, lap recording that marks the fastest and slowest laps, pause and resume, and presets such as 1, 5, 10 and 25 minutes. Runs locally in your browser.",
      intro: [
        "Stopwatch mode times with millisecond precision and supports start, pause, resume, lap and reset. The lap list shows each lap and the total, and marks the fastest and slowest laps.",
        "Countdown mode accepts a custom duration or common presets, can be paused and resumed, and shows a clear notice when time is up. Timing runs locally in your browser.",
      ],
      useCases: [
        "Keep track of elapsed time during talks, defenses or meeting updates.",
        "Compare the duration of repeated tasks or drills using laps.",
        "Use the countdown for study blocks, pomodoro sessions or short breaks.",
      ],
      steps: [
        "Pick stopwatch or countdown; for countdown, enter a duration or choose a preset.",
        "Press start, then pause, resume or record laps while it runs.",
        "Press reset to start over; lap results can be copied for your records.",
      ],
      processingNote: "Timing runs locally in your browser with no network requests. Unsaved timing is cleared when the page is reloaded or closed.",
      limits: [
        "Timing requires the page to stay open; a tab suspended by the system can drift.",
        "The countdown shows an in-page notice only and does not send system notifications.",
      ],
      faq: [
        {
          q: "Does pausing lose precision?",
          a: "No. Elapsed time is accumulated at the pause moment and continues from there.",
        },
        {
          q: "What does a lap record?",
          a: "Each lap stores the time since the previous lap along with the running total, so rounds are easy to compare.",
        },
        {
          q: "Does the timer keep running after I close the page?",
          a: "No. Timing state lives in the current page only and must be restarted after a reload.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["timestamp", "cron", "unit-converter"],
    },
  },
  "special-symbols": {
    zh: {
      metaTitle: "特殊符号大全在线复制 - 箭头、数学、边框、星座与网名符号",
      metaDescription:
        "特殊符号大全，按分类整理箭头、数学运算、边框线框、星座、爱心、货币、序号等 Unicode 符号，支持搜索、分类筛选、单击复制与整组复制，内容为纯前端静态数据。",
      intro: [
        "按分类整理常用特殊符号，包括箭头、数学运算、边框与线框、星座、爱心与表情、货币、序号以及标点分隔等，点击任意符号即可复制。",
        "支持按符号、分类名或常用别名搜索，也可以按分类筛选，并一键复制整组符号，方便直接粘贴到文案、昵称或文档中。",
      ],
      useCases: [
        "为文案、标题或列表补充箭头、序号与分隔符号。",
        "制作社交昵称、签名或游戏名称时查找可用符号。",
        "在文档中插入数学符号、货币符号或边框字符。",
      ],
      steps: [
        "在搜索框中输入符号、分类名或别名，或直接选择分类。",
        "点击任意符号即可复制，页面会提示复制结果。",
        "需要整组符号时使用分类区块中的“复制全部”。",
      ],
      processingNote: "符号数据为前端静态内容，搜索与复制都在浏览器本地完成。",
      limits: [
        "符号能否正常显示取决于设备与字体，个别符号在部分系统上可能显示为方框。",
        "复制内容为 Unicode 字符本身，不包含样式；粘贴到不支持该字符的环境可能无法显示。",
      ],
      faq: [
        {
          q: "为什么有些符号粘贴后显示成方框？",
          a: "这通常是目标设备缺少对应字体。工具提供的是标准 Unicode 字符，显示效果取决于使用环境。",
        },
        {
          q: "复制后为什么没有颜色和大小？",
          a: "工具只复制字符本身，样式由粘贴到的编辑器决定。",
        },
        {
          q: "这些符号可以商用吗？",
          a: "符号是 Unicode 标准字符，可自由使用；具体显示效果仍以目标平台为准。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["invisible-chars", "html-entity", "ascii-converter"],
    },
    en: {
      metaTitle: "Special Symbols Online - Arrows, Math, Borders and Zodiac to Copy",
      metaDescription:
        "Browse special Unicode symbols by category, including arrows, math operators, borders, zodiac signs, hearts, currency and numbered marks. Search, filter, copy a single symbol or a whole group; static data rendered locally.",
      intro: [
        "Explore common special symbols grouped by category: arrows, math operators, borders and box drawing, zodiac signs, hearts and emoji-like marks, currency, numbered marks and separators. Click any symbol to copy it.",
        "Search by symbol, category name or common alias, filter by category, and copy an entire group at once for use in copy, nicknames or documents.",
      ],
      useCases: [
        "Add arrows, numbering and separators to copy, headings or lists.",
        "Find usable symbols for social nicknames, signatures or in-game names.",
        "Insert math symbols, currency signs or border characters into documents.",
      ],
      steps: [
        "Type a symbol, category name or alias in the search box, or pick a category.",
        "Click any symbol to copy it; the page confirms the copy.",
        "Use “Copy all” in a category block when you need the whole group.",
      ],
      processingNote: "Symbol data is static front-end content; search and copy run locally in your browser.",
      limits: [
        "Rendering depends on the device and fonts; some symbols may appear as boxes on certain systems.",
        "Copying yields the Unicode character only, without styling; environments that lack the character may not display it.",
      ],
      faq: [
        {
          q: "Why do some symbols show as boxes after pasting?",
          a: "The target device usually lacks a font for that character. The tool provides standard Unicode characters, and display depends on the environment.",
        },
        {
          q: "Why is there no color or size after copying?",
          a: "Only the character is copied; styling is decided by the editor you paste into.",
        },
        {
          q: "Can these symbols be used commercially?",
          a: "They are standard Unicode characters and can be used freely; final appearance still depends on the target platform.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["invisible-chars", "html-entity", "ascii-converter"],
    },
  },
  "usd-uppercase": {
    zh: {
      metaTitle: "美元大写转换在线工具 - 数字金额转英文支票大写",
      metaDescription:
        "美元大写转换工具，把数字金额转换为英文支票大写，例如 One Thousand Two Hundred Thirty-Four and 56/100 Dollars，支持千分位、$ 前缀与全角数字，实时转换并可复制，浏览器本地处理。",
      intro: [
        "输入数字金额，实时转换为英文支票大写写法：每三位一组使用 thousand、million、billion，百位与十位之间加连字符，整数部分与美分之间用 and 连接，美分固定两位。",
        "支持千分位逗号、$ 前缀和全角数字输入，可选择是否在结尾加 Only 以及货币词写法，结果可直接复制。",
      ],
      useCases: [
        "填写支票、汇票或银行单据时生成金额英文大写。",
        "核对英文合同、发票或账单中的金额文字是否与数字一致。",
        "制作涉外单据模板时快速得到规范写法。",
      ],
      steps: [
        "在输入框中填写金额，例如 1234.56 或 $1,234.56。",
        "按需要勾选结尾 Only 与货币词选项。",
        "核对结果后点击复制，粘贴到单据或文档中。",
      ],
      processingNote: "转换在浏览器本地完成，金额不会上传服务器。",
      limits: [
        "最多支持两位小数，超过两位小数会提示错误而不是四舍五入。",
        "负数与非数字输入会直接报错；正式票据请以财务复核为准。",
      ],
      faq: [
        {
          q: "1234.56 转换后是什么？",
          a: "One Thousand Two Hundred Thirty-Four and 56/100 Dollars，整数部分不使用 and，and 只连接整数与美分。",
        },
        {
          q: "为什么百位和十位之间有连字符？",
          a: "这是英文数字书写惯例，例如 Twenty-One、One Hundred Twenty-Three。",
        },
        {
          q: "美分不足两位怎么办？",
          a: "自动补零，例如 5 美分写作 05/100。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["rmb-uppercase", "unit-converter", "storage-converter"],
    },
    en: {
      metaTitle: "USD Amount in Words Online - Number to Check Amount Converter",
      metaDescription:
        "Convert a numeric amount into English check wording such as One Thousand Two Hundred Thirty-Four and 56/100 Dollars. Supports thousands separators, a $ prefix and full-width digits, converts live and copies locally in your browser.",
      intro: [
        "Enter a numeric amount and get the English check wording instantly: thousands are grouped with thousand, million and billion, hundreds and tens are hyphenated, and “and” joins the whole amount with the cents, which are always two digits.",
        "Input accepts thousands separators, a $ prefix and full-width digits. You can choose whether to append Only and how to write the currency word, then copy the result.",
      ],
      useCases: [
        "Write the amount in words on checks, drafts or bank forms.",
        "Cross-check the wording in English contracts, invoices or statements against the figures.",
        "Generate consistent wording when preparing international document templates.",
      ],
      steps: [
        "Enter the amount, for example 1234.56 or $1,234.56.",
        "Toggle the trailing Only and currency word options as needed.",
        "Review the result and copy it into your form or document.",
      ],
      processingNote: "Conversion runs locally in your browser; amounts are never uploaded.",
      limits: [
        "Up to two decimals are supported; more decimals are reported as an error instead of being rounded.",
        "Negative and non-numeric input is rejected; verify formal documents with your finance team.",
      ],
      faq: [
        {
          q: "What does 1234.56 become?",
          a: "One Thousand Two Hundred Thirty-Four and 56/100 Dollars. “and” appears only between the whole amount and the cents.",
        },
        {
          q: "Why are hundreds and tens hyphenated?",
          a: "That is the English convention, for example Twenty-One and One Hundred Twenty-Three.",
        },
        {
          q: "What if cents are a single digit?",
          a: "They are padded with a zero, for example 05/100 for five cents.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["rmb-uppercase", "unit-converter", "storage-converter"],
    },
  },
  "ppi-calculator": {
    zh: {
      metaTitle: "屏幕PPI计算器在线 - 分辨率与尺寸算像素密度和点距",
      metaDescription:
        "屏幕 PPI 计算器，输入横向与纵向像素以及对角线英寸，计算像素密度、点距（毫米）、实际宽高、宽高比与面积，支持常见分辨率预设，浏览器本地计算。",
      intro: [
        "由分辨率与屏幕对角线尺寸计算像素密度（PPI）、点距、屏幕实际宽高、宽高比与显示面积，结果随输入实时更新。",
        "提供常见分辨率预设，填写后可直接修改；非法输入会给出明确提示，不做静默修正。",
      ],
      useCases: [
        "选购显示器或手机时比较不同分辨率与尺寸下的细腻程度。",
        "核对设备参数表中标注的 PPI 与点距是否一致。",
        "为界面设计或字体渲染评估提供像素密度参考。",
      ],
      steps: [
        "输入横向像素、纵向像素与屏幕对角线英寸，或选择分辨率预设。",
        "查看 PPI、点距、实际宽高、宽高比与面积结果。",
        "需要对比时修改任一输入，结果会实时更新。",
      ],
      processingNote: "计算在浏览器本地完成，不上传任何输入。",
      limits: [
        "PPI 按理想方形像素计算，未考虑非标准像素排列或子像素渲染。",
        "结果取决于输入的对角线尺寸，厂商标注可能包含边框或采用不同测量方式。",
      ],
      faq: [
        {
          q: "PPI 是怎么算的？",
          a: "PPI = √(横向像素² + 纵向像素²) ÷ 对角线英寸，点距（毫米）= 25.4 ÷ PPI。",
        },
        {
          q: "PPI 越高越好吗？",
          a: "PPI 越高画面越细腻，但还要结合观看距离、屏幕尺寸与实际使用场景判断。",
        },
        {
          q: "为什么算出来的 PPI 和厂商标注略有差异？",
          a: "多数差异来自对角线尺寸的测量方式不同，工具按输入值严格计算。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["unit-converter", "image-resize", "storage-converter"],
    },
    en: {
      metaTitle: "Screen PPI Calculator Online - Pixel Density and Dot Pitch",
      metaDescription:
        "Calculate pixel density from resolution and diagonal size: PPI, dot pitch in millimetres, physical width and height, aspect ratio and area. Includes common resolution presets and runs locally in your browser.",
      intro: [
        "Enter the horizontal and vertical pixels plus the diagonal size in inches to get PPI, dot pitch, physical width and height, aspect ratio and display area, updated live.",
        "Common resolution presets fill the fields for you and stay editable. Invalid input produces a clear error instead of being silently corrected.",
      ],
      useCases: [
        "Compare sharpness across monitors or phones with different resolutions and sizes.",
        "Check whether the PPI and dot pitch in a spec sheet are consistent.",
        "Get a pixel density reference for interface design or font rendering decisions.",
      ],
      steps: [
        "Enter horizontal pixels, vertical pixels and the diagonal size in inches, or pick a resolution preset.",
        "Read the PPI, dot pitch, physical size, aspect ratio and area.",
        "Change any input to compare; results update live.",
      ],
      processingNote: "Calculations run locally in your browser; no input is uploaded.",
      limits: [
        "PPI assumes ideal square pixels and does not account for non-standard pixel layouts or subpixel rendering.",
        "Results depend on the diagonal size you enter; manufacturers may include bezels or measure differently.",
      ],
      faq: [
        {
          q: "How is PPI calculated?",
          a: "PPI = sqrt(horizontal² + vertical²) ÷ diagonal inches, and dot pitch in millimetres = 25.4 ÷ PPI.",
        },
        {
          q: "Is a higher PPI always better?",
          a: "Higher PPI looks sharper, but viewing distance, screen size and the actual use case matter as well.",
        },
        {
          q: "Why does my result differ slightly from the vendor figure?",
          a: "Most differences come from how the diagonal is measured; the tool calculates strictly from the values you enter.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["unit-converter", "image-resize", "storage-converter"],
    },
  },
};
