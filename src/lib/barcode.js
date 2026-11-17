import JsBarcode from "jsbarcode";

export const BARCODE_EXAMPLES = {
  CODE128: "UTool-2026",
  EAN13: "6901234567892",
  UPC: "012345678905",
  CODE39: "UTOOL-2026",
};

export function barcodeValue(input, format) {
  if (!Object.hasOwn(BARCODE_EXAMPLES, format)) throw new Error("FORMAT");
  if (!input) throw new Error("EMPTY");
  if (input.length > 128) throw new Error("LENGTH");
  if (format === "CODE128") {
    if (!/^[\x20-\x7e]+$/.test(input)) throw new Error("ASCII");
    return input;
  }
  if (format === "CODE39") {
    if (!/^[A-Z0-9 .$/+%-]+$/.test(input)) throw new Error("CODE39");
    return input;
  }
  const length = format === "EAN13" ? 12 : 11;
  if (!/^\d+$/.test(input) || ![length, length + 1].includes(input.length)) {
    throw new Error(format);
  }
  const digits = input.slice(0, length);
  const sum = [...digits].reverse().reduce((total, digit, index) => total + Number(digit) * (index % 2 ? 1 : 3), 0);
  const check = String((10 - sum % 10) % 10);
  if (input.length === length + 1 && input[length] !== check) throw new Error("CHECKSUM");
  return digits + check;
}

export function barcodeOptions(settings) {
  const width = Number(settings.width);
  const height = Number(settings.height);
  const fontSize = Number(settings.fontSize);
  if (!Number.isInteger(width) || width < 1 || width > 4 ||
      !Number.isInteger(height) || height < 30 || height > 200 ||
      !Number.isInteger(fontSize) || fontSize < 12 || fontSize > 28) throw new Error("SIZE");
  return {
    format: settings.format,
    width,
    height,
    fontSize,
    displayValue: settings.displayValue,
    font: "monospace",
    margin: width * 12,
    background: "#ffffff",
    lineColor: "#000000",
  };
}

export function renderBarcode(target, input, settings) {
  const value = barcodeValue(input, settings.format);
  JsBarcode(target, value, barcodeOptions(settings));
  return value;
}

export function barcodeError(code, language) {
  const messages = {
    FORMAT: ["请选择支持的条形码类型。", "Choose a supported barcode type."],
    EMPTY: ["请输入条形码内容。", "Enter barcode content."],
    LENGTH: ["内容最多 128 个字符。", "Use up to 128 characters."],
    ASCII: ["Code128 仅支持可打印 ASCII 字符，不支持中文或换行。", "Code128 accepts printable ASCII, not Chinese characters or line breaks."],
    CODE39: ["Code39 支持大写英文字母、数字、空格及 - . $ / + %。", "Code39 accepts uppercase letters, digits, spaces and - . $ / + %."],
    EAN13: ["EAN-13 需要 12 位数字（自动补校验位）或完整的 13 位数字。", "EAN-13 requires 12 digits (automatic check digit) or all 13 digits."],
    UPC: ["UPC-A 需要 11 位数字（自动补校验位）或完整的 12 位数字。", "UPC-A requires 11 digits (automatic check digit) or all 12 digits."],
    CHECKSUM: ["校验位不正确，请检查最后一位数字。", "Incorrect check digit. Check the final digit."],
    SIZE: ["条宽为 1–4 px，高度为 30–200 px，字号为 12–28 px，均须为整数。", "Use integers: bar width 1–4 px, height 30–200 px, font size 12–28 px."],
  };
  return (messages[code] || ["生成失败，请检查输入。", "Generation failed. Check the input."])[language === "en" ? 1 : 0];
}
