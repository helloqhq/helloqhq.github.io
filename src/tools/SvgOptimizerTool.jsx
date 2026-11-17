import { useEffect, useRef, useState } from "react";
import { Copy, Download, FlaskConical, Minimize2, Upload } from "lucide-react";
import { Button, Card, CardContent, Field, Input, Select, StatGrid, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import { localError, useLocalJob } from "./useLocalJob";
import "./local-tools.css";
import "./asset-tools.css";

const EXAMPLE = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="180" viewBox="0 0 240 180">
  <title>Local SVG example</title>
  <!-- A vector illustration -->
  <defs>
    <linearGradient id="paint" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#e0e7ff" />
      <stop offset="1" stop-color="#a5b4fc" />
    </linearGradient>
  </defs>
  <rect x="20.0000" y="20.0000" width="200.0000" height="140.0000" rx="24.0000" fill="url(#paint)" />
  <path d="M 65.0000 110.0000 L 105.0000 65.0000 L 135.0000 100.0000 L 157.0000 80.0000 L 185.0000 110.0000 Z" fill="#6366ff" />
  <circle cx="164.0000" cy="57.0000" r="10.0000" fill="#ffffff" />
</svg>`;
const createWorker = () => new Worker(new URL("./svg-optimize.worker.js", import.meta.url), { type: "module" });

export function SvgOptimizerTool({ language }) {
  const t = (zh, en) => language === "en" ? en : zh;
  const toast = useToast();
  const job = useLocalJob(createWorker);
  const [input, setInput] = useState("");
  const [precision, setPrecision] = useState("4");
  const [fileError, setFileError] = useState("");
  const [reading, setReading] = useState(false);
  const [filename, setFilename] = useState("optimized.svg");
  const revision = useRef(0);
  useEffect(() => () => { revision.current++; }, []);
  function change(value) {
    revision.current++;
    setReading(false);
    setFileError("");
    setInput(value);
    job.reset();
  }
  async function load(file) {
    if (!file) return;
    change("");
    setFilename("optimized.svg");
    if (!/\.svg$/i.test(file.name) || file.size > 800000) {
      setFileError(t("请选择不超过 800 KB 的 SVG 文件（内容最多 200,000 字符）。", "Choose an SVG file up to 800 KB (up to 200,000 characters)."));
      return;
    }
    const id = revision.current;
    setReading(true);
    try {
      const text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
      if (id !== revision.current) return;
      if (text.length > 200000) throw new Error("LIMIT");
      setInput(text);
      setFilename(`${file.name.replace(/\.svg$/i, "")}-optimized.svg`);
    } catch {
      if (id === revision.current) setFileError(t("无法读取：请使用有效的 UTF-8 SVG，最多 200,000 字符。", "Cannot read this file. Use valid UTF-8 SVG, up to 200,000 characters."));
    } finally {
      if (id === revision.current) setReading(false);
    }
  }
  async function copy() {
    try {
      await copyText(job.result.output);
      toast(t("已复制 SVG", "SVG copied"), "success");
    } catch {
      toast(t("复制失败，请手动复制。", "Copy failed. Please copy manually."), "error");
    }
  }
  const result = job.result;
  const error = fileError || localError(job.error, language);
  return (
    <Card>
      <CardContent className="local-tool__content asset-tool">
        <div className="asset-tool__toolbar">
          <Field label={t("导入 SVG", "Import SVG")} htmlFor="svg-file"><Input id="svg-file" type="file" accept=".svg,image/svg+xml" onChange={(event) => { load(event.target.files?.[0]); event.target.value = ""; }} /></Field>
          <Field label={t("数值精度", "Numeric precision")} htmlFor="svg-precision"><Select id="svg-precision" value={precision} onChange={(event) => { setPrecision(event.target.value); job.reset(); }}>{[2, 3, 4, 5, 6].map((value) => <option key={value} value={value}>{t(`${value} 位小数`, `${value} decimal places`)}</option>)}</Select></Field>
        </div>
        <div className="button-row">
          <Button disabled={reading || job.busy} onClick={() => { setFileError(""); job.run({ input, precision: Number(precision), language }); }}><Minimize2 size={16} />{t("压缩 SVG", "Optimize SVG")}</Button>
          {job.busy ? <Button variant="outline" onClick={job.reset}>{t("取消", "Cancel")}</Button> : null}
          <Button variant="outline" onClick={() => { change(EXAMPLE); setFilename("optimized.svg"); }}><FlaskConical size={16} />{t("示例", "Example")}</Button>
          <Button variant="ghost" onClick={() => { change(""); setFilename("optimized.svg"); }}>{t("清空", "Clear")}</Button>
        </div>
        <p role="status" className={error ? "local-tool__error" : result ? "local-tool__success" : "local-tool__note"}>{error || (reading ? t("正在读取文件…", "Reading file…") : job.busy ? t("正在本地压缩，可随时取消…", "Optimizing locally. You can cancel at any time…") : result ? t("压缩完成，请对照预览后下载。", "Done. Compare previews before downloading.") : t("粘贴源码或拖入 SVG 文件，最多 200,000 字符。", "Paste source or drop an SVG file, up to 200,000 characters."))}</p>
        <div className="local-tool__editors" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); load(event.dataTransfer.files?.[0]); }} aria-busy={job.busy || reading}>
          <Field label={t("SVG 源码", "SVG source")} htmlFor="svg-input"><Textarea id="svg-input" mono className="asset-tool__code" value={input} onChange={(event) => change(event.target.value)} placeholder={t("粘贴完整 SVG…", "Paste a complete SVG…")} spellCheck={false} /></Field>
          <Field label={t("压缩结果（只读）", "Optimized SVG (read only)")} htmlFor="svg-output"><Textarea id="svg-output" mono className="asset-tool__code" value={result?.output || ""} readOnly placeholder={t("压缩结果将显示在这里", "Optimized source appears here")} /></Field>
        </div>
        {result ? <>
          <StatGrid compact items={[{ label: t("压缩前", "Before"), value: `${result.before.toLocaleString()} B` }, { label: t("压缩后", "After"), value: `${result.after.toLocaleString()} B` }, { label: result.saved >= 0 ? t("减少", "Reduced by") : t("增加", "Increased by"), value: `${Math.abs(result.saved / result.before * 100).toFixed(1)}%` }]} />
          <div className="local-tool__editors">
            {[[t("原始预览", "Original preview"), input], [t("压缩后预览", "Optimized preview"), result.output]].map(([label, svg]) => <figure className="asset-tool__figure" key={label}><figcaption>{label}</figcaption><div className="asset-tool__preview asset-tool__preview--checker"><img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} alt={label} /></div></figure>)}
          </div>
          <div className="button-row"><Button onClick={() => downloadTextFile(filename, result.output, "image/svg+xml;charset=utf-8")}><Download size={16} />{t("下载 SVG", "Download SVG")}</Button><Button variant="outline" onClick={copy}><Copy size={16} />{t("复制源码", "Copy SVG")}</Button></div>
        </> : null}
        <p className="local-tool__note"><Upload size={14} aria-hidden="true" /> {t("文件仅在浏览器处理，不上传。保留 viewBox、ID、标题和描述；数值四舍五入可能影响细节。仅支持静态、自包含矢量 SVG，不支持脚本、动画、外部/嵌入资源及 CSS @规则。", "Files stay in your browser. Retains viewBox, IDs, titles and descriptions; rounding may affect fine details. Static, self-contained vector SVG only: no scripts, animation, external/embedded resources or CSS at-rules.")}</p>
      </CardContent>
    </Card>
  );
}
