import { useEffect, useState } from "react";
import { Delete } from "lucide-react";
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
  binaryFromGray,
  calculateComplement,
  copyText,
  grayFromBinary,
  parseScientific,
  scientificNotation,
} from "../lib/tool-utils";

function evaluateInBase(left, right, operator, base) {
  const leftValue = parseInt(left, base);
  const rightValue = parseInt(right, base);
  if (Number.isNaN(leftValue) || Number.isNaN(rightValue)) {
    throw new Error("Invalid number.");
  }
  const map = {
    "+": leftValue + rightValue,
    "-": leftValue - rightValue,
    "*": leftValue * rightValue,
    "/": rightValue === 0 ? NaN : leftValue / rightValue,
    "%": leftValue % rightValue,
  };
  return map[operator].toString(base).toUpperCase();
}

function calculateWithOperator(previousValue, currentValue, operation) {
  if (operation === "+") {
    return previousValue + currentValue;
  }
  if (operation === "-") {
    return previousValue - currentValue;
  }
  if (operation === "×") {
    return previousValue * currentValue;
  }
  if (operation === "÷") {
    if (currentValue === 0) {
      throw new Error("Cannot divide by zero.");
    }
    return previousValue / currentValue;
  }
  if (operation === "%") {
    if (currentValue === 0) {
      throw new Error("Cannot divide by zero.");
    }
    return previousValue % currentValue;
  }
  return currentValue;
}

function normalizePastedNumber(value) {
  const normalized = value.replace(/[\s,]+/g, "");
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(normalized)) {
    return "";
  }
  return normalized;
}

function isEditableElement(element) {
  return Boolean(element?.closest?.("input, textarea, [contenteditable='true']"));
}

