import { useState } from "react";
import { Copy, Download, Dices, Eraser } from "lucide-react";
import { Button, Card, CardContent, Field, Input, Select, StatGrid } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import { JSON_GENERATOR_LIMITS, jsonGeneratorError } from "../lib/json-generator.js";
import { SourceCodeEditor } from "./SourceCodeEditor";
import { useLocalJob } from "./useLocalJob";
import "./local-tools.css";
import "./source-code-tool.css";
import "./json-generator.css";

const DEFAULT_OPTIONS = { root: "object", depth: "4", branch: "4", style: "pretty" };
const createWorker = () => new Worker(new URL("./json-generator.worker.js", import.meta.url), { type: "module" });

export function JsonGeneratorTool({ language }) {
  const en = language === "en";
  const t = (zh, english) => en ? english : zh;
  const toast = useToast();
  const job = useLocalJob(createWorker);
  const [options, setOptions] = useState(DEFAULT_OPTIONS);
  const output = job.result?.output;

  function changeOption(key, value) {
    job.reset();
    setOptions((previous) => ({ ...previous, [key]: value }));
  }

  function resetOptions() {
    job.reset();
    setOptions(DEFAULT_OPTIONS);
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
    ? jsonGeneratorError(job.error, language)
    : job.busy
      ? t("正在浏览器本地生成…", "Generating locally in your browser…")
      : output !== undefined
        ? t("生成完成，可以复制或下载 JSON 文件。", "Generated. Copy or download the JSON file.")
        : t("设置参数后生成随机 JSON；所有内容均在本地处理。", "Set the options and generate random JSON. Everything runs locally.");

  return (
    <Card>
      <CardContent className="local-tool__content source-code-tool json-generator">
        <div className="json-generator__controls">
          <Field label={t("根节点", "Root type")} htmlFor="json-root">
            <Select id="json-root" value={options.root} onChange={(event) => changeOption("root", event.target.value)}>
              <option value="object">{t("对象", "Object")}</option>
              <option value="array">{t("数组", "Array")}</option>
            </Select>
          </Field>
          <Field label={t("最大嵌套深度", "Maximum depth")} htmlFor="json-depth" hint={t("根容器为第 1 层", "Root container is level 1")}>
            <Input id="json-depth" type="number" mono inputMode="numeric" min={1} max={JSON_GENERATOR_LIMITS.maxDepth} step={1} value={options.depth} onChange={(event) => changeOption("depth", event.target.value)} />
          </Field>
          <Field label={t("每层最大元素数", "Max elements per container")} htmlFor="json-branch" hint={t("对象或数组", "Object or array")}>
            <Input id="json-branch" type="number" mono inputMode="numeric" min={1} max={JSON_GENERATOR_LIMITS.maxBranch} step={1} value={options.branch} onChange={(event) => changeOption("branch", event.target.value)} />
          </Field>
          <Field label={t("输出格式", "Output style")} htmlFor="json-style">
            <Select id="json-style" value={options.style} onChange={(event) => changeOption("style", event.target.value)}>
              <option value="pretty">{t("美化 JSON", "Pretty JSON")}</option>
              <option value="compact">{t("紧凑 JSON", "Compact JSON")}</option>
            </Select>
          </Field>
        </div>
        <div className="button-row">
          <Button disabled={job.busy} onClick={() => job.run({ options, language })}><Dices size={16} />{t("生成 JSON", "Generate JSON")}</Button>
          {job.busy ? <Button variant="outline" onClick={job.reset}>{t("取消", "Cancel")}</Button> : null}
          <Button variant="ghost" onClick={resetOptions}><Eraser size={16} />{t("重置参数", "Reset options")}</Button>
        </div>
        <p role="status" aria-live="polite" className={`source-code-tool__status ${job.error ? "local-tool__error" : output !== undefined ? "local-tool__success" : "local-tool__note"}`}>
          {status}
        </p>
        <div className="field json-generator__output">
          <div className="field__meta">
            <span className="field__label" id="json-output-label">{t("JSON 结果（只读）", "JSON result (read only)")}</span>
            <span className="field__hint" id="json-output-hint">{t("只读 · 合法 JSON", "Read only · Valid JSON")}</span>
          </div>
          <SourceCodeEditor id="json-output" labelId="json-output-label" hintId="json-output-hint" kind="json" indent="2" readOnly value={output ?? ""} placeholder={t("生成的 JSON 将显示在这里", "Generated JSON appears here")} />
        </div>
        {job.result ? (
          <div className="local-tool__section">
            <StatGrid compact items={[
              { label: t("数据节点", "Data nodes"), value: job.result.nodes.toLocaleString(en ? "en-US" : "zh-CN") },
              { label: t("输出 / UTF-8", "Output / UTF-8"), value: `${job.result.outputBytes.toLocaleString(en ? "en-US" : "zh-CN")} B` },
            ]} />
            <div className="button-row">
              <Button variant="outline" onClick={copy}><Copy size={16} />{t("复制结果", "Copy result")}</Button>
              <Button variant="outline" onClick={() => downloadTextFile("sample.json", output, "application/json;charset=utf-8")}><Download size={16} />{t("下载 .json", "Download .json")}</Button>
            </div>
          </div>
        ) : null}
        <p className="local-tool__note">{t("随机生成对象、数组、字符串、数字、布尔值和 null。最大深度 1–8，每个对象或数组 1–10 个元素；总节点最多 5,000，输出最多 500,000 字符。达到节点上限时会提前结束当前层，保证结果始终是合法 JSON。", "Generates objects, arrays, strings, numbers, booleans and null. Depth is limited to 1–8 and each object or array to 1–10 elements, with at most 5,000 total nodes and 500,000 output characters. The current level ends early at the node limit so the result stays valid JSON.")}</p>
        <p className="local-tool__note">{t("随机数据仅用于界面测试、示例和演示，不包含真实个人信息，也不适合作为安全随机数或密码。输入、生成、复制和下载均不上传服务器。", "Random data is for interface tests, examples and demos. It contains no real personal data and is not suitable for security tokens or passwords. Generation, copying and downloading never send data to a server.")}</p>
      </CardContent>
    </Card>
  );
}
