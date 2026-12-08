import { useMemo, useState } from "react";
import { Copy, FlaskConical } from "lucide-react";
import { Button, Card, CardContent, Field, Input, StatGrid } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import { convertUsdUppercase, usdMessage } from "../lib/usd-uppercase";
import "./local-tools.css";
import "./chinese-text-tools.css";
import "./usd-uppercase.css";

const EXAMPLES = ["1234.56", "1007.14", "0.99", "1,250,000", "999,999,999,999.99"];

export function UsdUppercaseTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const [input, setInput] = useState("");
  const [only, setOnly] = useState(false);
  const [usdWord, setUsdWord] = useState(false);

  const result = useMemo(() => {
    if (!input.trim()) return null;
    return convertUsdUppercase(input, { only, currency: usdWord ? "US Dollars" : "Dollars" });
  }, [input, only, usdWord]);

  async function copy() {
    try {
      await copyText(result.output);
      toast(t("已复制大写金额", "Capital amount copied"), "success");
    } catch {
      toast(t("复制失败，请手动复制。", "Copy failed. Please copy manually."), "error");
    }
  }

  return (
    <Card>
      <CardContent className="local-tool__content">
        <Field
          label={t("小写金额", "Amount")}
          hint={t("支持 $、千分位逗号与全角数字", "Accepts $, thousands separators and full-width digits")}
          htmlFor="usd-input"
        >
          <Input
            id="usd-input"
            mono
            inputMode="decimal"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t("例如 1234.56", "e.g. 1234.56")}
          />
        </Field>
        <div className="button-row usd-uppercase__options">
          <label className="cn-tools__checkbox">
            <input
              type="checkbox"
              checked={only}
              onChange={(e) => setOnly(e.target.checked)}
            />
            {t("以 “Only” 结尾", 'End with "Only"')}
          </label>
          <label className="cn-tools__checkbox">
            <input
              type="checkbox"
              checked={usdWord}
              onChange={(e) => setUsdWord(e.target.checked)}
            />
            {t("使用 “US Dollars”（否则为 “Dollars”）", 'Use "US Dollars" (otherwise "Dollars")')}
          </label>
          <Button variant="ghost" onClick={() => setInput("")}>
            {t("清空", "Clear")}
          </Button>
        </div>
        <div className="cn-tools__examples">
          <span className="cn-tools__examples-label">
            <FlaskConical size={14} style={{ verticalAlign: "-2px", marginRight: 4 }} />
            {t("示例：", "Examples:")}
          </span>
          {EXAMPLES.map((amount) => (
            <Button key={amount} variant="outline" size="sm" onClick={() => setInput(amount)}>
              {amount}
            </Button>
          ))}
        </div>
        <p
          role="status"
          className={
            result && !result.ok
              ? "local-tool__error"
              : result?.ok
                ? "local-tool__success"
                : "local-tool__note"
          }
        >
          {result
            ? result.ok
              ? t("转换完成，可复制大写金额。", "Converted. Copy the capital amount.")
              : usdMessage(result.error, language)
            : t(
                "输入金额后实时转换为英文支票大写，最多两位小数。",
                "Enter an amount to convert it live into English check wording, up to two decimals.",
              )}
        </p>
        {result?.ok && (
          <>
            <p className="usd-uppercase__result">{result.output}</p>
            <StatGrid
              compact
              items={[
                { label: t("千分位金额", "Formatted amount"), value: `$ ${result.formatted}` },
                { label: t("美分", "Cents"), value: `${result.fraction}/100` },
                {
                  label: t("货币词", "Currency word"),
                  value: result.currency || t("无", "None"),
                },
              ]}
            />
            <div className="button-row">
              <Button variant="outline" onClick={copy}>
                <Copy size={16} />
                {t("复制大写金额", "Copy capital amount")}
              </Button>
            </div>
          </>
        )}
        <p className="local-tool__note">
          {t(
            "按英文支票惯例书写：每三位一组使用 thousand / million / billion，十位与个位之间用连字符，整数部分不使用 and，美分固定写为 xx/100。计算在浏览器本地完成，不上传金额；正式票据请以财务复核为准。",
            "Follows English check conventions: thousands grouped with thousand / million / billion, a hyphen between tens and units, no \"and\" inside the whole-dollar part, and cents always written as xx/100. Calculations run locally; verify formal documents with your finance team.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}
