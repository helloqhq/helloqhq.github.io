import { useMemo, useState } from "react";
import { Download, FlaskConical } from "lucide-react";
import { Button, Card, CardContent, Field, Input, Select, EmptyState } from "../components/ui";
import { useToast } from "../components/toast";
import { downloadTextFile, downloadDataUrl } from "../lib/tool-utils";
import { BARCODE_EXAMPLES, barcodeError, renderBarcode } from "../lib/barcode";
import "./local-tools.css";
import "./asset-tools.css";

export function BarcodeTool({ language }) {
  const t = (zh, en) => language === "en" ? en : zh;
  const toast = useToast();
  const [input, setInput] = useState("");
  const [settings, setSettings] = useState({ format: "CODE128", width: "2", height: "100", fontSize: "18", displayValue: true });
  const [attempted, setAttempted] = useState(false);
  const result = useMemo(() => {
    if (!input) return null;
    try {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      const value = renderBarcode(svg, input, settings);
      return { svg: new XMLSerializer().serializeToString(svg), value, width: parseInt(svg.getAttribute("width")), height: parseInt(svg.getAttribute("height")) };
    } catch (error) {
      return { error: error.message };
    }
  }, [input, settings]);
  function change(key, value) {
    setSettings((previous) => ({ ...previous, [key]: value }));
  }
  function savePng() {
    try {
      const canvas = document.createElement("canvas");
      renderBarcode(canvas, input, settings);
      downloadDataUrl("barcode.png", canvas.toDataURL("image/png"));
    } catch {
      toast(t("下载失败，请重试。", "Download failed. Please try again."), "error");
    }
  }
  const error = result?.error || (attempted && !input ? "EMPTY" : "");
  const hint = settings.format === "EAN13"
    ? t("12 或 13 位数字", "12 or 13 digits")
    : settings.format === "UPC"
      ? t("11 或 12 位数字", "11 or 12 digits")
      : settings.format === "CODE39"
        ? t("大写字母、数字及 - . $ / + %", "Uppercase letters, digits and - . $ / + %")
        : t("可打印 ASCII 字符，最多 128 字符", "Printable ASCII, up to 128 characters");
  return (
    <Card>
      <CardContent className="local-tool__content asset-tool">
        <div className="asset-tool__split">
          <div className="asset-tool__settings">
            <Field label={t("条形码类型", "Barcode type")} htmlFor="barcode-format">
              <Select id="barcode-format" value={settings.format} onChange={(event) => change("format", event.target.value)}>
                <option value="CODE128">Code128</option><option value="EAN13">EAN-13</option><option value="UPC">UPC-A</option><option value="CODE39">Code39</option>
              </Select>
            </Field>
            <Field label={t("条形码内容", "Barcode content")} hint={hint} htmlFor="barcode-input">
              <Input id="barcode-input" mono value={input} placeholder={BARCODE_EXAMPLES[settings.format]} onChange={(event) => { setInput(event.target.value); setAttempted(true); }} aria-invalid={!!error} aria-describedby="barcode-status" />
            </Field>
            <div className="asset-tool__dimensions">
              {[ ["width", t("条宽（px）", "Bar width (px)"), 1, 4], ["height", t("高度（px）", "Height (px)"), 30, 200], ["fontSize", t("字号（px）", "Font size (px)"), 12, 28] ].map(([key, label, min, max]) => (
                <Field key={key} label={label} htmlFor={`barcode-${key}`}>
                  <Input id={`barcode-${key}`} type="number" min={min} max={max} step="1" value={settings[key]} onChange={(event) => change(key, event.target.value)} />
                </Field>
              ))}
            </div>
            <label className="asset-tool__check"><input type="checkbox" checked={settings.displayValue} onChange={(event) => change("displayValue", event.target.checked)} />{t("显示条形码文字", "Show barcode text")}</label>
            <div className="button-row">
              <Button variant="outline" onClick={() => { setInput(BARCODE_EXAMPLES[settings.format]); setAttempted(true); }}><FlaskConical size={16} />{t("示例", "Example")}</Button>
              <Button variant="ghost" onClick={() => { setInput(""); setAttempted(false); }}>{t("清空", "Clear")}</Button>
            </div>
            <p id="barcode-status" role="status" className={error ? "local-tool__error" : "local-tool__note"}>{error ? barcodeError(error, language) : t("输入后实时生成，EAN/UPC 自动补齐或验证校验位。", "Updates live. EAN/UPC check digits are added or validated automatically.")}</p>
          </div>
          <div className="asset-tool__result">
            <h2>{t("条形码预览", "Barcode preview")}</h2>
            <div className="asset-tool__preview asset-tool__preview--barcode">
              {result && !error ? <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(result.svg)}`} alt={t(`条形码 ${result.value}`, `Barcode ${result.value}`)} /> : <EmptyState title={t("等待生成条形码", "Your barcode appears here")} description={t("输入编号或试用示例", "Enter a value or try the example")} />}
            </div>
            {result && !error ? <><p className="asset-tool__value">{result.value}</p><p className="local-tool__note">{result.width} × {result.height} px · {t("预览按容器缩放，下载保留原尺寸", "Preview scales to fit; downloads retain full size")}</p></> : null}
            <div className="button-row">
              <Button disabled={!result || !!error} onClick={savePng}><Download size={16} />{t("下载 PNG", "Download PNG")}</Button>
              <Button variant="outline" disabled={!result || !!error} onClick={() => downloadTextFile("barcode.svg", result.svg, "image/svg+xml;charset=utf-8")}>{t("下载 SVG", "Download SVG")}</Button>
            </div>
          </div>
        </div>
        <p className="local-tool__note">{t("浏览器本地生成，不上传内容。黑条白底并保留静区；实际印刷后请扫码核验。生成商品条码不代表获得 GS1 编号授权。", "Generated locally, without uploads. Black bars on white with quiet zones; verify scanning after printing. Creating a barcode does not allocate or license a GS1 number.")}</p>
      </CardContent>
    </Card>
  );
}
