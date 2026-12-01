import { useState } from "react";
import { ArrowRightLeft, Copy, Eraser, FlaskConical } from "lucide-react";
import { Button, Card, CardContent, Field, Select, StatGrid, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import { hexToText, textToHex } from "../lib/hex-codec";
import "./local-tools.css";

const SAMPLE_TEXT = "U途工具 Hex 编码测试 2026!";

export function HexCodecTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();

  const [input, setInput] = useState(SAMPLE_TEXT);
  const [output, setOutput] = useState("");
  const [charset, setCharset] = useState("utf-8");
  const [separator, setSeparator] = useState(" ");
  const [prefix, setPrefix] = useState("");
  const [uppercase, setUppercase] = useState(true);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  function encode() {
    try {
      const res = textToHex(input, { charset, separator, prefix, uppercase });
      setOutput(res.hex);
      setStats({ bytes: res.byteCount, chars: res.charCount, charset: res.charset.toUpperCase() });
      setError("");
      toast(t("已编码为十六进制", "Encoded to Hex"), "success");
    } catch (err) {
      setError(err.message);
      toast(err.message, "error");
    }
  }

  function decode() {
    try {
      const res = hexToText(input, { charset });
      setOutput(res.text);
      setStats({ bytes: res.byteCount, chars: res.charCount, charset: res.charset.toUpperCase() });
      setError("");
      toast(t("已解码为文本", "Decoded to text"), "success");
    } catch (err) {
      setError(err.message);
      toast(err.message, "error");
    }
  }

  function swap() {
    if (!output) return;
    setInput(output);
    setOutput("");
    setError("");
  }

  return (
    <Card className="workspace-card--compact">
      <CardContent className="local-tool__content">
        <div className="local-tool__controls">
          <Field label={t("字符编码", "Charset")}>
            <Select value={charset} onChange={(e) => setCharset(e.target.value)}>
              <option value="utf-8">UTF-8</option>
              <option value="gbk">GBK (CP936)</option>
              <option value="latin1">ISO-8859-1 (Latin1)</option>
            </Select>
          </Field>
          <Field label={t("字节分隔符", "Separator")}>
            <Select value={separator} onChange={(e) => setSeparator(e.target.value)}>
              <option value=" ">{t("空格 (48 65 6C)", "Space (48 65 6C)")}</option>
              <option value="">{t("无分隔 (48656C)", "None (48656C)")}</option>
              <option value=", ">{t("逗号 (, )", "Comma (, )")}</option>
              <option value=":">{t("冒号 (:)", "Colon (:)")}</option>
            </Select>
          </Field>
          <Field label={t("前缀与大小写", "Prefix & Case")}>
            <Select
              value={`${prefix}|${uppercase ? "upper" : "lower"}`}
              onChange={(e) => {
                const [p, c] = e.target.value.split("|");
                setPrefix(p);
                setUppercase(c === "upper");
              }}
            >
              <option value="|upper">{t("无前缀 大写 (FF)", "No prefix UPPER (FF)")}</option>
              <option value="|lower">{t("无前缀 小写 (ff)", "No prefix lower (ff)")}</option>
              <option value="0x|upper">{t("0x 前缀 (0xFF)", "0x prefix (0xFF)")}</option>
              <option value="\x|lower">{t("\\x 转义 (\\xff)", "\\x escape (\\xff)")}</option>
            </Select>
          </Field>
        </div>

        <div className="button-row">
          <Button onClick={encode}>{t("文本 → Hex", "Text → Hex")}</Button>
          <Button variant="secondary" onClick={decode}>{t("Hex → 文本", "Hex → Text")}</Button>
          <Button variant="outline" disabled={!output} onClick={swap}>
            <ArrowRightLeft size={15} />
            {t("交换输入输出", "Swap")}
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setInput(SAMPLE_TEXT);
              setError("");
            }}
          >
            <FlaskConical size={15} />
            {t("示例", "Example")}
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setInput("");
              setOutput("");
              setStats(null);
              setError("");
            }}
          >
            <Eraser size={15} />
            {t("清空", "Clear")}
          </Button>
        </div>

        {error ? <p role="status" className="local-tool__error">{error}</p> : null}

        {stats ? (
          <StatGrid
            compact
            items={[
              { label: t("字节数", "Bytes"), value: stats.bytes },
              { label: t("字符数", "Characters"), value: stats.chars },
              { label: t("字符集", "Charset"), value: stats.charset },
            ]}
          />
        ) : null}

        <div className="local-tool__editors">
          <Field label={t("输入文本或十六进制串", "Input text or Hex string")} htmlFor="hex-codec-input">
            <Textarea
              id="hex-codec-input"
              mono
              className="local-tool__code"
              spellCheck={false}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("输入文本或 48 65 6C 6C 6F / 0x48 0x65…", "Enter text or 48 65 6C 6C 6F / 0x48…")}
            />
          </Field>
          <Field label={t("转换结果（只读）", "Output (read only)")} htmlFor="hex-codec-output">
            <Textarea
              id="hex-codec-output"
              mono
              readOnly
              className="local-tool__code"
              spellCheck={false}
              value={output}
              placeholder={t("转换结果将显示在这里…", "Result appears here…")}
            />
          </Field>
        </div>

        {output ? (
          <div className="button-row">
            <Button
              variant="secondary"
              onClick={() =>
                copyText(output)
                  .then(() => toast(t("已复制结果", "Copied"), "success"))
                  .catch(() => toast(t("复制失败", "Copy failed"), "error"))
              }
            >
              <Copy size={15} />
              {t("复制结果", "Copy result")}
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
