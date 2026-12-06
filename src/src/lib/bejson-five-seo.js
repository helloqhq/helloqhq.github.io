export const BEJSON_FIVE_SEO = {
  "lunar-calendar": {
    zh: {
      metaTitle: "公历农历互转在线工具 - 农历查询、干支生肖与节日",
      metaDescription:
        "公历与农历日期双向转换在线工具，覆盖 1900–2100 年，自动处理闰月，显示干支年、日柱、生肖、农历节日与除夕。全部计算在浏览器本地完成。",
      intro: [
        "在公历与农历之间双向查询日期：选择公历年月日得到对应的农历月日，或选择农历月份（含闰月）得到公历日期。覆盖公历 1900-01-31 至 2101-01-28，即农历 1900 至 2100 年。",
        "结果同时给出干支纪年、日柱、生肖、星期以及春节、端午、中秋等农历节日；闰月单独列出，节日只在对应的非闰月庆祝。",
      ],
      useCases: [
        "查询生日、纪念日对应的农历日期，或按农历生日反查每年的公历日期。",
        "核对传统节日、黄历用语的干支纪年与生肖，以春节为界。",
        "整理日程、文案或家谱资料时，在公历与农历之间快速换算。",
      ],
      steps: [
        "选择转换方向：公历 → 农历，或农历 → 公历。",
        "选择年、月、日；农历月份列表会标出该年的闰月和每月天数。",
        "查看转换结果，可一键复制公历与农历日期、干支和节日信息。",
      ],
      processingNote: "日期换算完全在浏览器本地计算，不上传任何内容。",
      limits: [
        "支持范围为公历 1900-01-31 至 2101-01-28（农历 1900–2100 年），超出范围会提示。",
        "不包含二十四节气、黄历宜忌与时辰吉凶等内容。",
      ],
      faq: [
        {
          q: "生肖和干支以哪一天为界？",
          a: "以农历正月初一（春节）为界。例如 2024 年 2 月 10 日之前出生仍属癸卯兔年，当天起进入甲辰龙年。",
        },
        {
          q: "闰月是怎么处理的？",
          a: "农历年为兼顾月相与回归年而设置闰月，例如 2023 年闰二月、2025 年闰六月。选择农历月份时会单独列出闰月，闰月不重复庆祝该月的传统节日。",
        },
        { q: "数据可靠吗？", a: "农历月表由 ICU（Unicode 的历法实现）中的中国历逐日推导，测试对 1900–2100 年全部 2,486 个农历月的月初与月长逐月核对。" },
      ],
      faqSchema: false,
      relatedToolIds: ["timestamp", "rmb-uppercase", "pinyin"],
    },
    en: {
      metaTitle: "Lunar Calendar Converter Online - Chinese Lunar & Solar Dates",
      metaDescription:
        "Convert between Gregorian and Chinese lunar dates from 1900 to 2100 with leap-month handling, ganzhi year, day pillar, zodiac animal and lunar festivals. Runs locally in your browser.",
      intro: [
        "Look up dates in both directions: pick a Gregorian date to see its lunar month and day, or choose a lunar month (including leap months) to find the Gregorian date. The supported range is 1900-01-31 to 2101-01-28, lunar years 1900 to 2100.",
        "Results include the ganzhi (sexagenary) year, day pillar, zodiac animal, weekday and lunar festivals such as Lunar New Year, Dragon Boat and Mid-Autumn. Leap months are listed separately and festivals are shown only on the regular month.",
      ],
      useCases: [
        "Find the lunar date of a birthday or anniversary, or convert a lunar birthday back to Gregorian dates each year.",
        "Check ganzhi years, day pillars and zodiac animals with Lunar New Year as the boundary.",
        "Switch between Gregorian and lunar dates when preparing schedules, copy or family records.",
      ],
      steps: [
        "Choose the direction: Gregorian → Lunar or Lunar → Gregorian.",
        "Pick the year, month and day. The lunar month list marks leap months and month lengths.",
        "Read the result and copy the Gregorian and lunar dates, ganzhi and festival details.",
      ],
      processingNote: "All conversion is computed locally in your browser. Nothing is uploaded.",
      limits: [
        "Supported range is 1900-01-31 to 2101-01-28 (lunar years 1900–2100); dates outside this range are rejected.",
        "Solar terms, almanac guidance and hourly luck are not included.",
      ],
      faq: [
        {
          q: "Where does the zodiac year change?",
          a: "At Lunar New Year (the first day of the first lunar month). For example, dates before 10 February 2024 belong to the Year of the Rabbit; from that day the Year of the Dragon begins.",
        },
        {
          q: "How are leap months handled?",
          a: "The Chinese calendar inserts a leap month about every two to three years, such as the leap second month in 2023. Leap months appear as separate options, and traditional festivals are not repeated in a leap month.",
        },
        { q: "Is the data reliable?", a: "The lunar month table was derived day by day from the Chinese calendar in ICU (Unicode's calendar implementation), and tests verify the start and length of all 2,486 lunar months from 1900 to 2100." },
      ],
      faqSchema: false,
      relatedToolIds: ["timestamp", "rmb-uppercase", "pinyin"],
    },
  },
  "websocket-tester": {
    zh: {
      metaTitle: "WebSocket在线测试工具 - 连接、收发消息与调试",
      metaDescription:
        "纯前端 WebSocket 在线测试工具，由浏览器直连 ws:// 或 wss:// 服务，支持子协议、自动重连、应用层心跳、二进制消息预览与日志导出，不经过任何中转服务器。",
      intro: [
        "输入 ws:// 或 wss:// 地址即可建立连接，查看连接状态、收发文本与二进制消息，并把事件和错误按时间顺序记录下来，适合联调实时推送、聊天和在线协作类接口。",
        "支持子协议、异常断开后的自动重连（指数退避，最多 5 次）、可配置的应用层心跳；二进制消息会尝试按 UTF-8 解码，无法解码时显示十六进制预览。",
      ],
      useCases: [
        "调试 WebSocket 服务端的握手、消息格式与关闭状态码。",
        "验证服务端的回显、广播或鉴权逻辑，观察心跳与重连行为。",
        "在正式编写客户端代码前，快速确认地址、子协议和消息体是否可用。",
      ],
      steps: [
        "输入 WebSocket 地址，按需填写子协议、自动重连或心跳选项，点击“连接”。",
        "在消息框中输入内容，点击“发送”或按 Ctrl / Cmd + Enter。",
        "在日志区查看收发消息、连接事件与关闭码，可筛选、复制或导出。",
      ],
      processingNote: "连接由浏览器直接发往你填写的服务器，不经过本站；地址与消息只存在于当前页面。",
      limits: [
        "浏览器不允许为 WebSocket 握手自定义 HTTP 头，鉴权信息需放在地址、子协议或消息中。",
        "HTTPS 页面只能连接 wss:// 地址或本机的 ws:// 地址，其余 ws:// 连接会被浏览器拦截。",
        "示例地址为第三方公共回显服务，可能不可用；最多保留最近 500 条日志，单条消息预览最多 64 KiB。",
      ],
      faq: [
        {
          q: "为什么 ws:// 地址在页面上连不上？",
          a: "本站通过 HTTPS 提供，浏览器会阻止 HTTPS 页面连接非本机的 ws:// 地址（混合内容限制）。请使用 wss://，或连接 localhost、127.0.0.1 上的本机服务。",
        },
        {
          q: "可以像 Postman 那样添加请求头吗？",
          a: "不可以。浏览器的 WebSocket 接口不支持自定义握手请求头，令牌通常放在地址参数、子协议或首条消息中发送。",
        },
        { q: "连接出错时能看到具体原因吗？", a: "浏览器不提供握手失败的细节，日志会显示关闭状态码及其含义，例如 1006 表示未收到关闭帧的异常断开。" },
      ],
      faqSchema: false,
      relatedToolIds: ["curl-to-code", "url-parser", "header-formatter"],
    },
    en: {
      metaTitle: "WebSocket Tester Online - Connect, Send Messages & Debug",
      metaDescription:
        "A browser-based WebSocket tester that connects directly to ws:// or wss:// servers with subprotocols, auto-reconnect, application heartbeat, binary message previews and log export. No relay server.",
      intro: [
        "Enter a ws:// or wss:// URL to open a connection, track its state, send and receive text or binary messages, and keep a time-ordered log of events and errors. It suits work on real-time push, chat and collaboration services.",
        "Subprotocols, automatic reconnection after abnormal closure (exponential backoff, up to 5 attempts) and a configurable application-level heartbeat are supported. Binary messages are decoded as UTF-8 when possible and shown as a hexadecimal preview otherwise.",
      ],
      useCases: [
        "Debug the handshake, message format and close codes of a WebSocket service.",
        "Verify echo, broadcast or authentication logic and observe heartbeat and reconnect behaviour.",
        "Confirm a URL, subprotocol and payload before writing client code.",
      ],
      steps: [
        "Enter the WebSocket URL, optionally set a subprotocol, auto-reconnect or heartbeat, and click Connect.",
        "Type a message and click Send or press Ctrl / Cmd + Enter.",
        "Review messages, connection events and close codes in the log; filter, copy or export them.",
      ],
      processingNote: "The connection is opened directly from your browser to the server you specify and never passes through this site. The URL and messages stay in the current page.",
      limits: [
        "Browsers do not allow custom HTTP headers on the WebSocket handshake; pass tokens in the URL, subprotocol or a message.",
        "An HTTPS page can only connect to wss:// URLs or ws:// on localhost; other ws:// connections are blocked by the browser.",
        "The sample URL points to a third-party echo service that may be unavailable. Up to 500 log entries are kept and each preview is limited to 64 KiB.",
      ],
      faq: [
        {
          q: "Why does a ws:// URL fail to connect?",
          a: "This site is served over HTTPS, and browsers block HTTPS pages from connecting to non-local ws:// endpoints (mixed content). Use wss://, or connect to a local service on localhost or 127.0.0.1.",
        },
        {
          q: "Can I add request headers like in an HTTP client?",
          a: "No. The browser WebSocket API does not support custom handshake headers. Tokens are usually passed as a URL parameter, a subprotocol or the first message.",
        },
        { q: "Can I see why a connection failed?", a: "Browsers do not expose handshake failure details. The log shows the close code and its meaning; for example, 1006 indicates an abnormal closure without a close frame." },
      ],
      faqSchema: false,
      relatedToolIds: ["curl-to-code", "url-parser", "header-formatter"],
    },
  },
  keycode: {
    zh: {
      metaTitle: "键盘按键值查询在线工具 - keyCode、key 与 code 对照表",
      metaDescription:
        "按下键盘任意按键即可查看 key、code、keyCode、字符编码、修饰键与按键位置，并提供可搜索的 keyCode 参考表与可直接使用的判断示例。纯前端实现，无需上传。",
      intro: [
        "点击捕获区后按下任意按键或组合键，页面会显示浏览器实际报告的 key、code、keyCode、which、可打印字符编码、修饰键状态与按键位置，适合编写快捷键、游戏输入和表单拦截逻辑。",
        "参考表整理了字母、数字、小键盘、功能键、控制键、符号与修饰键在常见环境下的 keyCode，支持按名称、code 或键值搜索，并高亮当前按键对应的条目。",
      ],
      useCases: [
        "实现快捷键、键盘导航或游戏按键时，确认 key 与 code 的取值。",
        "排查 keyCode 在不同键盘布局、浏览器或输入法下的差异。",
        "把捕获结果复制为 JSON，或复制推荐的判断示例直接用于项目。",
      ],
      steps: [
        "点击按键捕获区，按下任意按键或组合键。",
        "查看 key、code、keyCode 等字段，以及修饰键与位置信息。",
        "复制事件 JSON 或判断示例，也可以在下方参考表中搜索其他按键。",
      ],
      processingNote: "按键信息只在当前页面内读取，不会上传或记录到任何服务器。",
      limits: [
        "keyCode 已从网页标准废弃，不同浏览器、系统与键盘布局的取值可能不同，页面显示的是当前环境的实际值。",
        "参考表列出的是常见环境下的取值；macOS 上的 Safari、非美式布局或部分笔记本可能不一致。",
        "捕获区获得焦点时会拦截按键的默认行为，按 Esc 可清空并退出。",
      ],
      faq: [
        {
          q: "key、code 和 keyCode 有什么区别？",
          a: "key 表示按键产生的字符或名称（如 a、Enter、ArrowLeft），code 表示键盘上的物理位置（如 KeyA、Digit1），keyCode 是旧的数字编码且已废弃。新代码建议优先使用 key 或 code。",
        },
        {
          q: "为什么同一步操作在别人的电脑上 keyCode 不一样？",
          a: "keyCode 取决于浏览器、操作系统、键盘布局和输入法状态。需要跨环境稳定时，请使用 code 判断物理按键，或使用 key 判断字符。",
        },
        { q: "输入法组合输入时能捕获吗？", a: "可以。捕获结果会标记 isComposing 状态，便于区分正在组合的输入与最终字符。", },
      ],
      faqSchema: false,
      relatedToolIds: ["regex", "runjs", "ascii-converter"],
    },
    en: {
      metaTitle: "KeyCode Lookup Online - key, code and keyCode Reference",
      metaDescription:
        "Press any key to see the key, code, keyCode, character code, modifiers and location reported by your browser, with a searchable keyCode reference table and copy-ready condition snippets. Runs locally.",
      intro: [
        "Focus the capture area and press any key or combination to see the key, code, keyCode, which, printable character code, modifier state and key location reported by your browser. It helps when writing keyboard shortcuts, game input and form interception.",
        "The reference table covers letters, digits, the numeric keypad, function keys, control keys, punctuation and modifiers in common environments. Search by name, code or value; the row matching the pressed key is highlighted.",
      ],
      useCases: [
        "Confirm key and code values when implementing shortcuts, keyboard navigation or game controls.",
        "Investigate keyCode differences across keyboard layouts, browsers and input methods.",
        "Copy the event as JSON or copy the recommended condition snippet into a project.",
      ],
      steps: [
        "Click the capture area and press any key or combination.",
        "Read the key, code and keyCode fields together with modifiers and location.",
        "Copy the event JSON or snippet, or search the reference table for other keys.",
      ],
      processingNote: "Key information is read only within the current page. Nothing is uploaded or recorded on a server.",
      limits: [
        "keyCode is deprecated in web standards and varies by browser, operating system and keyboard layout; the page shows the actual values of the current environment.",
        "The reference table lists values for common environments. Safari on macOS, non-US layouts and some laptops may differ.",
        "While the capture area is focused it intercepts the default action of keys. Press Esc to clear it and leave.",
      ],
      faq: [
        {
          q: "What is the difference between key, code and keyCode?",
          a: "key is the character or name produced by the key (such as a, Enter or ArrowLeft), code is the physical key on the keyboard (such as KeyA or Digit1), and keyCode is a legacy numeric code that is deprecated. Prefer key or code in new code.",
        },
        {
          q: "Why is a keyCode different on someone else's computer?",
          a: "keyCode depends on the browser, operating system, keyboard layout and input method. Use code for a physical key or key for a character when the result must be stable across environments.",
        },
        { q: "Are composition events captured?", a: "Yes. The result marks the isComposing state so that an in-progress composition can be told apart from the final character.", },
      ],
      faqSchema: false,
      relatedToolIds: ["regex", "runjs", "ascii-converter"],
    },
  },
  "cubic-bezier": {
    zh: {
      metaTitle: "CSS贝塞尔曲线生成器 - cubic-bezier 可视化编辑与缓动预览",
      metaDescription:
        "可视化编辑 cubic-bezier 缓动曲线：拖动控制点、选择 29 种常用缓动预设、对比 linear 预览效果，并一键复制 transition 与 animation 代码。纯前端实现，无需上传。",
      intro: [
        "通过拖动两个控制点或输入坐标来调整 cubic-bezier 缓动曲线，实时查看曲线形状、随时间变化的进度，以及与 linear 的动画对比。",
        "内置 29 种常用缓动预设，包括 linear、ease 等 CSS 关键字和二次方、三次方、正弦、指数、圆形、回弹等缓动；可调整动画时长与预览属性，并复制生成的 CSS。",
      ],
      useCases: [
        "为按钮、弹窗和页面过渡挑选合适的缓动曲线，直观比较加速、减速与回弹效果。",
        "把设计稿中的动效参数转成 cubic-bezier 代码，或把已有的 cubic-bezier 值粘贴进来查看效果。",
        "学习 CSS 缓动函数的坐标含义与回弹曲线的表现。",
      ],
      steps: [
        "拖动曲线上的两个圆点，或在输入框中填写 x1、y1、x2、y2；也可以选择预设曲线或导入现有的 cubic-bezier 值。",
        "设置时长与预览属性，点击“播放”或开启“循环对比”查看效果。",
        "复制生成的 transition、timing-function 或 animation 代码。",
      ],
      processingNote: "曲线计算、预览与代码生成全部在浏览器本地完成。",
      limits: [
        "x 坐标必须位于 0 到 1 之间；y 坐标可以超出该范围以产生回弹，但限制在 -2 到 2 之间。",
        "生成的代码使用标准属性名，不包含浏览器私有前缀。",
        "预览效果取决于浏览器对 CSS 动动的实现。",
      ],
      faq: [
        {
          q: "曲线里的两个控制点分别控制什么？",
          a: "cubic-bezier(x1, y1, x2, y2) 的两个控制点分别影响动画开始和结束附近的速度。x1、y1 靠近起点，决定起步快慢；x2、y2 靠近终点，决定收尾快慢。",
        },
        {
          q: "为什么 y 可以小于 0 或大于 1？",
          a: "y 表示动画进度。超出 0 到 1 的范围表示动画会越过起止值再回来，从而形成回弹效果；x 表示时间，必须在 0 到 1 之间。",
        },
        { q: "预设曲线和 CSS 关键字有什么关系？", a: "linear、ease、ease-in、ease-out、ease-in-out 这五个预设与 CSS 关键字等价，生成代码时会直接使用关键字。" },
      ],
      faqSchema: false,
      relatedToolIds: ["css-flex-generator", "css-shadow-glass", "gradient-generator"],
    },
    en: {
      metaTitle: "Cubic Bezier Generator Online - Visual Easing Editor",
      metaDescription:
        "Edit cubic-bezier easing curves visually: drag the control points, choose from 29 common easing presets, preview against linear motion and copy transition or animation CSS. Runs locally in your browser.",
      intro: [
        "Adjust a cubic-bezier easing curve by dragging its two control points or typing coordinates, and see the curve, its progress over time and a side-by-side comparison with linear motion in real time.",
        "It ships with 29 common presets, including the linear and ease CSS keywords and power, sine, exponential, circular and back easing. Set the duration and preview property, then copy the generated CSS.",
      ],
      useCases: [
        "Choose easing for buttons, dialogs and page transitions by comparing acceleration, deceleration and overshoot.",
        "Turn motion specifications into cubic-bezier values, or paste existing values to see how they move.",
        "Learn what the coordinates of a CSS easing function mean and how overshoot behaves.",
      ],
      steps: [
        "Drag the two handles on the curve or type x1, y1, x2 and y2. You can also pick a preset or import an existing cubic-bezier value.",
        "Set the duration and preview property, then click Play or enable Loop compare.",
        "Copy the generated transition, timing-function or animation CSS.",
      ],
      processingNote: "Curve solving, preview and code generation all run locally in your browser.",
      limits: [
        "x coordinates must be between 0 and 1. y coordinates may exceed that range for overshoot but are limited to -2 to 2.",
        "Generated code uses standard property names without vendor prefixes.",
        "The preview depends on the browser's CSS animation implementation.",
      ],
      faq: [
        {
          q: "What do the two control points control?",
          a: "In cubic-bezier(x1, y1, x2, y2) the control points shape the speed near the start and the end. x1 and y1 sit near the start and set how quickly the animation begins; x2 and y2 sit near the end and set how it settles.",
        },
        {
          q: "Why can y be below 0 or above 1?",
          a: "y is the animation progress. Values outside 0 to 1 make the animation pass the target and come back, which creates overshoot. x is time and must stay between 0 and 1.",
        },
        { q: "How do presets relate to CSS keywords?", a: "The linear, ease, ease-in, ease-out and ease-in-out presets are equivalent to the CSS keywords, so the generated code uses the keyword directly." },
      ],
      faqSchema: false,
      relatedToolIds: ["css-flex-generator", "css-shadow-glass", "gradient-generator"],
    },
  },
  "id-card-validator": {
    zh: {
      metaTitle: "身份证号码校验与解析在线工具 - 批量核验、提取生日与归属地",
      metaDescription:
        "身份证号码批量校验在线工具，按国家标准核对地址码、出生日期与校验位，解析省市区归属地、性别、年龄、星座与生肖，支持 15 位旧号升级与 CSV 导出。号码只在浏览器本地处理，不上传。",
      intro: [
        "粘贴一个或多个身份证号码，工具会按国家标准逐位核对：号码长度、省级地址码、出生日期与最后一位校验码，并分别列出未通过的原因。",
        "对通过校验的号码，可解析省、市、区县归属地，提取出生日期、年龄、性别、星座与生肖；15 位旧号会按规则升级为 18 位，结果可导出为 CSV。",
      ],
      useCases: [
        "批量核对导入表格中的身份证号码，找出录入错误或格式不规范的记录。",
        "从号码中提取生日、性别与归属地，用于数据整理和核对。",
        "把历史系统中的 15 位旧号统一升级为 18 位。",
      ],
      steps: [
        "在输入框中粘贴号码，每行一个，或直接粘贴包含号码的文本。",
        "查看汇总数量与逐条结果；单独粘贴一个号码可查看详细解析。",
        "复制规范化后的 18 位号码，或导出 CSV 结果。",
      ],
      processingNote: "号码只在当前浏览器内校验和解析，不会上传或保存。本工具只检查编码规则，不能核验号码是否真实存在或与真人对应。",
      limits: [
        "校验依据为号码编码规则（长度、地址码、出生日期、校验位），不连接任何实名核验系统。",
        "地址码按公开的行政区划代码表解析；号码以首次登记时的区划为准，之后调整过的旧代码可能查不到名称，这不影响校验结论。",
        "出生年份早于 1900 年或晚于当天的号码会被判定为无效。",
      ],
      faq: [
        {
          q: "校验通过能说明号码是真实的吗？",
          a: "不能。校验通过只表示号码符合编码规则。号码是否真实存在、是否与某个真人对应，只有公安部门的实名核验系统才能确认。",
        },
        {
          q: "15 位旧号是怎么升级的？",
          a: "在第六位后补上“19”表示出生世纪，再按前 17 位重新计算校验位，得到 18 位号码。",
        },
        { q: "为什么有的号码查不到区县名称？", a: "身份证地址码以首次登记时的区划为准。区划调整或合并后，旧代码不在现行区划表中，工具会提示这可能是一个历史代码。" },
      ],
      faqSchema: false,
      relatedToolIds: ["lunar-calendar", "text-dedup", "word-count"],
    },
    en: {
      metaTitle: "ID Card Validator Online - Batch Check & Parse",
      metaDescription:
        "Validate Chinese ID card numbers in bulk against the national numbering rules, resolve the region, date of birth, gender, age, star sign and zodiac, upgrade legacy 15-digit numbers and export CSV. Numbers stay in your browser.",
      intro: [
        "Paste one or more Chinese resident ID numbers and the tool checks each against the national standard: length, province address code, date of birth and the final check digit, listing every reason a number fails.",
        "For valid numbers it resolves the province, city and county and extracts the date of birth, age, gender, star sign and zodiac. Legacy 15-digit numbers are upgraded to 18 digits and results can be exported as CSV.",
      ],
      useCases: [
        "Check ID numbers in imported spreadsheets and find typos or badly formatted records.",
        "Extract date of birth, gender and region from numbers for data preparation and review.",
        "Convert legacy 15-digit numbers from older systems into the 18-digit form.",
      ],
      steps: [
        "Paste numbers into the input, one per line, or paste text that contains them.",
        "Review the totals and per-number results; paste a single number to see its full breakdown.",
        "Copy the normalized 18-digit numbers or export the results as CSV.",
      ],
      processingNote: "Numbers are checked and parsed only in the current browser and are never uploaded or stored. The tool verifies the numbering rules only; it cannot confirm that a number exists or belongs to a real person.",
      limits: [
        "Validation follows the numbering rules (length, address code, date of birth, check digit) and does not contact any identity verification service.",
        "Address codes are resolved against a public administrative division table. Numbers keep the divisions in effect when first registered, so renamed or merged codes may not resolve; this does not affect the validation result.",
        "Numbers with a birth year earlier than 1900 or later than today are reported as invalid.",
      ],
      faq: [
        {
          q: "Does a valid result mean the number is real?",
          a: "No. A valid result only means the number follows the numbering rules. Whether a number exists or belongs to a particular person can only be confirmed by the official identity verification service.",
        },
        {
          q: "How are legacy 15-digit numbers upgraded?",
          a: "The digits 19 are inserted after the sixth position to record the century of birth, and a check digit is computed from the resulting 17 digits to form an 18-digit number.",
        },
        { q: "Why is a county name missing for some numbers?", a: "ID numbers keep the administrative divisions in effect when they were first registered. After a division is renamed or merged, its old code is no longer in the current table, and the tool notes that it may be a historical code." },
      ],
      faqSchema: false,
      relatedToolIds: ["lunar-calendar", "text-dedup", "word-count"],
    },
  },
};
