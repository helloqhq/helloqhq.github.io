import { useState } from "react";
import { ArrowRightLeft, Copy, Download, Eraser, FlaskConical } from "lucide-react";
import { Button, Card, CardContent, Field, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import { JSON_TOML_LIMITS, jsonToToml, tomlToJson } from "../lib/json-toml";
import "./local-tools.css";
import "./xml-json-tool.css";

const JSON_EXAMPLE = `{
  "title": "UTool",
  "enabled": true,
  "port": 8080,
  "owner": {
    "name": "Ada",
    "active": true
  },
  "tags": ["json", "toml"],
  "servers": [
    { "host": "192.168.1.10", "port": 8080 },
    { "host": "192.168.1.11", "port": 8081 }
  ]
}`;

const TOML_EXAMPLE = `title = "UTool"
enabled = true
port = 8080
tags = ["json", "toml"]

[owner]
name = "Ada"
active = true

[[servers]]
host = "192.168.1.10"
port = 8080

[[servers]]
host = "192.168.1.11"
port = 8081
`;

export function JsonTomlTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const [jsonInput, setJsonInput] = useState("");
  const [tomlInput, setTomlInput] = useState("");
  const [status, setStatus] = useState({
    tone: "note",
    message: t("粘贴 JSON 或 TOML，点击对应按钮转换。所有内容仅在浏览器本地处理。", "Paste JSON or TOML and choose a conversion. Everything stays in your browser."),
  });

  function resetStatus() {
    setStatus({
      tone: "note",
      message: t("粘贴 JSON 或 TOML，点击对应按钮转换。所有内容仅在浏览器本地处理。", "Paste JSON or TOML and choose a conversion. Everything stays in your browser."),
    });
  }

  function convert(direction) {
    try {
      if (direction === "json-to-toml") {
        setTomlInput(jsonToToml(jsonInput));
        setStatus({ tone: "success", message: t("JSON 已转换为 TOML，可复制或下载。", "JSON converted to TOML. Copy or download the result.") });
      } else {
        setJsonInput(tomlToJson(tomlInput));
        setStatus({ tone: "success", message: t("TOML 已转换为 JSON，可复制或下载。", "TOML converted to JSON. Copy or download the result.") });
      }
    } catch (error) {
      setStatus({ tone: "error", message: error.message });
      toast(error.message, "error");
    }
  }

  function loadExample() {
    setJsonInput(JSON_EXAMPLE);
    setTomlInput(TOML_EXAMPLE);
    setStatus({ tone: "note", message: t("示例已载入，可从任意一侧开始转换。", "Examples loaded. Start conversion from either side.") });
  }

  function clear() {
    setJsonInput("");
    setTomlInput("");
    resetStatus();
  }

  async function copy(value, type) {
    try {
      await copyText(value);
      toast(t(`已复制 ${type}`, `${type} copied`), "success");
    } catch {
      toast(t("复制失败，请手动选择内容复制。", "Copy failed. Select and copy the content manually."), "error");
    }
  }

  return (
    <Card className="xml-json-tool workspace-card--compact">
      <CardContent className="local-tool__content">
        <div className="xml-json-tool__toolbar">
          <div className="button-row">
            <Button onClick={() => convert("json-to-toml")}>
              <ArrowRightLeft size={16} />
              {t("JSON → TOML", "JSON → TOML")}
            </Button>
            <Button onClick={() => convert("toml-to-json")}>
              <ArrowRightLeft size={16} />
              {t("TOML → JSON", "TOML → JSON")}
            </Button>
            <Button variant="outline" onClick={loadExample}>
              <FlaskConical size={16} />
              {t("加载示例", "Load example")}
            </Button>
            <Button variant="ghost" onClick={clear}>
              <Eraser size={16} />
              {t("清空", "Clear")}
            </Button>
          </div>
        </div>

        <p role="status" className={`local-tool__${status.tone}`}>
          {status.message}
        </p>

        <div className="xml-json-tool__editors">
          <section className="xml-json-tool__editor">
            <Field label={`${t("JSON 内容", "JSON content")} · ${jsonInput.length}`} htmlFor="json-toml-json">
              <Textarea
                id="json-toml-json"
                className="xml-json-tool__code"
                mono
                size="lg"
                value={jsonInput}
                maxLength={JSON_TOML_LIMITS.maxLength}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                onChange={(event) => {
                  setJsonInput(event.target.value);
                  resetStatus();
                }}
                placeholder={t('粘贴 JSON，例如 {"name":"UTool","port":8080}', 'Paste JSON, for example {"name":"UTool","port":8080}')}
              />
            </Field>
            <div className="button-row xml-json-tool__editor-actions">
              <Button variant="outline" size="sm" disabled={!jsonInput} onClick={() => copy(jsonInput, "JSON")}>
                <Copy size={15} />
                {t("复制 JSON", "Copy JSON")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!jsonInput}
                onClick={() => downloadTextFile("result.json", jsonInput, "application/json;charset=utf-8")}
              >
                <Download size={15} />
                {t("下载 JSON", "Download JSON")}
              </Button>
            </div>
          </section>

          <section className="xml-json-tool__editor">
            <Field label={`${t("TOML 内容", "TOML content")} · ${tomlInput.length}`} htmlFor="json-toml-toml">
              <Textarea
                id="json-toml-toml"
                className="xml-json-tool__code"
                mono
                size="lg"
                value={tomlInput}
                maxLength={JSON_TOML_LIMITS.maxLength}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                onChange={(event) => {
                  setTomlInput(event.target.value);
                  resetStatus();
                }}
                placeholder={t('粘贴 TOML，例如 title = "UTool"', 'Paste TOML, for example title = "UTool"')}
              />
            </Field>
            <div className="button-row xml-json-tool__editor-actions">
              <Button variant="outline" size="sm" disabled={!tomlInput} onClick={() => copy(tomlInput, "TOML")}>
                <Copy size={15} />
                {t("复制 TOML", "Copy TOML")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!tomlInput}
                onClick={() => downloadTextFile("result.toml", tomlInput, "application/toml;charset=utf-8")}
              >
                <Download size={15} />
                {t("下载 TOML", "Download TOML")}
              </Button>
            </div>
          </section>
        </div>

        <p className="local-tool__note">
          {t(
            "支持 TOML 1.1 的键、表格、数组表格、数组、内联表、注释与日期时间。日期时间转为 ISO 字符串；TOML 不支持 null，遇到该值会明确报错。",
            "Supports TOML 1.1 keys, tables, arrays of tables, arrays, inline tables, comments and date/time values. Dates become ISO strings; TOML has no null value, so null is reported clearly.",
          )}
        </p>
        <p className="local-tool__note">
          {t(
            `单次最多 ${JSON_TOML_LIMITS.maxLength.toLocaleString("zh-CN")} 字符、${JSON_TOML_LIMITS.maxDepth} 层嵌套和 ${JSON_TOML_LIMITS.maxNodes.toLocaleString("zh-CN")} 个节点。所有转换均在浏览器本地完成，不上传或保存输入。`,
            `Limits: ${JSON_TOML_LIMITS.maxLength.toLocaleString("en-US")} characters, ${JSON_TOML_LIMITS.maxDepth} nesting levels and ${JSON_TOML_LIMITS.maxNodes.toLocaleString("en-US")} nodes. Conversion runs locally; input is never uploaded or stored.`,
          )}
        </p>
      </CardContent>
    </Card>
  );
}
