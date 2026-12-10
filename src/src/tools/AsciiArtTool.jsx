import { useMemo, useState } from "react";
import { ClipboardCopy, Download, FlaskConical } from "lucide-react";
import { Button, Card, CardContent, Field, Select, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import {
  ASCII_ART_MAX_LENGTH,
  ASCII_ART_MAX_LINES,
  findUnsupportedCharacters,
  normalizeAsciiInput,
  parseFigFont,
  renderAsciiArt,
} from "../lib/ascii-art";
import { ASCII_ART_FONTS } from "../lib/ascii-art-fonts";
import "./local-tools.css";
import "./ascii-art.css";

const FONT_IDS = Object.keys(ASCII_ART_FONTS);
const DEFAULT_TEXT = "UTool";

export function AsciiArtTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();

  const [input, setInput] = useState(DEFAULT_TEXT);
  const [fontId, setFontId] = useState(FONT_IDS[0] || "Standard");

  const font = useMemo(() => parseFigFont(ASCII_ART_FONTS[fontId]), [fontId]);
  const normalized = useMemo(() => normalizeAsciiInput(input), [input]);
  const output = useMemo(() => renderAsciiArt(normalized.text, font), [normalized.text, font]);
  const unsupported = useMemo(
    () => findUnsupportedCharacters(normalized.text, font),
    [normalized.text, font],
  );

  async function copyOutput() {
    if (!output.trim()) {
      return;
    }
    try {
      await copyText(output);
      toast(t("已复制艺术字", "ASCII art copied"), "success");
    } catch {
      toast(t("复制失败，请手动复制。", "Copy failed. Please copy manually."), "error");
    }
  }

  return (
    <Card>
      <CardContent className="local-tool__content ascii-art">
        <div className="local-tool__controls ascii-art__controls">
          <Field
            label={t("文本", "Text")}
            hint={t(
              `仅支持英文、数字与符号，最多 ${ASCII_ART_MAX_LENGTH} 个字符、${ASCII_ART_MAX_LINES} 行。`,
              `English letters, digits and symbols only, up to ${ASCII_ART_MAX_LENGTH} characters and ${ASCII_ART_MAX_LINES} lines.`,
            )}
            htmlFor="ascii-art-input"
          >
            <Textarea
              id="ascii-art-input"
              mono
              rows={3}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={t("输入英文或数字", "Type English text or digits")}
            />
          </Field>
          <Field label={t("字体", "Font")} htmlFor="ascii-art-font">
            <Select id="ascii-art-font" value={fontId} onChange={(event) => setFontId(event.target.value)}>
              {FONT_IDS.map((id) => (
                <option key={id} value={id}>
                  {id}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="button-row">
          <Button variant="outline" onClick={() => setInput("Hello, UTool!")}>
            <FlaskConical size={16} />
            {t("示例", "Example")}
          </Button>
          <Button variant="ghost" onClick={() => setInput("")}>
            {t("清空", "Clear")}
          </Button>
        </div>

        {normalized.truncated ? (
          <p className="local-tool__error">
            {t(
              `输入超出限制，已截断到 ${ASCII_ART_MAX_LENGTH} 个字符、${ASCII_ART_MAX_LINES} 行。`,
              `Input exceeded the limit and was truncated to ${ASCII_ART_MAX_LENGTH} characters and ${ASCII_ART_MAX_LINES} lines.`,
            )}
          </p>
        ) : null}

        {unsupported.length > 0 ? (
          <p className="local-tool__error">
            {t("当前字体不支持这些字符，已跳过：", "These characters are not supported by this font and were skipped: ")}
            <code>{unsupported.join(" ")}</code>
          </p>
        ) : null}

        <div className="ascii-art__preview">
          <pre className="ascii-art__output" aria-label={t("艺术字预览", "ASCII art preview")}>
            {output}
          </pre>
        </div>

        <div className="button-row">
          <Button disabled={!output.trim()} onClick={copyOutput}>
            <ClipboardCopy size={16} />
            {t("复制", "Copy")}
          </Button>
          <Button
            variant="outline"
            disabled={!output.trim()}
            onClick={() => downloadTextFile(`ascii-art-${fontId.toLowerCase()}.txt`, `${output}\n`)}
          >
            <Download size={16} />
            {t("下载 TXT", "Download TXT")}
          </Button>
        </div>

        <p className="local-tool__note">
          {t(
            "艺术字在本机按 FIGlet 字体规则拼接生成，不上传内容。中文、日文等非拉丁字符不在字体覆盖范围内；多行文本逐行生成，行与行之间不做纵向压缩。复制后粘贴到代码编辑器、README 或终端即可，等宽字体能保持对齐。",
            "The art is generated on your device following FIGlet font rules; nothing is uploaded. Chinese, Japanese and other non-Latin characters are outside the font coverage, and multiple lines are stacked without vertical smushing. Paste it into a code editor, README or terminal; monospace fonts keep the alignment.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}
