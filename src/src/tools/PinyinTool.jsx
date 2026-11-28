import { useMemo, useState } from "react";
import { pinyin } from "pinyin-pro";
import { Copy, Download, FlaskConical, Table2 } from "lucide-react";
import { Button, Card, CardContent, Field, Select, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import "./local-tools.css";
import "./chinese-text-tools.css";

const MAX_LENGTH = 20000;
const TABLE_LIMIT = 1000;
const EXAMPLE = "汉字转拼音工具，支持多音字智能识别。重庆银行行长说：音乐让人快乐。";
const HAN_PATTERN = /\p{Script=Han}/u;

export function PinyinTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const [input, setInput] = useState("");
  const [toneType, setToneType] = useState("symbol");
  const [pattern, setPattern] = useState("full");
  const [nonZh, setNonZh] = useState("keep");
  const [showTable, setShowTable] = useState(false);

  const result = useMemo(() => {
    if (!input) return { output: "", cells: [], truncated: false };
    if (input.length > MAX_LENGTH) return { error: true, output: "", cells: [], truncated: false };
    const options = {
      toneType,
      nonZh: nonZh === "remove" ? "removed" : "consecutive",
    };
    if (pattern === "initial") options.pattern = "initial";
    const output = pinyin(input, options);
    let cells = [];
    let truncated = false;
    if (showTable) {
      const chars = Array.from(input).filter((ch) => HAN_PATTERN.test(ch));
      const readings = pinyin(input, { toneType, type: "array", nonZh: "removed" });
      truncated = chars.length > TABLE_LIMIT;
      cells = chars.slice(0, TABLE_LIMIT).map((char, index) => ({
        char,
        value: readings[index] ?? "",
      }));
    }
    return { output, cells, truncated };
  }, [input, toneType, pattern, nonZh, showTable]);

  async function copy() {
    try {
      await copyText(result.output);
      toast(t("已复制结果", "Result copied"), "success");
    } catch {
      toast(t("复制失败，请手动复制。", "Copy failed. Please copy manually."), "error");
    }
  }

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="local-tool__controls">
          <Field label={t("声调样式", "Tone style")} htmlFor="pinyin-tone">
            <Select id="pinyin-tone" value={toneType} onChange={(e) => setToneType(e.target.value)}>
              <option value="symbol">{t("声调符号（hàn yǔ）", "Tone marks (hàn yǔ)")}</option>
              <option value="num">{t("数字声调（han4 yu3）", "Tone numbers (han4 yu3)")}</option>
              <option value="none">{t("不带声调（han yu）", "No tones (han yu)")}</option>
            </Select>
          </Field>
          <Field label={t("输出内容", "Output")} htmlFor="pinyin-pattern">
            <Select id="pinyin-pattern" value={pattern} onChange={(e) => setPattern(e.target.value)}>
              <option value="full">{t("完整拼音", "Full pinyin")}</option>
              <option value="initial">{t("仅声母", "Initials only")}</option>
            </Select>
          </Field>
          <Field label={t("非汉字字符", "Non-Chinese text")} htmlFor="pinyin-nonzh">
            <Select id="pinyin-nonzh" value={nonZh} onChange={(e) => setNonZh(e.target.value)}>
              <option value="keep">{t("原样保留", "Keep as is")}</option>
              <option value="remove">{t("移除", "Remove")}</option>
            </Select>
          </Field>
        </div>
        <div className="button-row">
          <Button variant="outline" onClick={() => setShowTable((value) => !value)}>
            <Table2 size={16} />
            {showTable ? t("隐藏逐字对照", "Hide character table") : t("逐字对照", "Character table")}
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
          className={result.error ? "local-tool__error" : result.output ? "local-tool__success" : "local-tool__note"}
        >
          {result.error
            ? t("内容超过 20,000 字符，请分段转换。", "Input exceeds 20,000 characters. Convert in smaller parts.")
            : result.output
              ? t("转换完成，可复制或下载结果。", "Converted. Copy or download the result.")
              : t(
                  "输入汉字，拼音实时生成。多音字按词组语境自动匹配。",
                  "Type Chinese text. Pinyin updates live, with context-aware polyphone handling.",
                )}
        </p>
        <div className="local-tool__editors">
          <Field label={t("汉字输入", "Chinese input")} htmlFor="pinyin-input">
            <Textarea
              id="pinyin-input"
              className="cn-tools__textarea"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("输入或粘贴汉字文本…", "Type or paste Chinese text…")}
            />
          </Field>
          <Field label={t("拼音结果（只读）", "Pinyin result (read only)")} htmlFor="pinyin-output">
            <Textarea
              id="pinyin-output"
              className="cn-tools__textarea"
              mono
              value={result.output}
              readOnly
              placeholder={t("拼音结果将显示在这里", "Pinyin appears here")}
            />
          </Field>
        </div>
        {showTable && result.cells.length > 0 && (
          <div className="local-tool__section">
            <h2>{t("逐字对照", "Character by character")}</h2>
            <div className="cn-tools__pinyin-grid">
              {result.cells.map((cell, index) => (
                <span className="cn-tools__pinyin-cell" key={`${cell.char}-${index}`}>
                  <span className="cn-tools__pinyin-char">{cell.char}</span>
                  <span className="cn-tools__pinyin-value">{cell.value}</span>
                </span>
              ))}
            </div>
            {result.truncated && (
              <p className="local-tool__note">
                {t(
                  `逐字对照仅展示前 ${TABLE_LIMIT} 个汉字，完整结果请复制上方输出。`,
                  `The table shows the first ${TABLE_LIMIT} characters. Copy the output above for the full result.`,
                )}
              </p>
            )}
          </div>
        )}
        <div className="button-row">
          <Button variant="outline" disabled={!result.output} onClick={copy}>
            <Copy size={16} />
            {t("复制结果", "Copy result")}
          </Button>
          <Button
            variant="outline"
            disabled={!result.output}
            onClick={() =>
              downloadTextFile("pinyin.txt", result.output, "text/plain;charset=utf-8")
            }
          >
            <Download size={16} />
            {t("下载 TXT", "Download TXT")}
          </Button>
        </div>
        <p className="local-tool__note">
          {t(
            "基于 pinyin-pro 词库在浏览器本地转换，按词组语境识别多音字（如“重庆 chóng”“银行 háng”），不上传内容。人名、地名等特殊读音建议人工复核。",
            "Powered by pinyin-pro running locally, with phrase-context polyphone detection. Special readings in names and places should be reviewed manually.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}