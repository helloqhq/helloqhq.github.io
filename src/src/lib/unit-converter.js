const LENGTH = {
  id: "length",
  zh: "长度",
  en: "Length",
  units: [
    { id: "mm", zh: "毫米", en: "Millimeter", symbol: "mm", factor: 0.001 },
    { id: "cm", zh: "厘米", en: "Centimeter", symbol: "cm", factor: 0.01 },
    { id: "dm", zh: "分米", en: "Decimeter", symbol: "dm", factor: 0.1 },
    { id: "m", zh: "米", en: "Meter", symbol: "m", factor: 1 },
    { id: "km", zh: "千米", en: "Kilometer", symbol: "km", factor: 1000 },
    { id: "in", zh: "英寸", en: "Inch", symbol: "in", factor: 0.0254 },
    { id: "ft", zh: "英尺", en: "Foot", symbol: "ft", factor: 0.3048 },
    { id: "yd", zh: "码", en: "Yard", symbol: "yd", factor: 0.9144 },
    { id: "mi", zh: "英里", en: "Mile", symbol: "mi", factor: 1609.344 },
    { id: "nmi", zh: "海里", en: "Nautical mile", symbol: "nmi", factor: 1852 },
    { id: "chi", zh: "市尺", en: "Chinese chi", symbol: "尺", factor: 1 / 3 },
    { id: "zhang", zh: "市丈", en: "Chinese zhang", symbol: "丈", factor: 10 / 3 },
    { id: "li", zh: "市里", en: "Chinese li", symbol: "里", factor: 500 },
  ],
};

const WEIGHT = {
  id: "weight",
  zh: "重量",
  en: "Weight",
  units: [
    { id: "mg", zh: "毫克", en: "Milligram", symbol: "mg", factor: 0.000001 },
    { id: "g", zh: "克", en: "Gram", symbol: "g", factor: 0.001 },
    { id: "kg", zh: "千克", en: "Kilogram", symbol: "kg", factor: 1 },
    { id: "t", zh: "吨", en: "Tonne", symbol: "t", factor: 1000 },
    { id: "lb", zh: "磅", en: "Pound", symbol: "lb", factor: 0.45359237 },
    { id: "oz", zh: "盎司", en: "Ounce", symbol: "oz", factor: 0.028349523125 },
    { id: "st", zh: "英石", en: "Stone", symbol: "st", factor: 6.35029318 },
    { id: "jin", zh: "市斤", en: "Chinese jin", symbol: "斤", factor: 0.5 },
    { id: "liang", zh: "市两", en: "Chinese liang", symbol: "两", factor: 0.05 },
    { id: "ct", zh: "克拉", en: "Carat", symbol: "ct", factor: 0.0002 },
  ],
};

const TEMPERATURE = {
  id: "temperature",
  zh: "温度",
  en: "Temperature",
  units: [
    {
      id: "c",
      zh: "摄氏度",
      en: "Celsius",
      symbol: "°C",
      toBase: (value) => value,
      fromBase: (value) => value,
    },
    {
      id: "f",
      zh: "华氏度",
      en: "Fahrenheit",
      symbol: "°F",
      toBase: (value) => ((value - 32) * 5) / 9,
      fromBase: (value) => (value * 9) / 5 + 32,
    },
    {
      id: "k",
      zh: "开尔文",
      en: "Kelvin",
      symbol: "K",
      toBase: (value) => value - 273.15,
      fromBase: (value) => value + 273.15,
    },
    {
      id: "ra",
      zh: "兰氏度",
      en: "Rankine",
      symbol: "°R",
      toBase: (value) => ((value - 491.67) * 5) / 9,
      fromBase: (value) => (value + 273.15) * (9 / 5),
    },
    {
      id: "re",
      zh: "列氏度",
      en: "Réaumur",
      symbol: "°Ré",
      toBase: (value) => (value * 5) / 4,
      fromBase: (value) => (value * 4) / 5,
    },
  ],
};

