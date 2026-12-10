import { useMemo, useState } from "react";
import { ArrowLeftRight, Copy, Eraser, FlaskConical } from "lucide-react";
import { Button, Card, CardContent, Field, Input, Select } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import {
  UNIT_CATEGORIES,
  UNIT_CATEGORY_BY_ID,
  convertUnitValue,
  formatConvertedNumber,
} from "../lib/physical-unit-converter";
import "./local-tools.css";
import "./physical-unit-converter.css";

export function PhysicalUnitConverterTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const langKey = language === "en" ? "en" : "zh";
  const toast = useToast();

  const [categoryId, setCategoryId] = useState(UNIT_CATEGORIES[0].id);
  const category = UNIT_CATEGORY_BY_ID[categoryId];
  const [fromUnit, setFromUnit] = useState(category.defaultFrom);
  const [toUnit, setToUnit] = useState(category.defaultTo);
  const [rawValue, setRawValue] = useState(category.defaultValue);
  const [precision, setPrecision] = useState(6);

  function selectCategory(nextId) {
    const nextCat = UNIT_CATEGORY_BY_ID[nextId];
    if (!nextCat) return;
    setCategoryId(nextId);
    setFromUnit(nextCat.defaultFrom);
    setToUnit(nextCat.defaultTo);
    setRawValue(nextCat.defaultValue);
  }

  function swapUnits() {
    setFromUnit(toUnit);
    setToUnit(fromUnit);
  }

  const calculation = useMemo(() => {
    try {
      const data = convertUnitValue(categoryId, rawValue, fromUnit, toUnit);
      return { data, error: "" };
    } catch (err) {
      if (err?.message === "BELOW_ABSOLUTE_ZERO") {
        return {
          data: null,
          error: t("温度不能低于绝对零度（-273.15 °C / 0 K）。", "Temperature cannot be below absolute zero (-273.15 °C / 0 K)."),
        };
      }
      return {
        data: null,
        error: t("请输入有效的数字（支持整数、小数或科学记数法）。", "Enter a valid number (integer, decimal, or scientific notation)."),
      };
    }
  }, [categoryId, rawValue, fromUnit, toUnit, language]);

  const formattedTarget = useMemo(() => {
    if (!calculation.data || calculation.data.empty) return "";
    return formatConvertedNumber(calculation.data.targetValue, precision);
  }, [calculation, precision]);

  async function handleCopy(textValue, label) {
    if (!textValue) return;
    try {
      await copyText(textValue);
      toast(t(`已复制 ${label}`, `Copied ${label}`), "success");
    } catch {
      toast(t("复制失败，请手动复制。", "Copy failed. Please copy manually."), "error");
    }
  }

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="unit-converter__tabs" role="tablist" aria-label={t("换算维度", "Unit categories")}>
          {UNIT_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={cat.id === categoryId}
              className={`unit-converter__tab ${cat.id === categoryId ? "unit-converter__tab--active" : ""}`.trim()}
              onClick={() => selectCategory(cat.id)}
            >
              {cat.name[langKey]}
            </button>
          ))}
        </div>

        <div className="unit-converter__pair">
          <div className="unit-converter__side">
            <Field label={t("输入单位", "From unit")} htmlFor="unit-from">
              <Select id="unit-from" value={fromUnit} onChange={(e) => setFromUnit(e.target.value)}>
                {category.units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name[langKey]} ({u.symbol})
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t("输入数值", "Input value")} htmlFor="unit-input">
              <Input
                id="unit-input"
                mono
                inputMode="decimal"
                value={rawValue}
                onChange={(e) => setRawValue(e.target.value)}
                placeholder={t("输入数字，如 100 或 1.5e3", "Enter a number, e.g. 100 or 1.5e3")}
              />
            </Field>
          </div>

          <div className="unit-converter__swap">
            <Button
              type="button"
              variant="outline"
              onClick={swapUnits}
              title={t("交换单位", "Swap units")}
              aria-label={t("交换输入与目标单位", "Swap source and target units")}
            >
              <ArrowLeftRight size={16} />
              {t("对换", "Swap")}
            </Button>
          </div>

          <div className="unit-converter__side">
            <Field label={t("目标单位", "To unit")} htmlFor="unit-to">
              <Select id="unit-to" value={toUnit} onChange={(e) => setToUnit(e.target.value)}>
                {category.units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name[langKey]} ({u.symbol})
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t("换算结果", "Converted value")} htmlFor="unit-output">
              <div id="unit-output" className="unit-converter__result-box" aria-live="polite">
                <span>{formattedTarget || "—"}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={!formattedTarget}
                  onClick={() => handleCopy(formattedTarget, calculation.data?.toUnit?.symbol || "")}
                >
                  <Copy size={14} />
                  {t("复制", "Copy")}
                </Button>
              </div>
            </Field>
          </div>
        </div>

        <div className="unit-converter__controls-row">
          <div className="button-row">
            <Button type="button" variant="outline" size="sm" onClick={() => setRawValue(category.defaultValue)}>
              <FlaskConical size={15} />
              {t("恢复示例", "Example")}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => setRawValue("")}>
              <Eraser size={15} />
              {t("清空", "Clear")}
            </Button>
          </div>
          <label className="unit-converter__precision" htmlFor="unit-precision">
            <span>{t("保留小数位", "Precision")}</span>
            <Select
              id="unit-precision"
              value={precision}
              onChange={(e) => setPrecision(Number(e.target.value))}
            >
              {[2, 4, 6, 8, 10, 12].map((p) => (
                <option key={p} value={p}>
                  {t(`${p} 位`, `${p} digits`)}
                </option>
              ))}
            </Select>
          </label>
        </div>

        {calculation.error ? (
          <p role="status" className="local-tool__error">
            {calculation.error}
          </p>
        ) : (
          <p role="status" className="local-tool__note">
            {calculation.data?.empty
              ? t("输入数值后将实时显示该维度全部单位换算结果。", "Enter a value to view conversions across all units in this category.")
              : t(
                  `1 ${calculation.data.fromUnit.symbol} = ${formatConvertedNumber(
                    convertUnitValue(categoryId, "1", fromUnit, toUnit).targetValue,
                    precision,
                  )} ${calculation.data.toUnit.symbol}（点击下方卡片可切换为目标单位或复制）。`,
                  `Showing all ${category.units.length} units in ${category.name.en}. Click any card below to copy its value.`,
                )}
          </p>
        )}

        {calculation.data && !calculation.data.empty ? (
          <section className="local-tool__section">
            <h2>{t(`${category.name.zh}全单位对照`, `All ${category.name.en} Units`)}</h2>
            <div className="unit-converter__grid">
              {calculation.data.rows.map((row) => {
                const display = formatConvertedNumber(row.value, precision);
                const isActive = row.unit.id === toUnit;
                return (
                  <button
                    key={row.unit.id}
                    type="button"
                    className={`unit-converter__card ${isActive ? "unit-converter__card--active" : ""}`.trim()}
                    onClick={() => {
                      setToUnit(row.unit.id);
                      handleCopy(`${display} ${row.unit.symbol}`, row.unit.name[langKey]);
                    }}
                  >
                    <span className="unit-converter__card-head">
                      <span>{row.unit.name[langKey]}</span>
                      <span className="unit-converter__card-symbol">{row.unit.symbol}</span>
                    </span>
                    <span className="unit-converter__card-value">{display}</span>
                    {row.unit.formula ? (
                      <span className="unit-converter__card-formula">{row.unit.formula[langKey]}</span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </section>
        ) : null}

        <p className="local-tool__note">
          {t(
            "所有换算均在浏览器本地实时计算，支持市制与公英制标准换算。",
            "All conversions run locally in your browser with metric, imperial, and Chinese customary units.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}
