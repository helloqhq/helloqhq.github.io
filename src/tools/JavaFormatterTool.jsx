import { useState } from "react";
import { AlignLeft, Copy, Download, Eraser, FlaskConical } from "lucide-react";
import { Button, Card, CardContent, Field, Select, StatGrid } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import { SourceCodeEditor } from "./SourceCodeEditor";
import { useLocalJob } from "./useLocalJob";
import "./local-tools.css";
import "./source-code-tool.css";

const EXAMPLE = `package com.example;

import java.util.List;

public class OrderService {
private final List<String> names;

public OrderService(List<String> names) {
this.names = names;
}

public String greet(String name) {
return "Hello, "+name+"! Total: "+names.size();
}
}
`;

const createWorker = () => new Worker(new URL("./java-format.worker.js", import.meta.url), { type: "module" });

export function JavaFormatterTool({ language }) {
  const en = language === "en";
  const t = (zh, english) => en ? english : zh;
  const toast = useToast();
  const job = useLocalJob(createWorker);
  const [input, setInput] = useState("");
  const [indent, setIndent] = useState("2");
  const output = job.result?.output;

  function change(value) {
    job.reset();
    setInput(value);
  }

  async function copy() {
    try {
      await copyText(output);
      toast(t("已复制结果", "Result copied"), "success");
    } catch {
      toast(t("复制失败，请手动复制。", "Copy failed. Please copy manually."), "error");
    }
  }

  const status = job.error
    ? job.error
    : job.busy
      ? t("正在浏览器本地格式化，可随时取消…", "Formatting locally in your browser. You can cancel at any time…")
      : output !== undefined
        ? t("格式化完成，可以复制或下载 Java 文件。", "Formatted. Copy or download the Java file.")
        : t("粘贴 Java 源码，或加载示例开始。", "Paste Java source or load the example to begin.");

  return (
    <Card>
      <CardContent className="local-tool__content source-code-tool java-formatter">
        <div className="source-code-tool__options">
          <Field label={t("缩进", "Indentation")} htmlFor="java-indent" className="source-code-tool__indent">
            <Select id="java-indent" value={indent} onChange={(event) => { setIndent(event.target.value); job.reset(); }}>
              <option value="2">{t("2 空格", "2 spaces")}</option>
              <option value="4">{t("4 空格", "4 spaces")}</option>
              <option value="tab">Tab</option>
            </Select>
          </Field>
          <p className="local-tool__note">{t("浏览器本地处理 · 不上传内容", "Processed in your browser · No uploads")}</p>
        </div>
        <div className="button-row">
          <Button disabled={job.busy} onClick={() => job.run({ input, options: { indent }, language })}>
            <AlignLeft size={16} />{t("格式化", "Format")}
          </Button>
          {job.busy ? <Button variant="outline" onClick={job.reset}>{t("取消", "Cancel")}</Button> : null}
          <Button variant="outline" onClick={() => change(EXAMPLE)}><FlaskConical size={16} />{t("示例", "Example")}</Button>
          <Button variant="ghost" onClick={() => change("")}><Eraser size={16} />{t("清空", "Clear")}</Button>
        </div>
        <p role="status" aria-live="polite" className={`source-code-tool__status ${job.error ? "local-tool__error" : output !== undefined ? "local-tool__success" : "local-tool__note"}`}>
          {status}
        </p>
        <div className="local-tool__editors" aria-busy={job.busy}>
          <div className="field">
            <div className="field__meta">
              <span className="field__label" id="java-input-label">{t("Java 输入", "Java input")}</span>
              <span className="field__hint" id="java-input-hint">{t("最多 200,000 字符", "Up to 200,000 characters")}</span>
            </div>
            <SourceCodeEditor id="java-input" labelId="java-input-label" hintId="java-input-hint" kind="java" indent={indent} value={input} onChange={change} placeholder={t("粘贴 Java 源码…", "Paste Java source…")} />
          </div>
          <div className="field">
            <div className="field__meta">
              <span className="field__label" id="java-output-label">{t("Java 结果（只读）", "Java result (read only)")}</span>
              <span className="field__hint" id="java-output-hint">{t("只读", "Read only")}</span>
            </div>
            <SourceCodeEditor id="java-output" labelId="java-output-label" hintId="java-output-hint" kind="java" indent={indent} readOnly value={output ?? ""} placeholder={t("格式化结果将显示在这里", "Formatted output appears here")} />
          </div>
        </div>
        {job.result ? (
          <div className="local-tool__section">
            <StatGrid compact items={[
              { label: t("输入 / UTF-8", "Input / UTF-8"), value: `${job.result.inputBytes.toLocaleString(en ? "en-US" : "zh-CN")} B` },
              { label: t("输出 / UTF-8", "Output / UTF-8"), value: `${job.result.outputBytes.toLocaleString(en ? "en-US" : "zh-CN")} B` },
            ]} />
            <div className="button-row">
              <Button variant="outline" onClick={copy}><Copy size={16} />{t("复制结果", "Copy result")}</Button>
              <Button variant="outline" onClick={() => downloadTextFile("result.java", output, "text/plain;charset=utf-8")}><Download size={16} />{t("下载 .java", "Download .java")}</Button>
            </div>
          </div>
        ) : null}
        <p className="local-tool__note">{t("使用 Prettier Java 解析器整理缩进、空格和换行，支持 2/4 空格与 Tab。格式化不等于编译或语义校验，不会执行源码；导入项目前请检查解析器支持范围及团队代码规范。", "Uses the Prettier Java parser to organize indentation, spacing and line breaks, with 2/4 spaces or tabs. Formatting does not compile or validate semantics and never executes source. Review parser support and team conventions before importing.")}</p>
        <p className="local-tool__note">{t("输入不会上传或保存，也不会加载其中的外部资源。单次最多 200,000 个输入字符、2,000,000 个输出字符，任务超过 20 秒会自动停止。", "Input is never uploaded, stored or used to load external resources. Limits are 200,000 input characters and 2,000,000 output characters; jobs stop automatically after 20 seconds.")}</p>
      </CardContent>
    </Card>
  );
}
