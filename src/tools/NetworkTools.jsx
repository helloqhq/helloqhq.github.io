import { useMemo, useState } from "react";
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
import { browserInfo, copyText, parseUrlDetails, randomIPv4, randomIPv6, randomMacAddress } from "../lib/tool-utils";

const USER_AGENTS = [
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_3) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Edge/132.0.0.0 Safari/537.36",
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1",
];

export function NetworkTools({ tool, language }) {
  const toast = useToast();
  const t = (zh, en) => (language === "en" ? en : zh);
  const [input, setInput] = useState("https://utool.top/tools/json-formatter?mode=pretty#result");
  const [output, setOutput] = useState("");
  const browser = useMemo(() => browserInfo(), []);

  function clearAll() {
    setInput("");
    setOutput("");
  }

  function run() {
    try {
      if (tool.id === "ip-generator") {
        setOutput(JSON.stringify({ ipv4: randomIPv4(), ipv6: randomIPv6() }, null, 2));
      }
      if (tool.id === "ua-generator") {
        setOutput(USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)]);
      }
      if (tool.id === "mac-generator") {
        setOutput(randomMacAddress());
      }
      if (tool.id === "url-parser") {
        setOutput(JSON.stringify(parseUrlDetails(input), null, 2));
      }
      if (tool.id === "ip-info") {
        setOutput(JSON.stringify(browser, null, 2));
      }
      toast(t("处理成功", "Completed"), "success");
    } catch (error) {
      toast(error.message || t("处理失败", "Action failed"), "error");
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{tool.name[language]}</CardTitle>
        <CardDescription>
          {t(
            "网络工具涵盖地址生成、URL 解析与当前浏览器环境识别。",
            "Network pages cover address generation, URL parsing and current browser environment inspection.",
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="tool-seo">
        {tool.id === "url-parser" ? (
          <Field label="URL">
            <Input mono value={input} onChange={(event) => setInput(event.target.value)} />
          </Field>
        ) : null}
        {tool.id === "ip-info" ? (
          <StatGrid
            items={[
              { label: t("浏览器语言", "Language"), value: browser.language },
              { label: t("时区", "Timezone"), value: browser.timezone },
              { label: t("视口", "Viewport"), value: browser.viewport },
            ]}
          />
        ) : null}
        <div className="button-row">
          <Button onClick={run}>
            {tool.id === "ua-generator" || tool.id === "ip-generator" || tool.id === "mac-generator"
              ? t("生成", "Generate")
              : t("解析 / 查看", "Analyze")}
          </Button>
          <Button variant="outline" onClick={clearAll}>
            {t("清空", "Clear")}
          </Button>
          {output ? (
            <Button
              variant="secondary"
              onClick={() =>
                copyText(output)
                  .then(() => toast(t("已复制", "Copied"), "success"))
                  .catch(() => toast(t("复制失败", "Copy failed"), "error"))
              }
            >
              {t("复制结果", "Copy result")}
            </Button>
          ) : null}
        </div>
        {tool.id === "ip-info" ? (
          <div className="subtle-note">
            {t(
              "浏览器环境信息来自当前设备与窗口上下文，不会查询外部 IP 数据库。",
              "Browser environment info comes from the current device and window context without querying an external IP database.",
            )}
          </div>
        ) : null}
        <Field label={t("结果", "Result")}>
          <Textarea mono size="lg" value={output} readOnly placeholder={t("等待处理结果", "Waiting for output")} />
        </Field>
      </CardContent>
    </Card>
  );
}
