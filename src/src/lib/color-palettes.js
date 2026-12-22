// 中国传统色、日本传统色、Web 216 安全色、精选 UI 配色方案与 WCAG 2.1 对比度引擎（纯 JS，无 DOM 依赖）

export const COLOR_FAMILIES = [
  { id: "all", zh: "全部色系", en: "All Families" },
  { id: "red", zh: "红色系", en: "Reds" },
  { id: "orange", zh: "橙色系", en: "Oranges" },
  { id: "yellow", zh: "黄色系", en: "Yellows" },
  { id: "green", zh: "绿色系", en: "Greens" },
  { id: "cyan", zh: "青色系", en: "Cyans" },
  { id: "blue", zh: "蓝色系", en: "Blues" },
  { id: "purple", zh: "紫色系", en: "Purples" },
  { id: "neutral", zh: "黑白灰 / 中性", en: "Neutrals" },
];

export function normalizeHex(hex) {
  const raw = String(hex ?? "").trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(raw)) {
    return `#${raw[0]}${raw[0]}${raw[1]}${raw[1]}${raw[2]}${raw[2]}`.toUpperCase();
  }
  if (/^[0-9a-fA-F]{6}$/.test(raw)) {
    return `#${raw}`.toUpperCase();
  }
  return null;
}

export function hexToRgb(hex) {
  const norm = normalizeHex(hex);
  if (!norm) return null;
  const n = parseInt(norm.slice(1), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function rgbToHsl({ r, g, b }) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }
  return { h, s: Math.round(s * 100), l: Math.round(l * 100) };
}

export function rgbToCmyk({ r, g, b }) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const k = 1 - Math.max(rn, gn, bn);
  if (k >= 1 - 1e-9) {
    return { c: 0, m: 0, y: 0, k: 100 };
  }
  return {
    c: Math.round(((1 - rn - k) / (1 - k)) * 100),
    m: Math.round(((1 - gn - k) / (1 - k)) * 100),
    y: Math.round(((1 - bn - k) / (1 - k)) * 100),
    k: Math.round(k * 100),
  };
}

export function classifyColorFamily(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return "neutral";
  const { h, s, l } = rgbToHsl(rgb);
  if (s < 12 || l <= 8 || l >= 95) return "neutral";
  if (h < 15 || h >= 338) return "red";
  if (h < 42) return "orange";
  if (h < 68) return "yellow";
  if (h < 162) return "green";
  if (h < 200) return "cyan";
  if (h < 258) return "blue";
  return "purple";
}

function enrichColor(entry, collection) {
  const hex = normalizeHex(entry.hex);
  const rgb = hexToRgb(hex);
  const hsl = rgbToHsl(rgb);
  const cmyk = rgbToCmyk(rgb);
  return {
    id: `${collection}-${hex.slice(1)}-${entry.pinyin || entry.en}`.toLowerCase().replace(/[^a-z0-9-]+/g, "-"),
    collection,
    name: entry.name,
    pinyin: entry.pinyin || "",
    en: entry.en || entry.name,
    hex,
    rgb,
    hsl,
    cmyk,
    family: entry.family || classifyColorFamily(hex),
  };
}