const AREA = {
  id: "area",
  zh: "面积",
  en: "Area",
  units: [
    { id: "mm2", zh: "平方毫米", en: "Square millimeter", symbol: "mm²", factor: 0.000001 },
    { id: "cm2", zh: "平方厘米", en: "Square centimeter", symbol: "cm²", factor: 0.0001 },
    { id: "m2", zh: "平方米", en: "Square meter", symbol: "m²", factor: 1 },
    { id: "ha", zh: "公顷", en: "Hectare", symbol: "ha", factor: 10000 },
    { id: "km2", zh: "平方千米", en: "Square kilometer", symbol: "km²", factor: 1000000 },
    { id: "in2", zh: "平方英寸", en: "Square inch", symbol: "in²", factor: 0.00064516 },
    { id: "ft2", zh: "平方英尺", en: "Square foot", symbol: "ft²", factor: 0.09290304 },
    { id: "yd2", zh: "平方码", en: "Square yard", symbol: "yd²", factor: 0.83612736 },
    { id: "acre", zh: "英亩", en: "Acre", symbol: "acre", factor: 4046.8564224 },
    { id: "mu", zh: "亩", en: "Chinese mu", symbol: "亩", factor: 2000 / 3 },
    { id: "fen", zh: "分", en: "Chinese fen", symbol: "分", factor: 200 / 3 },
  ],
};

const VOLUME = {
  id: "volume",
  zh: "体积",
  en: "Volume",
  units: [
    { id: "ml", zh: "毫升", en: "Milliliter", symbol: "mL", factor: 0.001 },
    { id: "l", zh: "升", en: "Liter", symbol: "L", factor: 1 },
    { id: "cm3", zh: "立方厘米", en: "Cubic centimeter", symbol: "cm³", factor: 0.001 },
    { id: "m3", zh: "立方米", en: "Cubic meter", symbol: "m³", factor: 1000 },
    { id: "in3", zh: "立方英寸", en: "Cubic inch", symbol: "in³", factor: 0.016387064 },
    { id: "ft3", zh: "立方英尺", en: "Cubic foot", symbol: "ft³", factor: 28.316846592 },
    { id: "gal-us", zh: "美制加仑", en: "US gallon", symbol: "gal (US)", factor: 3.785411784 },
    { id: "gal-uk", zh: "英制加仑", en: "Imperial gallon", symbol: "gal (UK)", factor: 4.54609 },
    { id: "floz-us", zh: "美制液量盎司", en: "US fluid ounce", symbol: "fl oz (US)", factor: 0.0295735295625 },
    { id: "pt-us", zh: "美制品脱", en: "US pint", symbol: "pt (US)", factor: 0.473176473 },
    { id: "qt-us", zh: "美制夸脱", en: "US quart", symbol: "qt (US)", factor: 0.946352946 },
  ],
};

const SPEED = {
  id: "speed",
  zh: "速度",
  en: "Speed",
  units: [
    { id: "mps", zh: "米/秒", en: "Meter per second", symbol: "m/s", factor: 1 },
    { id: "kmh", zh: "千米/时", en: "Kilometer per hour", symbol: "km/h", factor: 1 / 3.6 },
    { id: "mph", zh: "英里/时", en: "Mile per hour", symbol: "mph", factor: 0.44704 },
    { id: "fps", zh: "英尺/秒", en: "Foot per second", symbol: "ft/s", factor: 0.3048 },
    { id: "kn", zh: "节", en: "Knot", symbol: "kn", factor: 1852 / 3600 },
  ],
};

const PRESSURE = {
  id: "pressure",
  zh: "压力",
  en: "Pressure",
  units: [
    { id: "pa", zh: "帕斯卡", en: "Pascal", symbol: "Pa", factor: 1 },
    { id: "kpa", zh: "千帕", en: "Kilopascal", symbol: "kPa", factor: 1000 },
    { id: "mpa", zh: "兆帕", en: "Megapascal", symbol: "MPa", factor: 1000000 },
    { id: "bar", zh: "巴", en: "Bar", symbol: "bar", factor: 100000 },
    { id: "mbar", zh: "毫巴", en: "Millibar", symbol: "mbar", factor: 100 },
    { id: "atm", zh: "标准大气压", en: "Standard atmosphere", symbol: "atm", factor: 101325 },
    { id: "mmhg", zh: "毫米汞柱", en: "Millimeter of mercury", symbol: "mmHg", factor: 133.322387415 },
    { id: "torr", zh: "托", en: "Torr", symbol: "Torr", factor: 101325 / 760 },
    { id: "psi", zh: "磅/平方英寸", en: "Pound per square inch", symbol: "psi", factor: 6894.757293168 },
  ],
};

