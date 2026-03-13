import { useMemo, useState } from "react";
import {
  ArrowLeftRight,
  ArrowUpDown,
  Copy,
  Eye,
  EyeOff,
  GitCompare,
  Trash2,
} from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Field,
  Input,
  StatGrid,
  Textarea,
} from "../components/ui";
import { useToast } from "../components/toast";
import {
  copyText,
  diffJsonValues,
  downloadTextFile,
  escapeJsonString,
  formatJson,
  formatJsonDiffValue,
  jsonToCsv,
  jsonToGo,
  jsonToJava,
  jsonToPython,
  jsonToTypeScript,
  jsonToXml,
  jsonToYaml,
  minifyJson,
  safeJsonParse,
  sortJsonValue,
  unescapeJsonString,
} from "../lib/tool-utils";

const SAMPLE_JSON = `{
  "name": "Online Toolbox",
  "category": "developer-tools",
  "active": true,
  "features": ["json", "text", "image"]
}`;

const JSON_DIFF_LEFT_SAMPLE = `{
  "name": "John Doe",
  "address": {
    "street": "123 Main St",
    "zip": "10001"
  },
  "age": 30,
  "city": "New York",
  "hobbies": ["reading", "coding"]
}`;

const JSON_DIFF_RIGHT_SAMPLE = `{
  "name": "John Doe",
  "address": {
    "street": "456 Oak Ave",
    "zip": "94102"
  },
  "age": 31,
  "city": "San Francisco",
  "hobbies": ["reading", "gaming", "cooking"],
  "email": "john@example.com"
}`;

const CODEGEN_TOOL_IDS = ["json-java", "json-ts", "json-python", "json-go"];
const EMPTY_DIFF_RESULT = () => ({
  rows: [],
  counts: {
    added: 0,
    deleted: 0,
    modified: 0,
    same: 0,
    total: 0,
  },
});

function buildJsonDiffResult(leftInput, rightInput, mode) {
  return diffJsonValues(safeJsonParse(leftInput), safeJsonParse(rightInput), {
    sortKeys: mode === "sort",
  });
}

