import { useState } from "react";
import { Copy, TrendingUp } from "lucide-react";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";

const DEFAULT_COUNT = "20";
const MAX_COUNT = 2000;

function parseCount(value, language) {
  const total = Number(value);

  if (!Number.isInteger(total) || total <= 0) {
    throw new Error(language === "en" ? "Enter a positive integer." : "请输入大于 0 的整数。");
  }

  if (total > MAX_COUNT) {
    throw new Error(
      language === "en"
        ? `Keep the count at ${MAX_COUNT} or less to keep the page responsive.`
        : `为保证页面响应速度，请将生成项数控制在 ${MAX_COUNT} 以内。`,
    );
  }

  return total;
}

function buildFibonacciEntries(total) {
  const entries = [];
  let current = 0n;
  let next = 1n;

  for (let index = 0; index < total; index += 1) {
    entries.push({
      index,
      value: current.toString(),
    });
    [current, next] = [next, current + next];
  }

  return entries;
}

function formatFibonacciOutput(entries, language) {
  const sequenceLabel = language === "en" ? "Sequence" : "序列";
  const lines = [
    language === "en" ? "Fibonacci sequence:" : "斐波那契数列:",
    "",
    ...entries.map((entry) => `F(${entry.index}) = ${entry.value}`),
    "",
    `${sequenceLabel}: ${entries.map((entry) => entry.value).join(", ")}`,
  ];

  return lines.join("\n");
}

export function FibonacciTool({ language }) {
  const toast = useToast();
  const t = (zh, en) => (language === "en" ? en : zh);
  const [count, setCount] = useState(DEFAULT_COUNT);
  const [entries, setEntries] = useState(() => buildFibonacciEntries(Number(DEFAULT_COUNT)));

  const output = formatFibonacciOutput(entries, language);

  function handleSubmit(event) {
    event.preventDefault();

    try {
      const total = parseCount(count, language);
      setEntries(buildFibonacciEntries(total));
      toast(t("数列已生成", "Sequence generated"), "success");
    } catch (error) {
      toast(error.message || t("生成失败", "Failed to generate the sequence"), "error");
    }
  }

  function handleCopy() {
    copyText(output)
      .then(() => toast(t("结果已复制", "Result copied"), "success"))
      .catch(() => toast(t("复制失败", "Copy failed"), "error"));
  }

  return (
    <Card className="fibonacci-tool">
      <CardHeader>
        <CardTitle>{t("斐波那契数列生成", "Fibonacci Sequence Generator")}</CardTitle>
        <CardDescription>
          {t("生成斐波那契数列", "Generate a Fibonacci sequence directly in the browser.")}
        </CardDescription>
      </CardHeader>

      <CardContent className="fibonacci-tool__content">
        <section className="fibonacci-tool__formula" aria-label={t("公式说明", "Formula summary")}>
          <p className="fibonacci-tool__formula-title">{t("斐波那契数列：", "Fibonacci sequence:")}</p>
          <p>F(0) = 0, F(1) = 1</p>
          <p>{t("F(n) = F(n-1) + F(n-2)，当 n ≥ 2", "F(n) = F(n-1) + F(n-2), when n ≥ 2")}</p>
          <p>{t("序列开始: 0, 1, 1, 2, 3, 5, 8, 13, 21, 34, 55...", "Starts with: 0, 1, 1, 2, 3, 5, 8, 13, 21, 34, 55...")}</p>
        </section>

        <form className="fibonacci-tool__form" onSubmit={handleSubmit}>
          <div className="fibonacci-tool__field">
            <label className="fibonacci-tool__label" htmlFor="fibonacci-count">
              {t("生成项数", "Number of terms")}
            </label>
            <Input
              id="fibonacci-count"
              className="fibonacci-tool__input"
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              spellCheck={false}
              value={count}
              onChange={(event) => setCount(event.target.value)}
            />
            <p className="fibonacci-tool__hint">
              {t(
                `使用 BigInt 支持大数计算，建议单次生成 1 - ${MAX_COUNT} 项。`,
                `BigInt is used for large values. For responsiveness, keep it between 1 and ${MAX_COUNT} terms.`,
              )}
            </p>
          </div>

          <Button className="fibonacci-tool__submit" type="submit">
            <TrendingUp size={16} />
            {t("生成数列", "Generate sequence")}
          </Button>
        </form>

        <section className="fibonacci-tool__result" aria-label={t("生成结果", "Generated result")}>
          <div className="fibonacci-tool__result-head">
            <h3>{t("生成结果", "Generated result")}</h3>
            <Button
              aria-label={t("复制结果", "Copy result")}
              className="fibonacci-tool__copy"
              size="icon"
              type="button"
              variant="ghost"
              onClick={handleCopy}
            >
              <Copy size={16} />
            </Button>
          </div>

          <div className="fibonacci-tool__output">
            <pre>{output}</pre>
          </div>
        </section>
      </CardContent>
    </Card>
  );
}
