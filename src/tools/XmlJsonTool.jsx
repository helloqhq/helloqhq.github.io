import { useState } from "react";
import { ArrowRightLeft, Copy, Download, Eraser, FlaskConical } from "lucide-react";
import { Button, Card, CardContent, Field, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import { XML_JSON_LIMITS, jsonToXml, xmlToJson } from "../lib/xml-json";
import "./local-tools.css";
import "./xml-json-tool.css";

const JSON_EXAMPLE = `{
  "catalog": {
    "-id": "demo",
    "book": [
      {
        "-lang": "zh",
        "#text": "前端开发",
        "tags": ["HTML", "CSS"]
      },
      {
        "-lang": "en",
        "#text": "XML & JSON"
      }
    ],
    "active": true
  }
}`;

const XML_EXAMPLE = `<catalog id="demo">
  <book lang="zh">前端开发<tags>HTML</tags><tags>CSS</tags></book>
  <book lang="en">XML &amp; JSON</book>
  <active>true</active>
</catalog>`;

const MESSAGES = {
  IDLE: [
    "粘贴 JSON 或 XML，点击对应按钮转换。所有内容仅在浏览器本地处理。",
    "Paste JSON or XML and choose a conversion. Everything stays in your browser.",
  ],
  JSON_TO_XML: ["JSON 已转换为 XML，可复制或下载。", "JSON converted to XML. Copy or download the result."],
  XML_TO_JSON: ["XML 已转换为 JSON，可复制或下载。", "XML converted to JSON. Copy or download the result."],
  EXAMPLE: ["示例已载入，可从任意一侧开始转换。", "Examples loaded. Start conversion from either side."],
  EMPTY_INPUT: ["请先输入需要转换的内容。", "Enter content before converting."],
  INPUT_TOO_LARGE: [`单次最多 ${XML_JSON_LIMITS.maxLength.toLocaleString()} 字符，请分段转换。`, `Use at most ${XML_JSON_LIMITS.maxLength.toLocaleString()} characters per conversion.`],
  INVALID_JSON: ["JSON 格式无效，请检查引号、逗号和括号。", "Invalid JSON. Check quotes, commas and brackets."],
  JSON_ROOT: ["JSON 顶层必须是对象，例如 {\"root\": {\"name\": \"UTool\"}}。", "The top-level JSON value must be an object, for example {\"root\": {\"name\": \"UTool\"}}."],
  XML_ROOT: ["JSON 顶层必须且只能生成一个 XML 根节点；顶层数组不能包含多个元素。", "The top-level JSON object must produce exactly one XML root element; a top-level array cannot contain multiple items."],
  JSON_TOO_DEEP: [`嵌套超过 ${XML_JSON_LIMITS.maxDepth} 层，请简化结构后重试。`, `Nesting exceeds ${XML_JSON_LIMITS.maxDepth} levels. Simplify the structure and try again.`],
  TOO_MANY_NODES: [`节点超过 ${XML_JSON_LIMITS.maxNodes.toLocaleString()} 个，请分批转换。`, `The content exceeds ${XML_JSON_LIMITS.maxNodes.toLocaleString()} nodes. Convert it in smaller parts.`],
  INVALID_XML_NAME: ["JSON 中包含不合法的 XML 标签名，请检查键名。", "A JSON key is not a valid XML element or attribute name."],
  XML_NAMESPACE: ["XML 命名空间前缀未声明或声明无效，请检查 -xmlns 属性。", "An XML namespace prefix is undeclared or invalid. Check the -xmlns attributes."],
  INVALID_XML_CHAR: ["内容包含 XML 1.0 不允许的字符。", "The content contains characters that are not allowed in XML 1.0."],
  XML_ATTRIBUTE_VALUE: ["XML 属性值只能是字符串、数字、布尔值或 null。", "XML attribute values must be strings, numbers, booleans or null."],
  XML_TEXT_VALUE: ["#text 只能是字符串、数字、布尔值、null 或由这些值组成的数组。", "#text must be a string, number, boolean, null or an array of these values."],
  INVALID_JSON_KEY: ["JSON 中包含不支持的 # 保留键，仅支持 #text。", "The JSON contains an unsupported # key. Only #text is supported."],
  XML_UNSUPPORTED: ["为安全起见，不支持 DTD 和实体声明。", "DTD and entity declarations are not supported for security reasons."],
  XML_PARSER_UNAVAILABLE: ["当前浏览器不支持 XML 解析，请更换现代浏览器。", "This browser does not support XML parsing. Use a modern browser."],
  INVALID_XML: ["XML 格式无效，请检查标签闭合、属性和命名空间。", "Invalid XML. Check tag closure, attributes and namespaces."],
};

export function XmlJsonTool({ language }) {
  const en = language === "en";
  const t = (zh, english) => (en ? english : zh);
  const toast = useToast();
  const [jsonInput, setJsonInput] = useState("");
  const [xmlInput, setXmlInput] = useState("");
  const [escapeQuotes, setEscapeQuotes] = useState(false);
  const [status, setStatus] = useState({ tone: "note", code: "IDLE" });

  const statusMessage = MESSAGES[status.code]?.[en ? 1 : 0] || MESSAGES.IDLE[en ? 1 : 0];

  function resetStatus() {
    setStatus({ tone: "note", code: "IDLE" });
  }

  function convert(direction) {
    const fromJson = direction === "json-to-xml";

    try {
      const output = fromJson
        ? jsonToXml(jsonInput, { escapeQuotes })
        : xmlToJson(xmlInput);

      if (fromJson) {
        setXmlInput(output);
      } else {
        setJsonInput(output);
      }
      setStatus({ tone: "success", code: fromJson ? "JSON_TO_XML" : "XML_TO_JSON" });
    } catch (error) {
      setStatus({ tone: "error", code: error.code || "INVALID_JSON" });
      toast(statusMessageFor(error.code, en), "error");
    }
  }

  function loadExample() {
    setJsonInput(JSON_EXAMPLE);
    setXmlInput(XML_EXAMPLE);
    setStatus({ tone: "note", code: "EXAMPLE" });
  }

  function clear() {
    setJsonInput("");
    setXmlInput("");
    resetStatus();
  }

  async function copy(value, type) {
    try {
      await copyText(value);
      toast(t(`已复制 ${type}`, `${type} copied`), "success");
    } catch {
      toast(t("复制失败，请手动选择内容复制。", "Copy failed. Select the content and copy it manually."), "error");
    }
  }

  return (
    <Card className="xml-json-tool workspace-card--compact">
      <CardContent className="local-tool__content">
        <div className="xml-json-tool__toolbar">
          <div className="button-row">
            <Button onClick={() => convert("json-to-xml")}>
              <ArrowRightLeft size={16} />
              {t("JSON → XML", "JSON → XML")}
            </Button>
            <Button onClick={() => convert("xml-to-json")}>
              <ArrowRightLeft size={16} />
              {t("XML → JSON", "XML → JSON")}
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
          <label className="xml-json-tool__option" htmlFor="xml-json-escape-quotes">
            <input
              id="xml-json-escape-quotes"
              type="checkbox"
              checked={escapeQuotes}
              onChange={(event) => setEscapeQuotes(event.target.checked)}
            />
            {t("转义文本中的双引号", "Escape quotes in text")}
          </label>
        </div>

        <p role="status" className={`local-tool__${status.tone}`}>
          {statusMessage}
        </p>

        <div className="xml-json-tool__editors">
          <section className="xml-json-tool__editor">
            <Field label={`${t("JSON 内容", "JSON content")} · ${jsonInput.length}`} htmlFor="xml-json-input">
              <Textarea
                id="xml-json-input"
                className="xml-json-tool__code"
                mono
                size="lg"
                value={jsonInput}
                maxLength={XML_JSON_LIMITS.maxLength}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                onChange={(event) => {
                  setJsonInput(event.target.value);
                  resetStatus();
                }}
                placeholder={t('粘贴 JSON，例如 {"root": {"name": "UTool"}}', 'Paste JSON, for example {"root": {"name": "UTool"}}')}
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
            <Field label={`${t("XML 内容", "XML content")} · ${xmlInput.length}`} htmlFor="xml-json-output">
              <Textarea
                id="xml-json-output"
                className="xml-json-tool__code"
                mono
                size="lg"
                value={xmlInput}
                maxLength={XML_JSON_LIMITS.maxLength}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                onChange={(event) => {
                  setXmlInput(event.target.value);
                  resetStatus();
                }}
                placeholder={t("粘贴 XML，例如 <root><name>UTool</name></root>", "Paste XML, for example <root><name>UTool</name></root>")}
              />
            </Field>
            <div className="button-row xml-json-tool__editor-actions">
              <Button variant="outline" size="sm" disabled={!xmlInput} onClick={() => copy(xmlInput, "XML")}>
                <Copy size={15} />
                {t("复制 XML", "Copy XML")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!xmlInput}
                onClick={() => downloadTextFile("result.xml", xmlInput, "application/xml;charset=utf-8")}
              >
                <Download size={15} />
                {t("下载 XML", "Download XML")}
              </Button>
            </div>
          </section>
        </div>

        <p className="local-tool__note">
          {t(
            "映射规则：XML 属性转为 -属性名，文本转为 #text，重复子节点转为数组；JSON 中的数组会生成同名 XML 节点。JSON 顶层必须是对象且只能有一个根节点，顶层数组最多一个元素，属性值仅支持标量。",
            "Mapping: XML attributes use a - prefix, text uses #text, and repeated child elements become arrays. JSON arrays create repeated XML elements. The top-level JSON value must be an object with exactly one root element, a top-level array can contain at most one item, and attribute values must be scalar.",
          )}
        </p>
        <p className="local-tool__note">
          {t(
            `单次最多 ${XML_JSON_LIMITS.maxLength.toLocaleString()} 字符、${XML_JSON_LIMITS.maxDepth} 层嵌套和 ${XML_JSON_LIMITS.maxNodes.toLocaleString()} 个节点。不支持 DTD 与实体声明；转换不会上传、保存或执行输入内容。`,
            `Limits: ${XML_JSON_LIMITS.maxLength.toLocaleString()} characters, ${XML_JSON_LIMITS.maxDepth} nesting levels and ${XML_JSON_LIMITS.maxNodes.toLocaleString()} nodes. DTD and entity declarations are not supported. Input is never uploaded, stored or executed.`,
          )}
        </p>
      </CardContent>
    </Card>
  );
}

function statusMessageFor(code, en) {
  return MESSAGES[code]?.[en ? 1 : 0] || MESSAGES.INVALID_JSON[en ? 1 : 0];
}
