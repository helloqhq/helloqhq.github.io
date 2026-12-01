import { useRef, useState } from "react";
import { ArrowRightLeft, Copy, Download, Eraser, FlaskConical, Upload } from "lucide-react";
import { Button, Card, CardContent, Field, Select, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile, readFileAsText } from "../lib/tool-utils";
import {
  PROPERTIES_YAML_LIMITS,
  propertiesToYaml,
  yamlToProperties,
} from "../lib/properties-yaml";
import "./local-tools.css";
import "./properties-yaml.css";

const SAMPLE_PROPERTIES = `# Spring Boot 应用配置示例
spring.application.name=utool-gateway
server.port=8080
server.ssl.enabled=false
logging.level.root=INFO
app.security.allowed-origins[0]=https://utool.top
app.security.allowed-origins[1]=http://localhost:5173
app.datasource.nodes[0].host=10.0.1.11
app.datasource.nodes[0].port=3306
app.datasource.nodes[1].host=10.0.1.12
app.datasource.nodes[1].port=3306
app.greeting=欢迎使用 UTool 配置转换
`;

const SAMPLE_YAML = `spring:
  application:
    name: utool-gateway
server:
  port: 8080
  ssl:
    enabled: false
logging:
  level:
    root: INFO
app:
  security:
    allowed-origins:
      - https://utool.top
      - http://localhost:5173
  datasource:
    nodes:
      - host: 10.0.1.11
        port: 3306
      - host: 10.0.1.12
        port: 3306
  greeting: 欢迎使用 UTool 配置转换
`;