const RAW_CHINESE_COLORS = [
  // 红
  { name: "胭脂", pinyin: "yanzhi", en: "Carmine", hex: "#9D2933", family: "red" },
  { name: "朱砂", pinyin: "zhusha", en: "Cinnabar", hex: "#FF461F", family: "red" },
  { name: "朱红", pinyin: "zhuhong", en: "Vermilion", hex: "#FF4C00", family: "red" },
  { name: "绯红", pinyin: "feihong", en: "Crimson", hex: "#C83C23", family: "red" },
  { name: "绛紫", pinyin: "jiangzi", en: "Purplish Red", hex: "#8C4356", family: "red" },
  { name: "殷红", pinyin: "yanhong", en: "Dark Red", hex: "#BE002F", family: "red" },
  { name: "海棠红", pinyin: "haitanghong", en: "Begonia Red", hex: "#DB5A6B", family: "red" },
  { name: "品红", pinyin: "pinhong", en: "Magenta", hex: "#F00056", family: "red" },
  { name: "石榴红", pinyin: "shiliuhong", en: "Pomegranate Red", hex: "#F20C00", family: "red" },
  { name: "樱桃红", pinyin: "yingtaohong", en: "Cherry Red", hex: "#C93756", family: "red" },
  { name: "桃红", pinyin: "taohong", en: "Peach Blossom", hex: "#F47983", family: "red" },
  { name: "银红", pinyin: "yinhong", en: "Silver Pink", hex: "#F05654", family: "red" },
  { name: "妃色", pinyin: "feise", en: "Concubine Pink", hex: "#ED5736", family: "red" },
  { name: "茜色", pinyin: "qianse", en: "Madder Red", hex: "#CB3A56", family: "red" },
  { name: "酡颜", pinyin: "tuoyan", en: "Flushed Blush", hex: "#F9906F", family: "red" },
  { name: "枣红", pinyin: "zaohong", en: "Jujube Red", hex: "#89303F", family: "red" },
  // 橙
  { name: "橘红", pinyin: "juhong", en: "Tangerine Red", hex: "#FF7500", family: "orange" },
  { name: "杏红", pinyin: "xinghong", en: "Apricot", hex: "#FF8C31", family: "orange" },
  { name: "琥珀", pinyin: "hupo", en: "Amber", hex: "#CA6924", family: "orange" },
  { name: "赭石", pinyin: "zheshi", en: "Ochre", hex: "#955539", family: "orange" },
  { name: "驼色", pinyin: "tuose", en: "Camel", hex: "#A88462", family: "orange" },
  { name: "橘黄", pinyin: "juhuang", en: "Orange Peel", hex: "#FF8936", family: "orange" },
  { name: "丹砂", pinyin: "dansha", en: "Cinnabar Orange", hex: "#E8601C", family: "orange" },
  { name: "檀色", pinyin: "tanse", en: "Sandalwood", hex: "#B36D61", family: "orange" },
  { name: "栗色", pinyin: "lise", en: "Chestnut", hex: "#60281E", family: "orange" },
  { name: "茶色", pinyin: "chase", en: "Tea Brown", hex: "#B35C44", family: "orange" },
  // 黄
  { name: "明黄", pinyin: "minghuang", en: "Imperial Yellow", hex: "#F7DE46", family: "yellow" },
  { name: "鹅黄", pinyin: "ehuang", en: "Gosling Yellow", hex: "#FFF143", family: "yellow" },
  { name: "藤黄", pinyin: "tenghuang", en: "Gamboge", hex: "#FFB61E", family: "yellow" },
  { name: "秋香", pinyin: "qiuxiang", en: "Autumn Olive", hex: "#D9B611", family: "yellow" },
  { name: "姜黄", pinyin: "jianghuang", en: "Turmeric", hex: "#FFC773", family: "yellow" },
  { name: "赤金", pinyin: "chijin", en: "Pure Gold", hex: "#F2BE45", family: "yellow" },
  { name: "缃色", pinyin: "xiangse", en: "Light Yellow Silk", hex: "#F0C239", family: "yellow" },
  { name: "杏黄", pinyin: "xinghuang", en: "Apricot Yellow", hex: "#FFA631", family: "yellow" },
  { name: "枯黄", pinyin: "kuhuang", en: "Withered Yellow", hex: "#D3B17D", family: "yellow" },
  { name: "牙色", pinyin: "yase", en: "Ivory Yellow", hex: "#EEDEB0", family: "yellow" },
  { name: "栀子", pinyin: "zhizi", en: "Gardenia", hex: "#EACD76", family: "yellow" },
  { name: "流黄", pinyin: "liuhuang", en: "Flowing Gold", hex: "#C89B40", family: "yellow" },
  // 绿
  { name: "竹青", pinyin: "zhuqing", en: "Bamboo Green", hex: "#789262", family: "green" },
  { name: "松花绿", pinyin: "songhualv", en: "Pine Pollen Green", hex: "#057748", family: "green" },
  { name: "松柏绿", pinyin: "songbailv", en: "Cypress Green", hex: "#21A675", family: "green" },
  { name: "翡翠", pinyin: "feicui", en: "Jadeite", hex: "#3DE1AD", family: "green" },
  { name: "柳绿", pinyin: "liulv", en: "Willow Green", hex: "#AFDD22", family: "green" },
  { name: "豆绿", pinyin: "doulv", en: "Pea Green", hex: "#9ED048", family: "green" },
  { name: "葱绿", pinyin: "conglv", en: "Scallion Green", hex: "#9ED900", family: "green" },
  { name: "碧绿", pinyin: "bilv", en: "Emerald Green", hex: "#1BD1A5", family: "green" },
  { name: "石绿", pinyin: "shilv", en: "Malachite", hex: "#16A951", family: "green" },
  { name: "青葱", pinyin: "qingcong", en: "Lush Green", hex: "#0AA344", family: "green" },
  { name: "官绿", pinyin: "guanlv", en: "Official Green", hex: "#2A6E3F", family: "green" },
  { name: "苍绿", pinyin: "canglv", en: "Deep Forest Green", hex: "#4E5F45", family: "green" },
  { name: "嫩绿", pinyin: "nenlv", en: "Tender Sprout", hex: "#BDDD22", family: "green" },
  { name: "豆青", pinyin: "douqing", en: "Celadon Pea", hex: "#96CE54", family: "green" },
  // 青
  { name: "天青", pinyin: "tianqing", en: "Ru Kiln Sky Cyan", hex: "#2EC4B6", family: "cyan" },
  { name: "石青", pinyin: "shiqing", en: "Azurite Cyan", hex: "#1685A9", family: "cyan" },
  { name: "碧蓝", pinyin: "bilan", en: "Cerulean Cyan", hex: "#3EEDE7", family: "cyan" },
  { name: "蔚蓝", pinyin: "weilan", en: "Azure Sky", hex: "#70F3FF", family: "cyan" },
  { name: "黛绿", pinyin: "dailv", en: "Dark Teal", hex: "#426666", family: "cyan" },
  { name: "蟹壳青", pinyin: "xiekeqing", en: "Crab Shell Cyan", hex: "#BBCDC5", family: "cyan" },
  { name: "鸭卵青", pinyin: "yaluanqing", en: "Duck Egg Cyan", hex: "#E0EEE8", family: "cyan" },
  { name: "青碧", pinyin: "qingbi", en: "Turquoise Jade", hex: "#48C0A3", family: "cyan" },
  { name: "湖蓝", pinyin: "hulan", en: "Lake Teal", hex: "#30DFF3", family: "cyan" },
  { name: "缥色", pinyin: "piaose", en: "Pale Silk Cyan", hex: "#7BCFA6", family: "cyan" },
  // 蓝
  { name: "靛青", pinyin: "dianqing", en: "Indigo", hex: "#177CB0", family: "blue" },
  { name: "靛蓝", pinyin: "dianlan", en: "Deep Indigo", hex: "#065279", family: "blue" },
  { name: "群青", pinyin: "qunqing", en: "Ultramarine", hex: "#4C8DAE", family: "blue" },
  { name: "景泰蓝", pinyin: "jingtailan", en: "Cloisonne Blue", hex: "#2775B6", family: "blue" },
  { name: "宝蓝", pinyin: "baolan", en: "Sapphire Blue", hex: "#4B5CC4", family: "blue" },
  { name: "藏青", pinyin: "zangqing", en: "Tibetan Navy", hex: "#2E4E7E", family: "blue" },
  { name: "藏蓝", pinyin: "zanglan", en: "Midnight Navy", hex: "#3B2E7E", family: "blue" },
  { name: "黛蓝", pinyin: "dailan", en: "Slate Indigo", hex: "#425066", family: "blue" },
  { name: "天蓝", pinyin: "tianlan", en: "Sky Blue", hex: "#44CEF6", family: "blue" },
  { name: "花青", pinyin: "huaqing", en: "Mineral Blue", hex: "#003472", family: "blue" },
  { name: "月白", pinyin: "yuebai", en: "Moonlight White", hex: "#D6ECF0", family: "blue" },
  { name: "霁青", pinyin: "jiqing", en: "Clear Sky Blue", hex: "#63BBD0", family: "blue" },
  // 紫
  { name: "紫棠", pinyin: "zitang", en: "Plum Purple", hex: "#56004F", family: "purple" },
  { name: "紫檀", pinyin: "zitan", en: "Rosewood Purple", hex: "#4C221B", family: "purple" },
  { name: "丁香", pinyin: "dingxiang", en: "Lilac", hex: "#CCA4E3", family: "purple" },
  { name: "雪青", pinyin: "xueqing", en: "Wisteria Mist", hex: "#B0A4E3", family: "purple" },
  { name: "藕荷", pinyin: "ouhe", en: "Lotus Root Purple", hex: "#E4C6D0", family: "purple" },
  { name: "紫罗兰", pinyin: "ziluolan", en: "Violet", hex: "#815476", family: "purple" },
  { name: "青莲", pinyin: "qinglian", en: "Blue Lotus", hex: "#801DAE", family: "purple" },
  { name: "绀青", pinyin: "ganqing", en: "Deep Violet Blue", hex: "#003371", family: "purple" },
  { name: "紫酱", pinyin: "zijiang", en: "Aubergine", hex: "#815463", family: "purple" },
  { name: "葡萄紫", pinyin: "putaozi", en: "Grape Purple", hex: "#4C1F24", family: "purple" },
  // 中性
  { name: "精白", pinyin: "jingbai", en: "Pure White", hex: "#FFFFFF", family: "neutral" },
  { name: "象牙白", pinyin: "xiangyabai", en: "Ivory White", hex: "#FFFBF0", family: "neutral" },
  { name: "雪白", pinyin: "xuebai", en: "Snow White", hex: "#F0FCFF", family: "neutral" },
  { name: "霜色", pinyin: "shuangse", en: "Frost White", hex: "#E9F1F6", family: "neutral" },
  { name: "茶白", pinyin: "chabai", en: "Tea White", hex: "#F3F9F1", family: "neutral" },
  { name: "素色", pinyin: "suse", en: "Plain Silk", hex: "#E0F0E9", family: "neutral" },
  { name: "鱼肚白", pinyin: "yudubai", en: "Dawn White", hex: "#FCEFE8", family: "neutral" },
  { name: "银白", pinyin: "yinbai", en: "Silver White", hex: "#E9E7EF", family: "neutral" },
  { name: "水墨", pinyin: "shuimo", en: "Ink Wash Gray", hex: "#808080", family: "neutral" },
  { name: "苍灰", pinyin: "canghui", en: "Ash Gray", hex: "#75878A", family: "neutral" },
  { name: "黛色", pinyin: "daise", en: "Kohl Black", hex: "#4A4266", family: "neutral" },
  { name: "玄青", pinyin: "xuanqing", en: "Deep Xuan Black", hex: "#3D3B4F", family: "neutral" },
  { name: "乌黑", pinyin: "wuhei", en: "Raven Black", hex: "#392F41", family: "neutral" },
  { name: "墨色", pinyin: "mose", en: "Chinese Ink", hex: "#50616D", family: "neutral" },
  { name: "漆黑", pinyin: "qihei", en: "Lacquer Black", hex: "#161823", family: "neutral" },
  { name: "鸦青", pinyin: "yaqing", en: "Crow Blue-Black", hex: "#424C50", family: "neutral" },
];

