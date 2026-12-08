// 特殊符号大全：纯数据 + 纯函数，不依赖 React / DOM / 第三方库，可被 Node 直接 import。
// 所有符号都用真实 Unicode 码点生成（String.fromCodePoint），不使用臆造的字符。

function createSymbol(codePoint, zh, en) {
  return {
    char: String.fromCodePoint(codePoint),
    codePoint,
    code: `U+${codePoint.toString(16).toUpperCase().padStart(4, "0")}`,
    zh,
    en,
  };
}

function range(start, end, label) {
  const items = [];
  for (let codePoint = start; codePoint <= end; codePoint += 1) {
    items.push(label(codePoint - start));
  }
  return items;
}

const ARROWS = [
  [0x2190, "左箭头", "leftwards arrow"],
  [0x2191, "上箭头", "upwards arrow"],
  [0x2192, "右箭头", "rightwards arrow"],
  [0x2193, "下箭头", "downwards arrow"],
  [0x2194, "左右箭头", "left right arrow"],
  [0x2195, "上下箭头", "up down arrow"],
  [0x2196, "左上箭头", "north west arrow"],
  [0x2197, "右上箭头", "north east arrow"],
  [0x2198, "右下箭头", "south east arrow"],
  [0x2199, "左下箭头", "south west arrow"],
  [0x21a9, "左回转箭头", "leftwards arrow with hook"],
  [0x21aa, "右回转箭头", "rightwards arrow with hook"],
  [0x21b5, "回车箭头", "downwards arrow with corner leftwards"],
  [0x21ba, "逆时针箭头", "anticlockwise open circle arrow"],
  [0x21bb, "顺时针箭头", "clockwise open circle arrow"],
  [0x21c4, "双向交替箭头", "rightwards arrow over leftwards arrow"],
  [0x21c6, "双向交替箭头（反向）", "leftwards arrow over rightwards arrow"],
  [0x21d0, "左双箭头", "leftwards double arrow"],
  [0x21d1, "上双箭头", "upwards double arrow"],
  [0x21d2, "右双箭头", "rightwards double arrow"],
  [0x21d3, "下双箭头", "downwards double arrow"],
  [0x21d4, "左右双箭头", "left right double arrow"],
  [0x21e6, "左空心箭头", "leftwards white arrow"],
  [0x21e7, "上空心箭头", "upwards white arrow"],
  [0x21e8, "右空心箭头", "rightwards white arrow"],
  [0x21e9, "下空心箭头", "downwards white arrow"],
  [0x27a1, "粗右箭头", "black rightwards arrow"],
  [0x2b05, "粗左箭头", "leftwards black arrow"],
  [0x2b06, "粗上箭头", "upwards black arrow"],
  [0x2b07, "粗下箭头", "downwards black arrow"],
];

const MATH = [
  [0x00d7, "乘号", "multiplication sign"],
  [0x00f7, "除号", "division sign"],
  [0x00b1, "正负号", "plus-minus sign"],
  [0x2212, "减号", "minus sign"],
  [0x2213, "负正号", "minus-or-plus sign"],
  [0x00ac, "逻辑非", "not sign"],
  [0x2200, "任意", "for all"],
  [0x2202, "偏导", "partial differential"],
  [0x2203, "存在", "there exists"],
  [0x2205, "空集", "empty set"],
  [0x2207, "梯度", "nabla"],
  [0x2208, "属于", "element of"],
  [0x2209, "不属于", "not an element of"],
  [0x220b, "包含元素", "contains as member"],
  [0x220f, "连乘", "n-ary product"],
  [0x2211, "求和", "n-ary summation"],
  [0x221a, "根号", "square root"],
  [0x221d, "正比", "proportional to"],
  [0x221e, "无穷大", "infinity"],
  [0x2225, "平行", "parallel to"],
  [0x2227, "逻辑与", "logical and"],
  [0x2228, "逻辑或", "logical or"],
  [0x2229, "交集", "intersection"],
  [0x222a, "并集", "union"],
  [0x2234, "所以", "therefore"],
  [0x2235, "因为", "because"],
  [0x2248, "约等于", "almost equal to"],
  [0x2260, "不等于", "not equal to"],
  [0x2261, "恒等于", "identical to"],
  [0x2264, "小于等于", "less-than or equal to"],
  [0x2265, "大于等于", "greater-than or equal to"],
  [0x2282, "真子集", "subset of"],
  [0x2283, "真超集", "superset of"],
  [0x2286, "子集", "subset of or equal to"],
  [0x2287, "超集", "superset of or equal to"],
  [0x2295, "异或", "circled plus"],
  [0x2297, "张量积", "circled times"],
  [0x22a5, "垂直", "up tack"],
  [0x22c5, "点运算符", "dot operator"],
];

