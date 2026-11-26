import { useState } from "react";
import { Copy, Download, Eraser, FlaskConical } from "lucide-react";
import { Button, Card, CardContent, Field, Input, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import { jsonToDart } from "../lib/json-dart";
import "./local-tools.css";
import "./batch-tools.css";

const EXAMPLE = `{
  "orderId": 10086,
  "totalAmount": 199.5,
  "paid": true,
  "remark": null,
  "customer": { "id": 7, "name": "小林" },
  "items": [
    { "sku": "A-01", "count": 1 },
    { "sku": "B-02", "count": 2, "discount": 0.8 }
  ]
}`;

export function JsonDartTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const [input, setInput] = useState("");
  const [typeName, setTypeName] = useState("Root");
  const [privateFields, setPrivateFields] = useState(false);
  const [output, setOutput] = useState("");
  const [status, setStatus] = useState({ tone: "note", message: t("粘贴 JSON，设置根类名后生成 Dart 类。", "Paste JSON and set the root class name to generate Dart classes.") });

  function resetResult(message = t("粘贴 JSON，设置根类名后生成 Dart 类。", "Paste JSON and set the root class name to generate Dart classes.")) {
    setOutput("");
    setStatus({ tone: "note", message });
  }

  function generate() {
    try {
      if (!input.trim()) throw new Error(t("请先输入 JSON。", "Enter JSON first."));
      if (input.length > 200000) {
        throw new Error(t("JSON 超过 200,000 字符，请分段转换。", "JSON exceeds 200,000 characters. Convert it in smaller parts."));
      }
      const result = jsonToDart(typeName, JSON.parse(input), { privateFields });
      setOutput(result);
      setStatus({ tone: "success", message: t("Dart 类已生成，可复制或下载。", "Dart classes generated. Copy or download the result.") });
    } catch (error) {
      resetResult();
      setStatus({
        tone: "error",
        message: error instanceof SyntaxError
          ? t("JSON 格式无效，请检查引号、逗号和括号。", "Invalid JSON. Check quotes, commas and brackets.")
          : error.message,
      });
      toast(error instanceof SyntaxError ? t("JSON 格式无效", "Invalid JSON") : error.message, "error");
    }
  }

  function loadExample() {
    setInput(EXAMPLE);
    resetResult(t("示例已载入，点击“生成 Dart”。", "Example loaded. Select Generate Dart."));
  }

  function clear() {
    setInput("");
    setTypeName("Root");
    setPrivateFields(false);
    resetResult();
  }

  async function copy() {
    try {
      await copyText(output);
      toast(t("已复制 Dart 代码", "Dart code copied"), "success");
    } catch {
      toast(t("复制失败，请手动选择代码复制。", "Copy failed. Select and copy the code manually."), "error");
    }
  }

  return (
    <Card className="workspace-card--compact">
      <CardContent className="local-tool__content">
        <div className="local-tool__controls">
          <Field label={t("根类名", "Root class name")} htmlFor="json-dart-class">
            <Input
              id="json-dart-class"
              value={typeName}
              onChange={(event) => {
                setTypeName(event.target.value);
                resetResult();
              }}
              placeholder="Order"
            />
          </Field>
          <label className="batch-tool__check">
            <input
              type="checkbox"
              checked={privateFields}
              onChange={(event) => {
                setPrivateFields(event.target.checked);
                resetResult();
              }}
            />
            {t("使用私有字段", "Use private fields")}
          </label>
        </div>

        <div className="button-row">
          <Button onClick={generate}>{t("生成 Dart", "Generate Dart")}</Button>
          <Button variant="outline" onClick={loadExample}>
            <FlaskConical size={16} />
            {t("示例", "Example")}
          </Button>
          <Button variant="ghost" onClick={clear}>
            <Eraser size={16} />
            {t("清空", "Clear")}
          </Button>
        </div>

        <p role="status" className={`local-tool__${status.tone}`}>{status.message}</p>

        <Field label={t("输入 JSON", "Input JSON")} htmlFor="json-dart-input">
          <Textarea
            id="json-dart-input"
            mono
            size="lg"
            value={input}
            maxLength={200000}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            onChange={(event) => {
              setInput(event.target.value);
              resetResult();
            }}
            placeholder={t('粘贴 JSON，例如 {"id":1,"name":"Ada"}', 'Paste JSON, for example {"id":1,"name":"Ada"}')}
          />
        </Field>

        <Field label={t("Dart 代码", "Dart code")} htmlFor="json-dart-output">
          <Textarea
            id="json-dart-output"
            mono
            size="lg"
            value={output}
            readOnly
            spellCheck={false}
            placeholder={t("生成的 Dart 类将显示在这里", "Generated Dart classes appear here")}
          />
        </Field>

        <div className="button-row">
          <Button variant="outline" disabled={!output} onClick={copy}>
            <Copy size={16} />
            {t("复制代码", "Copy code")}
          </Button>
          <Button
            variant="outline"
            disabled={!output}
            onClick={() => downloadTextFile("result.dart", output, "text/plain;charset=utf-8")}
          >
            <Download size={16} />
            {t("下载 Dart", "Download Dart")}
          </Button>
        </div>

        <p className="local-tool__note">
          {t(
            "嵌套对象会生成独立类，数组生成 List，缺失字段和 null 标注为可空类型。混合类型回退为 Object?，空数组生成 List<Object?>。",
            "Nested objects become classes, arrays become List values, and missing or null fields become nullable. Mixed types fall back to Object? and empty arrays become List<Object?>.",
          )}
        </p>
        <p className="local-tool__note">
          {t(
            "单次最多 200,000 字符、40 层嵌套和 20,000 个节点。数字使用 JavaScript 精度，类型推断仅基于当前样例。解析与生成均在浏览器本地完成，不上传数据。",
            "Limits: 200,000 characters, 40 nesting levels and 20,000 nodes. Numbers use JavaScript precision and types are inferred from the sample only. Parsing and generation run locally; nothing is uploaded.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}
