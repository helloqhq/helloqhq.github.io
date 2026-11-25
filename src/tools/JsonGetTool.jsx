import { useState } from "react";
import {
  ArrowRightLeft,
  Copy,
  Download,
  Eraser,
  FlaskConical,
  Play,
} from "lucide-react";
import { Button, Card, CardContent, Field, Select, StatGrid, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import {
  JSON_GET_LIMITS,
  getToJson,
  jsonGetMessage,
  jsonToGet,
} from "../lib/json-get.js";
import "./local-tools.css";

const EXAMPLE_JSON = JSON.stringify({
  name: "U途工具",
  keyword: "a b&c",
  page: 1,
  active: true,
  tags: ["json", "get"],
  filter: { status: "ok", limit: 10 },
}, null, 2);

const INITIAL_FEEDBACK = {
  tone: "note",
  text: {
    zh: "在任一侧输入内容，然后选择转换方向。所有处理均在浏览器本地完成。",
    en: "Enter content on either side and choose a conversion direction. Everything runs locally in your browser.",
  },
};

export function JsonGetTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const [jsonInput, setJsonInput] = useState("");
  const [getInput, setGetInput] = useState("");
  const [encode, setEncode] = useState(true);
  const [nested, setNested] = useState(true);
  const [lastRun, setLastRun] = useState(null);
  const [stats, setStats] = useState(null);
  const [feedback, setFeedback] = useState(INITIAL_FEEDBACK);

  function resetResult() {
    setLastRun(null);
    setStats(null);
    setFeedback(INITIAL_FEEDBACK);
  }

  function changeJson(value) {
    resetResult();
    setJsonInput(value);
  }

  function changeGet(value) {
    resetResult();
    setGetInput(value);
  }

  function showError(error) {
    setStats(null);
    setLastRun(null);
    setFeedback({
      tone: "error",
      text: {
        zh: jsonGetMessage(error.code, "zh"),
        en: jsonGetMessage(error.code, "en"),
      },
    });
  }

  function runJsonToGet() {
    try {
      const result = jsonToGet(jsonInput, { encode });
      setGetInput(result.query);
      setLastRun("json-to-get");
      setStats({ direction: "json-to-get", ...result });
      setFeedback({
        tone: "success",
        text: {
          zh: `已生成 ${result.paramCount} 个 GET 参数，跳过 ${result.skippedCount} 个空对象或空数组。`,
          en: `Generated ${result.paramCount} GET parameters and skipped ${result.skippedCount} empty objects or arrays.`,
        },
      });
    } catch (error) {
      showError(error);
    }
  }

  function runGetToJson() {
    try {
      const result = getToJson(getInput, { nested });
      setJsonInput(result.json);
      setLastRun("get-to-json");
      setStats({ direction: "get-to-json", ...result });
      setFeedback({
        tone: "success",
        text: {
          zh: `已解析 ${result.paramCount} 个参数，${result.duplicateCount} 组重复参数已合并为数组。`,
          en: `Parsed ${result.paramCount} parameters and merged ${result.duplicateCount} duplicate groups into arrays.`,
        },
      });
    } catch (error) {
      showError(error);
    }
  }

  function loadExample() {
    const result = jsonToGet(EXAMPLE_JSON, { encode });
    setJsonInput(EXAMPLE_JSON);
    setGetInput(result.query);
    setLastRun("json-to-get");
    setStats({ direction: "json-to-get", ...result });
    setFeedback({
      tone: "success",
      text: {
        zh: "已加载双向转换示例，可修改任意一侧后重新转换。",
        en: "Loaded a two-way conversion example. Edit either side and convert again.",
      },
    });
  }

  function clear() {
    setJsonInput("");
    setGetInput("");
    resetResult();
  }

  async function copyValue(value, label) {
    if (!value) return;
    try {
      await copyText(value);
      toast(t(`${label}已复制`, `${label} copied`), "success");
    } catch {
      toast(t("复制失败，请手动复制。", "Copy failed. Please copy manually."), "error");
    }
  }

  const statItems = stats
    ? stats.direction === "json-to-get"
      ? [
          { label: t("参数数量", "Parameters"), value: String(stats.paramCount) },
          { label: t("跳过空容器", "Skipped empty containers"), value: String(stats.skippedCount) },
        ]
      : [
          { label: t("参数数量", "Parameters"), value: String(stats.paramCount) },
          { label: t("重复参数组", "Duplicate groups"), value: String(stats.duplicateCount) },
        ]
    : [];

  return (
    <Card className="workspace-card--compact local-tool">
      <CardContent className="local-tool__content">
        <div className="local-tool__controls">
          <Field label={t("URL 编码", "URL encoding")} htmlFor="json-get-encoding">
            <Select
              id="json-get-encoding"
              value={encode ? "encoded" : "raw"}
              onChange={(event) => {
                resetResult();
                setEncode(event.target.value === "encoded");
              }}
            >
              <option value="encoded">{t("编码（推荐）", "Encoded (recommended)")}</option>
              <option value="raw">{t("兼容字符（转义分隔符）", "Readable characters (escape delimiters)")}</option>
            </Select>
          </Field>
          <Field label={t("GET 转 JSON", "GET to JSON")} htmlFor="json-get-nested">
            <Select
              id="json-get-nested"
              value={nested ? "nested" : "flat"}
              onChange={(event) => {
                resetResult();
                setNested(event.target.value === "nested");
              }}
            >
              <option value="nested">{t("还原点号/方括号嵌套", "Restore dot/bracket nesting")}</option>
              <option value="flat">{t("保留扁平参数名", "Keep flat parameter names")}</option>
            </Select>
          </Field>
        </div>
        <div className="button-row">
          <Button type="button" disabled={!jsonInput.trim()} onClick={runJsonToGet}>
            <Play size={16} />
            {t("JSON → GET", "JSON → GET")}
          </Button>
          <Button type="button" variant="outline" disabled={!getInput.trim()} onClick={runGetToJson}>
            <Play size={16} />
            {t("GET → JSON", "GET → JSON")}
          </Button>
          <Button type="button" variant="outline" onClick={loadExample}>
            <FlaskConical size={16} />
            {t("示例", "Example")}
          </Button>
          <Button type="button" variant="outline" disabled={!lastRun} onClick={() => lastRun === "json-to-get" ? runGetToJson() : runJsonToGet()}>
            <ArrowRightLeft size={16} />
            {t("交换并反向转换", "Swap & convert back")}
          </Button>
          <Button type="button" variant="ghost" disabled={!jsonInput && !getInput} onClick={clear}>
            <Eraser size={16} />
            {t("清空", "Clear")}
          </Button>
        </div>
        <p
          role="status"
          aria-live="polite"
          className={feedback.tone === "error" ? "local-tool__error" : feedback.tone === "success" ? "local-tool__success" : "local-tool__note"}
        >
          {feedback.text[language]}
        </p>
        <div className="local-tool__editors">
          <Field
            label={t("JSON", "JSON")}
            hint={t(`最多 ${JSON_GET_LIMITS.inputChars.toLocaleString("zh-CN")} 个字符`, `Up to ${JSON_GET_LIMITS.inputChars.toLocaleString("en-US")} characters`)}
            htmlFor="json-get-input"
          >
            <Textarea
              id="json-get-input"
              className="local-tool__code"
              mono
              value={jsonInput}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              onChange={(event) => changeJson(event.target.value)}
              placeholder={t("输入或粘贴 JSON 对象…", "Type or paste a JSON object…")}
            />
          </Field>
          <Field
            label={t("GET 请求参数", "GET query parameters")}
            hint={t("支持完整 URL、? 前缀或裸参数串", "Accepts a full URL, ? prefix or bare query string")}
            htmlFor="json-get-query"
          >
            <Textarea
              id="json-get-query"
              className="local-tool__code"
              mono
              value={getInput}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              onChange={(event) => changeGet(event.target.value)}
              placeholder={t("name=UTool&page=1&tags[0]=json", "name=UTool&page=1&tags[0]=json")}
            />
          </Field>
        </div>
        {stats ? <StatGrid compact items={statItems} /> : null}
        <div className="button-row">
          <Button type="button" variant="outline" disabled={!jsonInput} onClick={() => copyValue(jsonInput, t("JSON", "JSON"))}>
            <Copy size={16} />
            {t("复制 JSON", "Copy JSON")}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!jsonInput}
            onClick={() => downloadTextFile("result.json", jsonInput, "application/json;charset=utf-8")}
          >
            <Download size={16} />
            {t("下载 JSON", "Download JSON")}
          </Button>
          <Button type="button" variant="outline" disabled={!getInput} onClick={() => copyValue(getInput, t("GET 参数", "GET parameters"))}>
            <Copy size={16} />
            {t("复制 GET 参数", "Copy GET parameters")}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!getInput}
            onClick={() => downloadTextFile("query.txt", getInput, "text/plain;charset=utf-8")}
          >
            <Download size={16} />
            {t("下载 GET 参数", "Download GET parameters")}
          </Button>
        </div>
        <p className="local-tool__note">
          {t(
            "所有解析、转换、复制与下载均在浏览器本地完成，不上传或保存内容。GET 参数值默认保留为字符串；重复参数合并为数组，空对象与空数组会跳过。",
            "Parsing, conversion, copying and downloading run entirely in your browser. Nothing is uploaded or stored. Query values remain strings, duplicate parameters become arrays, and empty objects or arrays are skipped.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}