const FRAMES = [
  [0x2500, "细横线", "light horizontal"],
  [0x2501, "粗横线", "heavy horizontal"],
  [0x2502, "细竖线", "light vertical"],
  [0x2503, "粗竖线", "heavy vertical"],
  [0x250c, "左上角", "light down and right"],
  [0x2510, "右上角", "light down and left"],
  [0x2514, "左下角", "light up and right"],
  [0x2518, "右下角", "light up and left"],
  [0x251c, "左丁字", "light vertical and right"],
  [0x2524, "右丁字", "light vertical and left"],
  [0x252c, "上丁字", "light down and horizontal"],
  [0x2534, "下丁字", "light up and horizontal"],
  [0x253c, "十字", "light vertical and horizontal"],
  [0x2550, "双横线", "double horizontal"],
  [0x2551, "双竖线", "double vertical"],
  [0x2554, "双线左上角", "double down and right"],
  [0x2557, "双线右上角", "double down and left"],
  [0x255a, "双线左下角", "double up and right"],
  [0x255d, "双线右下角", "double up and left"],
  [0x2560, "双线左丁字", "double vertical and right"],
  [0x2563, "双线右丁字", "double vertical and left"],
  [0x2566, "双线上丁字", "double down and horizontal"],
  [0x2569, "双线下丁字", "double up and horizontal"],
  [0x256c, "双线十字", "double vertical and horizontal"],
  [0x256d, "圆角左上", "light arc down and right"],
  [0x256e, "圆角右上", "light arc down and left"],
  [0x256f, "圆角右下", "light arc up and left"],
  [0x2570, "圆角左下", "light arc up and right"],
  [0x2571, "右上斜线", "light diagonal upper right to lower left"],
  [0x2572, "左上斜线", "light diagonal upper left to lower right"],
  [0x2573, "交叉斜线", "light diagonal cross"],
];

const ZODIAC = [
  [0x2648, "白羊座", "aries"],
  [0x2649, "金牛座", "taurus"],
  [0x264a, "双子座", "gemini"],
  [0x264b, "巨蟹座", "cancer"],
  [0x264c, "狮子座", "leo"],
  [0x264d, "处女座", "virgo"],
  [0x264e, "天秤座", "libra"],
  [0x264f, "天蝎座", "scorpio"],
  [0x2650, "射手座", "sagittarius"],
  [0x2651, "摩羯座", "capricorn"],
  [0x2652, "水瓶座", "aquarius"],
  [0x2653, "双鱼座", "pisces"],
  [0x26ce, "蛇夫座", "ophiuchus"],
];

const HEARTS = [
  [0x2665, "实心爱心", "black heart suit"],
  [0x2661, "空心爱心", "white heart suit"],
  [0x2764, "粗体爱心", "heavy black heart"],
  [0x2765, "旋转花纹爱心", "rotated floral heart"],
  [0x2766, "花纹爱心", "floral heart"],
  [0x2660, "黑桃", "black spade suit"],
  [0x2664, "空心黑桃", "white spade suit"],
  [0x2666, "方块", "black diamond suit"],
  [0x2662, "空心方块", "white diamond suit"],
  [0x2663, "梅花", "black club suit"],
  [0x2667, "空心梅花", "white club suit"],
  [0x263a, "微笑", "white smiling face"],
  [0x263b, "实心微笑", "black smiling face"],
  [0x2639, "难过", "white frowning face"],
];

