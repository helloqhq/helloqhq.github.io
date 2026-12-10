// Pure-frontend physical & engineering unit conversion engine (10 categories).

export const UNIT_CATEGORIES = [
  {
    id: "length",
    name: { zh: "长度", en: "Length" },
    defaultFrom: "m",
    defaultTo: "km",
    defaultValue: "1000",
    units: [
      { id: "km", symbol: "km", name: { zh: "千米 / 公里", en: "Kilometer" }, factor: 1000 },
      { id: "m", symbol: "m", name: { zh: "米", en: "Meter" }, factor: 1 },
      { id: "dm", symbol: "dm", name: { zh: "分米", en: "Decimeter" }, factor: 0.1 },
      { id: "cm", symbol: "cm", name: { zh: "厘米", en: "Centimeter" }, factor: 0.01 },
      { id: "mm", symbol: "mm", name: { zh: "毫米", en: "Millimeter" }, factor: 0.001 },
      { id: "um", symbol: "μm", name: { zh: "微米", en: "Micrometer" }, factor: 1e-6 },
      { id: "nm", symbol: "nm", name: { zh: "纳米", en: "Nanometer" }, factor: 1e-9 },
      { id: "mi", symbol: "mi", name: { zh: "英里", en: "Mile" }, factor: 1609.344 },
      { id: "nmi", symbol: "nmi", name: { zh: "海里", en: "Nautical Mile" }, factor: 1852 },
      { id: "yd", symbol: "yd", name: { zh: "码", en: "Yard" }, factor: 0.9144 },
      { id: "ft", symbol: "ft", name: { zh: "英尺", en: "Foot" }, factor: 0.3048 },
      { id: "in", symbol: "in", name: { zh: "英寸", en: "Inch" }, factor: 0.0254 },
      { id: "li", symbol: "里", name: { zh: "市里", en: "Chinese Li" }, factor: 500 },
      { id: "zhang", symbol: "丈", name: { zh: "市丈", en: "Chinese Zhang" }, factor: 10 / 3 },
      { id: "chi", symbol: "尺", name: { zh: "市尺", en: "Chinese Chi" }, factor: 1 / 3 },
      { id: "cun", symbol: "寸", name: { zh: "市寸", en: "Chinese Cun" }, factor: 1 / 30 },
    ],
  },
  {
    id: "weight",
    name: { zh: "重量 / 质量", en: "Weight / Mass" },
    defaultFrom: "kg",
    defaultTo: "lb",
    defaultValue: "1",
    units: [
      { id: "t", symbol: "t", name: { zh: "吨", en: "Metric Ton" }, factor: 1000 },
      { id: "kg", symbol: "kg", name: { zh: "千克 / 公斤", en: "Kilogram" }, factor: 1 },
      { id: "g", symbol: "g", name: { zh: "克", en: "Gram" }, factor: 0.001 },
      { id: "mg", symbol: "mg", name: { zh: "毫克", en: "Milligram" }, factor: 1e-6 },
      { id: "ug", symbol: "μg", name: { zh: "微克", en: "Microgram" }, factor: 1e-9 },
      { id: "lb", symbol: "lb", name: { zh: "磅", en: "Pound" }, factor: 0.45359237 },
      { id: "oz", symbol: "oz", name: { zh: "盎司", en: "Ounce" }, factor: 0.028349523125 },
      { id: "ct", symbol: "ct", name: { zh: "克拉", en: "Carat" }, factor: 0.0002 },
      { id: "jin", symbol: "斤", name: { zh: "市斤", en: "Chinese Jin" }, factor: 0.5 },
      { id: "liang", symbol: "两", name: { zh: "市两", en: "Chinese Liang" }, factor: 0.05 },
      { id: "qian", symbol: "钱", name: { zh: "市钱", en: "Chinese Qian" }, factor: 0.005 },
    ],
  },
  {
    id: "temperature",
    name: { zh: "温度", en: "Temperature" },
    defaultFrom: "c",
    defaultTo: "f",
    defaultValue: "25",
    nonlinear: true,
    units: [
      {
        id: "c",
        symbol: "°C",
        name: { zh: "摄氏度", en: "Celsius" },
        toBase: (v) => v,
        fromBase: (v) => v,
        formula: { zh: "基准温标", en: "Base scale" },
      },
      {
        id: "f",
        symbol: "°F",
        name: { zh: "华氏度", en: "Fahrenheit" },
        toBase: (v) => (v - 32) * (5 / 9),
        fromBase: (v) => v * (9 / 5) + 32,
        formula: { zh: "°F = °C × 9/5 + 32", en: "°F = °C × 9/5 + 32" },
      },
      {
        id: "k",
        symbol: "K",
        name: { zh: "开尔文", en: "Kelvin" },
        toBase: (v) => v - 273.15,
        fromBase: (v) => v + 273.15,
        formula: { zh: "K = °C + 273.15", en: "K = °C + 273.15" },
      },
      {
        id: "r",
        symbol: "°R",
        name: { zh: "兰氏度", en: "Rankine" },
        toBase: (v) => (v - 491.67) * (5 / 9),
        fromBase: (v) => (v + 273.15) * (9 / 5),
        formula: { zh: "°R = (°C + 273.15) × 9/5", en: "°R = (°C + 273.15) × 9/5" },
      },
      {
        id: "re",
        symbol: "°Ré",
        name: { zh: "列氏度", en: "Réaumur" },
        toBase: (v) => v * 1.25,
        fromBase: (v) => v * 0.8,
        formula: { zh: "°Ré = °C × 0.8", en: "°Ré = °C × 0.8" },
      },
    ],
  },
  {
    id: "area",
    name: { zh: "面积", en: "Area" },
    defaultFrom: "m2",
    defaultTo: "mu",
    defaultValue: "1000",
    units: [
      { id: "km2", symbol: "km²", name: { zh: "平方千米", en: "Square Kilometer" }, factor: 1e6 },
      { id: "ha", symbol: "ha", name: { zh: "公顷", en: "Hectare" }, factor: 1e4 },
      { id: "m2", symbol: "m²", name: { zh: "平方米", en: "Square Meter" }, factor: 1 },
      { id: "dm2", symbol: "dm²", name: { zh: "平方分米", en: "Square Decimeter" }, factor: 0.01 },
      { id: "cm2", symbol: "cm²", name: { zh: "平方厘米", en: "Square Centimeter" }, factor: 1e-4 },
      { id: "mm2", symbol: "mm²", name: { zh: "平方毫米", en: "Square Millimeter" }, factor: 1e-6 },
      { id: "acre", symbol: "ac", name: { zh: "英亩", en: "Acre" }, factor: 4046.8564224 },
      { id: "sqmi", symbol: "mi²", name: { zh: "平方英里", en: "Square Mile" }, factor: 2589988.110336 },
      { id: "sqft", symbol: "ft²", name: { zh: "平方英尺", en: "Square Foot" }, factor: 0.09290304 },
      { id: "sqin", symbol: "in²", name: { zh: "平方英寸", en: "Square Inch" }, factor: 0.00064516 },
      { id: "mu", symbol: "亩", name: { zh: "市亩", en: "Chinese Mu" }, factor: 2000 / 3 },
    ],
  },
  {
    id: "volume",
    name: { zh: "体积 / 容积", en: "Volume" },
    defaultFrom: "l",
    defaultTo: "gal",
    defaultValue: "10",
    units: [
      { id: "m3", symbol: "m³", name: { zh: "立方米", en: "Cubic Meter" }, factor: 1000 },
      { id: "dm3", symbol: "dm³", name: { zh: "立方分米", en: "Cubic Decimeter" }, factor: 1 },
      { id: "cm3", symbol: "cm³", name: { zh: "立方厘米", en: "Cubic Centimeter" }, factor: 0.001 },
      { id: "l", symbol: "L", name: { zh: "升", en: "Liter" }, factor: 1 },
      { id: "ml", symbol: "mL", name: { zh: "毫升", en: "Milliliter" }, factor: 0.001 },
      { id: "gal", symbol: "gal (US)", name: { zh: "美制加仑", en: "US Gallon" }, factor: 3.785411784 },
      { id: "ukgal", symbol: "gal (UK)", name: { zh: "英制加仑", en: "Imperial Gallon" }, factor: 4.54609 },
      { id: "floz", symbol: "fl oz (US)", name: { zh: "美制液盎司", en: "US Fluid Ounce" }, factor: 0.0295735295625 },
      { id: "ft3", symbol: "ft³", name: { zh: "立方英尺", en: "Cubic Foot" }, factor: 28.316846592 },
      { id: "in3", symbol: "in³", name: { zh: "立方英寸", en: "Cubic Inch" }, factor: 0.016387064 },
    ],
  },
  {
    id: "speed",
    name: { zh: "速度", en: "Speed" },
    defaultFrom: "kmh",
    defaultTo: "ms",
    defaultValue: "100",
    units: [
      { id: "ms", symbol: "m/s", name: { zh: "米/秒", en: "Meter per Second" }, factor: 1 },
      { id: "kmh", symbol: "km/h", name: { zh: "千米/小时", en: "Kilometer per Hour" }, factor: 1 / 3.6 },
      { id: "mph", symbol: "mph", name: { zh: "英里/小时", en: "Mile per Hour" }, factor: 0.44704 },
      { id: "kn", symbol: "kn", name: { zh: "节", en: "Knot" }, factor: 1852 / 3600 },
      { id: "fts", symbol: "ft/s", name: { zh: "英尺/秒", en: "Foot per Second" }, factor: 0.3048 },
      { id: "mach", symbol: "Ma", name: { zh: "马赫 (标准海平面)", en: "Mach (ISA sea level)" }, factor: 340.29 },
      { id: "c", symbol: "c", name: { zh: "光速", en: "Speed of Light" }, factor: 299792458 },
    ],
  },
  {
    id: "time",
    name: { zh: "时间", en: "Time" },
    defaultFrom: "h",
    defaultTo: "min",
    defaultValue: "2.5",
    units: [
      { id: "wk", symbol: "wk", name: { zh: "周", en: "Week" }, factor: 604800 },
      { id: "d", symbol: "d", name: { zh: "天", en: "Day" }, factor: 86400 },
      { id: "h", symbol: "h", name: { zh: "小时", en: "Hour" }, factor: 3600 },
      { id: "min", symbol: "min", name: { zh: "分钟", en: "Minute" }, factor: 60 },
      { id: "s", symbol: "s", name: { zh: "秒", en: "Second" }, factor: 1 },
      { id: "ms", symbol: "ms", name: { zh: "毫秒", en: "Millisecond" }, factor: 1e-3 },
      { id: "us", symbol: "μs", name: { zh: "微秒", en: "Microsecond" }, factor: 1e-6 },
      { id: "ns", symbol: "ns", name: { zh: "纳秒", en: "Nanosecond" }, factor: 1e-9 },
    ],
  },
  {
    id: "pressure",
    name: { zh: "压力 / 压强", en: "Pressure" },
    defaultFrom: "bar",
    defaultTo: "psi",
    defaultValue: "1",
    units: [
      { id: "pa", symbol: "Pa", name: { zh: "帕斯卡", en: "Pascal" }, factor: 1 },
      { id: "kpa", symbol: "kPa", name: { zh: "千帕", en: "Kilopascal" }, factor: 1000 },
      { id: "mpa", symbol: "MPa", name: { zh: "兆帕", en: "Megapascal" }, factor: 1e6 },
      { id: "bar", symbol: "bar", name: { zh: "巴", en: "Bar" }, factor: 1e5 },
      { id: "atm", symbol: "atm", name: { zh: "标准大气压", en: "Standard Atmosphere" }, factor: 101325 },
      { id: "psi", symbol: "psi", name: { zh: "磅/平方英寸", en: "Pound per Sq Inch" }, factor: 6894.757293168 },
      { id: "mmhg", symbol: "mmHg", name: { zh: "毫米汞柱 (托)", en: "Millimeter of Mercury" }, factor: 133.322387415 },
    ],
  },
  {
    id: "power",
    name: { zh: "功率", en: "Power" },
    defaultFrom: "kw",
    defaultTo: "hp",
    defaultValue: "100",
    units: [
      { id: "mw", symbol: "MW", name: { zh: "兆瓦", en: "Megawatt" }, factor: 1e6 },
      { id: "kw", symbol: "kW", name: { zh: "千瓦", en: "Kilowatt" }, factor: 1000 },
      { id: "w", symbol: "W", name: { zh: "瓦特", en: "Watt" }, factor: 1 },
      { id: "hp", symbol: "hp (mech)", name: { zh: "英制马力", en: "Mechanical Horsepower" }, factor: 745.699871582 },
      { id: "ps", symbol: "PS", name: { zh: "公制马力", en: "Metric Horsepower" }, factor: 735.49875 },
      { id: "btuh", symbol: "BTU/h", name: { zh: "英热单位/时", en: "BTU per Hour" }, factor: 0.29307107 },
    ],
  },
  {
    id: "angle",
    name: { zh: "角度", en: "Angle" },
    defaultFrom: "deg",
    defaultTo: "rad",
    defaultValue: "180",
    units: [
      { id: "deg", symbol: "°", name: { zh: "度", en: "Degree" }, factor: 1 },
      { id: "rad", symbol: "rad", name: { zh: "弧度", en: "Radian" }, factor: 180 / Math.PI },
      { id: "grad", symbol: "gon", name: { zh: "百分度", en: "Gradian" }, factor: 0.9 },
      { id: "arcmin", symbol: "′", name: { zh: "角分", en: "Arcminute" }, factor: 1 / 60 },
      { id: "arcsec", symbol: "″", name: { zh: "角秒", en: "Arcsecond" }, factor: 1 / 3600 },
      { id: "rev", symbol: "rev", name: { zh: "圈 / 周", en: "Revolution" }, factor: 360 },
    ],
  },
];

