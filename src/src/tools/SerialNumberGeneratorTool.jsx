import { useState } from "react";
import { Copy, Download, RefreshCw } from "lucide-react";
import { Badge, Button, Card, CardContent, Field, Input, Select, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import {
  CHARSETS,
  exportSerialList,
  generateRandomCodes,
  generateSequentialSerials,
} from "../lib/serial-number";
import "./local-tools.css";
import "./bejson-batch8.css";

export function SerialNumberGeneratorTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();

  const [mode, setMode] = useState("sequential");
  // Sequential options
  const [seqPrefix, setSeqPrefix] = useState("ORD-{YYYY}{MM}{DD}-");
  const [seqSuffix, setSeqSuffix] = useState("");
  const [seqStart, setSeqStart] = useState("1");
  const [seqStep, setSeqStep] = useState("1");
  const [seqPad, setSeqPad] = useState("6");
  const [seqCount, setSeqCount] = useState("20");
  const [appendLuhn, setAppendLuhn] = useState(false);

  // Random promo / license code options
  const [pattern, setPattern] = useState("XXXX-XXXX-XXXX-XXXX");
  const [randPrefix, setRandPrefix] = useState("VIP-");
  const [randSuffix, setRandSuffix] = useState("");
  const [charsetId, setCharsetId] = useState("safeUpper");
  const [customChars, setCustomChars] = useState("ABCDEFGHJKLMNPQRSTUVWXYZ23456789");
  const [randCount, setRandCount] = useState("20");
  const [uniqueOnly, setUniqueOnly] = useState(true);

  const [items, setItems] = useState(() =>
    generateSequentialSerials({ prefix: "ORD-{YYYY}{MM}{DD}-", start: 1, step: 1, count: 20, padWidth: 6 }),
  );

  function handleGenerate(nextMode = mode) {
    try {
      if (nextMode === "sequential") {
        const list = generateSequentialSerials({
          prefix: seqPrefix,
          suffix: seqSuffix,
          start: Number(seqStart),
          step: Number(seqStep),
          padWidth: Number(seqPad),
          count: Number(seqCount),
          appendLuhn,
        });
        setItems(list);
      } else {
        const list = generateRandomCodes({
          pattern,
          prefix: randPrefix,
          suffix: randSuffix,
          charsetId,
          customChars,
          count: Number(randCount),
          unique: uniqueOnly,
        });
        setItems(list);
      }
      toast(t("已重新生成序列号", "Generated codes"), "success");
    } catch {
      toast(t("参数无效，请检查字符集或规则配置。", "Invalid options. Check charset and pattern."), "error");
    }
  }

  async function handleCopy() {
    if (items.length === 0) return;
    try {
      await copyText(items.join("\n"));
      toast(t(`已复制 ${items.length} 条序列号`, `Copied ${items.length} items`), "success");
    } catch {
      toast(t("复制失败", "Copy failed"), "error");
    }
  }

  function handleExport(fmt) {
    if (items.length === 0) return;
    const content = exportSerialList(items, fmt);
    const mime = fmt === "csv" ? "text/csv;charset=utf-8" : fmt === "json" ? "application/json;charset=utf-8" : "text/plain;charset=utf-8";
    downloadTextFile(`serial-numbers.${fmt}`, `${content}\n`, mime);
    toast(t(`已导出 serial-numbers.${fmt}`, `Exported serial-numbers.${fmt}`), "success");
  }

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="b8-tabs">
          <button
            type="button"
            className={`b8-tab ${mode === "sequential" ? "b8-tab--active" : ""}`}
            onClick={() => {
              setMode("sequential");
              handleGenerate("sequential");
            }}
          >
            {t("递增流水号 / 订单号", "Sequential Serial / Order IDs")}
          </button>
          <button
            type="button"
            className={`b8-tab ${mode === "random" ? "b8-tab--active" : ""}`}
            onClick={() => {
              setMode("random");
              handleGenerate("random");
            }}
          >
            {t("随机激活码 / 兑换码 / 卡密", "Random License / Promo Codes")}
          </button>
        </div>

        {mode === "sequential" ? (
          <>
            <div className="b8-grid-3">
              <Field label={t("前缀模板", "Prefix Template")} hint="{YYYY} {YY} {MM} {DD} {HH} {mm}">
                <Input mono value={seqPrefix} onChange={(e) => setSeqPrefix(e.target.value)} />
              </Field>
              <Field label={t("后缀模板（可选）", "Suffix (Optional)")}>
                <Input mono value={seqSuffix} onChange={(e) => setSeqSuffix(e.target.value)} />
              </Field>
              <Field label={t("生成数量 (1–10000)", "Count (1–10000)")}>
                <Input mono type="number" min="1" max="10000" value={seqCount} onChange={(e) => setSeqCount(e.target.value)} />
              </Field>
            </div>
            <div className="b8-grid-3">
              <Field label={t("起始编号", "Start Number")}>
                <Input mono type="number" value={seqStart} onChange={(e) => setSeqStart(e.target.value)} />
              </Field>
              <Field label={t("递增步长", "Step")}>
                <Input mono type="number" value={seqStep} onChange={(e) => setSeqStep(e.target.value)} />
              </Field>
              <Field label={t("数字补零位数", "Zero-Pad Width")}>
                <Input mono type="number" min="0" max="20" value={seqPad} onChange={(e) => setSeqPad(e.target.value)} />
              </Field>
            </div>
            <div className="b8-checkbox-row">
              <label className="b8-checkbox">
                <input type="checkbox" checked={appendLuhn} onChange={(e) => setAppendLuhn(e.target.checked)} />
                {t("末尾附加 Luhn 校验位（防人工录入错误）", "Append Luhn check digit")}
              </label>
            </div>
          </>
        ) : (
          <>
            <div className="b8-grid-3">
              <Field label={t("编码格式掩码", "Pattern Mask")} hint={t("X=字符集, #=数字, @=大写, a=小写", "X=charset, #=digit, @=upper, a=lower")}>
                <Input mono value={pattern} onChange={(e) => setPattern(e.target.value)} />
              </Field>
              <Field label={t("前缀（支持日期占位）", "Prefix")}>
                <Input mono value={randPrefix} onChange={(e) => setRandPrefix(e.target.value)} />
              </Field>
              <Field label={t("后缀", "Suffix")}>
                <Input mono value={randSuffix} onChange={(e) => setRandSuffix(e.target.value)} />
              </Field>
            </div>
            <div className="b8-grid-3">
              <Field label={t("随机字符集 (X)", "Character Set (X)")}>
                <Select value={charsetId} onChange={(e) => setCharsetId(e.target.value)}>
                  {Object.entries(CHARSETS).map(([id, cfg]) => (
                    <option key={id} value={id}>{language === "en" ? cfg.en : cfg.zh}</option>
                  ))}
                  <option value="custom">{t("自定义字符集", "Custom Characters")}</option>
                </Select>
              </Field>
              {charsetId === "custom" ? (
                <Field label={t("自定义字符列表", "Custom Characters")}>
                  <Input mono value={customChars} onChange={(e) => setCustomChars(e.target.value)} />
                </Field>
              ) : (
                <div style={{ display: "flex", alignItems: "flex-end" }}>
                  <p className="local-tool__note">{t("使用浏览器加密随机源 (CSPRNG) 生成。", "Generated via Web Crypto CSPRNG.")}</p>
                </div>
              )}
              <Field label={t("生成数量 (1–10000)", "Count (1–10000)")}>
                <Input mono type="number" min="1" max="10000" value={randCount} onChange={(e) => setRandCount(e.target.value)} />
              </Field>
            </div>
            <div className="b8-checkbox-row">
              <label className="b8-checkbox">
                <input type="checkbox" checked={uniqueOnly} onChange={(e) => setUniqueOnly(e.target.checked)} />
                {t("严格去重（保证本批无重复）", "Ensure unique codes")}
              </label>
            </div>
          </>
        )}

        <div className="b8-actions">
          <Button onClick={() => handleGenerate()}>
            <RefreshCw size={15} />
            {t("立即生成", "Generate")}
          </Button>
          <Button variant="secondary" onClick={handleCopy} disabled={items.length === 0}>
            <Copy size={14} />
            {t("复制全部", "Copy All")}
          </Button>
          <Button variant="secondary" onClick={() => handleExport("txt")} disabled={items.length === 0}>
            <Download size={14} />
            TXT
          </Button>
          <Button variant="secondary" onClick={() => handleExport("csv")} disabled={items.length === 0}>
            <Download size={14} />
            CSV
          </Button>
          <Button variant="secondary" onClick={() => handleExport("json")} disabled={items.length === 0}>
            <Download size={14} />
            JSON
          </Button>
          <Badge>{t(`共 ${items.length} 条`, `${items.length} generated`)}</Badge>
        </div>

        <Textarea mono className="local-tool__code" readOnly value={items.join("\n")} />
      </CardContent>
    </Card>
  );
}