const SHAPES = [
  [0x25a0, "实心方块", "black square"],
  [0x25a1, "空心方块", "white square"],
  [0x25a2, "圆角方框", "white square with rounded corners"],
  [0x25a3, "回字方框", "white square containing black small square"],
  [0x25b2, "实心上三角", "black up-pointing triangle"],
  [0x25b3, "空心上三角", "white up-pointing triangle"],
  [0x25bc, "实心下三角", "black down-pointing triangle"],
  [0x25bd, "空心下三角", "white down-pointing triangle"],
  [0x25b6, "实心右三角", "black right-pointing triangle"],
  [0x25b7, "空心右三角", "white right-pointing triangle"],
  [0x25c0, "实心左三角", "black left-pointing triangle"],
  [0x25c1, "空心左三角", "white left-pointing triangle"],
  [0x25c6, "实心菱形", "black diamond"],
  [0x25c7, "空心菱形", "white diamond"],
  [0x25c8, "回字菱形", "white diamond containing black small diamond"],
  [0x25cb, "空心圆", "white circle"],
  [0x25cf, "实心圆", "black circle"],
  [0x25ce, "靶心圆", "bullseye"],
  [0x25c9, "鱼眼圆", "fisheye"],
  [0x25d0, "左半实心圆", "circle with left half black"],
  [0x25d1, "右半实心圆", "circle with right half black"],
  [0x2605, "实心五角星", "black star"],
  [0x2606, "空心五角星", "white star"],
  [0x2726, "实心四角星", "black four pointed star"],
  [0x2727, "空心四角星", "white four pointed star"],
  [0x2734, "八角星", "eight pointed black star"],
  [0x2736, "六角星", "six pointed black star"],
  [0x2728, "闪光", "sparkles"],
];

const CURRENCY = [
  [0x0024, "美元", "dollar sign"],
  [0x00a2, "美分", "cent sign"],
  [0x00a3, "英镑", "pound sign"],
  [0x00a4, "通用货币符号", "currency sign"],
  [0x00a5, "日元 / 人民币", "yen sign"],
  [0x0e3f, "泰铢", "thai baht sign"],
  [0x20a0, "欧币", "euro-currency sign"],
  [0x20a1, "科朗", "colon sign"],
  [0x20a6, "奈拉", "naira sign"],
  [0x20a7, "比塞塔", "peseta sign"],
  [0x20a8, "卢比", "rupee sign"],
  [0x20a9, "韩元", "won sign"],
  [0x20aa, "新谢克尔", "new sheqel sign"],
  [0x20ab, "越南盾", "dong sign"],
  [0x20ac, "欧元", "euro sign"],
  [0x20ad, "老挝基普", "kip sign"],
  [0x20ae, "图格里克", "tugrik sign"],
  [0x20b0, "德国便士", "german penny sign"],
  [0x20b1, "比索", "peso sign"],
  [0x20b2, "瓜拉尼", "guarani sign"],
  [0x20b3, "澳元符号", "austral sign"],
  [0x20b4, "格里夫纳", "hryvnia sign"],
  [0x20b5, "塞地", "cedi sign"],
  [0x20b6, "利弗尔", "livre tournois sign"],
  [0x20b7, "斯佩斯米洛", "spesmilo sign"],
  [0x20b8, "坚戈", "tenge sign"],
  [0x20b9, "印度卢比", "indian rupee sign"],
  [0x20bc, "马纳特", "manat sign"],
  [0x20bd, "卢布", "ruble sign"],
  [0x20be, "拉里", "lari sign"],
  [0x20bf, "比特币", "bitcoin sign"],
];

