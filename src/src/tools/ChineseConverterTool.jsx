import { useEffect, useRef, useState } from "react";
import { ArrowRightLeft, Copy, Download, FlaskConical } from "lucide-react";
import { Button, Card, CardContent, Field, Select, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import "./local-tools.css";
import "./chinese-text-tools.css";

const MAX_LENGTH = 100000;
const EXAMPLE =
  "今天的天气很好，我们一起去公园散步。网络连接正常，内存占用不高。头发长了，后面的事情里面再说。";

const DIRECTIONS = [
  { id: "s2t", zh: "简体 → 繁体（通用）", en: "Simplified → Traditional" },
  { id: "s2hk", zh: "简体 → 繁体（港澳）", en: "Simplified → Traditional (HK)" },
  { id: "t2s", zh: "繁体 → 简体", en: "Traditional → Simplified" },
];

export function ChineseConverterTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const [input, setInput] = useState("");
  const [direction, setDirection] = useState("s2t");
  const [output, setOutput] = useState("");
  const [status, setStatus] = useState("idle");
  const converters = useRef({});
  const version = useRef(0);

  useEffect(() => {
    const current = ++version.current;
    if (!input) {
      setOutput("");
      setStatus("idle");
      return;
    }
    if (input.length > MAX_LENGTH) {
      setOutput("");
      setStatus("too-long");
      return;
    }
    setStatus(converters.current[direction] ? "converting" : "loading");
    const timer = setTimeout(async () => {
      try {
        let convert = converters.current[direction];
        if (!convert) {
          const OpenCC = await import("opencc-js/core");
          const preset =
            direction === "t2s"
              ? await import("opencc-js/preset/t2cn")
              : await import("opencc-js/preset/cn2t");
          const builder = OpenCC.ConverterBuilder(preset);
          convert =
            direction === "t2s"
              ? builder({ from: "tw", to: "cn" })
              : direction === "s2hk"
                ? builder({ from: "cn", to: "hk" })
                : builder({ from: "cn", to: "tw" });
          converters.current[direction] = convert;
        }
        if (version.current !== current) return;
        setOutput(convert(input));
        setStatus("ready");
      } catch {
        if (version.current === current) setStatus("error");
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [input, direction]);

  function swap() {
    if (!output) return;
    setInput(output);
    setDirection(direction === "t2s" ? "s2t" : "t2s");
  }

  async function copy() {
    try {
      await copyText(output);
      toast(t("已复制结果", "Result copied"), "success");
    } catch {
      toast(t("复制失败，请手动复制。", "Copy failed. Please copy manually."), "error");
    }
  }

  const statusText =
    status === "too-long"
      ? t("内容超过 100,000 字符，请分段转换。", "Input exceeds 100,000 characters. Convert in smaller parts.")
      : status === "error"
        ? t("转换失败，请刷新页面重试。", "Conversion failed. Reload the page and try again.")
        : status === "loading"
          ? t("正在加载转换词库…", "Loading conversion dictionaries…")
          : status === "converting"
            ? t("正在转换…", "Converting…")
            : status === "ready"
              ? t("转换完成，可复制或下载结果。", "Converted. Copy or download the result.")
              : t(
                  "输入或粘贴文本，转换实时完成，内容不会上传。",
                  "Type or paste text. Conversion runs locally as you type.",
                );

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="local-tool__controls">
          <Field label={t("转换方向", "Direction")} htmlFor="cn-convert-direction">
            <Select
              id="cn-convert-direction"
              value={direction}
              onChange={(e) => setDirection(e.target.value)}
            >
              {DIRECTIONS.map((item) => (
                <option key={item.id} value={item.id}>
                  {t(item.zh, item.en)}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <div className="button-row">
          <Button variant="outline" disabled={!output} onClick={swap}>
            <ArrowRightLeft size={16} />
            {t("交换并反向转换", "Swap and reverse")}
          </Button>
          <Button variant="outline" onClick={() => setInput(EXAMPLE)}>
            <FlaskConical size={16} />
            {t("示例", "Example")}
          </Button>
          <Button variant="ghost" onClick={() => setInput("")}>
            {t("清空", "Clear")}
          </Button>
        </div>
        <p
          role="status"
          className={
            status === "too-long" || status === "error"
              ? "local-tool__error"
              : status === "ready"
                ? "local-tool__success"
                : "local-tool__note"
          }
        >
          {statusText}
        </p>
        <div className="local-tool__editors">
          <Field label={t("原文", "Source text")} htmlFor="cn-convert-input">
            <Textarea
              id="cn-convert-input"
              className="cn-tools__textarea"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("输入简体或繁体中文…", "Enter Simplified or Traditional Chinese…")}
            />
          </Field>
          <Field label={t("转换结果（只读）", "Result (read only)")} htmlFor="cn-convert-output">
            <Textarea
              id="cn-convert-output"
              className="cn-tools__textarea"
              value={output}
              readOnly
              placeholder={t("转换结果将显示在这里", "Converted text appears here")}
            />
          </Field>
        </div>
        <p className="cn-tools__meta">
          {t(`输入 ${input.length} 字符`, `${input.length} characters in`)}
          {" · "}
          {t(`输出 ${output.length} 字符`, `${output.length} characters out`)}
        </p>
        <div className="button-row">
          <Button variant="outline" disabled={!output} onClick={copy}>
            <Copy size={16} />
            {t("复制结果", "Copy result")}
          </Button>
          <Button
            variant="outline"
            disabled={!output}
            onClick={() =>
              downloadTextFile("converted.txt", output, "text/plain;charset=utf-8")
            }
          >
            <Download size={16} />
            {t("下载 TXT", "Download TXT")}
          </Button>
        </div>
        <p className="local-tool__note">
          {t(
            "基于 OpenCC 词库在浏览器本地转换，支持词组级别的一简对多繁处理（如“头发→頭髮”“后面→後面”）。转换在本地完成，不上传内容；专有名词和人名建议人工复核。",
            "Powered by OpenCC dictionaries running locally in your browser, with phrase-level handling of one-to-many mappings. Nothing is uploaded; review proper nouns and names manually.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}