export function CalculationTools({ tool, language }) {
  const toast = useToast();
  const t = (zh, en) => (language === "en" ? en : zh);
  const [expr, setExpr] = useState("2 + 3 * 4");
  const [left, setLeft] = useState("1010");
  const [right, setRight] = useState("0011");
  const [operator, setOperator] = useState("+");
  const [bits, setBits] = useState(8);
  const [output, setOutput] = useState("");
  const [display, setDisplay] = useState("0");
  const [previousValue, setPreviousValue] = useState(null);
  const [pendingOperation, setPendingOperation] = useState(null);
  const [newNumber, setNewNumber] = useState(true);

  function clearAll() {
    setExpr("");
    setLeft("");
    setRight("");
    setOutput("");
  }

  function calculatorClear() {
    setDisplay("0");
    setPreviousValue(null);
    setPendingOperation(null);
    setNewNumber(true);
  }

  function calculatorClearEntry() {
    setDisplay("0");
    setNewNumber(true);
  }

  function calculatorNumber(value) {
    if (newNumber) {
      setDisplay(value);
      setNewNumber(false);
      return;
    }
    setDisplay((current) => (current === "0" ? value : `${current}${value}`));
  }

  function calculatorDecimal() {
    if (newNumber) {
      setDisplay("0.");
      setNewNumber(false);
      return;
    }
    setDisplay((current) => (current.includes(".") ? current : `${current}.`));
  }

  function calculatorBackspace() {
    if (newNumber) {
      return;
    }
    const next = display.slice(0, -1);
    setDisplay(next || "0");
    if (!next) {
      setNewNumber(true);
    }
  }

  function calculatorPaste(value) {
    const normalized = normalizePastedNumber(value);
    if (!normalized) {
      toast(t("剪贴板中没有可粘贴的数字", "No pasteable number found in the clipboard"), "error");
      return;
    }
    setDisplay(normalized);
    setNewNumber(false);
  }

  function calculatorCommitOperation(nextOperation) {
    try {
      const currentValue = Number.parseFloat(display);
      if (Number.isNaN(currentValue)) {
        throw new Error("Invalid number.");
      }

      if (previousValue === null) {
        setPreviousValue(currentValue);
      } else if (pendingOperation) {
        const nextValue = calculateWithOperator(previousValue, currentValue, pendingOperation);
        setDisplay(String(nextValue));
        setPreviousValue(nextValue);
      }

      setPendingOperation(nextOperation);
      setNewNumber(true);
    } catch (error) {
      toast(error.message || t("计算失败", "Calculation failed"), "error");
    }
  }

  function calculatorEquals() {
    if (!pendingOperation || previousValue === null) {
      return;
    }
    try {
      const currentValue = Number.parseFloat(display);
      const result = calculateWithOperator(previousValue, currentValue, pendingOperation);
      setDisplay(String(result));
      setOutput(String(result));
      setExpr(`${previousValue} ${pendingOperation} ${currentValue}`);
      setPreviousValue(null);
      setPendingOperation(null);
      setNewNumber(true);
    } catch (error) {
      toast(error.message || t("计算失败", "Calculation failed"), "error");
    }
  }

  function calculatorUnary(action) {
    try {
      const currentValue = Number.parseFloat(display);
      let nextValue = currentValue;

      if (action === "square") {
        nextValue = currentValue * currentValue;
      }
      if (action === "sqrt") {
        if (currentValue < 0) {
          throw new Error("Cannot calculate square root of a negative number.");
        }
        nextValue = Math.sqrt(currentValue);
      }
      if (action === "reciprocal") {
        if (currentValue === 0) {
          throw new Error("Cannot divide by zero.");
        }
        nextValue = 1 / currentValue;
      }
      if (action === "sign") {
        nextValue = currentValue * -1;
      }

      setDisplay(String(nextValue));
      setOutput(String(nextValue));
      setNewNumber(true);
    } catch (error) {
      toast(error.message || t("计算失败", "Calculation failed"), "error");
    }
  }

  useEffect(() => {
    if (tool.id !== "basic-calculator") {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key >= "0" && event.key <= "9") {
        calculatorNumber(event.key);
        return;
      }
      if (event.key === ".") {
        calculatorDecimal();
        return;
      }
      if (event.key === "+") {
        calculatorCommitOperation("+");
        return;
      }
      if (event.key === "-") {
        calculatorCommitOperation("-");
        return;
      }
      if (event.key === "*") {
        event.preventDefault();
        calculatorCommitOperation("×");
        return;
      }
      if (event.key === "/") {
        event.preventDefault();
        calculatorCommitOperation("÷");
        return;
      }
      if (event.key === "%") {
        calculatorCommitOperation("%");
        return;
      }
      if (event.key === "Enter" || event.key === "=") {
        event.preventDefault();
        calculatorEquals();
        return;
      }
      if (event.key === "Escape") {
        calculatorClear();
        return;
      }
      if (event.key === "Backspace") {
        event.preventDefault();
        calculatorBackspace();
      }
    }

    function handlePaste(event) {
      if (isEditableElement(event.target)) {
        return;
      }
      const text = event.clipboardData?.getData("text/plain") || "";
      if (!text) {
        return;
      }
      event.preventDefault();
      calculatorPaste(text);
    }

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("paste", handlePaste);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("paste", handlePaste);
    };
  }, [display, newNumber, pendingOperation, previousValue, tool.id]);

  function run() {
    try {
      if (tool.id === "binary-calc") {
        setOutput(evaluateInBase(left, right, operator, 2));
      }
      if (tool.id === "hex-calc") {
        setOutput(evaluateInBase(left, right, operator, 16));
      }
      if (tool.id === "octal-calc") {
        setOutput(evaluateInBase(left, right, operator, 8));
      }
      if (tool.id === "complement-calc") {
        setOutput(JSON.stringify(calculateComplement(left, bits), null, 2));
      }
      if (tool.id === "scientific-notation") {
        setOutput(
          /^[\d.\-+]+(e[\d+\-]+)?$/i.test(expr.trim()) && expr.toLowerCase().includes("e")
            ? parseScientific(expr)
            : scientificNotation(expr),
        );
      }
      if (tool.id === "gray-code") {
        setOutput(/^[01]+$/.test(left) ? grayFromBinary(left) : binaryFromGray(left));
      }
      toast(t("计算完成", "Calculated"), "success");
    } catch (error) {
      toast(error.message || t("计算失败", "Calculation failed"), "error");
    }
  }

  if (tool.id === "basic-calculator") {
    const memoryLine =
      pendingOperation && previousValue !== null ? `${previousValue} ${pendingOperation}` : t("准备开始", "Ready");

    return (
      <Card className="calculator-card workspace-card--compact">
        <CardContent className="tool-seo tool-seo--compact">
          <section className="calculator-display">
            <div className="calculator-display__memory">{memoryLine}</div>
            <div className="calculator-display__value">{display}</div>
          </section>

          <section className="calculator-grid">
            <Button variant="outline" className="calculator-key calculator-key--clear" onClick={calculatorClear}>
              C
            </Button>
            <Button variant="outline" className="calculator-key calculator-key--function" onClick={calculatorClearEntry}>
              CE
            </Button>
            <Button variant="outline" className="calculator-key calculator-key--function" onClick={calculatorBackspace}>
              <Delete size={16} />
            </Button>
            <Button variant="outline" className="calculator-key calculator-key--operator" onClick={() => calculatorCommitOperation("÷")}>
              ÷
            </Button>

            {["7", "8", "9"].map((value) => (
              <Button key={value} variant="outline" className="calculator-key calculator-key--number" onClick={() => calculatorNumber(value)}>
                {value}
              </Button>
            ))}
            <Button variant="outline" className="calculator-key calculator-key--operator" onClick={() => calculatorCommitOperation("×")}>
              ×
            </Button>

            {["4", "5", "6"].map((value) => (
              <Button key={value} variant="outline" className="calculator-key calculator-key--number" onClick={() => calculatorNumber(value)}>
                {value}
              </Button>
            ))}
            <Button variant="outline" className="calculator-key calculator-key--operator" onClick={() => calculatorCommitOperation("-")}>
              −
            </Button>

            {["1", "2", "3"].map((value) => (
              <Button key={value} variant="outline" className="calculator-key calculator-key--number" onClick={() => calculatorNumber(value)}>
                {value}
              </Button>
            ))}
            <Button variant="outline" className="calculator-key calculator-key--operator" onClick={() => calculatorCommitOperation("+")}>
              +
            </Button>

            <Button variant="outline" className="calculator-key calculator-key--function" onClick={() => calculatorUnary("sign")}>
              ±
            </Button>
            <Button variant="outline" className="calculator-key calculator-key--number" onClick={() => calculatorNumber("0")}>
              0
            </Button>
            <Button variant="outline" className="calculator-key calculator-key--number" onClick={calculatorDecimal}>
              .
            </Button>
            <Button className="calculator-key calculator-key--equals" onClick={calculatorEquals}>
              =
            </Button>
          </section>

          <section className="calculator-science">
            <div className="calculator-science__label">{t("科学计算", "Scientific tools")}</div>
            <div className="calculator-grid calculator-grid--science">
              <Button variant="outline" className="calculator-key calculator-key--function" onClick={() => calculatorUnary("square")}>
                x²
              </Button>
              <Button variant="outline" className="calculator-key calculator-key--function" onClick={() => calculatorUnary("sqrt")}>
                √
              </Button>
              <Button variant="outline" className="calculator-key calculator-key--function" onClick={() => calculatorUnary("reciprocal")}>
                1/x
              </Button>
              <Button variant="outline" className="calculator-key calculator-key--function" onClick={() => calculatorCommitOperation("%")}>
                %
              </Button>
            </div>
          </section>

          <div className="calculator-shortcuts">
            {t(
              "键盘支持：0-9、.+-*/%、Enter、Esc、Backspace、Ctrl/Cmd+V 粘贴数字。",
              "Keyboard: 0-9, . + - * / %, Enter, Esc, Backspace, Ctrl/Cmd+V to paste numbers.",
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="workspace-card--compact">
      <CardContent className="tool-seo tool-seo--compact">
        {tool.id === "basic-calculator" ? (
          <Field label={t("表达式", "Expression")}>
            <Input mono value={expr} onChange={(event) => setExpr(event.target.value)} />
          </Field>
        ) : null}

        {(tool.id === "binary-calc" || tool.id === "hex-calc" || tool.id === "octal-calc") && (
          <>
            <div className="three-column">
              <Field label={t("左操作数", "Left operand")}>
                <Input mono value={left} onChange={(event) => setLeft(event.target.value)} />
              </Field>
              <Field label={t("运算符", "Operator")}>
                <Select value={operator} onChange={(event) => setOperator(event.target.value)}>
                  {["+", "-", "*", "/", "%"].map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={t("右操作数", "Right operand")}>
                <Input mono value={right} onChange={(event) => setRight(event.target.value)} />
              </Field>
            </div>
          </>
        )}

        {tool.id === "complement-calc" ? (
          <div className="two-column">
            <Field label={t("十进制数值", "Decimal value")}>
              <Input mono value={left} onChange={(event) => setLeft(event.target.value)} />
            </Field>
            <Field label={t("位宽", "Bit width")}>
              <Input type="number" value={bits} onChange={(event) => setBits(Number(event.target.value))} />
            </Field>
          </div>
        ) : null}

        {tool.id === "scientific-notation" ? (
          <Field
            label={t("数字或科学记数法", "Number or scientific notation")}
            hint={t("输入普通数字会转成科学记数法；输入带 e 的值会转回十进制。", "Plain numbers become scientific notation; e-based numbers are expanded.")}
          >
            <Input mono value={expr} onChange={(event) => setExpr(event.target.value)} />
          </Field>
        ) : null}

        {tool.id === "gray-code" ? (
          <Field
            label={t("二进制或格雷码", "Binary or Gray code")}
            hint={t("输入纯二进制时会转成格雷码；否则按格雷码反解。", "Binary input is converted to Gray code; otherwise it is treated as Gray code.")}
          >
            <Input mono value={left} onChange={(event) => setLeft(event.target.value)} />
          </Field>
        ) : null}

        <div className="button-row">
          <Button onClick={run}>{t("计算", "Calculate")}</Button>
          <Button variant="outline" onClick={clearAll}>
            {t("清空", "Clear")}
          </Button>
          {output ? (
            <Button
              variant="outline"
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

        <Field label={t("结果", "Result")}>
          <Textarea mono size="lg" value={output} readOnly placeholder={t("等待处理结果", "Waiting for output")} />
        </Field>
        {output && tool.id === "basic-calculator" ? (
          <StatGrid
            items={[
              { label: t("表达式", "Expression"), value: expr },
              { label: t("结果", "Result"), value: output },
            ]}
          />
        ) : null}
        {output && (tool.id === "binary-calc" || tool.id === "hex-calc" || tool.id === "octal-calc") ? (
          <div className="subtle-note">
            {t(
              "当前结果保持和输入一致的进制显示，适合做快速校验与中间值演算。",
              "The result is shown in the same base as the input, which is useful for quick verification and intermediate arithmetic.",
            )}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