const CIRCLED = [
  ...range(0x2460, 0x2473, (index) => {
    const value = index + 1;
    return [0x2460 + index, `带圈数字 ${value}`, `circled digit ${value}`];
  }),
  ...range(0x3251, 0x325f, (index) => {
    const value = index + 21;
    return [0x3251 + index, `带圈数字 ${value}`, `circled number ${value}`];
  }),
];

const NEGATIVE = [
  ...range(0x2776, 0x277f, (index) => {
    const value = index + 1;
    return [0x2776 + index, `反白带圈数字 ${value}`, `dingbat negative circled digit ${value}`];
  }),
  ...range(0x278a, 0x2793, (index) => {
    const value = index + 1;
    return [
      0x278a + index,
      `反白无衬线数字 ${value}`,
      `dingbat negative circled sans-serif digit ${value}`,
    ];
  }),
];

const PARENTHESIZED = [
  ...range(0x2474, 0x2487, (index) => {
    const value = index + 1;
    return [0x2474 + index, `带括号数字 ${value}`, `parenthesized digit ${value}`];
  }),
  ...range(0x2488, 0x249b, (index) => {
    const value = index + 1;
    return [0x2488 + index, `带点数字 ${value}`, `digit ${value} full stop`];
  }),
];

const ROMAN_VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 50, 100, 500, 1000];

const ROMAN = [
  ...range(0x2160, 0x216f, (index) => {
    const value = ROMAN_VALUES[index];
    return [0x2160 + index, `罗马数字 ${value}`, `roman numeral ${value}`];
  }),
  ...range(0x2170, 0x217f, (index) => {
    const value = ROMAN_VALUES[index];
    return [0x2170 + index, `小写罗马数字 ${value}`, `small roman numeral ${value}`];
  }),
];

const PUNCTUATION = [
  [0x3001, "顿号", "ideographic comma"],
  [0x3002, "句号", "ideographic full stop"],
  [0x3008, "单书名号〈", "left angle bracket"],
  [0x3009, "单书名号〉", "right angle bracket"],
  [0x300a, "书名号《", "left double angle bracket"],
  [0x300b, "书名号》", "right double angle bracket"],
  [0x300c, "直角引号「", "left corner bracket"],
  [0x300d, "直角引号」", "right corner bracket"],
  [0x300e, "空心直角引号『", "left white corner bracket"],
  [0x300f, "空心直角引号』", "right white corner bracket"],
  [0x3010, "方头括号【", "left black lenticular bracket"],
  [0x3011, "方头括号】", "right black lenticular bracket"],
  [0x2014, "破折号", "em dash"],
  [0x2013, "短破折号", "en dash"],
  [0x2018, "左单引号", "left single quotation mark"],
  [0x2019, "右单引号", "right single quotation mark"],
  [0x201c, "左双引号", "left double quotation mark"],
  [0x201d, "右双引号", "right double quotation mark"],
  [0x00ab, "左双书名号«", "left-pointing double angle quotation mark"],
  [0x00bb, "右双书名号»", "right-pointing double angle quotation mark"],
  [0x2039, "左单书名号‹", "single left-pointing angle quotation mark"],
  [0x203a, "右单书名号›", "single right-pointing angle quotation mark"],
  [0x2026, "省略号", "horizontal ellipsis"],
  [0x00b7, "间隔号", "middle dot"],
  [0x2022, "项目符号", "bullet"],
  [0x2023, "三角项目符号", "triangular bullet"],
  [0x00a6, "断竖线", "broken bar"],
  [0x00a7, "分节号", "section sign"],
  [0x00b6, "段落号", "pilcrow sign"],
  [0x2020, "剑号", "dagger"],
  [0x2021, "双剑号", "double dagger"],
  [0x203b, "参考号", "reference mark"],
  [0x2030, "千分号", "per mille sign"],
  [0x2032, "角分符号", "prime"],
  [0x2033, "秒符号", "double prime"],
  [0x203c, "双叹号", "double exclamation mark"],
  [0x2047, "双问号", "double question mark"],
  [0x2048, "问叹号", "question exclamation mark"],
  [0x2049, "叹问号", "exclamation question mark"],
];

