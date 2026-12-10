export const BEJSON_TWO_SEO = {
  "chart-generator": {
    zh: {
      metaTitle: "在线图表生成工具 - 柱状图、折线图、饼图、散点图、雷达图",
      metaDescription:
        "在线图表生成工具，输入文本数据即可生成柱状图、折线图、饼图、散点图和雷达图，可设置标题、坐标轴名称、图例、数值标签与配色，并导出 SVG、PNG 或复制 SVG 代码，全程在浏览器本地完成。",
      intro: [
        "把文本数据直接变成图表：每行一条记录，首列是标签，其余列是数值，列之间用逗号、制表符或空格分隔，首行可以是表头。",
        "支持柱状图、折线图、饼图、散点图和雷达图五种类型，可设置标题、横纵轴名称、图例、数值标签与四套配色，生成后可直接下载 PNG、SVG 或复制 SVG 代码。",
      ],
      useCases: [
        "写周报、方案或课件时，把表格里的几组数字快速变成可插入文档的图。",
        "对比多个系列的趋势或占比，例如各月访问量、各品类销量、各维度评分。",
        "需要矢量图时导出 SVG，方便在设计工具或网页里继续调整。",
      ],
      steps: [
        "选择图表类型，然后粘贴数据或点击“示例数据”查看格式。",
        "按需填写标题、横轴名称、纵轴名称，并选择配色、是否显示图例和数值。",
        "预览无误后点击“下载 PNG”“下载 SVG”或“复制 SVG”。",
      ],
      processingNote: "数据解析与图表绘制完全在浏览器本地完成，不上传任何内容。",
      limits: [
        "最多支持 200 行数据与 12 个系列，超出会提示对应行号。",
        "饼图只使用第一列数值且不支持负数；散点图把前两列数值当作 x 与 y；雷达图至少需要 3 个维度。",
        "导出尺寸固定为 720 × 420，PNG 为 2 倍分辨率；标签过长或类别过多时横轴文字会自动旋转。",
      ],
      faq: [
        {
          q: "数据应该怎么写？",
          a: "每行一条记录，首列是标签，其余列是数值，例如“苹果 30”或“苹果,30,20”。列之间可用逗号、制表符或空格分隔，首行若全是文字会被当作表头。",
        },
        {
          q: "为什么提示某一行无法解析？",
          a: "该行的数值列不是数字，或列数与其他行不一致。页面会给出具体行号，按提示修改即可。",
        },
        {
          q: "导出的图片可以商用吗？",
          a: "图表由你输入的数据在本地生成，不涉及第三方素材，可以自由使用。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["json-csv", "table-json", "mermaid-editor"],
    },
    en: {
      metaTitle: "Online Chart Generator - Bar, Line, Pie, Scatter and Radar Charts",
      metaDescription:
        "Generate bar, line, pie, scatter and radar charts from plain text data. Set the title, axis labels, legend, value labels and palette, then download PNG or SVG or copy the SVG markup. Everything runs locally in your browser.",
      intro: [
        "Turn plain text data into a chart: one record per line, the first column is the label and the rest are numbers. Separate columns with commas, tabs or spaces, and the first row may be a header.",
        "Choose between bar, line, pie, scatter and radar charts, set the title, axis labels, legend, value labels and one of four palettes, then download a PNG or SVG or copy the SVG markup.",
      ],
      useCases: [
        "Turn a few numbers from a table into a chart for a report, proposal or slide deck.",
        "Compare trends or shares across series, such as monthly traffic, sales by category or scores by dimension.",
        "Export SVG when you need a vector graphic to adjust in a design tool or on a web page.",
      ],
      steps: [
        "Pick a chart type, then paste your data or click “Sample data” to see the format.",
        "Fill in the title and axis labels if needed, and choose the palette, legend and value labels.",
        "When the preview looks right, click “Download PNG”, “Download SVG” or “Copy SVG”.",
      ],
      processingNote: "Parsing and drawing happen locally in your browser. Nothing is uploaded.",
      limits: [
        "Up to 200 rows and 12 series are supported; anything beyond that reports the offending line.",
        "Pie charts use the first numeric column only and reject negative values, scatter charts treat the first two numeric columns as x and y, and radar charts need at least 3 dimensions.",
        "Exports are fixed at 720 × 420 with PNG rendered at 2x; long labels or many categories rotate the x axis labels automatically.",
      ],
      faq: [
        {
          q: "How should I format the data?",
          a: "Use one record per line with the label first and the numbers after it, for example “Apple 30” or “Apple,30,20”. Columns can be separated by commas, tabs or spaces, and a first row without numbers is treated as a header.",
        },
        {
          q: "Why does a line fail to parse?",
          a: "A value in that line is not a number, or the line has a different number of columns than the others. The page reports the line number so you can fix it.",
        },
        {
          q: "Can I use the exported images commercially?",
          a: "The chart is generated locally from the data you enter and contains no third-party assets, so you can use it freely.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["json-csv", "table-json", "mermaid-editor"],
    },
  },
  "ascii-art": {
    zh: {
      metaTitle: "ASCII艺术字在线生成 - FIGlet 字体艺术字转换",
      metaDescription:
        "在线 ASCII 艺术字生成工具，输入英文、数字和符号即可用 Standard、Slant、Small、Doom、Banner3-D、Ghost 等 FIGlet 字体生成艺术字，支持一键复制与下载 TXT，全程在浏览器本地完成。",
      intro: [
        "把英文、数字和符号转换成由字符拼成的艺术字，内置 Standard、Slant、Small、Doom、Banner3-D、Ghost 六款 FIGlet 字体，切换字体即可实时预览。",
        "生成结果可以直接复制，或下载为 TXT 文件，粘贴到代码注释、README、终端横幅、论坛签名等使用等宽字体的位置。",
      ],
      useCases: [
        "给命令行工具、脚本或服务的启动日志加上字符横幅。",
        "在 README、代码注释或提交信息里放一段醒目的标题。",
        "制作论坛签名、聊天昵称或 ASCII 风格的装饰文本。",
      ],
      steps: [
        "在文本框中输入英文、数字或符号，可输入多行。",
        "选择字体，预览区会实时更新。",
        "点击“复制”或“下载 TXT”，粘贴到使用等宽字体的位置。",
      ],
      processingNote: "艺术字按 FIGlet 字体规则在本机拼接生成，不上传任何内容。",
      limits: [
        "字体只覆盖可打印 ASCII 字符，中文、日文等字符会被跳过并在页面上提示。",
        "单次最多 120 个字符、8 行，超出部分会被截断并提示。",
        "多行文本逐行生成，行与行之间不做纵向压缩；粘贴到非等宽字体的地方会错位。",
      ],
      faq: [
        {
          q: "为什么中文生成不出来？",
          a: "FIGlet 字体只包含可打印 ASCII 字符，中文不在覆盖范围内，页面会列出被跳过的字符。可以改用英文或数字。",
        },
        {
          q: "粘贴后为什么排版乱了？",
          a: "艺术字依赖等宽字体。使用代码编辑器、终端或设置了等宽字体的页面可以保持对齐，其他字体会让字符宽度不一致。",
        },
        {
          q: "这些字体可以商用吗？",
          a: "字体数据来自 FIGlet 字体库，各字体保留了原作者的注释与许可说明，可随软件分发与修改。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["ascii-converter", "special-symbols", "case-convert"],
    },
    en: {
      metaTitle: "ASCII Art Text Generator Online - FIGlet Font Converter",
      metaDescription:
        "Generate ASCII art text from English letters, digits and symbols with FIGlet fonts such as Standard, Slant, Small, Doom, Banner3-D and Ghost. Copy in one click or download a TXT file; everything runs locally in your browser.",
      intro: [
        "Convert English letters, digits and symbols into text art. Six FIGlet fonts are built in: Standard, Slant, Small, Doom, Banner3-D and Ghost, and the preview updates as you switch fonts.",
        "Copy the result or download it as a TXT file, then paste it into code comments, a README, a terminal banner or a forum signature that uses a monospace font.",
      ],
      useCases: [
        "Add a text banner to the startup log of a CLI tool, script or service.",
        "Put an eye-catching heading in a README, a code comment or a commit message.",
        "Create forum signatures, chat nicknames or decorative ASCII text.",
      ],
      steps: [
        "Type English letters, digits or symbols in the text box; multiple lines are supported.",
        "Pick a font and the preview updates immediately.",
        "Click “Copy” or “Download TXT”, then paste it where a monospace font is used.",
      ],
      processingNote: "The art is assembled locally following FIGlet font rules. Nothing is uploaded.",
      limits: [
        "The fonts cover printable ASCII only, so Chinese, Japanese and other characters are skipped and reported on the page.",
        "Up to 120 characters and 8 lines are accepted per run; anything beyond that is truncated with a notice.",
        "Multiple lines are stacked without vertical smushing, and the art will misalign in fonts that are not monospace.",
      ],
      faq: [
        {
          q: "Why can I not generate Chinese text?",
          a: "FIGlet fonts only contain printable ASCII characters. Chinese is outside that coverage, and the page lists the characters that were skipped. Use English letters or digits instead.",
        },
        {
          q: "Why is the layout broken after pasting?",
          a: "Text art depends on monospace fonts. Code editors, terminals and pages with a monospace font keep the alignment; other fonts give characters different widths.",
        },
        {
          q: "Can these fonts be used commercially?",
          a: "The font data comes from the FIGlet font library, and each font keeps its original comments and permission notice, which allows distribution and modification.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["ascii-converter", "special-symbols", "case-convert"],
    },
  },
};
