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

export function JsonTools({ tool, language }) {
  const toast = useToast();
  const [input, setInput] = useState(SAMPLE_JSON);
  const [output, setOutput] = useState("");
  const [typeName, setTypeName] = useState("ToolData");

  const t = (zh, en) => (language === "en" ? en : zh);

  const jsonStats = useMemo(() => {
    try {
      const parsed = safeJsonParse(input);
      const pretty = JSON.stringify(parsed, null, 2);
      return {
        valid: true,
        stats: [
          { label: t("字符", "Chars"), value: pretty.length },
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
        stats: [{ label: t("状态", "Status"), value: t("无效 JSON", "Invalid JSON") }],
      };
    }
  }, [input, language]);

  function run(action) {
    try {
      const value = action();
      setOutput(typeof value === "string" ? value : JSON.stringify(value, null, 2));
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
    if (tool.id === "json-java" || tool.id === "json-ts" || tool.id === "json-python" || tool.id === "json-go") {
      setTypeName("ToolData");
    }
  }

  function handleDownload() {
    if (!output) {
      return;
    }

    const extensionMap = {
      json: "json",
      "json-viewer": "json",
      "json-escape": "txt",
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
    const extension = extensionMap[tool.id] || "txt";
    downloadTextFile(`${tool.id}.${extension}`, output, "text/plain;charset=utf-8");
    toast(t("文件已下载", "File downloaded"), "success");
  }

  const actions = {
    json: [
      [t("格式化", "Format"), () => formatJson(input, 2)],
      [t("压缩", "Minify"), () => minifyJson(input)],
      [t("校验", "Validate"), () => formatJson(input, 2)],
    ],
    "json-viewer": [[t("解析 JSON", "Parse JSON"), () => formatJson(input, 2)]],
    "json-escape": [
      [t("转义", "Escape"), () => escapeJsonString(input)],
      [t("反转义", "Unescape"), () => unescapeJsonString(input)],
    ],
    "json-sort": [
      [
        t("按键排序", "Sort Keys"),
        () => JSON.stringify(sortJsonValue(safeJsonParse(input)), null, 2),
      ],
    ],
    "json-xml": [[t("转换为 XML", "Convert to XML"), () => jsonToXml(safeJsonParse(input))]],
    "json-csv": [[t("转换为 CSV", "Convert to CSV"), () => jsonToCsv(safeJsonParse(input))]],
    "json-yaml": [[t("转换为 YAML", "Convert to YAML"), () => jsonToYaml(safeJsonParse(input))]],
    "json-java": [[t("生成 Java", "Generate Java"), () => jsonToJava(typeName, safeJsonParse(input))]],
    "json-ts": [
      [t("生成 TypeScript", "Generate TypeScript"), () => jsonToTypeScript(typeName, safeJsonParse(input))],
    ],
    "json-python": [[t("生成 Python", "Generate Python"), () => jsonToPython(typeName, safeJsonParse(input))]],
    "json-go": [[t("生成 Go", "Generate Go"), () => jsonToGo(typeName, safeJsonParse(input))]],
    jwt: [[t("解析 JWT", "Decode JWT"), () => decodeJwt(input, language)]],
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{tool.name[language]}</CardTitle>
        <CardDescription>
          {t(
            "针对 JSON 数据提供格式化、校验、结构化转换与代码生成能力。",
            "Format, validate and transform JSON into readable structures or starter code.",
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="tool-seo">
        {(tool.id === "json-java" ||
          tool.id === "json-ts" ||
          tool.id === "json-python" ||
          tool.id === "json-go") && (
          <Field
            label={t("类型名称", "Type name")}
            hint={t("用于生成类名或接口名。", "Used as the generated type or class name.")}
          >
            <Input value={typeName} onChange={(event) => setTypeName(event.target.value)} />
          </Field>
        )}

        <Field
          label={t("输入 JSON", "Input JSON")}
          hint={t("可粘贴对象或对象数组。", "Paste an object or an array of objects.")}
        >
          <Textarea mono size="lg" value={input} onChange={(event) => setInput(event.target.value)} />
        </Field>

        <div className="button-row">
          {(actions[tool.id] || []).map(([label, action]) => (
            <Button key={label} onClick={() => run(action)}>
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
