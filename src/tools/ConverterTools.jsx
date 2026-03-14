import { useMemo, useState } from "react";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Field,
  Input,
  Select,
  StatGrid,
  Textarea,
} from "../components/ui";
import { useToast } from "../components/toast";
import {
  copyText,
  formatBaseInteger,
  formatNumber,
  fromTimestamp,
  parseBaseInteger,
  readFileAsDataUrl,
  storageConversions,
  toTimestamp,
} from "../lib/tool-utils";
import { hexToRgb, rgbToHex, rgbToHsv, rgbToCmyk } from "../lib/color-utils";

const BASE_CONVERTER_FIELDS = [
  { id: "dec", base: 10, placeholder: "255", inputMode: "numeric" },
  { id: "bin", base: 2, placeholder: "11111111", inputMode: "text" },
  { id: "oct", base: 8, placeholder: "377", inputMode: "text" },
  { id: "hex", base: 16, placeholder: "FF", inputMode: "text" },
];

const BASE_CONVERTER_DEFAULTS = {
  dec: "255",
  bin: "11111111",
  oct: "377",
  hex: "FF",
};

const BASE_CONVERTER_EMPTY = {
  dec: "",
  bin: "",
  oct: "",
  hex: "",
};

export function ConverterTools({ tool, language }) {
  const toast = useToast();
  const t = (zh, en) => (language === "en" ? en : zh);
  const [text, setText] = useState("2026-03-10 12:30");
  const [output, setOutput] = useState("");
  const [storageValue, setStorageValue] = useState("1024");
  const [storageUnit, setStorageUnit] = useState("MB");
  const [imageData, setImageData] = useState("");
  const [hex, setHex] = useState("#2563EB");
  const [rgb, setRgb] = useState({ r: 37, g: 99, b: 235 });
  const [baseValues, setBaseValues] = useState(BASE_CONVERTER_DEFAULTS);
  const [baseError, setBaseError] = useState("");

  const storageStats = useMemo(
    () => (tool.id === "storage-converter" ? storageConversions(storageValue, storageUnit) : []),
    [storageUnit, storageValue, tool.id],
  );
  const currentSwatch = tool.id === "rgb-hex" ? rgbToHex(rgb) : hex;
  const baseFieldLabels = useMemo(
    () => ({
      dec: t("十进制 (DEC)", "Decimal (DEC)"),
      bin: t("二进制 (BIN)", "Binary (BIN)"),
      oct: t("八进制 (OCT)", "Octal (OCT)"),
      hex: t("十六进制 (HEX)", "Hexadecimal (HEX)"),
    }),
    [language],
  );
  const baseTip = baseError
    ? {
        title: t("输入有误：", "Invalid input: "),
        body: t("当前输入与对应进制不匹配，请检查数字后重试。", "The value does not match that base. Check the digits and try again."),
        tone: "error",
      }
    : {
        title: t("提示：", "Tip: "),
        body: t("在任意输入框中输入数值，其他进制会自动转换。", "Enter a value in any field and the other bases update automatically."),
        tone: "info",
      };
  const cardTitle = tool.id === "base-convert" ? t("进制转换器", "Base Converter") : tool.name[language];
  const cardDescription = tool.id === "base-convert"
    ? t("十进制、二进制、八进制、十六进制互转", "Convert instantly between decimal, binary, octal, and hexadecimal.")
    : t(
        "转换类页面用于把常见输入快速映射成另一种格式或单位。",
        "These pages convert common input formats into a different representation or unit.",
      );

  function handleCopy() {
    copyText(output)
      .then(() => toast(t("已复制", "Copied"), "success"))
      .catch(() => toast(t("复制失败", "Copy failed"), "error"));
  }

  function handleImage(event) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    readFileAsDataUrl(file)
      .then((value) => {
        setImageData(value);
        setOutput(value);
        toast(t("图片已读取", "Image loaded"), "success");
      })
      .catch(() => toast(t("读取失败", "Read failed"), "error"));
  }

  function handleBaseValueChange(fieldId, rawValue) {
    const field = BASE_CONVERTER_FIELDS.find((item) => item.id === fieldId);
    if (!field) {
      return;
    }

    const nextRawValue = field.base === 16 ? rawValue.toUpperCase().trim() : rawValue.trim();
    if (!nextRawValue) {
      setBaseValues(BASE_CONVERTER_EMPTY);
      setBaseError("");
      return;
    }

    try {
      const parsedValue = parseBaseInteger(nextRawValue, field.base);
      const nextValues = BASE_CONVERTER_FIELDS.reduce((result, item) => {
        result[item.id] = item.id === fieldId ? nextRawValue : formatBaseInteger(parsedValue, item.base);
        return result;
      }, {});
      setBaseValues(nextValues);
      setBaseError("");
    } catch {
      setBaseValues({
        ...BASE_CONVERTER_EMPTY,
        [fieldId]: nextRawValue,
      });
      setBaseError("invalid");
    }
  }

  function run(action) {
    try {
      if (tool.id === "color") {
        const parsed = hexToRgb(hex);
        const hsv = rgbToHsv(parsed);
        const cmyk = rgbToCmyk(parsed);
        setRgb(parsed);
        setOutput(JSON.stringify({ hex, rgb: parsed, hsv, cmyk }, null, 2));
      }
      if (tool.id === "rgb-hex") {
        setOutput(rgbToHex(rgb));
      }
      if (tool.id === "timestamp") {
        setOutput(action === "to" ? String(toTimestamp(text)) : fromTimestamp(text, "ms"));
      }
      if (tool.id === "unix-time") {
        setOutput(action === "to" ? String(Math.floor(toTimestamp(text) / 1000)) : fromTimestamp(text, "s"));
      }
      toast(t("处理成功", "Completed"), "success");
    } catch (error) {
      toast(error.message || t("处理失败", "Action failed"), "error");
    }
  }

  function clearOutput() {
    setOutput("");
  }

  return (
    <Card className={tool.id === "base-convert" ? "base-converter-card" : ""}>
      <CardHeader>
        <CardTitle>{cardTitle}</CardTitle>
        <CardDescription>{cardDescription}</CardDescription>
      </CardHeader>
      <CardContent className="tool-seo">
        {tool.id === "image-base64" ? (
          <>
            <Field label={t("上传图片", "Upload image")}>
              <Input type="file" accept="image/*" onChange={handleImage} />
            </Field>
            {imageData ? (
              <div className="two-column">
                <div className="canvas-wrap">
                  <img src={imageData} alt="Uploaded" />
                </div>
                <Field label="Base64">
                  <Textarea mono size="lg" value={output} readOnly />
                </Field>
              </div>
            ) : null}
          </>
        ) : null}

        {tool.id === "storage-converter" ? (
          <>
            <div className="two-column">
              <Field label={t("容量数值", "Value")}>
                <Input value={storageValue} onChange={(event) => setStorageValue(event.target.value)} />
              </Field>
              <Field label={t("单位", "Unit")}>
                <Select value={storageUnit} onChange={(event) => setStorageUnit(event.target.value)}>
                  {["B", "KB", "MB", "GB", "TB"].map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <StatGrid items={storageStats.map((item) => ({ label: item.unit, value: item.value }))} />
          </>
        ) : null}

        {tool.id === "color" ? (
          <>
            <div className="two-column">
              <Field label="HEX">
                <Input mono value={hex} onChange={(event) => setHex(event.target.value)} />
              </Field>
              <Field label={t("颜色选择", "Color input")}>
                <Input type="color" value={hex} onChange={(event) => setHex(event.target.value)} />
              </Field>
            </div>
            <div className="tool-swatch" style={{ background: hex }} />
            <Button onClick={() => run("color")}>{t("解析颜色", "Analyze color")}</Button>
          </>
        ) : null}

        {tool.id === "rgb-hex" ? (
          <>
            <div className="three-column">
              <Field label="R">
                <Input
                  type="number"
                  value={rgb.r}
                  onChange={(event) => setRgb((current) => ({ ...current, r: Number(event.target.value) }))}
                />
              </Field>
              <Field label="G">
                <Input
                  type="number"
                  value={rgb.g}
                  onChange={(event) => setRgb((current) => ({ ...current, g: Number(event.target.value) }))}
                />
              </Field>
              <Field label="B">
                <Input
                  type="number"
                  value={rgb.b}
                  onChange={(event) => setRgb((current) => ({ ...current, b: Number(event.target.value) }))}
                />
              </Field>
            </div>
            <div className="tool-swatch" style={{ background: currentSwatch }} />
            <Button onClick={() => run("rgb-hex")}>{t("转换为 HEX", "Convert to HEX")}</Button>
          </>
        ) : null}

        {(tool.id === "timestamp" || tool.id === "unix-time") && (
          <Field label={t("输入内容", "Input")}>
            <Textarea mono size="lg" value={text} onChange={(event) => setText(event.target.value)} />
          </Field>
        )}

        {tool.id === "base-convert" ? (
          <div className="base-converter-panel">
            <div className="base-converter-grid">
              {BASE_CONVERTER_FIELDS.map((field) => (
                <Field key={field.id} label={baseFieldLabels[field.id]} className="base-converter__field">
                  <Input
                    mono
                    className="base-converter__input"
                    inputMode={field.inputMode}
                    placeholder={field.placeholder}
                    value={baseValues[field.id]}
                    onChange={(event) => handleBaseValueChange(field.id, event.target.value)}
                  />
                </Field>
              ))}
            </div>
            <div className={`base-converter-tip ${baseTip.tone === "error" ? "base-converter-tip--error" : ""}`}>
              <p>
                <strong>{baseTip.title}</strong>
                {baseTip.body}
              </p>
            </div>
          </div>
        ) : null}

        {tool.id === "timestamp" ? (
          <div className="button-row">
            <Button onClick={() => run("to")}>{t("转时间戳", "To timestamp")}</Button>
            <Button variant="outline" onClick={() => run("from")}>
              {t("转日期", "To date")}
            </Button>
            <Button variant="outline" onClick={clearOutput}>
              {t("清空结果", "Clear output")}
            </Button>
          </div>
        ) : null}

        {tool.id === "unix-time" ? (
          <div className="button-row">
            <Button onClick={() => run("to")}>{t("转 Unix 秒", "To Unix seconds")}</Button>
            <Button variant="outline" onClick={() => run("from")}>
              {t("转日期", "To date")}
            </Button>
            <Button variant="outline" onClick={clearOutput}>
              {t("清空结果", "Clear output")}
            </Button>
          </div>
        ) : null}

        {tool.id !== "storage-converter" && tool.id !== "base-convert" ? (
          <>
            <Field label={t("输出结果", "Output")}>
              <Textarea mono size="lg" value={output} readOnly placeholder={t("等待处理结果", "Waiting for output")} />
            </Field>
            {output ? (
              <div className="button-row">
                <Button variant="secondary" onClick={handleCopy}>
                  {t("复制结果", "Copy result")}
                </Button>
                <Button variant="outline" onClick={clearOutput}>
                  {t("清空结果", "Clear output")}
                </Button>
              </div>
            ) : null}
            {tool.id === "rgb-hex" ? (
              <StatGrid
                items={[
                  { label: "HEX", value: output },
                  { label: "RGB", value: `${rgb.r}, ${rgb.g}, ${rgb.b}` },
                  { label: t("亮度", "Luma"), value: formatNumber((0.299 * rgb.r) + (0.587 * rgb.g) + (0.114 * rgb.b)) },
                ]}
              />
            ) : null}
          </>
        ) : null}
      </CardContent>
    </Card>
  );
}
