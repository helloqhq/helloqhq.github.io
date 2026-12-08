export const BEJSON_THREE_SEO = {
  "http-status": {
    zh: {
      metaTitle: "HTTP状态码查询在线工具 - 1xx至5xx状态码含义对照表",
      metaDescription:
        "HTTP 状态码在线查询工具，整理 1xx、2xx、3xx、4xx、5xx 标准状态码的中英文名称与含义说明，并标注 Nginx、Cloudflare、Laravel 等非标准状态码，支持搜索、分类筛选与一键复制。",
      intro: [
        "按分类列出 HTTP 状态码的中英文名称与含义说明，覆盖 100 至 511 的标准状态码，以及 Nginx、Cloudflare、Laravel、IIS 等实现自定义的非标准状态码。",
        "支持按状态码、英文名、中文名或说明搜索，多个关键词用空格分隔时按“同时包含”匹配；可按 1xx–5xx 分类筛选，也可隐藏非标准状态码。",
      ],
      useCases: [
        "排查接口返回码时快速确认含义，区分是客户端问题、服务端问题还是重定向。",
        "编写接口文档或错误提示文案时，查找对应的中英文名称。",
        "核对网关或 CDN 返回的非标准状态码，例如 499、502、522、524 的来源。",
      ],
      steps: [
        "在搜索框中输入状态码、英文名或中文名，例如 404、Not Found、未找到。",
        "选择分类或取消勾选“包含非标准状态码”以缩小范围。",
        "点击行尾的复制按钮，复制“状态码 + 英文名 + 中文名”。",
      ],
      processingNote: "查询与筛选完全在浏览器本地完成，不发起任何网络请求。",
      limits: [
        "标准状态码依据 RFC 9110 等规范整理；非标准状态码的含义以对应实现的文档为准。",
        "同一状态码在不同服务器或框架中的实际行为可能不同，页面只给出通用含义。",
      ],
      faq: [
        {
          q: "301 和 302 有什么区别？",
          a: "301 表示永久重定向，浏览器与搜索引擎会缓存新的地址；302 表示临时重定向，后续请求仍应使用原地址。",
        },
        {
          q: "502、504 分别代表什么？",
          a: "502 Bad Gateway 表示网关或代理从上游服务收到了无效响应；504 Gateway Timeout 表示网关在等待上游服务响应时超时。",
        },
        {
          q: "499、522 这类状态码是标准吗？",
          a: "不是。它们由 Nginx、Cloudflare 等实现自定义，页面会标注来源，含义以对应实现的文档为准。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["header-formatter", "curl-to-code", "websocket-tester"],
    },
    en: {
      metaTitle: "HTTP Status Code Lookup Online - 1xx to 5xx Reference",
      metaDescription:
        "Look up HTTP status codes from 1xx to 5xx with Chinese and English names and descriptions, including non-standard codes from Nginx, Cloudflare and Laravel. Search, filter by class and copy in one click.",
      intro: [
        "Browse HTTP status codes by class with their English and Chinese names and descriptions. It covers the standard codes from 100 to 511 plus non-standard codes defined by Nginx, Cloudflare, Laravel and IIS.",
        "Search by code, English name, Chinese name or description. Separate keywords with spaces to require all of them, filter by class, and hide non-standard codes when you only need the specification.",
      ],
      useCases: [
        "Confirm what an API response code means and tell client errors, server errors and redirects apart.",
        "Find the English and Chinese names of a code when writing API documentation or error messages.",
        "Identify non-standard codes returned by gateways and CDNs, such as 499, 502, 522 and 524.",
      ],
      steps: [
        "Type a code, English name or Chinese name in the search box, for example 404, Not Found.",
        "Pick a class or clear “Include non-standard codes” to narrow the list.",
        "Use the copy button at the end of a row to copy the code with its names.",
      ],
      processingNote: "Search and filtering run locally in your browser. No network request is made.",
      limits: [
        "Standard codes follow RFC 9110 and related specifications; the meaning of non-standard codes depends on the implementation that defines them.",
        "The same code can behave differently across servers and frameworks, so the page describes the general meaning only.",
      ],
      faq: [
        {
          q: "What is the difference between 301 and 302?",
          a: "301 is a permanent redirect and browsers and search engines cache the new URL. 302 is a temporary redirect, and later requests should keep using the original URL.",
        },
        {
          q: "What do 502 and 504 mean?",
          a: "502 Bad Gateway means the gateway or proxy received an invalid response from the upstream server. 504 Gateway Timeout means it waited for the upstream response too long.",
        },
        {
          q: "Are codes such as 499 and 522 standard?",
          a: "No. They are defined by implementations such as Nginx and Cloudflare. The page marks their source, and the meaning depends on that implementation.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["header-formatter", "curl-to-code", "websocket-tester"],
    },
  },
  "unit-converter": {
    zh: {
      metaTitle: "单位换算在线工具 - 长度、重量、温度、面积、体积、速度、压力、功率、角度",
      metaDescription:
        "在线单位换算工具，支持长度、重量、温度、面积、体积、速度、压力、功率与角度共 9 类单位双向实时换算，可设置有效数字并一键复制结果，全部计算在浏览器本地完成。",
      intro: [
        "选择单位类别后，在任意一行输入数值即可把该行作为换算起点，其余单位实时显示换算结果。覆盖长度、重量、温度、面积、体积、速度、压力、功率与角度 9 类共 70 多个单位。",
        "换算系数采用国际标准定义值，例如 1 英寸 = 0.0254 米、1 磅 = 0.45359237 千克；温度使用偏移换算而非比例换算。支持科学计数法输入与有效数字设置。",
      ],
      useCases: [
        "把英制单位换算为公制，或把市制单位换算为国际单位。",
        "核对工程、装修、配方中的压力、功率、面积与体积数据。",
        "在摄氏、华氏、开尔文、兰氏与列氏温度之间快速换算。",
      ],
      steps: [
        "选择单位类别，例如长度、重量或温度。",
        "在任意单位的输入框中填入数值，该行即成为换算起点。",
        "查看其余单位的换算结果，可单独复制或点击“复制全部”。",
      ],
      processingNote: "全部换算在浏览器本地计算，不上传任何输入。",
      limits: [
        "结果按所选有效数字四舍五入显示，极大或极小的数值会使用科学计数法。",
        "市制单位（尺、丈、里、斤、两、亩、分）采用中国大陆通行定义。",
        "换算不涉及汇率、比重等随外部数据变化的量。",
      ],
      faq: [
        {
          q: "为什么 1 英寸正好是 2.54 厘米？",
          a: "1959 年起国际英寸被统一定义为 0.0254 米，因此 1 英寸精确等于 2.54 厘米，不再依赖任何实物基准。",
        },
        {
          q: "温度为什么不能只靠乘系数换算？",
          a: "摄氏、华氏、开尔文等温标的零点不同，换算时既有比例也有偏移，例如华氏转摄氏为 (°F − 32) × 5 ÷ 9。",
        },
        {
          q: "有效数字是什么意思？",
          a: "有效数字决定结果保留多少位可靠数字。设置为 6 时，1 米换算为英里显示 0.000621371，超过的位数会被舍去。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["storage-converter", "basic-calculator", "base-convert"],
    },
    en: {
      metaTitle: "Unit Converter Online - Length, Weight, Temperature, Area, Volume, Speed",
      metaDescription:
        "Convert units online across length, weight, temperature, area, volume, speed, pressure, power and angle. Type into any unit for instant two-way conversion, set significant digits and copy the results. Runs locally.",
      intro: [
        "Pick a category and type a value into any row to use it as the conversion source; every other unit updates in real time. Nine categories cover more than 70 units.",
        "Factors follow international definitions, such as 1 inch = 0.0254 m and 1 pound = 0.45359237 kg, while temperature uses offset conversion instead of scaling. Scientific notation input and significant-digit control are supported.",
      ],
      useCases: [
        "Convert between imperial and metric units, or between Chinese customary and international units.",
        "Check pressure, power, area and volume figures in engineering, renovation and recipe work.",
        "Switch between Celsius, Fahrenheit, Kelvin, Rankine and Réaumur.",
      ],
      steps: [
        "Choose a category such as length, weight or temperature.",
        "Type a value into any unit; that row becomes the conversion source.",
        "Read the converted values, then copy a single row or click Copy all.",
      ],
      processingNote: "All conversion is computed locally in your browser. Nothing is uploaded.",
      limits: [
        "Results are rounded to the selected significant digits, and very large or small values use scientific notation.",
        "Chinese customary units (chi, zhang, li, jin, liang, mu, fen) follow the definitions used in mainland China.",
        "Currency and other quantities that depend on external data are not included.",
      ],
      faq: [
        {
          q: "Why is one inch exactly 2.54 centimetres?",
          a: "Since 1959 the international inch has been defined as 0.0254 metres, so one inch is exactly 2.54 centimetres and no longer depends on a physical reference.",
        },
        {
          q: "Why can't temperature be converted by a factor alone?",
          a: "The scales have different zero points, so conversion needs both a ratio and an offset. Fahrenheit to Celsius is (°F − 32) × 5 ÷ 9.",
        },
        {
          q: "What do significant digits mean?",
          a: "They control how many reliable digits are kept. With 6 digits, 1 metre converts to 0.000621371 miles and further digits are dropped.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["storage-converter", "basic-calculator", "base-convert"],
    },
  },
  "coordinate-converter": {
    zh: {
      metaTitle: "经纬度转换在线工具 - 十进制与度分秒互转",
      metaDescription:
        "经纬度在线转换工具，支持十进制坐标与度分秒（DMS）双向转换，可选秒的小数位、输出带半球符号的结果并一键复制，全部计算在浏览器本地完成。",
      intro: [
        "把十进制经纬度转换为度分秒，或把度分秒转换为十进制坐标。经度与纬度分别输入，结果同时给出带正负号与带半球符号（E/W、N/S）两种写法。",
        "秒的小数位可在 0 到 6 位之间选择；输入超出经度 -180 ~ 180、纬度 -90 ~ 90 范围，或分、秒不在 0 ~ 59 之间时会给出提示。",
      ],
      useCases: [
        "把地图或 GPS 设备给出的十进制坐标转换成度分秒写法。",
        "把测绘、航拍或老资料中的度分秒坐标转换成十进制，便于导入系统。",
        "核对经纬度范围与半球方向，避免把东西经、南北纬写反。",
      ],
      steps: [
        "在“十进制 → 度分秒”中填写经度或纬度，选择秒的小数位，查看并复制结果。",
        "在“度分秒 → 十进制”中选择类型，填写度、分、秒，并按需选择半球。",
        "复制十进制结果，保留 6 位小数。",
      ],
      processingNote: "坐标换算完全在浏览器本地计算，不上传也不记录输入内容。",
      limits: [
        "经度范围为 -180 ~ 180，纬度范围为 -90 ~ 90，超出范围会提示而不是自动取模。",
        "度必须为整数；使用半球符号时度不能为负数，分与秒需在 0 ~ 59 之间。",
        "工具不做坐标系转换（WGS84、GCJ-02、BD-09 等），只做十进制与度分秒之间的换算。",
      ],
      faq: [
        {
          q: "度分秒怎么换算成十进制？",
          a: "十进制 = 度 + 分 ÷ 60 + 秒 ÷ 3600。例如 116°23′49.66″ 等于 116 + 23/60 + 49.66/3600 ≈ 116.397128。",
        },
        {
          q: "负数和半球符号怎么对应？",
          a: "负经度表示西经（W），负纬度表示南纬（S）。使用半球符号时结果不带负号，例如 -116.397128 表示为 116°23′49.66″ W。",
        },
        {
          q: "为什么转换后纬度变成了 90°？",
          a: "秒数四舍五入后可能进位到分，分再进位到度。工具会按进位后的结果输出，因此接近上限的坐标可能显示为 90° 或 180°。",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["image-exif", "base-convert", "basic-calculator"],
    },
    en: {
      metaTitle: "Coordinate Converter Online - Decimal and DMS Latitude & Longitude",
      metaDescription:
        "Convert between decimal coordinates and degrees, minutes and seconds (DMS) in both directions. Choose second decimals, get signed and hemisphere output and copy in one click. Runs locally in your browser.",
      intro: [
        "Convert decimal latitude and longitude to degrees, minutes and seconds, or convert DMS back to decimal. Longitude and latitude are entered separately, and results are shown both with a sign and with a hemisphere letter (E/W, N/S).",
        "Second decimals can be set from 0 to 6. Values outside -180 to 180 for longitude or -90 to 90 for latitude, and minutes or seconds outside 0 to 59, are reported instead of being silently adjusted.",
      ],
      useCases: [
        "Turn decimal coordinates from maps or GPS devices into DMS notation.",
        "Convert DMS coordinates from surveying, aerial or legacy records into decimals for import.",
        "Check ranges and hemispheres so that east and west or north and south are not swapped.",
      ],
      steps: [
        "In “Decimal → DMS”, enter a longitude or latitude, pick the second decimals, then read and copy the result.",
        "In “DMS → decimal”, choose the type, enter degrees, minutes and seconds, and optionally pick a hemisphere.",
        "Copy the decimal result, which keeps 6 decimal places.",
      ],
      processingNote: "Coordinate conversion is computed locally in your browser. Nothing is uploaded or recorded.",
      limits: [
        "Longitude ranges from -180 to 180 and latitude from -90 to 90; values outside are reported rather than wrapped.",
        "Degrees must be a whole number and cannot be negative when a hemisphere is set; minutes and seconds must be between 0 and 59.",
        "The tool does not convert between coordinate systems such as WGS84, GCJ-02 or BD-09. It only converts between decimals and DMS.",
      ],
      faq: [
        {
          q: "How do I convert DMS to decimal?",
          a: "decimal = degrees + minutes / 60 + seconds / 3600. For example, 116°23′49.66″ is 116 + 23/60 + 49.66/3600 ≈ 116.397128.",
        },
        {
          q: "How do negative values map to hemispheres?",
          a: "A negative longitude is west (W) and a negative latitude is south (S). With a hemisphere letter the result carries no sign, so -116.397128 becomes 116°23′49.66″ W.",
        },
        {
          q: "Why did a latitude become 90°?",
          a: "Rounding seconds can carry into minutes and then into degrees. The tool outputs the carried result, so a coordinate near the limit may show 90° or 180°.",
        },
      ],
      faqSchema: false,
      relatedToolIds: ["image-exif", "base-convert", "basic-calculator"],
    },
  },
};
