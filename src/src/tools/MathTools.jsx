import { trackToolEvent } from "../lib/analytics.js";
import { useMemo, useState } from "react";
import {
  Button,
  Card,
  CardContent,
  Field,
  Input,
  Select,
  StatGrid,
  Textarea,
} from "../components/ui";
import { useToast } from "../components/toast";
import {
  formatNumber,
  gcd,
  lcm,
  randomNumbers,
  generatePrimes,
  variance,
  copyText,
} from "../lib/tool-utils";

export function MathTools({ tool, language }) {
  const toast = useToast();
  const t = (zh, en) => (language === "en" ? en : zh);
  const [a, setA] = useState("24");
  const [b, setB] = useState("36");
  const [count, setCount] = useState(10);
  const [min, setMin] = useState(1);
  const [max, setMax] = useState(100);
  const [unique, setUnique] = useState(false);
  const [listText, setListText] = useState("1, 2, 3, 4, 5");
  const [output, setOutput] = useState("");

  const varianceStats = useMemo(() => {
    if (tool.id !== "variance") {
      return null;
    }
    try {
      return variance(listText.split(/[\s,]+/).filter(Boolean));
    } catch (error) {
      return null;
    }
  }, [listText, tool.id]);

  function run() {
    trackToolEvent("tool_start", tool.id, language, "round", "number");
    try {
      if (tool.id === "pi-calculator") {
        const precision = Number(count);
        if (count === "" || !Number.isInteger(precision) || precision < 0 || precision > 15) {
          throw new Error(t("请输入 0–15 的整数小数位数", "Enter an integer from 0 to 15 for decimal places"));
        }
        setOutput(Math.PI.toFixed(precision));
        trackToolEvent("tool_success", tool.id, language, "round", "number");
      }
      if (tool.id === "gcd-lcm") {
        setOutput(
          JSON.stringify(
            {
              gcd: gcd(a, b),
              lcm: lcm(a, b),
            },
            null,
            2,
          ),
        );
      }
      if (tool.id === "bitwise") {
        const left = Number(a);
        const right = Number(b);
        setOutput(
          JSON.stringify(
            {
              and: left & right,
              or: left | right,
              xor: left ^ right,
              leftShift: left << 1,
              rightShift: left >> 1,
              not: ~left,
            },
            null,
            2,
          ),
        );
      }
      if (tool.id === "random-generator") {
        setOutput(randomNumbers({ count, min, max, unique }).join(", "));
      }
      if (tool.id === "prime-generator") {
        setOutput(generatePrimes(Number(max)).join(", "));
      }
      if (tool.id === "variance" && varianceStats) {
        setOutput(JSON.stringify(varianceStats, null, 2));
      }
      toast(t("计算完成", "Calculated"), "success");
    } catch (error) {
      trackToolEvent("tool_error", tool.id, language, "round", "number", "invalid_input");
      toast(error.message || t("计算失败", "Calculation failed"), "error");
    }
  }

  return (
    <Card className="workspace-card--compact">
      <CardContent className="tool-seo tool-seo--compact">
        {(tool.id === "gcd-lcm" || tool.id === "bitwise") && (
          <div className="two-column">
            <Field label="A">
              <Input value={a} onChange={(event) => setA(event.target.value)} />
            </Field>
            <Field label="B">
              <Input value={b} onChange={(event) => setB(event.target.value)} />
            </Field>
          </div>
        )}

        {(tool.id === "pi-calculator" || tool.id === "random-generator") && (
          <Field label={tool.id === "pi-calculator" ? t("小数位数（0–15）", "Decimal places (0–15)") : t("数量 / 精度", "Count / precision")}>
            <Input type="number" min={tool.id === "pi-calculator" ? 0 : undefined} max={tool.id === "pi-calculator" ? 15 : undefined} step="1" value={count} onChange={(event) => setCount(tool.id === "pi-calculator" ? event.target.value : Number(event.target.value))} />
          </Field>
        )}

        {tool.id === "random-generator" ? (
          <div className="quad-grid">
            <Field label={t("最小值", "Min")}>
              <Input type="number" value={min} onChange={(event) => setMin(Number(event.target.value))} />
            </Field>
            <Field label={t("最大值", "Max")}>
              <Input type="number" value={max} onChange={(event) => setMax(Number(event.target.value))} />
            </Field>
            <Field label={t("是否唯一", "Unique")}>
              <Select value={unique ? "yes" : "no"} onChange={(event) => setUnique(event.target.value === "yes")}>
                <option value="no">{t("否", "No")}</option>
                <option value="yes">{t("是", "Yes")}</option>
              </Select>
            </Field>
          </div>
        ) : null}

        {tool.id === "prime-generator" ? (
          <Field label={t("最大值", "Upper limit")}>
            <Input type="number" value={max} onChange={(event) => setMax(Number(event.target.value))} />
          </Field>
        ) : null}

        {tool.id === "variance" ? (
          <>
            <Field label={t("数字列表", "Number list")}>
              <Textarea value={listText} onChange={(event) => setListText(event.target.value)} />
            </Field>
            {varianceStats ? (
              <StatGrid
                items={[
                  { label: t("平均值", "Mean"), value: formatNumber(varianceStats.mean) },
                  { label: t("方差", "Variance"), value: formatNumber(varianceStats.variance) },
                  { label: t("标准差", "Std. dev"), value: formatNumber(varianceStats.stdDev) },
                ]}
              />
            ) : null}
          </>
        ) : null}

        <div className="button-row math-tool__actions">
          <Button onClick={run}>{t("运行", "Run")}</Button>
          {tool.id === "pi-calculator" && output ? <Button variant="outline" onClick={() => copyText(output).then(() => {
            trackToolEvent("result_copy", tool.id, language, "copy", "number");
            toast(t("已复制结果", "Copied"), "success");
          }).catch(() => {
            trackToolEvent("tool_error", tool.id, language, "copy", "number", "copy_failed");
            toast(t("复制失败", "Copy failed"), "error");
          })}>{t("复制结果", "Copy result")}</Button> : null}
        </div>
        {output ? (
          <Field label={t("结果", "Result")}>
            <Textarea value={output} readOnly />
          </Field>
        ) : null}
      </CardContent>
    </Card>
  );
}