function JsonDiffWorkspace({ language }) {
  const toast = useToast();
  const t = (zh, en) => (language === "en" ? en : zh);
  const [leftInput, setLeftInput] = useState(JSON_DIFF_LEFT_SAMPLE);
  const [rightInput, setRightInput] = useState(JSON_DIFF_RIGHT_SAMPLE);
  const [mode, setMode] = useState("sort");
  const [showAll, setShowAll] = useState(false);
  const [hasCompared, setHasCompared] = useState(true);
  const [diffResult, setDiffResult] = useState(() =>
    buildJsonDiffResult(JSON_DIFF_LEFT_SAMPLE, JSON_DIFF_RIGHT_SAMPLE, "sort"),
  );

  const visibleRows = useMemo(
    () => (showAll ? diffResult.rows : diffResult.rows.filter((row) => row.status !== "same")),
    [diffResult.rows, showAll],
  );

  const modeMeta = {
    direct: {
      label: t("直接对比", "Direct Compare"),
      note: t(
        "按原始 JSON 结构直接对比，键顺序变化也会被视为差异。",
        "Compare raw JSON structures directly, including key order differences.",
      ),
      icon: GitCompare,
    },
    sort: {
      label: t("排序后对比", "Sort & Compare"),
      note: t(
        "对比前先按键名排序，忽略对象键顺序差异。",
        "Sort keys before comparing, ignoring key order differences.",
      ),
      icon: ArrowUpDown,
    },
  };

  const statusMeta = {
    added: { label: t("新增", "Added"), symbol: "+" },
    deleted: { label: t("删除", "Deleted"), symbol: "-" },
    modified: { label: t("修改", "Modified"), symbol: "~" },
    same: { label: t("相同", "Same"), symbol: "=" },
  };

  function resetDiffState() {
    setDiffResult(EMPTY_DIFF_RESULT());
    setHasCompared(false);
    setShowAll(false);
  }

  function handleCompare(nextLeft = leftInput, nextRight = rightInput, nextMode = mode) {
    try {
      const result = buildJsonDiffResult(nextLeft, nextRight, nextMode);
      setDiffResult(result);
      setHasCompared(true);
      toast(t("JSON 对比完成", "JSON comparison completed"), "success");
    } catch (error) {
      toast(error.message || t("请输入有效的 JSON", "Please enter valid JSON"), "error");
    }
  }

  function handleFormat(side) {
    try {
      const nextLeft = side === "left" ? formatJson(leftInput, 2) : leftInput;
      const nextRight = side === "right" ? formatJson(rightInput, 2) : rightInput;
      setLeftInput(nextLeft);
      setRightInput(nextRight);

      if (hasCompared) {
        setDiffResult(buildJsonDiffResult(nextLeft, nextRight, mode));
      } else {
        setDiffResult(EMPTY_DIFF_RESULT());
      }

      toast(t("JSON 已格式化", "JSON formatted"), "success");
    } catch (error) {
      toast(error.message || t("JSON 格式化失败", "Unable to format JSON"), "error");
    }
  }

  function handleSwap() {
    const nextLeft = rightInput;
    const nextRight = leftInput;
    setLeftInput(nextLeft);
    setRightInput(nextRight);
    setShowAll(false);

    if (hasCompared) {
      setDiffResult(buildJsonDiffResult(nextLeft, nextRight, mode));
    } else {
      setDiffResult(EMPTY_DIFF_RESULT());
    }

    toast(t("已交换左右 JSON", "Swapped left and right JSON"), "success");
  }

  function handleExample() {
    setLeftInput(JSON_DIFF_LEFT_SAMPLE);
    setRightInput(JSON_DIFF_RIGHT_SAMPLE);
    setShowAll(false);
    setHasCompared(true);
    setDiffResult(buildJsonDiffResult(JSON_DIFF_LEFT_SAMPLE, JSON_DIFF_RIGHT_SAMPLE, mode));
    toast(t("已填充示例数据", "Example data loaded"), "success");
  }

  function handleClear() {
    setLeftInput("");
    setRightInput("");
    resetDiffState();
  }

  function handleInputChange(side, value) {
    if (side === "left") {
      setLeftInput(value);
    } else {
      setRightInput(value);
    }
    resetDiffState();
  }

  function handleCopyDiff() {
    if (!visibleRows.length) {
      return;
    }

    const header = [
      t("状态", "Status"),
      t("路径", "Path"),
      t("旧值", "Old Value"),
      t("新值", "New Value"),
    ].join("\t");
    const content = visibleRows
      .map((row) =>
        [
          statusMeta[row.status].label,
          row.path,
          formatJsonDiffValue(row.leftValue),
          formatJsonDiffValue(row.rightValue),
        ].join("\t"),
      )
      .join("\n");

    copyText(`${header}\n${content}`)
      .then(() => toast(t("Diff 已复制", "Diff copied"), "success"))
      .catch(() => toast(t("复制失败", "Copy failed"), "error"));
  }

  const ActiveModeIcon = modeMeta[mode].icon;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("JSON 对比工具", "JSON Diff Tool")}</CardTitle>
        <CardDescription>
          {t(
            "对比两段 JSON 数据的结构和值差异，支持直接对比和排序后对比。",
            "Compare structure and value differences between two JSON payloads.",
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="tool-seo json-diff">
        <section className="json-diff__mode-bar">
          <span className="json-diff__mode-label">{t("对比模式：", "Compare Mode:")}</span>
          <div className="json-diff__mode-switch">
            {Object.entries(modeMeta).map(([key, meta]) => {
              const ModeIcon = meta.icon;
              return (
                <Button
                  key={key}
                  variant={mode === key ? "outline" : "ghost"}
                  size="sm"
                  className={`json-diff__mode-button ${
                    mode === key ? "json-diff__mode-button--active" : ""
                  }`.trim()}
                  onClick={() => {
                    setMode(key);
                    resetDiffState();
                  }}
                >
                  <ModeIcon size={14} />
                  {meta.label}
                </Button>
              );
            })}
          </div>
          <p className="json-diff__mode-note">{modeMeta[mode].note}</p>
        </section>

        <div className="json-diff__editors">
          <section className="json-diff__editor-panel">
            <div className="json-diff__editor-header">
              <span className="json-diff__editor-title">{t("左侧 JSON", "Left JSON")}</span>
              <Button variant="ghost" size="sm" onClick={() => handleFormat("left")}>
                {t("格式化", "Format")}
              </Button>
            </div>
            <Textarea
              mono
              className="json-diff__textarea"
              value={leftInput}
              onChange={(event) => handleInputChange("left", event.target.value)}
              placeholder={t("请输入 JSON 数据...", "Please enter JSON data...")}
            />
          </section>

          <section className="json-diff__editor-panel">
            <div className="json-diff__editor-header">
              <span className="json-diff__editor-title">{t("右侧 JSON", "Right JSON")}</span>
              <Button variant="ghost" size="sm" onClick={() => handleFormat("right")}>
                {t("格式化", "Format")}
              </Button>
            </div>
            <Textarea
              mono
              className="json-diff__textarea"
              value={rightInput}
              onChange={(event) => handleInputChange("right", event.target.value)}
              placeholder={t("请输入 JSON 数据...", "Please enter JSON data...")}
            />
          </section>
        </div>

        <div className="json-diff__toolbar">
          <Button className="json-diff__compare-button" onClick={() => handleCompare()}>
            <ActiveModeIcon size={16} />
            {modeMeta[mode].label}
          </Button>
          <div className="json-diff__toolbar-secondary">
            <Button variant="outline" onClick={handleSwap}>
              <ArrowLeftRight size={16} />
              {t("交换", "Swap")}
            </Button>
            <Button variant="outline" onClick={handleExample}>
              {t("示例", "Example")}
            </Button>
            <Button variant="outline" onClick={handleClear}>
              <Trash2 size={16} />
              {t("清空", "Clear")}
            </Button>
          </div>
        </div>

        <div className="json-diff__summary">
          <div className="json-diff__summary-badges">
            {[
              ["added", diffResult.counts.added],
              ["deleted", diffResult.counts.deleted],
              ["modified", diffResult.counts.modified],
              ["same", diffResult.counts.same],
              ["total", diffResult.counts.total],
            ].map(([status, value]) => (
              <span
                key={status}
                className={`json-diff__badge json-diff__badge--${status}`}
              >{`${t(
                status === "added"
                  ? "新增"
                  : status === "deleted"
                    ? "删除"
                    : status === "modified"
                      ? "修改"
                      : status === "same"
                        ? "相同"
                        : "总计",
                status === "added"
                  ? "Added"
                  : status === "deleted"
                    ? "Deleted"
                    : status === "modified"
                      ? "Modified"
                      : status === "same"
                        ? "Same"
                        : "Total",
              )}: ${value}`}</span>
            ))}
          </div>

          <div className="json-diff__summary-actions">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowAll((current) => !current)}
              disabled={!diffResult.counts.total}
            >
              {showAll ? <EyeOff size={16} /> : <Eye size={16} />}
              {showAll ? t("隐藏相同项", "Hide Same") : t("显示全部", "Show All")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyDiff}
              disabled={!visibleRows.length}
            >
              <Copy size={16} />
              {t("复制 Diff", "Copy Diff")}
            </Button>
          </div>
        </div>

        <div className="json-diff__table-shell">
          {hasCompared ? (
            visibleRows.length ? (
              <div className="json-diff__table-scroll">
                <table className="json-diff__table">
                  <thead>
                    <tr>
                      <th>{t("状态", "Status")}</th>
                      <th>{t("路径", "Path")}</th>
                      <th>{t("旧值", "Old Value")}</th>
                      <th>{t("新值", "New Value")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleRows.map((row) => {
                      const leftValue = formatJsonDiffValue(row.leftValue);
                      const rightValue = formatJsonDiffValue(row.rightValue);

                      return (
                        <tr
                          key={row.id}
                          className={`json-diff__row json-diff__row--${row.status}`}
                        >
                          <td>
                            <span
                              className={`json-diff__status-pill json-diff__status-pill--${row.status}`}
                            >
                              {statusMeta[row.status].symbol}
                            </span>
                          </td>
                          <td className="json-diff__path-cell" title={row.path}>
                            {row.path}
                          </td>
                          <td className="json-diff__value-cell json-diff__value-cell--old" title={leftValue}>
                            {leftValue}
                          </td>
                          <td className="json-diff__value-cell json-diff__value-cell--new" title={rightValue}>
                            {rightValue}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="json-diff__empty">
                {showAll
                  ? t("当前没有可显示的对比结果。", "There are no comparison rows to display.")
                  : t(
                      "未发现差异，点击“显示全部”查看相同项。",
                      "No differences found. Turn on Show All to inspect matching rows.",
                    )}
              </div>
            )
          ) : (
            <div className="json-diff__empty">
              {t(
                "填写左右 JSON 后点击上方按钮开始对比。",
                "Enter JSON on both sides and run the comparison.",
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function JsonTools({ tool, language }) {
  const toast = useToast();
  const [input, setInput] = useState(SAMPLE_JSON);
  const [output, setOutput] = useState("");
  const [typeName, setTypeName] = useState("ToolData");
  const [lastOutputKind, setLastOutputKind] = useState("json");

  const t = (zh, en) => (language === "en" ? en : zh);

  const jsonStats = useMemo(() => {
    const baseStats = [
      { label: t("字符", "Chars"), value: input.length },
      { label: t("行数", "Lines"), value: input ? input.split(/\r?\n/).length : 0 },
    ];

    try {
      const parsed = safeJsonParse(input);
      return {
        valid: true,
        stats: [
          ...baseStats,
          {
            label: t("顶层键", "Top-level keys"),
            value:
              parsed && typeof parsed === "object" && !Array.isArray(parsed)
                ? Object.keys(parsed).length
                : Array.isArray(parsed)
                  ? parsed.length
                  : 1,
          },
          {
            label: t("类型", "Type"),
            value: Array.isArray(parsed) ? "Array" : typeof parsed,
          },
        ],
      };
    } catch (error) {
      return {
        valid: false,
        stats: [
          ...baseStats,
          {
            label: t("状态", "Status"),
            value: input ? t("文本 / 无效 JSON", "Text / Invalid JSON") : t("空输入", "Empty"),
          },
        ],
      };
    }
  }, [input, language]);

  function run(action, outputKind = "text") {
    try {
      const value = action();
      const nextOutputKind =
        outputKind === "detect"
          ? typeof value === "string"
            ? "text"
            : "json"
          : outputKind;
      setOutput(typeof value === "string" ? value : JSON.stringify(value, null, 2));
      setLastOutputKind(nextOutputKind);
      toast(t("处理成功", "Completed"), "success");
    } catch (error) {
      toast(error.message || t("处理失败", "Action failed"), "error");
    }
  }

  function handleCopy() {
    copyText(output)
      .then(() => toast(t("已复制结果", "Copied"), "success"))
      .catch(() => toast(t("复制失败", "Copy failed"), "error"));
  }

  function handleClear() {
    setInput("");
    setOutput("");
    setLastOutputKind("json");
    if (CODEGEN_TOOL_IDS.includes(tool.id)) {
      setTypeName("ToolData");
    }
  }

  function handleDownload() {
    if (!output) {
      return;
    }

    const extensionMap = {
      json: "json",
      "json-sort": "json",
      "json-xml": "xml",
      "json-csv": "csv",
      "json-yaml": "yaml",
      "json-java": "java",
      "json-ts": "ts",
      "json-python": "py",
      "json-go": "go",
      jwt: "json",
    };
    const extension =
      tool.id === "json" ? (lastOutputKind === "json" ? "json" : "txt") : extensionMap[tool.id] || "txt";
    downloadTextFile(`${tool.id}.${extension}`, output, "text/plain;charset=utf-8");
    toast(t("文件已下载", "File downloaded"), "success");
  }

  if (tool.id === "json-diff") {
    return <JsonDiffWorkspace language={language} />;
  }

  const actions = {
    json: [
      [t("格式化", "Format"), () => formatJson(input, 2), "json"],
      [t("视图", "View"), () => formatJson(input, 2), "json"],
      [t("压缩", "Minify"), () => minifyJson(input), "json"],
      [t("校验", "Validate"), () => formatJson(input, 2), "json"],
      [t("转义", "Escape"), () => escapeJsonString(input), "text"],
      [t("反转义", "Unescape"), () => unescapeJsonString(input), "detect"],
    ],
    "json-sort": [
      [
        t("按键排序", "Sort Keys"),
        () => JSON.stringify(sortJsonValue(safeJsonParse(input)), null, 2),
        "json",
      ],
    ],
    "json-xml": [[t("转换为 XML", "Convert to XML"), () => jsonToXml(safeJsonParse(input)), "text"]],
    "json-csv": [[t("转换为 CSV", "Convert to CSV"), () => jsonToCsv(safeJsonParse(input)), "text"]],
    "json-yaml": [[t("转换为 YAML", "Convert to YAML"), () => jsonToYaml(safeJsonParse(input)), "text"]],
    "json-java": [[t("生成 Java", "Generate Java"), () => jsonToJava(typeName, safeJsonParse(input)), "text"]],
    "json-ts": [
      [t("生成 TypeScript", "Generate TypeScript"), () => jsonToTypeScript(typeName, safeJsonParse(input)), "text"],
    ],
    "json-python": [[t("生成 Python", "Generate Python"), () => jsonToPython(typeName, safeJsonParse(input)), "text"]],
    "json-go": [[t("生成 Go", "Generate Go"), () => jsonToGo(typeName, safeJsonParse(input)), "text"]],
    jwt: [[t("解析 JWT", "Decode JWT"), () => decodeJwt(input, language), "json"]],
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{tool.name[language]}</CardTitle>
        <CardDescription>
          {tool.id === "json"
            ? t(
                "在一个工作台中完成 JSON 格式化、视图、压缩、转义与反转义。",
                "Format, inspect, minify, escape and unescape JSON in one workspace.",
              )
            : t(
                "针对 JSON 数据提供格式化、校验、结构化转换与代码生成能力。",
                "Format, validate and transform JSON into readable structures or starter code.",
              )}
        </CardDescription>
      </CardHeader>
      <CardContent className="tool-seo">
        {CODEGEN_TOOL_IDS.includes(tool.id) && (
          <Field
            label={t("类型名称", "Type name")}
            hint={t("用于生成类名或接口名。", "Used as the generated type or class name.")}
          >
            <Input value={typeName} onChange={(event) => setTypeName(event.target.value)} />
          </Field>
        )}

        <Field
          label={tool.id === "json" ? t("输入内容", "Input") : t("输入 JSON", "Input JSON")}
          hint={
            tool.id === "json"
              ? t(
                  "支持 JSON 对象、数组，或需要转义的普通文本。",
                  "Supports JSON objects, arrays, or plain text that needs escaping.",
                )
              : t("可粘贴对象或对象数组。", "Paste an object or an array of objects.")
          }
        >
          <Textarea mono size="lg" value={input} onChange={(event) => setInput(event.target.value)} />
        </Field>

        <div className="button-row">
          {(actions[tool.id] || []).map(([label, action, outputKind]) => (
            <Button key={label} onClick={() => run(action, outputKind)}>
              {label}
            </Button>
          ))}
          <Button variant="outline" onClick={handleClear}>
            {t("清空", "Clear")}
          </Button>
          {output ? (
            <Button variant="outline" onClick={handleCopy}>
              {t("复制结果", "Copy result")}
            </Button>
          ) : null}
          {output ? (
            <Button variant="secondary" onClick={handleDownload}>
              {t("下载结果", "Download")}
            </Button>
          ) : null}
        </div>

        <StatGrid items={jsonStats.stats} />

        <Field
          label={t("输出结果", "Output")}
          hint={t("处理结果会显示在这里。", "The transformed result will appear here.")}
        >
          <Textarea mono size="lg" value={output} readOnly placeholder={t("等待处理结果", "Waiting for output")} />
        </Field>
      </CardContent>
    </Card>
  );
}

function decodeJwt(token, language) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const parts = token.split(".");
  if (parts.length < 2) {
    throw new Error(t("请输入有效的 JWT", "Enter a valid JWT"));
  }
  const parsePart = (part) =>
    JSON.parse(
      decodeURIComponent(
        atob(part.replaceAll("-", "+").replaceAll("_", "/"))
          .split("")
          .map((char) => `%${char.charCodeAt(0).toString(16).padStart(2, "0")}`)
          .join(""),
      ),
    );
  const header = parsePart(parts[0]);
  const payload = parsePart(parts[1]);
  return JSON.stringify(
    {
      header,
      payload,
      expiredAt: payload.exp ? new Date(payload.exp * 1000).toLocaleString() : t("未提供", "Not provided"),
    },
    null,
    2,
  );
}
