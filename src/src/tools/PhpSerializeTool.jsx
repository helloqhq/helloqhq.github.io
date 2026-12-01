import { useState } from "react";
import { ArrowRightLeft, Copy, Download, Eraser, FlaskConical } from "lucide-react";
import { Button, Card, CardContent, Field, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import { phpSerialize, phpUnserialize } from "../lib/php-serialize";
import "./local-tools.css";
import "./properties-yaml.css";

const SAMPLE_PHP = `a:3:{s:4:"site";s:10:"U途工具";s:7:"version";i:2;s:8:"features";a:3:{i:0;s:4:"json";i:1;s:3:"rsa";i:2;b:1;}}`;
const SAMPLE_JSON = `{
  "site": "U途工具",
  "version": 2,
  "features": [
    "json",
    "rsa",
    true
  ]
}`;

export function PhpSerializeTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();

  const [phpInput, setPhpInput] = useState(SAMPLE_PHP);
  const [jsonInput, setJsonInput] = useState(SAMPLE_JSON);
  const [preserveClassMetadata, setPreserveClassMetadata] = useState(true);
  const [numericKeysAsInt, setNumericKeysAsInt] = useState(true);
  const [status, setStatus] = useState({
    tone: "note",
    message: t(
      "支持 PHP serialize() 字符串与 JSON 双向转换，按 UTF-8 字节精准计算字符串长度。",
      "Convert bidirectionally between PHP serialize() strings and JSON using exact UTF-8 byte lengths.",
    ),
  });

  function runToJson() {
    try {
      const { value, nodeCount } = phpUnserialize(phpInput, { preserveClassMetadata });
      const formatted = JSON.stringify(value, null, 2);
      setJsonInput(formatted);
      setStatus({
        tone: "success",
        message: t(
          `反序列化成功，共解析 ${nodeCount} 个节点。`,
          `Unserialized successfully (${nodeCount} nodes).`,
        ),
      });
      toast(t("已反序列化为 JSON", "Unserialized to JSON"), "success");
    } catch (err) {
      setStatus({ tone: "error", message: err.message });
      toast(err.message, "error");
    }
  }

  function runToPhp() {
    try {
      if (!jsonInput.trim()) {
        throw new Error(t("请输入 JSON 内容。", "Please enter JSON input."));
      }
      const parsed = JSON.parse(jsonInput);
      const serialized = phpSerialize(parsed, {
        numericKeysAsInt,
        restorePhpObjects: preserveClassMetadata,
      });
      setPhpInput(serialized);
      setStatus({
        tone: "success",
        message: t(
          `序列化成功（输出 ${serialized.length} 字符）。`,
          `Serialized successfully (${serialized.length} chars).`,
        ),
      });
      toast(t("已序列化为 PHP 字符串", "Serialized to PHP format"), "success");
    } catch (err) {
      setStatus({ tone: "error", message: err.message });
      toast(err.message, "error");
    }
  }

  async function handleCopy(text, label) {
    if (!text) return;
    try {
      await copyText(text);
      toast(t(`已复制 ${label}`, `${label} copied`), "success");
    } catch {
      toast(t("复制失败，请手动复制。", "Copy failed. Copy manually."), "error");
    }
  }

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="props-yaml-tool__toolbar">
          <div className="button-row">
            <Button onClick={runToJson}>
              <ArrowRightLeft size={16} />
              {t("PHP 反序列化 → JSON", "Unserialize → JSON")}
            </Button>
            <Button variant="secondary" onClick={runToPhp}>
              <ArrowRightLeft size={16} />
              {t("JSON → PHP 序列化", "JSON → Serialize")}
            </Button>
          </div>
          <div className="button-row">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setPhpInput(SAMPLE_PHP);
                setJsonInput(SAMPLE_JSON);
              }}
            >
              <FlaskConical size={15} />
              {t("加载示例", "Example")}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setPhpInput("");
                setJsonInput("");
              }}
            >
              <Eraser size={15} />
              {t("清空", "Clear")}
            </Button>
          </div>
        </div>

        <div className="props-yaml-tool__options">
          <label className="props-yaml-tool__checkbox">
            <input
              type="checkbox"
              checked={preserveClassMetadata}
              onChange={(e) => setPreserveClassMetadata(e.target.checked)}
            />
            <span>{t("保留 PHP 对象类名 (__phpClass)", "Preserve PHP class name (__phpClass)")}</span>
          </label>
          <label className="props-yaml-tool__checkbox">
            <input
              type="checkbox"
              checked={numericKeysAsInt}
              onChange={(e) => setNumericKeysAsInt(e.target.checked)}
            />
            <span>{t("纯数字键转为 PHP 整型键 (i:0;)", "Encode numeric keys as PHP ints (i:0;)")}</span>
          </label>
        </div>

        <p
          role="status"
          className={
            status.tone === "error"
              ? "local-tool__error"
              : status.tone === "success"
                ? "local-tool__success"
                : "local-tool__note"
          }
        >
          {status.message}
        </p>

        <div className="props-yaml-tool__editors">
          <div className="props-yaml-tool__pane">
            <Field label={t("PHP 序列化字符串", "PHP Serialized String")} htmlFor="php-serial-input">
              <Textarea
                id="php-serial-input"
                mono
                className="props-yaml-tool__code"
                spellCheck={false}
                value={phpInput}
                onChange={(e) => setPhpInput(e.target.value)}
                placeholder='a:2:{s:4:"name";s:5:"utool";i:0;b:1;}'
              />
            </Field>
            <div className="props-yaml-tool__pane-actions">
              <Button variant="outline" size="sm" disabled={!phpInput} onClick={() => handleCopy(phpInput, "PHP")}>
                <Copy size={15} />
                {t("复制 PHP", "Copy PHP")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!phpInput}
                onClick={() => downloadTextFile("serialized.txt", phpInput, "text/plain;charset=utf-8")}
              >
                <Download size={15} />
                {t("下载", "Download")}
              </Button>
            </div>
          </div>

          <div className="props-yaml-tool__pane">
            <Field label="JSON" htmlFor="php-serial-json">
              <Textarea
                id="php-serial-json"
                mono
                className="props-yaml-tool__code"
                spellCheck={false}
                value={jsonInput}
                onChange={(e) => setJsonInput(e.target.value)}
                placeholder='{"key": "value"}'
              />
            </Field>
            <div className="props-yaml-tool__pane-actions">
              <Button variant="outline" size="sm" disabled={!jsonInput} onClick={() => handleCopy(jsonInput, "JSON")}>
                <Copy size={15} />
                {t("复制 JSON", "Copy JSON")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!jsonInput}
                onClick={() => downloadTextFile("unserialized.json", jsonInput, "application/json;charset=utf-8")}
              >
                <Download size={15} />
                {t("下载 .json", "Download .json")}
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
