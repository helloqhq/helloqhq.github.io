import { useMemo, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Button,
  Field,
  Input,
  Textarea,
  StatGrid,
} from "../components/ui";
import { useToast } from "../components/toast";
import {
  copyText,
  downloadTextFile,
  escapeJsonString,
  formatJson,
  jsonToCsv,
  jsonToGo,
  jsonToJava,
  jsonToTypeScript,
  jsonToPython,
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

const CODEGEN_TOOL_IDS = ["json-java", "json-ts", "json-python", "json-go"];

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
    const extension = tool.id === "json" ? (lastOutputKind === "json" ? "json" : "txt") : (extensionMap[tool.id] || "txt");
    downloadTextFile(`${tool.id}.${extension}`, output, "text/plain;charset=utf-8");
    toast(t("文件已下载", "File downloaded"), "success");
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
              ? t("支持 JSON 对象、数组，或需要转义的普通文本。", "Supports JSON objects, arrays, or plain text that needs escaping.")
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
