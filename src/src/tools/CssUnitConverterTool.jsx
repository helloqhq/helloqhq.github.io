import { useMemo, useState } from "react";
import { ArrowLeftRight, Copy, Eraser, FlaskConical, SlidersHorizontal } from "lucide-react";
import { Badge, Button, Card, CardContent, Field, Input, Select, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import {
  CSS_BATCH_SAMPLE,
  CSS_UNITS,
  DEFAULT_CSS_CONTEXT,
  VIEWPORT_PRESETS,
  buildQuickScaleTable,
  convertAllCssUnits,
  convertCssCodeUnits,
} from "../lib/css-unit-converter";
import "./local-tools.css";
import "./css-unit-converter.css";

const BATCH_UNITS = ["px", "rem", "em", "vw", "vh", "rpx", "pt"];

export function CssUnitConverterTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();

  const [mode, setMode] = useState("single");
  const [rawValue, setRawValue] = useState("16");
  const [fromUnit, setFromUnit] = useState("px");
  const [precision, setPrecision] = useState(4);

  const [context, setContext] = useState(DEFAULT_CSS_CONTEXT);
  const [activePreset, setActivePreset] = useState("mobile-375");

  // Batch CSS state
  const [cssInput, setCssInput] = useState(CSS_BATCH_SAMPLE);
  const [batchFrom, setBatchFrom] = useState("px");
  const [batchTo, setBatchTo] = useState("rem");
  const [ignoreThreshold, setIgnoreThreshold] = useState("1");
  const [skipMediaQueries, setSkipMediaQueries] = useState(true);

  function applyPreset(preset) {
    setActivePreset(preset.id);
    setContext((prev) => ({
      ...prev,
      viewportWidth: preset.width,
      viewportHeight: preset.height,
      rootFontSize: preset.rootFontSize,
    }));
  }

  function updateContextField(field, val) {
    setActivePreset("");
    setContext((prev) => ({ ...prev, [field]: val }));
  }

  const singleResult = useMemo(() => {
    try {
      return { data: convertAllCssUnits(rawValue, fromUnit, context, precision), error: "" };
    } catch {
      return {
        data: null,
        error: t("请输入有效数字（支持正负数与小数）。", "Enter a valid number (integers, decimals, or negative values)."),
      };
    }
  }, [rawValue, fromUnit, context, precision, language]);

  const batchResult = useMemo(() => {
    return convertCssCodeUnits(cssInput, {
      fromUnit: batchFrom,
      toUnit: batchTo,
      precision,
      ignoreThreshold: Number(ignoreThreshold) || 0,
      skipMediaQueries,
      context,
    });
  }, [cssInput, batchFrom, batchTo, precision, ignoreThreshold, skipMediaQueries, context]);

  const quickScale = useMemo(() => buildQuickScaleTable(context, precision), [context, precision]);

  async function handleCopy(text, label) {
    if (!text) return;
    try {
      await copyText(text);
      toast(t(`已复制 ${label || text}`, `Copied ${label || text}`), "success");
    } catch {
      toast(t("复制失败，请手动复制。", "Copy failed. Please copy manually."), "error");
    }
  }

  function swapBatchUnits() {
    setBatchFrom(batchTo);
    setBatchTo(batchFrom);
  }

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="css-unit__mode-tabs" role="tablist" aria-label={t("转换模式", "Conversion modes")}>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "single"}
            className={`css-unit__tab ${mode === "single" ? "css-unit__tab--active" : ""}`}
            onClick={() => setMode("single")}
          >
            {t("单值全单位实时换算", "Single Value Converter")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "batch"}
            className={`css-unit__tab ${mode === "batch" ? "css-unit__tab--active" : ""}`}
            onClick={() => setMode("batch")}
          >
            {t("CSS 代码批量转换 (px ⇄ rem / vw)", "Batch CSS Code Converter")}
          </button>
        </div>

        <section className="css-unit__context-panel">
          <div className="css-unit__context-head">
            <span className="css-unit__context-title">
              <SlidersHorizontal size={15} />
              {t("基准参数设置", "Reference Context")}
            </span>
            <div className="css-unit__presets">
              {VIEWPORT_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`css-unit__preset ${activePreset === preset.id ? "css-unit__preset--active" : ""}`}
                  onClick={() => applyPreset(preset)}
                >
                  {language === "en" ? preset.en : preset.zh}
                </button>
              ))}
            </div>
          </div>

          <div className="css-unit__context-grid">
            <Field label={t("根字号 (html font-size)", "Root Font Size (rem)")} hint="px">
              <Input
                mono
                type="number"
                min="1"
                step="1"
                value={context.rootFontSize}
                onChange={(e) => updateContextField("rootFontSize", e.target.value)}
              />
            </Field>
            <Field label={t("父元素字号 (em / %)", "Parent Font Size (em)")} hint="px">
              <Input
                mono
                type="number"
                min="1"
                step="1"
                value={context.parentFontSize}
                onChange={(e) => updateContextField("parentFontSize", e.target.value)}
              />
            </Field>
            <Field label={t("视口宽度 (vw / rpx)", "Viewport Width (vw)")} hint="px">
              <Input
                mono
                type="number"
                min="1"
                step="1"
                value={context.viewportWidth}
                onChange={(e) => updateContextField("viewportWidth", e.target.value)}
              />
            </Field>
            <Field label={t("视口高度 (vh)", "Viewport Height (vh)")} hint="px">
              <Input
                mono
                type="number"
                min="1"
                step="1"
                value={context.viewportHeight}
                onChange={(e) => updateContextField("viewportHeight", e.target.value)}
              />
            </Field>
            <Field label={t("保留小数位", "Decimals")}>
              <Select value={precision} onChange={(e) => setPrecision(Number(e.target.value))}>
                {[0, 2, 3, 4, 6].map((d) => (
                  <option key={d} value={d}>
                    {t(`最多 ${d} 位`, `Up to ${d}`)}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        </section>

        {mode === "single" ? (
          <>
            <div className="css-unit__input-bar">
              <Field label={t("输入数值", "Input Value")} className="css-unit__value-field">
                <Input
                  mono
                  value={rawValue}
                  onChange={(e) => setRawValue(e.target.value)}
                  placeholder="16"
                />
              </Field>
              <Field label={t("输入单位", "Source Unit")} className="css-unit__unit-field">
                <Select value={fromUnit} onChange={(e) => setFromUnit(e.target.value)}>
                  {CSS_UNITS.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.label} — {language === "en" ? u.en : u.zh}
                    </option>
                  ))}
                </Select>
              </Field>
              <div className="css-unit__quick-actions">
                <Button variant="secondary" size="sm" onClick={() => { setRawValue("24"); setFromUnit("px"); }}>
                  <FlaskConical size={14} />
                  {t("示例 24px", "24px")}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setRawValue("")}>
                  <Eraser size={14} />
                  {t("清空", "Clear")}
                </Button>
              </div>
            </div>

            {singleResult.error ? <p className="local-tool__error">{singleResult.error}</p> : null}

            <div className="css-unit__cards">
              {(singleResult.data?.values || []).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`css-unit__card ${item.id === fromUnit ? "css-unit__card--source" : ""}`}
                  onClick={() => handleCopy(item.cssText, item.cssText)}
                  title={t("点击复制 CSS 数值", "Click to copy CSS value")}
                >
                  <div className="css-unit__card-head">
                    <span className="css-unit__card-unit">{item.label}</span>
                    <span className="css-unit__card-name">{language === "en" ? item.en : item.zh}</span>
                  </div>
                  <div className="css-unit__card-value">{item.cssText}</div>
                </button>
              ))}
            </div>

            <section className="local-tool__section">
              <h3>{t("常用字号与间距速查表（点击单元格复制）", "Common Font & Spacing Reference (Click to Copy)")}</h3>
              <div className="local-tool__table-scroll">
                <table className="local-tool__table css-unit__table">
                  <thead>
                    <tr>
                      <th>px</th>
                      <th>rem</th>
                      <th>em</th>
                      <th>vw</th>
                      <th>rpx</th>
                      <th>pt</th>
                    </tr>
                  </thead>
                  <tbody>
                    {quickScale.map((row) => (
                      <tr key={row.px}>
                        {["px", "rem", "em", "vw", "rpx", "pt"].map((col) => (
                          <td key={col}>
                            <button
                              type="button"
                              className="css-unit__cell-btn"
                              onClick={() => handleCopy(row[col], row[col])}
                            >
                              <code>{row[col]}</code>
                            </button>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        ) : (
          <>
            <div className="css-unit__batch-toolbar">
              <div className="css-unit__batch-pair">
                <Field label={t("源单位", "From")}>
                  <Select value={batchFrom} onChange={(e) => setBatchFrom(e.target.value)}>
                    {BATCH_UNITS.map((u) => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </Select>
                </Field>
                <Button variant="secondary" size="sm" onClick={swapBatchUnits} title={t("对换单位", "Swap")}>
                  <ArrowLeftRight size={15} />
                </Button>
                <Field label={t("目标单位", "To")}>
                  <Select value={batchTo} onChange={(e) => setBatchTo(e.target.value)}>
                    {BATCH_UNITS.map((u) => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </Select>
                </Field>
              </div>

              <Field label={t("忽略阈值（如 1 表示保留 1px）", "Ignore Threshold (e.g. keep 1px)")}>
                <Input
                  mono
                  type="number"
                  min="0"
                  step="0.5"
                  value={ignoreThreshold}
                  onChange={(e) => setIgnoreThreshold(e.target.value)}
                />
              </Field>

              <label className="css-unit__checkbox">
                <input
                  type="checkbox"
                  checked={skipMediaQueries}
                  onChange={(e) => setSkipMediaQueries(e.target.checked)}
                />
                <span>{t("跳过 @media 媒体查询断点", "Skip @media breakpoints")}</span>
              </label>
            </div>

            <div className="css-unit__batch-status">
              <Badge tone="success">
                {t(`已转换 ${batchResult.replacedCount} 处`, `${batchResult.replacedCount} converted`)}
              </Badge>
              <Badge>
                {t(`已忽略 ${batchResult.skippedCount} 处（0 值或低于阈值）`, `${batchResult.skippedCount} skipped`)}
              </Badge>
              <div className="css-unit__batch-actions">
                <Button variant="secondary" size="sm" onClick={() => setCssInput(CSS_BATCH_SAMPLE)}>
                  <FlaskConical size={14} />
                  {t("加载示例", "Load Sample")}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setCssInput("")}>
                  <Eraser size={14} />
                  {t("清空", "Clear")}
                </Button>
                <Button variant="primary" size="sm" onClick={() => handleCopy(batchResult.output, t("转换后的 CSS", "converted CSS"))}>
                  <Copy size={14} />
                  {t("复制结果", "Copy Output")}
                </Button>
              </div>
            </div>

            <div className="local-tool__editors">
              <Field label={t("原始 CSS / SCSS / Less 代码", "Source CSS / SCSS / Less")}>
                <Textarea
                  mono
                  size="lg"
                  className="local-tool__code"
                  value={cssInput}
                  onChange={(e) => setCssInput(e.target.value)}
                  placeholder={t("粘贴 CSS 样式代码...", "Paste CSS code...")}
                />
              </Field>
              <Field label={t(`转换结果 (${batchFrom} → ${batchTo})`, `Converted CSS (${batchFrom} → ${batchTo})`)}>
                <Textarea
                  mono
                  size="lg"
                  readOnly
                  className="local-tool__code"
                  value={batchResult.output}
                />
              </Field>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