const RAW_JAPANESE_COLORS = [
  { name: "桜 (樱)", pinyin: "sakura", en: "Sakura Pink", hex: "#FEDFE1", family: "red" },
  { name: "薄紅 (薄红)", pinyin: "usubeni", en: "Pale Crimson", hex: "#E87A90", family: "red" },
  { name: "紅梅 (红梅)", pinyin: "kobai", en: "Red Plum", hex: "#E16B8C", family: "red" },
  { name: "韓紅 (韩红)", pinyin: "karakurenai", en: "Deep Scarlet", hex: "#D0104C", family: "red" },
  { name: "朱 (朱红)", pinyin: "shu", en: "Torii Vermilion", hex: "#AB3B3A", family: "red" },
  { name: "茜 (茜色)", pinyin: "akane", en: "Madder Red", hex: "#B7282E", family: "red" },
  { name: "珊瑚 (珊瑚)", pinyin: "sango", en: "Coral Pink", hex: "#F17C67", family: "red" },
  { name: "苺 (草莓)", pinyin: "ichigo", en: "Strawberry", hex: "#B5495B", family: "red" },
  { name: "蘇芳 (苏芳)", pinyin: "suoh", en: "Sappanwood", hex: "#8E354A", family: "red" },
  { name: "臙脂 (胭脂)", pinyin: "enji", en: "Deep Rouge", hex: "#9F353A", family: "red" },
  { name: "柿 (柿色)", pinyin: "kaki", en: "Persimmon", hex: "#ED784A", family: "orange" },
  { name: "蜜柑 (蜜柑)", pinyin: "mikan", en: "Mandarin Orange", hex: "#F08300", family: "orange" },
  { name: "杏 (杏色)", pinyin: "anzu", en: "Apricot", hex: "#F7B977", family: "orange" },
  { name: "琥珀 (琥珀)", pinyin: "kohaku", en: "Amber", hex: "#CA7A2C", family: "orange" },
  { name: "煉瓦 (砖红)", pinyin: "renga", en: "Brick", hex: "#A8492A", family: "orange" },
  { name: "栗 (栗色)", pinyin: "kuri", en: "Chestnut", hex: "#762F07", family: "orange" },
  { name: "山吹 (山吹)", pinyin: "yamabuki", en: "Kerria Yellow", hex: "#FFB11B", family: "yellow" },
  { name: "鬱金 (郁金)", pinyin: "ukon", en: "Saffron Yellow", hex: "#EFBB24", family: "yellow" },
  { name: "菜の花 (油菜花)", pinyin: "nanohana", en: "Rapeseed", hex: "#F7D94C", family: "yellow" },
  { name: "刈安 (刈安)", pinyin: "kariyasu", en: "Pale Lemon", hex: "#E9CD4C", family: "yellow" },
  { name: "辛子 (芥末)", pinyin: "karashi", en: "Mustard", hex: "#D0AF4C", family: "yellow" },
  { name: "生成 (生丝)", pinyin: "kinari", en: "Ecru", hex: "#FBF3E4", family: "yellow" },
  { name: "若草 (若草)", pinyin: "wakakusa", en: "Young Grass", hex: "#C3D825", family: "green" },
  { name: "萌黄 (萌黄)", pinyin: "moegi", en: "Sprout Green", hex: "#86C166", family: "green" },
  { name: "抹茶 (抹茶)", pinyin: "matcha", en: "Matcha", hex: "#B7BA6B", family: "green" },
  { name: "若竹 (若竹)", pinyin: "wakatake", en: "Young Bamboo", hex: "#5DAC81", family: "green" },
  { name: "常磐 (常磐)", pinyin: "tokiwa", en: "Evergreen", hex: "#1B813E", family: "green" },
  { name: "松葉 (松叶)", pinyin: "matsuba", en: "Pine Needle", hex: "#42602D", family: "green" },
  { name: "深緑 (深绿)", pinyin: "fukamidori", en: "Deep Forest", hex: "#00552E", family: "green" },
  { name: "苔 (苔藓)", pinyin: "koke", en: "Moss", hex: "#69821B", family: "green" },
  { name: "浅葱 (浅葱)", pinyin: "asagi", en: "Light Indigo Cyan", hex: "#33A6B8", family: "cyan" },
  { name: "新橋 (新桥)", pinyin: "shinbashi", en: "Shinbashi Cyan", hex: "#0089A7", family: "cyan" },
  { name: "青磁 (青瓷)", pinyin: "seiji", en: "Celadon", hex: "#69B0AC", family: "cyan" },
  { name: "白群 (白群)", pinyin: "byakugun", en: "Pale Mineral Cyan", hex: "#78C2C4", family: "cyan" },
  { name: "納戸 (纳户)", pinyin: "nando", en: "Storehouse Teal", hex: "#006284", family: "cyan" },
  { name: "空 (天空)", pinyin: "sora", en: "Sky Blue", hex: "#58B2DC", family: "blue" },
  { name: "露草 (露草)", pinyin: "tsuyukusa", en: "Dayflower Blue", hex: "#2EA9DF", family: "blue" },
  { name: "瑠璃 (琉璃)", pinyin: "ruri", en: "Lapis Lazuli", hex: "#005CAF", family: "blue" },
  { name: "群青 (群青)", pinyin: "gunjo", en: "Ultramarine", hex: "#51A8DD", family: "blue" },
  { name: "紺青 (绀青)", pinyin: "konjo", en: "Prussian Blue", hex: "#113285", family: "blue" },
  { name: "藍 (蓝染)", pinyin: "ai", en: "Japanese Indigo", hex: "#0D5661", family: "blue" },
  { name: "勝色 (胜色)", pinyin: "kachi", en: "Victory Navy", hex: "#181B39", family: "blue" },
  { name: "勿忘草 (勿忘草)", pinyin: "wasurenagusa", en: "Forget-Me-Not", hex: "#7DB9DE", family: "blue" },
  { name: "藤 (藤紫)", pinyin: "fuji", en: "Wisteria", hex: "#8B81C3", family: "purple" },
  { name: "桔梗 (桔梗)", pinyin: "kikyo", en: "Bellflower", hex: "#6A4C9C", family: "purple" },
  { name: "江戸紫 (江户紫)", pinyin: "edomurasaki", en: "Edo Purple", hex: "#77428D", family: "purple" },
  { name: "紫苑 (紫苑)", pinyin: "shion", en: "Aster Purple", hex: "#8F77B5", family: "purple" },
  { name: "菖蒲 (菖蒲)", pinyin: "ayame", en: "Iris Purple", hex: "#CC7EB1", family: "purple" },
  { name: "牡丹 (牡丹)", pinyin: "botan", en: "Peony Magenta", hex: "#C1328E", family: "purple" },
  { name: "茄子紺 (茄子绀)", pinyin: "nasukon", en: "Eggplant", hex: "#533D5B", family: "purple" },
  { name: "白練 (白练)", pinyin: "shironeri", en: "Glossy Silk White", hex: "#FCFAF2", family: "neutral" },
  { name: "胡粉 (胡粉)", pinyin: "gofun", en: "Shell White", hex: "#FFFFFB", family: "neutral" },
  { name: "銀鼠 (银鼠)", pinyin: "ginnezumi", en: "Silver Gray", hex: "#91989F", family: "neutral" },
  { name: "利休鼠 (利休鼠)", pinyin: "rikyunezumi", en: "Rikyu Gray", hex: "#707C74", family: "neutral" },
  { name: "鈍 (钝灰)", pinyin: "nibi", en: "Dull Slate", hex: "#656765", family: "neutral" },
  { name: "墨 (墨黑)", pinyin: "sumi", en: "Sumi Ink", hex: "#1C1C1C", family: "neutral" },
  { name: "呂 (漆黑)", pinyin: "ro", en: "Black Lacquer", hex: "#0C0C0C", family: "neutral" },
  { name: "黒鳶 (黑鸢)", pinyin: "kurotobi", en: "Black Kite", hex: "#351E1C", family: "neutral" },
  { name: "鉄黒 (铁黑)", pinyin: "tetsuguro", en: "Iron Black", hex: "#281A14", family: "neutral" },
  { name: "素鼠 (素鼠)", pinyin: "sunezumi", en: "Plain Mouse Gray", hex: "#787D7B", family: "neutral" },
];

