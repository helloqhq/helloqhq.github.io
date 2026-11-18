import { useState } from "react";
import { ArrowRightLeft, Copy, Download, Eraser, FlaskConical } from "lucide-react";
import { Button, Card, CardContent, Field, Input, Select, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import { generatorError } from "../lib/generator-input.js";
import { useLocalJob } from "./useLocalJob";
import "./local-tools.css";
import "./developer-converter.css";

const JSON_EXAMPLE = '[\n  { "id": 1, "name": "Alice", "active": true, "score": 98.5 },\n  { "id": 2, "name": "小林", "active": false, "score": null }\n]';
const CONFIG = {
  "curl-to-code": {
    inputLabel: ["cURL 命令", "cURL command"],
    example: 'curl \'https://example.com/api/users?page=1\' \\\n  -X POST \\\n  -H \'Content-Type: application/json\' \\\n  -H \'Authorization: Bearer YOUR_TOKEN\' \\\n  --data-raw \'{"name":"Alice","active":true}\'',
    options: { target: "fetch" },
    note: ["支持 Bash/POSIX 引号、换行、请求头、查询参数、文本请求体及 Basic Auth。仅生成代码，不执行命令或请求，不保存输入。文件上传、变量替换、代理和其他未支持的参数会明确报错。", "Supports Bash/POSIX quoting, line continuations, headers, query parameters, text bodies and Basic Auth. Only generates code: no command execution, requests or input storage. File uploads, variables, proxies and unsupported options are rejected."],
  },
  "json-to-sql": {
    inputLabel: ["JSON 数据", "JSON data"],
    example: JSON_EXAMPLE,
    options: { table: "users", dialect: "mysql", mode: "both" },
    note: ["支持一个对象或对象数组，最多 1,000 行、200 列。综合所有行推断类型；缺失字段输出 NULL，嵌套数据存为 JSON 文本，混合类型转文本。不自动添加主键或执行 SQL，导入前请核对字段类型及数据库字符集。", "Accepts an object or an array of objects, up to 1,000 rows and 200 columns. Types are inferred across all rows; missing fields become NULL, nested data becomes JSON text, and mixed types become text. No primary keys are invented and no SQL is executed. Review types and database encoding before importing."],
  },
  "json-to-schema": {
    inputLabel: ["JSON 样本", "JSON sample"],
    example: '{\n  "users": [\n    { "id": 1, "name": "Alice", "tags": ["editor"], "email": null },\n    { "id": 2, "name": "小林", "tags": [], "active": true }\n  ],\n  "total": 2\n}',
    options: { required: true, additionalProperties: true },
    note: ["输出 JSON Schema Draft-07。遍历全部数组元素，合并对象字段和混合类型；共同字段必填指同组对象样本中每次都出现的字段。空数组不限制元素类型。样本无法推断完整业务规则，请人工复核；本工具不执行 Schema 校验。", "Generates JSON Schema Draft-07. All array elements contribute to field and type inference. Required fields are those present in every object of the same sample group. Empty arrays leave item types unconstrained. Samples cannot establish complete business rules; review the schema manually. This tool does not validate data against schemas."],
  },
};
const createWorker = () => new Worker(new URL("./developer-convert.worker.js", import.meta.url), { type: "module" });

export function DeveloperConverterTool({ tool, language }) {
  const config = CONFIG[tool.id];
  const en = language === "en";
  const t = (zh, english) => en ? english : zh;
  const toast = useToast();
  const job = useLocalJob(createWorker);
  const [input, setInput] = useState("");
  const [options, setOptions] = useState(config.options);
  const output = job.result?.output || "";
  const curl = tool.id === "curl-to-code";
  const sql = tool.id === "json-to-sql";
  const outputName = sql ? "SQL" : curl ? { fetch: "JavaScript Fetch", python: "Python Requests", node: "Node.js Fetch" }[options.target] : "JSON Schema";
  const filename = sql ? "result.sql" : curl ? (options.target === "python" ? "request.py" : options.target === "node" ? "request.mjs" : "request.js") : "schema.json";
  function changeInput(value) {
    job.reset();
    setInput(value);
  }
  function changeOption(key, value) {
    job.reset();
    setOptions((previous) => ({ ...previous, [key]: value }));
  }
  async function copy() {
    try {
      await copyText(output);
      toast(t("已复制结果", "Result copied"), "success");
    } catch {
      toast(t("复制失败，请手动复制。", "Copy failed. Please copy manually."), "error");
    }
  }
  return (
    <Card className="developer-converter">
      <CardContent className="local-tool__content">
        <div className="local-tool__controls">
          {curl ? (
            <Field label={t("目标语言", "Target language")} htmlFor="generator-target">
              <Select id="generator-target" value={options.target} onChange={(event) => changeOption("target", event.target.value)}>
                <option value="fetch">JavaScript Fetch</option>
                <option value="python">Python Requests</option>
                <option value="node">Node.js Fetch</option>
              </Select>
            </Field>
          ) : sql ? (
            <>
              <Field label={t("表名", "Table name")} htmlFor="generator-table">
                <Input id="generator-table" mono value={options.table} maxLength={128} onChange={(event) => changeOption("table", event.target.value)} />
              </Field>
              <Field label={t("SQL 方言", "SQL dialect")} htmlFor="generator-dialect">
                <Select id="generator-dialect" value={options.dialect} onChange={(event) => changeOption("dialect", event.target.value)}>
                  <option value="mysql">MySQL</option><option value="postgresql">PostgreSQL</option><option value="sqlite">SQLite</option>
                </Select>
              </Field>
              <Field label={t("输出内容", "Output")} htmlFor="generator-mode">
                <Select id="generator-mode" value={options.mode} onChange={(event) => changeOption("mode", event.target.value)}>
                  <option value="both">{t("建表 + INSERT", "CREATE TABLE + INSERT")}</option>
                  <option value="create">{t("仅建表", "CREATE TABLE only")}</option>
                  <option value="insert">{t("仅 INSERT", "INSERT only")}</option>
                </Select>
              </Field>
            </>
          ) : (
            <>
              <Field label={t("必填字段", "Required fields")} htmlFor="generator-required">
                <Select id="generator-required" value={String(options.required)} onChange={(event) => changeOption("required", event.target.value === "true")}>
                  <option value="true">{t("共同字段必填", "Common fields required")}</option>
                  <option value="false">{t("全部可选", "All fields optional")}</option>
                </Select>
              </Field>
              <Field label={t("额外字段", "Additional properties")} htmlFor="generator-additional">
                <Select id="generator-additional" value={String(options.additionalProperties)} onChange={(event) => changeOption("additionalProperties", event.target.value === "true")}>
                  <option value="true">{t("允许", "Allow")}</option><option value="false">{t("禁止", "Disallow")}</option>
                </Select>
              </Field>
            </>
          )}
        </div>
        <div className="button-row">
          <Button disabled={job.busy} onClick={() => job.run({ kind: tool.id, input, options })}>
            <ArrowRightLeft size={16} />{job.busy ? t("正在转换…", "Converting…") : t("转换", "Convert")}
          </Button>
          <Button variant="outline" onClick={() => changeInput(config.example)}><FlaskConical size={16} />{t("示例", "Example")}</Button>
          <Button variant="ghost" onClick={() => changeInput("")}><Eraser size={16} />{t("清空", "Clear")}</Button>
        </div>
        <p role="status" className={job.error ? "local-tool__error" : output ? "local-tool__success" : "local-tool__note"}>
          {job.error ? generatorError(job.error, language) : job.busy ? t("正在浏览器本地处理…", "Processing locally in your browser…") : output ? t("转换完成，可以复制或下载结果。", "Converted. Copy or download the result.") : t("粘贴内容或载入示例，最多 200,000 字符。", "Paste content or load an example, up to 200,000 characters.")}
        </p>
        <div className="local-tool__editors">
          <Field label={config.inputLabel[en ? 1 : 0]} htmlFor="generator-input">
            <Textarea id="generator-input" className="developer-converter__code" mono value={input} spellCheck={false} autoCapitalize="off" autoCorrect="off" onChange={(event) => changeInput(event.target.value)} placeholder={curl ? t("粘贴 cURL 命令…", "Paste a cURL command…") : t("粘贴 JSON…", "Paste JSON…")} />
          </Field>
          <Field label={`${outputName}${t(" 结果（只读）", " result (read only)")}`} htmlFor="generator-output">
            <Textarea id="generator-output" className="developer-converter__code" mono value={output} readOnly spellCheck={false} placeholder={t("转换结果将显示在这里", "Converted output appears here")} />
          </Field>
        </div>
        <div className="button-row">
          <Button variant="outline" disabled={!output} onClick={copy}><Copy size={16} />{t("复制结果", "Copy result")}</Button>
          <Button variant="outline" disabled={!output} onClick={() => downloadTextFile(filename, output, sql || curl ? "text/plain;charset=utf-8" : "application/json;charset=utf-8")}><Download size={16} />{t("下载结果", "Download result")}</Button>
        </div>
        {curl && <p className="local-tool__note">{options.target === "fetch" ? t("浏览器运行生成代码时仍受 CORS 和受限请求头约束，Cookie、Host 等不能照搬；跨域手动重定向响应可能不可读。带凭据的代码请勿公开分享。", "Generated browser code is subject to CORS and restricted headers such as Cookie and Host. Cross-origin manual redirects may yield opaque responses. Do not share code containing credentials.") : options.target === "python" ? t("生成代码需安装 requests；重定向默认关闭，-L 才开启。带凭据的代码请勿公开分享。", "Generated code requires requests. Redirects are disabled unless -L is specified. Do not share code containing credentials.") : t("生成代码使用 Node.js 18+ 内置 Fetch，保存为 .mjs 运行。重定向默认关闭；带凭据的代码请勿公开分享。", "Uses the built-in Fetch API in Node.js 18+. Save as .mjs to run. Redirects are disabled by default. Do not share code containing credentials.")}</p>}
        <p className="local-tool__note">{config.note[en ? 1 : 0]}</p>
        {!curl && <p className="local-tool__note">{t("JSON 最多 40 层嵌套、20,000 个节点；数字使用 JavaScript 精度，大整数请用字符串表示。所有输入仅在本地处理，不上传或保存。", "JSON supports up to 40 nesting levels and 20,000 nodes. Numbers use JavaScript precision; encode large integers as strings. All input is processed locally without uploads or storage.")}</p>}
      </CardContent>
    </Card>
  );
}