const BLOCKS = [
  [0x2580, "上半方块", "upper half block"],
  ...range(0x2581, 0x2587, (index) => {
    const value = index + 1;
    return [0x2581 + index, `下 ${value}/8 方块`, `lower ${value}/8 block`];
  }),
  [0x2588, "全方块", "full block"],
  ...range(0x2589, 0x258f, (index) => {
    const value = 7 - index;
    return [0x2589 + index, `左 ${value}/8 方块`, `left ${value}/8 block`];
  }),
  [0x2590, "右半方块", "right half block"],
  [0x2591, "浅色阴影", "light shade"],
  [0x2592, "中色阴影", "medium shade"],
  [0x2593, "深色阴影", "dark shade"],
  [0x2594, "上 1/8 方块", "upper 1/8 block"],
  [0x2595, "右 1/8 方块", "right 1/8 block"],
  [0x2596, "左下象限", "quadrant lower left"],
  [0x2597, "右下象限", "quadrant lower right"],
  [0x2598, "左上象限", "quadrant upper left"],
  [0x2599, "左上左下右下", "quadrant upper left and lower left and lower right"],
  [0x259a, "左上右下", "quadrant upper left and lower right"],
  [0x259b, "左上右上左下", "quadrant upper left and upper right and lower left"],
  [0x259c, "左上右上右下", "quadrant upper left and upper right and lower right"],
  [0x259d, "右上象限", "quadrant upper right"],
  [0x259e, "右上左下", "quadrant upper right and lower left"],
  [0x259f, "右上左下右下", "quadrant upper right and lower left and lower right"],
];

const CATEGORY_DEFINITIONS = [
  {
    id: "arrows",
    zh: "箭头",
    en: "Arrows",
    zhNote: "方向、换行、循环等常用箭头，可直接用于文本、注释和文档。",
    enNote: "Direction, line-break and loop arrows, handy in text, comments and documents.",
    items: ARROWS,
  },
  {
    id: "math",
    zh: "数学运算",
    en: "Math operators",
    zhNote: "加减乘除、集合、逻辑与比较运算符，公式和笔记里经常用到。",
    enNote: "Arithmetic, set, logic and comparison operators used in formulas and notes.",
    items: MATH,
  },
  {
    id: "frames",
    zh: "边框与线框",
    en: "Borders & frames",
    zhNote: "制表符线框，可以拼出文本表格、代码块边框和分隔线。",
    enNote: "Box-drawing characters for plain-text tables, code block borders and dividers.",
    items: FRAMES,
  },
  {
    id: "zodiac",
    zh: "星座",
    en: "Zodiac",
    zhNote: "十二星座与蛇夫座符号。",
    enNote: "The twelve zodiac signs plus Ophiuchus.",
    items: ZODIAC,
  },
  {
    id: "hearts",
    zh: "爱心与表情",
    en: "Hearts & faces",
    zhNote: "爱心、扑克花色与最基础的文字表情。",
    enNote: "Hearts, card suits and the simplest text faces.",
    items: HEARTS,
  },
  {
    id: "shapes",
    zh: "几何与星形",
    en: "Shapes & stars",
    zhNote: "方块、三角、圆形与星形符号，适合做列表标记和分隔。",
    enNote: "Squares, triangles, circles and stars, useful as list markers and separators.",
    items: SHAPES,
  },
  {
    id: "currency",
    zh: "货币",
    en: "Currency",
    zhNote: "各国货币符号，包含欧元、人民币、日元与比特币等。",
    enNote: "Currency symbols from around the world, including the euro, yen and bitcoin.",
    items: CURRENCY,
  },
  {
    id: "circled",
    zh: "带圈序号",
    en: "Circled numbers",
    zhNote: "①–㉟ 带圈数字，常用于步骤编号和脚注。",
    enNote: "Circled numbers ①–㉟, common for step numbering and footnotes.",
    items: CIRCLED,
  },
  {
    id: "negative",
    zh: "反白序号",
    en: "Negative circled numbers",
    zhNote: "实心反白的带圈数字，视觉上更醒目。",
    enNote: "Solid negative circled numbers that stand out more.",
    items: NEGATIVE,
  },
  {
    id: "parenthesized",
    zh: "带括号序号",
    en: "Parenthesized numbers",
    zhNote: "⑴–⒇ 带括号数字与 ⒈–⒛ 带点数字。",
    enNote: "Parenthesized digits ⑴–⒇ and dotted digits ⒈–⒛.",
    items: PARENTHESIZED,
  },
  {
    id: "roman",
    zh: "罗马数字",
    en: "Roman numerals",
    zhNote: "Ⅰ–Ⅿ 大小写罗马数字，常用于章节和序号。",
    enNote: "Upper and lower case roman numerals Ⅰ–Ⅿ, common in headings and numbering.",
    items: ROMAN,
  },
  {
    id: "punctuation",
    zh: "标点与分隔",
    en: "Punctuation & separators",
    zhNote: "中文标点、引号、破折号、项目符号与参考标记。",
    enNote: "CJK punctuation, quotation marks, dashes, bullets and reference marks.",
    items: PUNCTUATION,
  },
  {
    id: "blocks",
    zh: "制表与方块",
    en: "Blocks & shading",
    zhNote: "方块元素与阴影字符，可用于进度条、占位和文本图形。",
    enNote: "Block elements and shade characters for progress bars, placeholders and text graphics.",
    items: BLOCKS,
  },
];

