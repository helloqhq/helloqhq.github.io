import { useState } from "react";
import { Check, Copy, Eraser, FlaskConical, X } from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  Field,
  StatGrid,
  Textarea,
} from "../components/ui";
import { useToast } from "../components/toast";
import { ipErrorMessage, validateIpLines } from "../lib/ip-validation.js";
import "./ip-validator.css";

const EXAMPLE =
  "192.168.1.1\n256.1.2.3\n192.168.001.1\n2001:DB8::1\n::1\n::ffff:192.0.2.1\n2001::db8::1\n192.168.1.1/24";

export function IpValidatorTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const [input, setInput] = useState("");
  const [results, setResults] = useState(null);
  const validCount = results?.filter((result) => result.valid).length || 0;

  function changeInput(value) {
    setInput(value);
    setResults(null);
  }

  function detect(event) {
    event.preventDefault();
    const entries = validateIpLines(input);
    if (!entries.length) {
      toast(
        t("请输入至少一个 IP 地址", "Enter at least one IP address"),
        "error",
      );
      return;
    }
    setResults(entries);
  }

  async function copyResults() {
    const text = [
      t(
        "行号\t原始输入\t结果\t类型\t说明",
        "Line\tOriginal input\tResult\tType\tDetails",
      ),
      ...results.map((result) =>
        [
          result.line,
          JSON.stringify(result.input),
          result.valid ? t("合法", "Valid") : t("不合法", "Invalid"),
          result.type || "—",
          result.valid
            ? t("格式合法", "Valid format")
            : ipErrorMessage(result.error, language),
        ].join("\t"),
      ),
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      toast(t("检测结果已复制", "Results copied"), "success");
    } catch {
      toast(
        t(
          "复制失败，请允许浏览器访问剪贴板",
          "Copy failed. Allow clipboard access in your browser.",
        ),
        "error",
      );
    }
  }

  return (
    <Card className="workspace-card--compact ip-validator">
      <CardContent className="ip-validator__content">
        <form onSubmit={detect} className="ip-validator__form">
          <Field
            label={t("IP 地址", "IP addresses")}
            htmlFor="ip-validator-input"
            hint={t(
              "每行一个地址，支持 IPv4 与 IPv6 混合输入。",
              "One address per line. IPv4 and IPv6 can be mixed.",
            )}
          >
            <Textarea
              id="ip-validator-input"
              mono
              size="lg"
              value={input}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              aria-describedby="ip-validator-rules"
              placeholder={"192.168.1.1\n2001:db8::1\n::ffff:192.0.2.1"}
              onChange={(event) => changeInput(event.target.value)}
            />
          </Field>
          <div className="ip-validator__actions">
            <Button type="submit">
              <Check size={16} />
              {t("检测", "Validate")}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => changeInput(EXAMPLE)}
            >
              <FlaskConical size={16} />
              {t("示例", "Example")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => changeInput("")}
            >
              <Eraser size={16} />
              {t("清空", "Clear")}
            </Button>
          </div>
        </form>
        <p id="ip-validator-rules" className="ip-validator__note">
          {t(
            "本地校验格式，输入不会上传。自动忽略空行和首尾空白；IPv4 不接受前导零。仅支持纯 IP 地址，格式合法不代表能够连接。",
            "Validated locally without uploading input. Blank lines and surrounding whitespace are ignored; IPv4 leading zeros are rejected. Bare IP addresses only. Valid format does not imply connectivity.",
          )}
        </p>
        <div
          aria-live="polite"
          aria-atomic="true"
          className="ip-validator__announcement"
        >
          {results
            ? t(
                `检测完成：${results.length} 条，${validCount} 条合法，${results.length - validCount} 条不合法。`,
                `Validation complete: ${results.length} entries, ${validCount} valid, ${results.length - validCount} invalid.`,
              )
            : ""}
        </div>
        {results ? (
          <section
            className="ip-validator__results"
            aria-labelledby="ip-validator-results"
          >
            <div className="ip-validator__result-heading">
              <h2 id="ip-validator-results">{t("检测结果", "Results")}</h2>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={copyResults}
              >
                <Copy size={16} />
                {t("复制结果", "Copy results")}
              </Button>
            </div>
            <StatGrid
              compact
              items={[
                { label: t("总条数", "Total"), value: results.length },
                { label: t("合法", "Valid"), value: validCount },
                {
                  label: t("不合法", "Invalid"),
                  value: results.length - validCount,
                },
                {
                  label: "IPv4",
                  value: results.filter((result) => result.type === "IPv4")
                    .length,
                },
                {
                  label: "IPv6",
                  value: results.filter((result) => result.type === "IPv6")
                    .length,
                },
              ]}
            />
            <div
              className="ip-validator__table-shell"
              role="region"
              aria-label={t("逐行检测结果", "Results by line")}
              tabIndex={0}
            >
              <table className="ip-validator__table">
                <thead>
                  <tr>
                    <th scope="col">{t("行号", "Line")}</th>
                    <th scope="col">{t("原始输入", "Original input")}</th>
                    <th scope="col">{t("结果", "Result")}</th>
                    <th scope="col">{t("类型", "Type")}</th>
                    <th scope="col">{t("说明", "Details")}</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((result) => (
                    <tr key={result.line}>
                      <td className="ip-validator__line">{result.line}</td>
                      <td>
                        <code className="ip-validator__address">
                          {result.input}
                        </code>
                      </td>
                      <td>
                        <span
                          className={`ip-validator__status ${result.valid ? "ip-validator__status--valid" : "ip-validator__status--invalid"}`}
                        >
                          {result.valid ? (
                            <Check size={14} aria-hidden="true" />
                          ) : (
                            <X size={14} aria-hidden="true" />
                          )}
                          {result.valid
                            ? t("合法", "Valid")
                            : t("不合法", "Invalid")}
                        </span>
                      </td>
                      <td>{result.type || "—"}</td>
                      <td className="ip-validator__detail">
                        {result.valid
                          ? t("格式合法", "Valid format")
                          : ipErrorMessage(result.error, language)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}
      </CardContent>
    </Card>
  );
}