export const UNIT_CATEGORY_BY_ID = Object.fromEntries(
  UNIT_CATEGORIES.map((category) => [category.id, category]),
);

export function formatConvertedNumber(value, precision = 6) {
  if (!Number.isFinite(value)) {
    return "";
  }
  if (Object.is(value, -0) || Math.abs(value) === 0) {
    return "0";
  }
  const abs = Math.abs(value);
  const clampedPrecision = Math.min(Math.max(Number(precision) || 6, 1), 12);

  if (abs >= 1e12 || (abs > 0 && abs < Math.pow(10, -Math.min(clampedPrecision, 6)))) {
    return value
      .toExponential(Math.min(clampedPrecision, 8))
      .replace(/(\.\d*?[1-9])0+(e[+-]?\d+)$/, "$1$2")
      .replace(/\.0+(e[+-]?\d+)$/, "$1");
  }

  const fixed = Number(value.toPrecision(Math.min(clampedPrecision + 4, 15)));
  const rounded = Number(fixed.toFixed(clampedPrecision));
  const finalVal = Object.is(rounded, -0) ? 0 : rounded;
  return String(finalVal);
}

export function convertUnitValue(categoryId, rawValue, fromUnitId, toUnitId) {
  const category = UNIT_CATEGORY_BY_ID[categoryId];
  if (!category) {
    throw new Error("UNKNOWN_CATEGORY");
  }
  const trimmed = String(rawValue ?? "").trim();
  if (!trimmed) {
    return { empty: true, numeric: null, targetValue: null, rows: [] };
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num)) {
    throw new Error("INVALID_NUMBER");
  }

  const fromUnit = category.units.find((item) => item.id === fromUnitId) || category.units[0];
  const toUnit = category.units.find((item) => item.id === toUnitId) || category.units[1] || category.units[0];

  const baseValue = category.nonlinear ? fromUnit.toBase(num) : num * fromUnit.factor;

  if (category.id === "temperature" && baseValue < -273.15 - 1e-9) {
    throw new Error("BELOW_ABSOLUTE_ZERO");
  }

  const rows = category.units.map((unit) => {
    const converted = category.nonlinear ? unit.fromBase(baseValue) : baseValue / unit.factor;
    return {
      unit,
      value: converted,
    };
  });

  const targetRow = rows.find((row) => row.unit.id === toUnit.id);
  return {
    empty: false,
    numeric: num,
    fromUnit,
    toUnit,
    targetValue: targetRow ? targetRow.value : 0,
    rows,
  };
}