export const SYMBOL_CATEGORIES = CATEGORY_DEFINITIONS.map((definition) => ({
  id: definition.id,
  zh: definition.zh,
  en: definition.en,
  zhNote: definition.zhNote,
  enNote: definition.enNote,
}));

export const SPECIAL_SYMBOLS = CATEGORY_DEFINITIONS.flatMap((definition) =>
  definition.items.map(([codePoint, zh, en]) => ({
    ...createSymbol(codePoint, zh, en),
    categoryId: definition.id,
  })),
);

const CATEGORY_BY_ID = Object.fromEntries(
  SYMBOL_CATEGORIES.map((category) => [category.id, category]),
);

export function getSymbolCategory(categoryId) {
  return CATEGORY_BY_ID[categoryId] || null;
}

export function normalizeSymbolQuery(query) {
  return String(query ?? "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function symbolSearchText(entry) {
  const category = CATEGORY_BY_ID[entry.categoryId];
  return [
    entry.char,
    entry.code,
    entry.zh,
    entry.en,
    entry.categoryId,
    category ? category.zh : "",
    category ? category.en : "",
  ]
    .join(" ")
    .toLowerCase();
}

export function filterSymbols({ query = "", categoryId = "" } = {}) {
  const normalized = normalizeSymbolQuery(query);
  const tokens = normalized ? normalized.split(" ") : [];
  return SPECIAL_SYMBOLS.filter((entry) => {
    if (categoryId && entry.categoryId !== categoryId) {
      return false;
    }
    if (!tokens.length) {
      return true;
    }
    const haystack = symbolSearchText(entry);
    return tokens.every((token) => haystack.includes(token));
  });
}

export function groupSymbols(entries) {
  return SYMBOL_CATEGORIES.map((category) => ({
    category,
    items: entries.filter((entry) => entry.categoryId === category.id),
  })).filter((section) => section.items.length > 0);
}

export function joinSymbolText(entries, separator = " ") {
  return entries
    .map((entry) => (typeof entry === "string" ? entry : entry.char))
    .join(separator);
}

export function formatCodePoint(codePoint) {
  return `U+${Number(codePoint).toString(16).toUpperCase().padStart(4, "0")}`;
}
