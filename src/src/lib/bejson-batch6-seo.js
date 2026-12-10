export const BEJSON_BATCH6_SEO = {
  "physical-unit-converter": {
    zh: {
      metaTitle: "工程与时间单位换算器 - 10维物理量全单位对照换算",
      metaDescription:
        "纯前端多维度单位换算器，支持长度（含市尺/寸/里）、重量（含市斤/两）、温度（摄氏/华氏/开尔文/兰氏/列氏）、面积（含亩/公顷）、体积、速度、时间、压力、功率与角度实时互转。",
      intro: [
        "覆盖日常与工程常用的 10 大物理维度：长度、重量/质量、温度、面积、体积/容积、速度、时间、压力/压强、功率与角度，既包含国际公制与英美制单位，也收录市尺、市寸、市里、市斤、市两与市亩等常见中文传统单位。",
        "输入任意数字后，右侧即时显示目标单位结果，并在下方同步列出该维度全部单位的对照数值；点击任意对照卡片即可切换为目标单位并复制结果。",
      ],
      useCases: [
        "工程图纸与规格核对时，在毫米、英寸、英尺、bar、psi、千瓦与马力之间快速换算。",
        "电商与外贸录入商品参数时，互转千克、磅、盎司、升与美制/英制加仑。",
        "科研与实验场景下，精确计算摄氏度、华氏度与开尔文温标，低于绝对零度会自动提醒。",
      ],
      steps: [
        "在顶部选择需要换算的维度标签（如长度、重量、温度或压力）。",
        "选择输入单位与目标单位，输入整数、小数或科学记数法数值；可点击“对换”交换方向。",
        "调节保留小数位，点击“复制”或下方任意单位卡片直接复制换算结果。",
      ],
      processingNote: "所有换算均在浏览器本地实时计算，不上传任何数据。",
      limits: [
        "摄氏/华氏/开尔文等温标转换采用线性偏移公式，输入低于绝对零度（-273.15 °C / 0 K）会报错提示。",
        "市制与英制换算采用法定标准系数（如 1 斤 = 0.5 千克、1 亩 ≈ 666.667 平方米），不包含实时货币汇率换算。",
      ],
      faq: [
        {
          q: "为什么温度换算不能简单按乘法倍率计算？",
          a: "温度各温标的零点不同（例如 0 °C 等于 32 °F 和 273.15 K），因此本工具对温度维度采用带偏移量的标准线性公式，并限制物理下限为绝对零度。",
        },
        {
          q: "马赫与光速按什么基准换算？",
          a: "马赫按国际标准大气海平面音速 340.29 m/s 计算，光速按真空精确值 299,792,458 m/s 计算。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["storage-converter", "timestamp", "scientific-notation"],
    },
    en: {
      metaTitle: "Engineering & Time Unit Converter - 10-Dimension All-Unit Grid",
      metaDescription:
        "Convert across 10 physical and engineering unit categories locally in your browser: length, weight/mass, temperature, area, volume, speed, time, pressure, power and angle.",
      intro: [
        "Convert values across 10 common categories: length, weight/mass, temperature, area, volume, speed, time, pressure, power and angle, covering metric, imperial/US customary and traditional Chinese units.",
        "Entering a number updates both the selected target unit and a full comparison grid for every unit in that category. Click any unit card to select it and copy its value.",
      ],
      useCases: [
        "Translate mechanical and engineering specs between mm, inches, bar, psi, kW and horsepower.",
        "Convert shipping and product weights or volumes between kg, lb, oz, liters and gallons.",
        "Convert temperature scales (°C, °F, K, °R, °Ré) with automatic absolute-zero validation.",
      ],
      steps: [
        "Pick a unit category tab at the top.",
        "Select source and target units and enter an integer, decimal or scientific value; click Swap to reverse.",
        "Adjust decimal precision and copy the target value or click any card in the unit grid.",
      ],
      processingNote: "All conversions are computed locally in your browser. Nothing is uploaded.",
      limits: [
        "Temperature conversions reject values below absolute zero (-273.15 °C / 0 K).",
        "Covers physical and engineering units only; live currency exchange rates are not included.",
      ],
      faq: [
        {
          q: "How are temperature scales converted?",
          a: "Unlike proportional units, temperature scales have different zero offsets (for instance 0 °C = 32 °F = 273.15 K), so affine formulas are applied and values below absolute zero are blocked.",
        },
        {
          q: "What reference is used for Mach?",
          a: "Mach is converted using the International Standard Atmosphere sea-level speed of sound (340.29 m/s).",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["storage-converter", "timestamp", "scientific-notation"],
    },
  },
  "gif-tool": {
    zh: {
      metaTitle: "GIF制作与拆帧在线工具 - 多图合成GIF动画与GIF分解PNG",
      metaDescription:
        "纯前端 GIF 制作与拆帧工具：支持导入多张图片排序、设置尺寸与帧延迟本地合成 GIF89a 动图，也支持将 GIF 动画逐帧拆解为 PNG 并一键打包下载 ZIP。",
      intro: [
        "在一个纯前端工作台内完成 GIF 动画的合成与拆解：在“多图合成 GIF”模式拖入多张 PNG/JPEG/WebP 图片，调整帧顺序、画布宽高、适配方式（留白/裁剪/拉伸）、帧延迟与透明背景，即可在本地编码生成 GIF89a 动图。",
        "切换到“GIF 拆帧提取”模式，可解析 GIF87a/GIF89a 帧流与图像处置方式，逐帧还原完整画面与帧间隔毫秒数，支持单帧保存 PNG 或打包导出全部帧 ZIP。",
      ],
      useCases: [
        "把产品界面截图或步骤图片快速合成为教程、文档或 README 使用的演示 GIF。",
        "从动图或表情包中精准提取某一帧高清 PNG 图片，或导出整套序列帧。",
        "在不上传隐私截图到第三方服务器的前提下，完成本地动图制作与拆帧。",
      ],
      steps: [
        "选择“多图合成 GIF”或“GIF 拆帧提取”模式，拖入图片或 GIF 文件（也可先点击加载示例）。",
        "合成时调整宽高、延迟毫秒数与帧顺序后点击“生成 GIF 动图”；拆帧时自动列出每一帧。",
        "预览效果后下载生成的 .gif 文件，或单帧保存 PNG / 一键下载全部帧 ZIP。",
      ],
      processingNote: "GIF 编解码与 LZW 压缩完全在浏览器本地完成，不会向服务器上传任何图片。",
      limits: [
        "GIF 格式单帧最多支持 256 色调色板，照片类渐变图像编码后可能出现轻微色彩量化颗粒。",
        "单次合成建议不超过 60 帧、宽高不超过 1200 px；拆帧单文件上限 25 MB、最多解析 400 帧。",
      ],
      faq: [
        {
          q: "为什么拆帧能还原透明或局部更新的 GIF 画面？",
          a: "内置解码器会按 GIF 规范依次解析全局/局部调色板、透明色索引以及 Disposal Method（保留、恢复背景、恢复上一帧），逐帧合成到完整画布后再导出 PNG。",
        },
        {
          q: "图片会上传到服务器吗？",
          a: "不会。像素读取、颜色量化、LZW 压缩与 ZIP 打包全部在当前浏览器内存中进行。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["image-convert", "image-compress", "image-resize"],
    },
    en: {
      metaTitle: "GIF Maker & Frame Splitter Online - Images to GIF & Extract PNG Frames",
      metaDescription:
        "Create animated GIFs from multiple images with custom size, delay and loop count, or split existing GIF animations into individual PNG frames and download as ZIP locally in your browser.",
      intro: [
        "Build and inspect animated GIFs entirely in your browser. In Images → GIF mode, drop multiple PNG, JPEG or WebP images, reorder frames, pick canvas dimensions, fit mode, delay and transparency, and encode a standard GIF89a animation locally.",
        "In GIF → PNG Frames mode, decode GIF87a/GIF89a streams with disposal-method compositing to inspect every frame's dimensions and delay, save individual PNGs or download all frames as a ZIP.",
      ],
      useCases: [
        "Turn UI screenshots or step-by-step images into animated GIFs for docs and READMEs.",
        "Extract specific frames from an animated GIF as crisp PNG images.",
        "Process private screenshots and animations locally without uploading files.",
      ],
      steps: [
        "Choose Images → GIF or GIF → PNG Frames and drop files (or load a built-in sample).",
        "Adjust dimensions, delay and frame order to generate a GIF, or inspect extracted frames immediately.",
        "Download the generated .gif, individual PNG frames or a ZIP of all frames.",
      ],
      processingNote: "GIF encoding, LZW compression and frame extraction run entirely in your browser.",
      limits: [
        "GIF frames are quantized to a 256-color palette, which may introduce mild dithering or banding on photos.",
        "Maker supports up to 60 frames and 1200 px; splitter supports files up to 25 MB and 400 frames.",
      ],
      faq: [
        {
          q: "Does the splitter handle partial-frame GIF optimizations?",
          a: "Yes. The decoder handles local color tables, transparency indices and GIF disposal methods (keep, restore background, restore previous) on a composite canvas.",
        },
        {
          q: "Are my images uploaded anywhere?",
          a: "No. Everything is decoded, quantized and packaged in local browser memory.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["image-convert", "image-compress", "image-resize"],
    },
  },
  "zip-tool": {
    zh: {
      metaTitle: "ZIP在线解压与打包工具 - 本地查看压缩包内容、预览与创建ZIP",
      metaDescription:
        "纯前端 ZIP 压缩包在线浏览、解压与打包工具：在浏览器本地查看 .zip 文件树、压缩率与 UTF-8 文本/图片内容，按需提取单文件或将多个本地文件打包为 ZIP。",
      intro: [
        "无需安装解压软件，直接在浏览器本地打开 `.zip` 压缩包，查看完整文件路径、原始与压缩后体积以及平均压缩率，并支持按文件名或扩展名快速筛选条目。",
        "支持对文本、代码、JSON、Markdown 及常见图片执行安全本地预览与单文件提取下载；同时提供“多文件打包成 ZIP”模式，可调节 0–9 级 DEFLATE 压缩力度生成新压缩包。",
      ],
      useCases: [
        "在手机或不便安装客户端的电脑上快速查看压缩包目录，按需提取其中一两个文件。",
        "核对打包产物、配置文件或日志归档内容，直接在线阅读其中的文本与图片。",
        "将多个分散文件在浏览器本地打包为标准 `.zip` 归档文件。",
      ],
      steps: [
        "选择“ZIP 解压与预览”或“多文件打包成 ZIP”，拖入本地文件或点击加载示例。",
        "解压模式下可按路径筛选条目，点击任意文本或图片文件在右侧预览，或点击图标单独提取。",
        "打包模式下设定输出文件名与压缩级别，点击“生成并下载 ZIP”。",
      ],
      processingNote: "压缩与解压全部在浏览器本地内存中执行，不向任何服务器上传归档文件。",
      limits: [
        "仅支持标准未加密的 `.zip` 格式（上限 100 MB、2,000 个条目）；暂不支持加密 ZIP、RAR 或 7z。",
        "文本预览上限 512 KB、图片预览上限 10 MB，且预览文本按纯文本展示，不运行其中脚本。",
      ],
      faq: [
        {
          q: "为什么有些加密压缩包打不开？",
          a: "本工具基于纯前端 JSZip 解析标准 ZIP 流，暂不支持 ZipCrypto 或 AES 加密保护的压缩包。",
        },
        {
          q: "压缩包里的文件会泄露吗？",
          a: "不会。文件通过浏览器 File API 在本地内存直接读取和解压，无网络上传行为。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["gzip", "file-base64", "file-hash"],
    },
    en: {
      metaTitle: "ZIP Explorer & Packager Online - Inspect, Extract & Create ZIP Locally",
      metaDescription:
        "Open .zip archives in your browser to inspect file lists, compression ratios, preview UTF-8 text and images, extract individual files, or bundle multiple files into a new ZIP locally.",
      intro: [
        "Inspect `.zip` archives right in your browser without uploading files. View every entry's path, compressed and uncompressed size, space savings and filter entries by keyword or extension.",
        "Safely preview UTF-8 source/text files and common images inline, extract single entries on demand, or switch to Create ZIP Archive mode to bundle multiple files with configurable DEFLATE compression (levels 0–9).",
      ],
      useCases: [
        "Peek inside a `.zip` archive on mobile or locked-down workstations and extract just the file you need.",
        "Review packaged build outputs, JSON configs or log archives locally.",
        "Bundle multiple files into a single standard `.zip` file in browser memory.",
      ],
      steps: [
        "Pick Explore & Extract ZIP or Create ZIP Archive and drop local files (or load a sample).",
        "In Explore mode, filter paths, click an entry to preview text/images or click Download to extract it.",
        "In Create mode, set an archive filename and compression level and click Build & Download ZIP.",
      ],
      processingNote: "All archive parsing, previewing and compression run locally in browser memory.",
      limits: [
        "Supports unencrypted `.zip` files up to 100 MB and 2,000 entries. Password-protected ZIP, RAR and 7z are not supported.",
        "Inline previews are capped at 512 KB for text and 10 MB for images; text is rendered safely without script execution.",
      ],
      faq: [
        {
          q: "Are password-protected ZIP files supported?",
          a: "Not at this time. Standard unencrypted DEFLATE and STORE ZIP entries are supported.",
        },
        {
          q: "Does the browser upload my ZIP archive?",
          a: "No. Everything is read and processed locally via the browser File API.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["gzip", "file-base64", "file-hash"],
    },
  },
  "json-chart-studio": {
    zh: {
      metaTitle: "JSON/CSV交互图表工坊 - 堆叠柱状/面积/环形/雷达图SVG导出",
      metaDescription:
        "纯前端数据可视化图表生成器，支持粘贴 CSV/TSV 或 JSON 数组一键生成柱状图（分组/堆叠）、折线图（平滑/面积）、饼图、环形图、雷达图与散点图，并导出矢量 SVG 与高清 PNG。",
      intro: [
        "粘贴 CSV、TSV 表格或 JSON 对象数组，即可在浏览器本地实时生成柱状图、折线图、饼图、环形图、雷达图与散点图，支持多数据系列自动着色与交互式悬停数值提示。",
        "提供多种配色主题以及标题、坐标轴名称、图例、网格线、数值标签、平滑曲线、面积填充和堆叠柱状等可选项，生成结果可一键导出为矢量 SVG 或 2 倍高清 PNG 图片。",
      ],
      useCases: [
        "将接口返回的 JSON 数组或导出的 CSV 统计数据快速可视化，用于周报、PPT 或技术文档。",
        "对比多组产品指标（雷达图）、时间趋势（折线/面积图）或占比结构（饼图/环形图）。",
        "在不把业务数据上传到第三方在线图表平台的前提下，本地导出高质量矢量图。",
      ],
      steps: [
        "在顶部选择图表类型（柱状图、折线图、饼图、环形图、雷达图或散点图）。",
        "粘贴 CSV/TSV 或 JSON 数据（第 1 列为类目或 X 值，第 2 列起为数值序列），也可点击示例查看格式。",
        "按需调整标题、坐标轴标签、配色与开关项，点击导出高清 PNG、矢量 SVG 或复制 SVG 源码。",
      ],
      processingNote: "数据解析与 SVG/PNG 图表渲染全部在浏览器本地完成，不会发送业务数据。",
      limits: [
        "饼图与环形图默认展示第 1 个数值序列；雷达图与散点图支持多系列叠加对比。",
        "为保持页面流畅，CSV/TSV 建议不超过 200 行数据点。",
      ],
      faq: [
        {
          q: "JSON 数据需要什么格式？",
          a: "传入非空对象数组即可，例如 [{\"月份\":\"1月\",\"销量\":120,\"成本\":80}]。第 1 个字段作为类目标签，其余数值字段自动拆分为图例序列。",
        },
        {
          q: "导出的 SVG 可以在 Figma 或 Illustrator 中继续编辑吗？",
          a: "可以。导出的是标准矢量 SVG 文件，包含清晰的矩形、路径与文字元素。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["table-json", "json-csv", "table-compare"],
    },
    en: {
      metaTitle: "Interactive JSON & CSV Chart Studio - Stacked, Area, Donut & SVG Export",
      metaDescription:
        "Turn CSV, TSV or JSON arrays into customizable Bar, Line, Area, Pie, Donut, Radar and Scatter charts locally in your browser and export crisp vector SVG or high-DPI PNG.",
      intro: [
        "Paste CSV, TSV or JSON array data to render clean, responsive Bar (grouped or stacked), Line/Area, Pie, Donut, Radar and Scatter charts directly in your browser with interactive hover readouts.",
        "Customize chart title, axis labels, color palettes, gridlines, legend, value labels and smooth curves, then export as editable vector SVG or 2x high-DPI PNG.",
      ],
      useCases: [
        "Visualize API JSON payloads or CSV exports quickly for reports, slides and documentation.",
        "Compare multi-series metrics with radar charts, trends with area lines, or shares with donut charts.",
        "Generate presentation-ready charts without uploading sensitive metrics to third-party servers.",
      ],
      steps: [
        "Select a chart type at the top.",
        "Paste CSV, TSV or a JSON array of objects (first column/key as labels, remaining columns as numeric series), or load an example.",
        "Adjust labels, palette and display toggles, then download PNG, download SVG or copy SVG source.",
      ],
      processingNote: "Data parsing and SVG/PNG rendering happen locally in your browser.",
      limits: [
        "Pie and Donut charts plot the first numeric series; Bar, Line, Radar and Scatter support multiple series.",
        "CSV/TSV inputs render up to 200 data rows for smooth responsiveness.",
      ],
      faq: [
        {
          q: "What JSON structure is expected?",
          a: "A non-empty array of objects, such as [{\"month\":\"Jan\",\"sales\":120,\"cost\":80}]. The first property provides category labels and subsequent numeric properties become series.",
        },
        {
          q: "Is the exported SVG editable?",
          a: "Yes. Exports are clean standalone SVG documents with vector shapes and text nodes.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["table-json", "json-csv", "table-compare"],
    },
  },
  "timer-stopwatch": {
    zh: {
      metaTitle: "在线倒计时与秒表计时器 - 番茄钟、会议倒计时、毫秒秒表计次",
      metaDescription:
        "纯前端高精度在线倒计时与秒表工具：支持自定义时分秒与番茄钟/会议常用预设、本地 Web Audio 合成提示音、标签页标题实时同步，以及毫秒级秒表分段计次与 CSV 导出。",
      intro: [
        "集“倒计时 / 番茄钟”与“精确秒表计次”于一体：倒计时模式支持任意时分秒输入及 1 分钟、5 分钟、25 分钟番茄钟等快捷预设，配有进度条、试听/静音开关与标签页标题实时读数。",
        "秒表模式提供毫秒（百分之一秒）级计时，支持无限次分段计次（Lap），自动高亮最快与最慢单圈用时，并可将完整计次明细复制或导出为 CSV。",
      ],
      useCases: [
        "编程专注（25 分钟番茄钟）、技术分享或会议发言时间控制。",
        "性能测试、运动训练、实验读数等需要高精度毫秒秒表与多圈计次的场景。",
        "在不安装独立桌面软件的情况下，获得跨标签页切屏不漂移的浏览器计时器。",
      ],
      steps: [
        "在顶部切换“倒计时 / 番茄钟”或“精确秒表计次”模式。",
        "倒计时可点选预设或输入时/分/秒后点击“开始倒计时”；秒表点击“开始计时”并在过程中点击“计次”。",
        "倒计时结束时会自动触发本地合成提示音；秒表计次可一键复制或导出 CSV。",
      ],
      processingNote: "计时基于浏览器高精度单调时钟 performance.now() 计算，切换标签页也不会累积误差；提示音通过 Web Audio 在本地实时合成。",
      limits: [
        "在后台标签页或设备休眠期间，部分浏览器可能节流渲染帧率或延迟声音提醒，但重新切回标签页时会按真实流逝时间立即校准。",
        "提示音需要浏览器允许音频播放；在静音或部分自动播放受限环境中可先点击“试听铃声”激活音频上下文。",
      ],
      faq: [
        {
          q: "为什么切换标签页后倒计时依然准确？",
          a: "普通 setInterval(1000) 在后台标签页容易产生严重漂移。本工具记录目标时刻戳并与单调时钟 performance.now() 相减，因此切回页面时读数依然精确。",
        },
        {
          q: "提示音需要联网加载音频文件吗？",
          a: "不需要。提示音完全使用浏览器原生 Web Audio API 合成三音和弦，离线同样可用。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["timestamp", "cron", "lunar-calendar"],
    },
    en: {
      metaTitle: "Online Timer & Stopwatch - Countdown, Pomodoro & Millisecond Laps",
      metaDescription:
        "Drift-free browser countdown timer and millisecond stopwatch with Pomodoro presets, local Web Audio finish chime, live tab-title readout, lap fastest/slowest highlights and CSV export.",
      intro: [
        "A dual-mode browser timer combining a Countdown Timer (with 1m–45m & 25m Pomodoro presets, progress bar, custom H:M:S inputs and live tab title) and a high-precision Stopwatch.",
        "Stopwatch mode tracks elapsed time to centiseconds, records lap splits, automatically highlights fastest and slowest laps, and exports lap tables to CSV.",
      ],
      useCases: [
        "Time-box Pomodoro focus sessions, presentations, standups or breaks.",
        "Time benchmarks, workouts or lab runs with split lap tracking and CSV export.",
        "Keep an eye on remaining time right in the browser tab title while working in other apps.",
      ],
      steps: [
        "Switch between Countdown Timer and Stopwatch & Laps at the top.",
        "For countdown, pick a preset or enter hours/minutes/seconds and click Start. For stopwatch, click Start and press Lap as needed.",
        "Test or mute the Web Audio finish chime, or export recorded laps as CSV.",
      ],
      processingNote: "Uses monotonic performance.now() to prevent timer drift; finish chimes are synthesized locally via Web Audio.",
      limits: [
        "Browser background throttling or OS sleep may delay the audible chime until the tab resumes, though displayed elapsed/remaining time recalibrates accurately.",
        "Some browsers require a click interaction (such as Start or Test chime) before allowing audio output.",
      ],
      faq: [
        {
          q: "Why doesn't the timer drift when switching tabs?",
          a: "Instead of counting 1-second intervals, the timer stores a monotonic target timestamp using performance.now() and computes remaining/elapsed time directly.",
        },
        {
          q: "Does the alarm require external audio files?",
          a: "No. It synthesizes a clean chime locally with the Web Audio API.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["timestamp", "cron", "lunar-calendar"],
    },
  },
};