export const CHINESE_COLORS = RAW_CHINESE_COLORS.map((c) => enrichColor(c, "chinese"));
export const JAPANESE_COLORS = RAW_JAPANESE_COLORS.map((c) => enrichColor(c, "japanese"));

const WEB_SAFE_STEPS = ["00", "33", "66", "99", "CC", "FF"];

export const WEB_SAFE_COLORS = (() => {
  const list = [];
  for (const r of WEB_SAFE_STEPS) {
    for (const g of WEB_SAFE_STEPS) {
      for (const b of WEB_SAFE_STEPS) {
        const hex = `#${r}${g}${b}`;
        list.push(
          enrichColor(
            {
              name: hex,
              pinyin: hex.slice(1).toLowerCase(),
              en: `Web Safe ${hex}`,
              hex,
            },
            "websafe",
          ),
        );
      }
    }
  }
  return list;
})();

export const CURATED_SCHEMES = [
  {
    id: "ocean-saas",
    zh: "现代科技蓝 SaaS",
    en: "Modern Tech Blue SaaS",
    tags: ["UI", "Dashboard", "B2B"],
    colors: ["#0F172A", "#1E40AF", "#2563EB", "#60A5FA", "#EFF6FF"],
  },
  {
    id: "ink-celadon",
    zh: "宋韵天青水墨",
    en: "Song Dynasty Celadon",
    tags: ["国风", "文创", "Editorial"],
    colors: ["#161823", "#426666", "#2EC4B6", "#BBCDC5", "#F3F9F1"],
  },
  {
    id: "cinnabar-gold",
    zh: "故宫朱砂流金",
    en: "Palace Cinnabar & Gold",
    tags: ["国风", "品牌", "Luxury"],
    colors: ["#56004F", "#9D2933", "#C83C23", "#F2BE45", "#FFFBF0"],
  },
  {
    id: "emerald-fintech",
    zh: "清新金融翡翠绿",
    en: "Fresh Fintech Emerald",
    tags: ["Fintech", "Clean", "UI"],
    colors: ["#064E3B", "#059669", "#10B981", "#A7F3D0", "#ECFDF5"],
  },
  {
    id: "sunset-coral",
    zh: "暖阳珊瑚活力橙",
    en: "Sunset Coral Energy",
    tags: ["Marketing", "Warm", "App"],
    colors: ["#431407", "#EA580C", "#FB7185", "#FDE047", "#FFF7ED"],
  },
  {
    id: "kyoto-matcha",
    zh: "京都抹茶和风",
    en: "Kyoto Matcha & Wood",
    tags: ["和风", "自然", "Organic"],
    colors: ["#281A14", "#42602D", "#86C166", "#B7BA6B", "#FCFAF2"],
  },
  {
    id: "cyber-violet",
    zh: "极光暗夜霓虹紫",
    en: "Aurora Dark Violet",
    tags: ["Dark Mode", "AI", "Developer"],
    colors: ["#09090B", "#312E81", "#7C3AED", "#38BDF8", "#F8FAFC"],
  },
  {
    id: "minimal-slate",
    zh: "极简中灰编辑风",
    en: "Minimal Editorial Slate",
    tags: ["Minimal", "Docs", "Typography"],
    colors: ["#111827", "#374151", "#6B7280", "#D1D5DB", "#F9FAFB"],
  },
  {
    id: "sakura-mist",
    zh: "春日樱花淡粉",
    en: "Spring Sakura Mist",
    tags: ["Soft", "Lifestyle", "Pastel"],
    colors: ["#8E354A", "#E87A90", "#FEDFE1", "#FCEFE8", "#FFFFFF"],
  },
  {
    id: "nordic-fjord",
    zh: "北欧峡湾冷静青",
    en: "Nordic Fjord Teal",
    tags: ["Nordic", "Calm", "Data"],
    colors: ["#0B132B", "#1C2541", "#3A506B", "#5BC0BE", "#EDF6F9"],
  },
];

