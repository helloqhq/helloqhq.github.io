import { useMemo, useState } from "react";
import { ClipboardCopy } from "lucide-react";
import { Button, Card, CardContent, Field, Input, Select } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import {
  UNIT_CATEGORIES,
  convertCategoryUnits,
  formatUnitValue,
  getUnitCategory,
  parseUnitInput,
} from "../lib/unit-converter";
import "./local-tools.css";
import "./unit-converter.css";

const DIGIT_OPTIONS = [3, 4, 6, 8, 10, 12];

export function UnitConverterTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const english = language === "en";
  const toast = useToast();

  const [categoryId, setCategoryId] = useState("length");
  const [sourceUnitId, setSourceUnitId] = useState("m");
  const [sourceText, setSourceText] = useState("1");
  const [digits, setDigits] = useState(6);

  const category = getUnitCategory(categoryId) || UNIT_CATEGORIES[0];
  const sourceUnit = category.units.find((unit) => unit.id === sourceUnitId) || category.units[0];
  const numericValue = parseUnitInput(sourceText);
  const rows = useMemo(
    () => (numericValue === null ? [] : convertCategoryUnits(category.id, numericValue, sourceUnit.id)),
    [category.id, numericValue, sourceUnit.id],
  );

  function selectCategory(nextCategoryId) {
    const next = getUnitCategory(nextCategoryId);
    if (!next) {
      return;
    }
    setCategoryId(nextCategoryId);
    setSourceUnitId(next.units[0].id);
  }

  async function copy(value, message) {
    try {
      await copyText(value);
      toast(message, "success");
    } catch {
      toast(t("复制失败，请手动复制。", "Copy failed. Please copy manually."), "error");
    }
  }

  function copyAll() {
    if (rows.length === 0) {
      return;
    }
    const text = rows
      .map((row) => `${formatUnitValue(row.value, digits)} ${row.unit.symbol}`)
      .join("\n");
    copy(text, t("已复制全部换算结果", "All results copied"));
  }

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="unit-converter__tabs" role="tablist" aria-label={t("单位类别", "Unit category")}>
          {UNIT_CATEGORIES.map((item) => (
            <Button
              key={item.id}
              role="tab"
              aria-selected={item.id === category.id}
              variant={item.id === category.id ? "primary" : "secondary"}
              size="sm"
              onClick={() => selectCategory(item.id)}
            >
              {english ? item.en : item.zh}
            </Button>
          ))}
        </div>

        <div className="unit-converter__controls">
          <Field label={t("输入数值", "Input value")} htmlFor="unit-converter-value">
            <Input
              id="unit-converter-value"
              value={sourceText}
              inputMode="decimal"
              onChange={(event) => setSourceText(event.target.value)}
              placeholder={t("例如 12.5", "e.g. 12.5")}
            />
          </Field>
          <Field label={t("输入单位", "Input unit")} htmlFor="unit-converter-unit">
            <Select
              id="unit-converter-unit"
              value={sourceUnit.id}
              onChange={(event) => setSourceUnitId(event.target.value)}
            >
              {category.units.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {english ? unit.en : unit.zh}（{unit.symbol}）
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t("有效数字", "Significant digits")} htmlFor="unit-converter-digits">
            <Select
              id="unit-converter-digits"
              value={digits}
              onChange={(event) => setDigits(Number(event.target.value))}
            >
              {DIGIT_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        {numericValue === null ? (
          <p className="local-tool__error">{t("请输入数字，支持小数和科学计数法。", "Enter a number; decimals and scientific notation are supported.")}</p>
        ) : null}

        <div className="local-tool__table-scroll">
          <table className="local-tool__table unit-converter__table">
            <thead>
              <tr>
                <th>{t("单位", "Unit")}</th>
                <th>{t("换算结果", "Converted value")}</th>
                <th aria-label={t("复制", "Copy")} />
              </tr>
            </thead>
            <tbody>
              {category.units.map((unit) => {
                const row = rows.find((item) => item.unit.id === unit.id);
                const isSource = unit.id === sourceUnit.id;
                const display = isSource
                  ? sourceText
                  : row
                    ? formatUnitValue(row.value, digits)
                    : "";
                return (
                  <tr key={unit.id} className={isSource ? "unit-converter__row--source" : undefined}>
                    <td>
                      <span className="unit-converter__unit">{english ? unit.en : unit.zh}</span>
                      <code className="unit-converter__symbol">{unit.symbol}</code>
                    </td>
                    <td>
                      <Input
                        className="unit-converter__input"
                        mono
                        value={display}
                        inputMode="decimal"
                        aria-label={english ? unit.en : unit.zh}
                        onChange={(event) => {
                          setSourceUnitId(unit.id);
                          setSourceText(event.target.value);
                        }}
                      />
                    </td>
                    <td>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={!display}
                        onClick={() => copy(`${display} ${unit.symbol}`, t(`已复制 ${unit.symbol}`, `${unit.symbol} copied`))}
                        aria-label={t(`复制 ${unit.symbol}`, `Copy ${unit.symbol}`)}
                      >
                        <ClipboardCopy size={15} />
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="button-row">
          <Button variant="secondary" onClick={copyAll} disabled={rows.length === 0}>
            <ClipboardCopy size={15} />
            {t("复制全部", "Copy all")}
          </Button>
        </div>

        <p className="local-tool__note">
          {t(
            "在任意一行直接输入数值即可把该行作为换算起点；换算系数采用国际标准定义值，温度为偏移换算而非比例换算。",
            "Type into any row to use it as the conversion source. Factors follow international definitions; temperature uses offset conversion rather than scaling.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}