export function PropertiesYamlTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();

  const [propsInput, setPropsInput] = useState("");
  const [yamlInput, setYamlInput] = useState("");
  const [indent, setIndent] = useState(2);
  const [arrayMode, setArrayMode] = useState("bracket");
  const [inferTypes, setInferTypes] = useState(true);
  const [sortKeys, setSortKeys] = useState(false);
  const [escapeUnicode, setEscapeUnicode] = useState(false);

  const [status, setStatus] = useState({
    tone: "note",
    message: t(
      "粘贴 Properties 或 YAML 配置，点击对应转换按钮；所有解析与生成均在浏览器本地完成。",
      "Paste Properties or YAML configuration and click a conversion direction. Runs locally in your browser.",
    ),
  });

  const propsFileRef = useRef(null);
  const yamlFileRef = useRef(null);

  function resetStatus() {
    setStatus({
      tone: "note",
      message: t(
        "粘贴 Properties 或 YAML 配置，点击对应转换按钮；所有解析与生成均在浏览器本地完成。",
        "Paste Properties or YAML configuration and click a conversion direction. Runs locally in your browser.",
      ),
    });
  }

  function convert(direction) {
    try {
      if (direction === "props-to-yaml") {
        const result = propertiesToYaml(propsInput, { indent, inferTypes });
        setYamlInput(result.yaml);
        setStatus({
          tone: "success",
          message: t(
            `已将 ${result.entryCount} 条配置转换为 YAML（最大层级 ${result.maxDepth}${result.commentLines ? `，已跳过 ${result.commentLines} 行注释` : ""}）。`,
            `Converted ${result.entryCount} entries to YAML (max depth ${result.maxDepth}${result.commentLines ? `, skipped ${result.commentLines} comment line(s)` : ""}).`,
          ),
        });
        toast(t("已转为 YAML", "Converted to YAML"), "success");
      } else {
        const result = yamlToProperties(yamlInput, {
          arrayMode,
          sortKeys,
          escapeUnicode,
        });
        setPropsInput(result.properties);
        setStatus({
          tone: "success",
          message: t(
            `已将 YAML 展平为 ${result.entryCount} 条 Properties 配置。`,
            `Flattened YAML into ${result.entryCount} Properties entries.`,
          ),
        });
        toast(t("已转为 Properties", "Converted to Properties"), "success");
      }
    } catch (error) {
      setStatus({ tone: "error", message: error.message });
      toast(error.message, "error");
    }
  }

  function loadExample() {
    setPropsInput(SAMPLE_PROPERTIES);
    setYamlInput(SAMPLE_YAML);
    setStatus({
      tone: "note",
      message: t(
        "Spring Boot 示例已载入，可从任意一侧修改并转换。",
        "Spring Boot example loaded. Edit and convert from either side.",
      ),
    });
  }

  function clear() {
    setPropsInput("");
    setYamlInput("");
    resetStatus();
  }

  async function copy(value, label) {
    if (!value) return;
    try {
      await copyText(value);
      toast(t(`已复制 ${label}`, `${label} copied`), "success");
    } catch {
      toast(
        t("复制失败，请手动选中复制。", "Copy failed. Select and copy manually."),
        "error",
      );
    }
  }

  async function handleImport(event, target) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const content = await readFileAsText(file);
      if (content.length > PROPERTIES_YAML_LIMITS.maxLength) {
        throw new Error(
          t(
            `文件超过 ${PROPERTIES_YAML_LIMITS.maxLength.toLocaleString("zh-CN")} 字符上限。`,
            `File exceeds ${PROPERTIES_YAML_LIMITS.maxLength.toLocaleString("en-US")} character limit.`,
          ),
        );
      }
      if (target === "properties") {
        setPropsInput(content);
      } else {
        setYamlInput(content);
      }
      resetStatus();
      toast(t("文件已载入", "File loaded"), "success");
    } catch (error) {
      toast(error.message || t("读取文件失败", "Failed to read file"), "error");
    }
  }

  return (
    <Card className="workspace-card--compact">
      <CardContent className="local-tool__content">
        <div className="props-yaml-tool__toolbar">
          <div className="button-row">
            <Button onClick={() => convert("props-to-yaml")}>
              <ArrowRightLeft size={16} />
              {t("Properties → YAML", "Properties → YAML")}
            </Button>
            <Button onClick={() => convert("yaml-to-props")}>
              <ArrowRightLeft size={16} />
              {t("YAML → Properties", "YAML → Properties")}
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

        <div className="props-yaml-tool__options">
          <label className="props-yaml-tool__select-group" htmlFor="py-indent">
            <span>{t("YAML 缩进", "YAML indent")}</span>
            <Select
              id="py-indent"
              value={String(indent)}
              onChange={(event) => setIndent(Number(event.target.value))}
            >
              <option value="2">{t("2 空格", "2 spaces")}</option>
              <option value="4">{t("4 空格", "4 spaces")}</option>
            </Select>
          </label>

          <label className="props-yaml-tool__select-group" htmlFor="py-array-mode">
            <span>{t("数组展开格式", "Array syntax")}</span>
            <Select
              id="py-array-mode"
              value={arrayMode}
              onChange={(event) => setArrayMode(event.target.value)}
            >
              <option value="bracket">{t("方括号 [0] (Spring 标准)", "Bracket [0] (Spring)")}</option>
              <option value="dot">{t("点分索引 .0", "Dotted .0")}</option>
              <option value="comma">{t("标量逗号拼接 a,b", "Comma-joined a,b")}</option>
            </Select>
          </label>

          <label className="props-yaml-tool__checkbox">
            <input
              type="checkbox"
              checked={inferTypes}
              onChange={(event) => setInferTypes(event.target.checked)}
            />
            <span>{t("转 YAML 时推断数字/布尔", "Infer numbers & booleans")}</span>
          </label>

          <label className="props-yaml-tool__checkbox">
            <input
              type="checkbox"
              checked={sortKeys}
              onChange={(event) => setSortKeys(event.target.checked)}
            />
            <span>{t("按 Key 排序输出", "Sort keys")}</span>
          </label>

          <label className="props-yaml-tool__checkbox">
            <input
              type="checkbox"
              checked={escapeUnicode}
              onChange={(event) => setEscapeUnicode(event.target.checked)}
            />
            <span>{t("非 ASCII 转 \\uXXXX", "Escape non-ASCII as \\uXXXX")}</span>
          </label>
        </div>

        <p role="status" className={`local-tool__${status.tone}`}>
          {status.message}
        </p>

        <div className="props-yaml-tool__editors">
          <section className="props-yaml-tool__pane">
            <Field
              label={`${t("Properties 配置", "Properties")} · ${propsInput.length}`}
              htmlFor="props-yaml-properties"
            >
              <Textarea
                id="props-yaml-properties"
                className="props-yaml-tool__code"
                mono
                value={propsInput}
                maxLength={PROPERTIES_YAML_LIMITS.maxLength}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                onChange={(event) => {
                  setPropsInput(event.target.value);
                  resetStatus();
                }}
                placeholder={t(
                  "粘贴 application.properties 内容，例如 server.port=8080",
                  "Paste application.properties content, e.g. server.port=8080",
                )}
              />
            </Field>
            <div className="props-yaml-tool__pane-actions">
              <div className="button-row">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => propsFileRef.current?.click()}
                >
                  <Upload size={15} />
                  {t("导入 .properties", "Import")}
                </Button>
              </div>
              <div className="button-row">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!propsInput}
                  onClick={() => copy(propsInput, "Properties")}
                >
                  <Copy size={15} />
                  {t("复制", "Copy")}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!propsInput}
                  onClick={() =>
                    downloadTextFile(
                      "application.properties",
                      propsInput,
                      "text/plain;charset=utf-8",
                    )
                  }
                >
                  <Download size={15} />
                  {t("下载 .properties", "Download")}
                </Button>
              </div>
            </div>
            <input
              ref={propsFileRef}
              className="props-yaml-tool__file-input"
              type="file"
              accept=".properties,.txt,.conf,.ini"
              onChange={(event) => handleImport(event, "properties")}
            />
          </section>

          <section className="props-yaml-tool__pane">
            <Field
              label={`${t("YAML 配置", "YAML")} · ${yamlInput.length}`}
              htmlFor="props-yaml-yaml"
            >
              <Textarea
                id="props-yaml-yaml"
                className="props-yaml-tool__code"
                mono
                value={yamlInput}
                maxLength={PROPERTIES_YAML_LIMITS.maxLength}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                onChange={(event) => {
                  setYamlInput(event.target.value);
                  resetStatus();
                }}
                placeholder={t(
                  "粘贴 application.yml / application.yaml 内容",
                  "Paste application.yml / application.yaml content",
                )}
              />
            </Field>
            <div className="props-yaml-tool__pane-actions">
              <div className="button-row">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => yamlFileRef.current?.click()}
                >
                  <Upload size={15} />
                  {t("导入 .yml / .yaml", "Import")}
                </Button>
              </div>
              <div className="button-row">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!yamlInput}
                  onClick={() => copy(yamlInput, "YAML")}
                >
                  <Copy size={15} />
                  {t("复制", "Copy")}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!yamlInput}
                  onClick={() =>
                    downloadTextFile(
                      "application.yml",
                      yamlInput,
                      "application/yaml;charset=utf-8",
                    )
                  }
                >
                  <Download size={15} />
                  {t("下载 .yml", "Download")}
                </Button>
              </div>
            </div>
            <input
              ref={yamlFileRef}
              className="props-yaml-tool__file-input"
              type="file"
              accept=".yml,.yaml,.txt"
              onChange={(event) => handleImport(event, "yaml")}
            />
          </section>
        </div>

        <p className="local-tool__note">
          {t(
            `支持多行反斜杠续行、# / ! 注释跳过、\\uXXXX 转义与 [0] 数组下标展开；带前导零的编号和超长整数会保留为字符串。单次上限 ${PROPERTIES_YAML_LIMITS.maxLength.toLocaleString("zh-CN")} 字符。`,
            `Supports line continuation, # / ! comments, \\uXXXX escapes, and [0] array syntax; leading-zero numbers and oversized integers stay strings. Limit: ${PROPERTIES_YAML_LIMITS.maxLength.toLocaleString("en-US")} characters.`,
          )}
        </p>
      </CardContent>
    </Card>
  );
}