/**
 * WCAG 2.1 相对亮度计算（sRGB -> Linear）。
 */
export function getRelativeLuminance(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  const toLinear = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
}

/**
 * 计算两色间的 WCAG 2.1 对比度比值（1 ~ 21）以及 AA / AAA 等级判定。
 */
export function calculateWcagContrast(foregroundHex, backgroundHex) {
  const l1 = getRelativeLuminance(foregroundHex);
  const l2 = getRelativeLuminance(backgroundHex);
  if (l1 === null || l2 === null) {
    return null;
  }
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  const ratio = (lighter + 0.05) / (darker + 0.05);
  return {
    ratio: Number(ratio.toFixed(2)),
    normalAA: ratio >= 4.5,
    normalAAA: ratio >= 7.0,
    largeAA: ratio >= 3.0,
    largeAAA: ratio >= 4.5,
  };
}

/**
 * 筛选色库。
 */
export function filterPaletteColors(colors, { query = "", family = "all" } = {}) {
  const q = String(query ?? "").trim().toLowerCase();
  return colors.filter((item) => {
    if (family && family !== "all" && item.family !== family) return false;
    if (!q) return true;
    const hay = `${item.name} ${item.pinyin} ${item.en} ${item.hex}`.toLowerCase();
    return hay.includes(q);
  });
}

/**
 * 计算感知加权 RGB 色差（Redmean 公式），返回最接近输入 HEX 的前 N 个传统色。
 */
export function findNearestColors(targetHex, pool = [...CHINESE_COLORS, ...JAPANESE_COLORS], limit = 6) {
  const target = hexToRgb(targetHex);
  if (!target) return [];
  const scored = pool.map((item) => {
    const rMean = (target.r + item.rgb.r) / 2;
    const dr = target.r - item.rgb.r;
    const dg = target.g - item.rgb.g;
    const db = target.b - item.rgb.b;
    const dist = Math.sqrt(
      (2 + rMean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rMean) / 256) * db * db,
    );
    return { ...item, distance: Number(dist.toFixed(1)) };
  });
  scored.sort((a, b) => a.distance - b.distance);
  return scored.slice(0, Math.max(1, limit));
}

export function exportSchemeCssVariables(scheme) {
  const prefix = scheme.id.replace(/[^a-z0-9-]/gi, "-");
  const lines = scheme.colors.map((hex, idx) => `  --${prefix}-${idx + 1}: ${hex};`);
  return `:root {\n${lines.join("\n")}\n}`;
}
