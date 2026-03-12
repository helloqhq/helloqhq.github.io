import { useState } from "react";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Field,
  Textarea,
} from "../components/ui";
import { useToast } from "../components/toast";
import {
  copyText,
  decodeBase32,
  decodeHtmlEntities,
  encodeBase32,
  encodeHtmlEntities,
  textToUnicode,
  unicodeToText,
} from "../lib/tool-utils";

export function EncodingTools({ tool, language }) {
  const toast = useToast();
  const [input, setInput] = useState("hello world");
  const [output, setOutput] = useState("");
  const t = (zh, en) => (language === "en" ? en : zh);

  function execute(kind) {
    try {
      if (tool.id === "base64") {
        setOutput(
          kind === "encode"
            ? btoa(unescape(encodeURIComponent(input)))
            : decodeURIComponent(escape(atob(input))),
        );
      }
      if (tool.id === "base32") {
        setOutput(kind === "encode" ? encodeBase32(input) : decodeBase32(input));
      }
      if (tool.id === "url") {
        setOutput(kind === "encode" ? encodeURIComponent(input) : decodeURIComponent(input));
      }
      if (tool.id === "unicode") {
        setOutput(kind === "encode" ? textToUnicode(input) : unicodeToText(input));
      }
      if (tool.id === "html-entity") {
        setOutput(kind === "encode" ? encodeHtmlEntities(input) : decodeHtmlEntities(input));
      }
      toast(t("处理成功", "Completed"), "success");
    } catch (error) {
      toast(error.message || t("转换失败", "Conversion failed"), "error");
    }
  }

  function clearAll() {
    setInput("");
    setOutput("");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{tool.name[language]}</CardTitle>
        <CardDescription>
          {t(
            "编码类工具适合快速处理 URL、Base 系列、Unicode 与 HTML 实体场景。",
            "Use these codecs to quickly process URL strings, Base encodings, Unicode escapes and HTML entities.",
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="tool-seo">
        <Field label={t("输入内容", "Input")} hint={t("在左侧输入待转换的文本。", "Enter the content to transform.")}>
          <Textarea mono size="lg" value={input} onChange={(event) => setInput(event.target.value)} />
        </Field>
        <div className="button-row">
          <Button onClick={() => execute("encode")}>{t("编码", "Encode")}</Button>
          <Button variant="outline" onClick={() => execute("decode")}>
            {t("解码", "Decode")}
          </Button>
          <Button variant="outline" onClick={clearAll}>
            {t("清空", "Clear")}
          </Button>
          {output ? (
            <Button
              variant="secondary"
              onClick={() =>
                copyText(output)
                  .then(() => toast(t("已复制", "Copied"), "success"))
                  .catch(() => toast(t("复制失败", "Copy failed"), "error"))
              }
            >
              {t("复制结果", "Copy result")}
            </Button>
          ) : null}
        </div>
        <Field label={t("输出结果", "Output")} hint={t("编码或解码结果会显示在这里。", "The transformed result will appear here.")}>
          <Textarea mono size="lg" value={output} readOnly placeholder={t("等待处理结果", "Waiting for output")} />
        </Field>
      </CardContent>
    </Card>
  );
}