const POWER = {
  id: "power",
  zh: "功率",
  en: "Power",
  units: [
    { id: "w", zh: "瓦", en: "Watt", symbol: "W", factor: 1 },
    { id: "kw", zh: "千瓦", en: "Kilowatt", symbol: "kW", factor: 1000 },
    { id: "mw", zh: "兆瓦", en: "Megawatt", symbol: "MW", factor: 1000000 },
    { id: "ps", zh: "米制马力", en: "Metric horsepower", symbol: "PS", factor: 735.49875 },
    { id: "hp", zh: "英制马力", en: "Mechanical horsepower", symbol: "hp", factor: 745.6998715822702 },
    { id: "btuh", zh: "英热单位/时", en: "BTU per hour", symbol: "BTU/h", factor: 0.29307107 },
    { id: "cals", zh: "卡/秒", en: "Calorie per second", symbol: "cal/s", factor: 4.1868 },
    { id: "kcalh", zh: "千卡/时", en: "Kilocalorie per hour", symbol: "kcal/h", factor: 1.163 },
  ],
};

const ANGLE = {
  id: "angle",
  zh: "角度",
  en: "Angle",
  units: [
    { id: "deg", zh: "度", en: "Degree", symbol: "°", factor: 1 },
    { id: "rad", zh: "弧度", en: "Radian", symbol: "rad", factor: 180 / Math.PI },
    { id: "arcmin", zh: "角分", en: "Arcminute", symbol: "′", factor: 1 / 60 },
    { id: "arcsec", zh: "角秒", en: "Arcsecond", symbol: "″", factor: 1 / 3600 },
    { id: "gon", zh: "百分度", en: "Gradian", symbol: "gon", factor: 0.9 },
    { id: "turn", zh: "圈", en: "Turn", symbol: "圈", factor: 360 },
  ],
};

export const UNIT_CATEGORIES = [
  LENGTH,
  WEIGHT,
  TEMPERATURE,
  AREA,
  VOLUME,
  SPEED,
  PRESSURE,
  POWER,
  ANGLE,
];

const CATEGORY_BY_ID = Object.fromEntries(UNIT_CATEGORIES.map((category) => [category.id, category]));

export function getUnitCategory(categoryId) {
  return CATEGORY_BY_ID[categoryId] || null;
}

export function findUnit(categoryId, unitId) {
  const category = getUnitCategory(categoryId);
  if (!category) {
    return null;
  }
  return category.units.find((unit) => unit.id === unitId) || null;
}

export function parseUnitInput(input) {
  const text = String(input ?? "").trim().replace(/\s+/g, "");
  if (!text) {
    return null;
  }
  if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(text)) {
    return null;
  }
  const value = Number(text);
  return Number.isFinite(value) ? value : null;
}

function toBaseValue(unit, value) {
  return unit.toBase ? unit.toBase(value) : value * unit.factor;
}

function fromBaseValue(unit, baseValue) {
  return unit.fromBase ? unit.fromBase(baseValue) : baseValue / unit.factor;
}

export function convertUnitValue(categoryId, value, fromUnitId, toUnitId) {
  const from = findUnit(categoryId, fromUnitId);
  const to = findUnit(categoryId, toUnitId);
  if (!from || !to || !Number.isFinite(value)) {
    return null;
  }
  const result = fromBaseValue(to, toBaseValue(from, value));
  return Number.isFinite(result) ? result : null;
}

export function convertCategoryUnits(categoryId, value, fromUnitId) {
  const category = getUnitCategory(categoryId);
  const from = findUnit(categoryId, fromUnitId);
  if (!category || !from || !Number.isFinite(value)) {
    return [];
  }
  const baseValue = toBaseValue(from, value);
  return category.units.map((unit) => {
    const converted = fromBaseValue(unit, baseValue);
    return {
      unit,
      value: Number.isFinite(converted) ? converted : null,
    };
  });
}

export function formatUnitValue(value, significantDigits = 6) {
  if (value === null || !Number.isFinite(value)) {
    return "";
  }
  if (value === 0) {
    return "0";
  }
  const digits = Math.min(Math.max(Math.trunc(significantDigits) || 6, 1), 15);
  const rounded = Number(value.toPrecision(digits));
  return Object.is(rounded, -0) ? "0" : String(rounded);
}
