import { useMemo, useState } from "react";
import { Copy, FlaskConical } from "lucide-react";
import { Button, Card, CardContent, Field, Input, StatGrid } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import { convertRmbUppercase, rmbMessage } from "../lib/rmb-uppercase";
import "./local-tools.css";
import "./chinese-text-tools.css";

const EXAMPLES = ["1234.56", "1007.14", "107000.53", "100000000", "0.53"];

export function RmbUppercaseTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const [input, setInput] = useState("");
  const [prefix, setPrefix] = useState(true);

  const result = useMemo(() => {
    if (!input.trim()) return null;
    return convertRmbUppercase(input, { prefix });
  }, [input, prefix]);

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
          hint={t("支持 ¥、千分位逗号与全角数字", "Accepts ¥, thousands separators and full-width digits")}
          htmlFor="rmb-input"
        >
          <Input
            id="rmb-input"
            mono
            inputMode="decimal"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t("例如 1234.56", "e.g. 1234.56")}
          />
        </Field>
        <div className="button-row">
          <label className="cn-tools__checkbox">
            <input
              type="checkbox"
              checked={prefix}
              onChange={(e) => setPrefix(e.target.checked)}
            />
            {t("添加“人民币”前缀", 'Add "人民币" prefix')}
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
              : rmbMessage(result.error, language)
            : t(
                "输入金额后实时转换为会计大写，最多两位小数。",
                "Enter an amount to convert it live into accounting capital notation, up to two decimals.",
              )}
        </p>
        {result?.ok && (
          <>
            <p className="cn-tools__rmb-result">{result.output}</p>
            <StatGrid
              compact
              items={[
                { label: t("千分位金额", "Formatted amount"), value: `¥ ${result.formatted}` },
                { label: t("角", "Jiao"), value: result.fraction[0] },
                { label: t("分", "Fen"), value: result.fraction[1] },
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
            "按会计规范使用壹贰叁肆伍陆柒捌玖拾佰仟万亿元角分整书写：元后无角分写“整”，角后无分可不写“整”，有分无角在元后补“零”。计算在浏览器本地完成，不上传金额；正式票据请以财务复核为准。",
            "Follows accounting conventions with 壹贰叁肆伍陆柒捌玖拾佰仟万亿元角分整. Calculations run locally; verify formal documents with your finance team.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}