import { useMemo, useState } from "react";
import { ClipboardCopy } from "lucide-react";
import { Button, Card, CardContent, Field, Input, StatGrid } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import {
  RESOLUTION_PRESETS,
  calculatePpiFromText,
  formatPpiValue,
  ppiMessage,
} from "../lib/ppi-calculator";
import "./local-tools.css";
import "./ppi-calculator.css";

export function PpiCalculatorTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const [widthText, setWidthText] = useState("1920");
  const [heightText, setHeightText] = useState("1080");
  const [diagonalText, setDiagonalText] = useState("24");

  const result = useMemo(
    () => calculatePpiFromText(widthText, heightText, diagonalText),
    [widthText, heightText, diagonalText],
  );

  function applyPreset(preset) {
    setWidthText(String(preset.width));
    setHeightText(String(preset.height));
  }

  async function copyResult() {
    if (!result.ok) {
      return;
    }
    const lines = [
      `${t("分辨率", "Resolution")}: ${result.width}×${result.height}（${result.aspectRatio.text}）`,
      `${t("对角线", "Diagonal")}: ${result.diagonal} in`,
      `PPI: ${formatPpiValue(result.ppi, 2)}`,
      `${t("点距", "Dot pitch")}: ${formatPpiValue(result.dotPitchMm, 4)} mm`,
      `${t("尺寸", "Size")}: ${formatPpiValue(result.widthCm, 2)} × ${formatPpiValue(result.heightCm, 2)} cm`,
      `${t("面积", "Area")}: ${formatPpiValue(result.areaSquareInches, 2)} in²`,
    ];
    try {
      await copyText(lines.join("\n"));
      toast(t("已复制计算结果", "Result copied"), "success");
    } catch {
      toast(t("复制失败，请手动复制。", "Copy failed. Please copy manually."), "error");
    }
  }

  return (
    <Card className="ppi-calculator">
      <CardContent className="local-tool__content">
        <div className="local-tool__controls ppi-calculator__fields">
          <Field
            label={t("横向像素", "Horizontal pixels")}
            htmlFor="ppi-width"
            className={!result.ok && result.field === "width" ? "ppi-calculator__field--invalid" : ""}
          >
            <Input
              id="ppi-width"
              mono
              inputMode="decimal"
              value={widthText}
              onChange={(event) => setWidthText(event.target.value)}
              placeholder={t("例如 1920", "e.g. 1920")}
            />
          </Field>
          <Field
            label={t("纵向像素", "Vertical pixels")}
            htmlFor="ppi-height"
            className={!result.ok && result.field === "height" ? "ppi-calculator__field--invalid" : ""}
          >
            <Input
              id="ppi-height"
              mono
              inputMode="decimal"
              value={heightText}
              onChange={(event) => setHeightText(event.target.value)}
              placeholder={t("例如 1080", "e.g. 1080")}
            />
          </Field>
          <Field
            label={t("屏幕对角线（英寸）", "Screen diagonal (inches)")}
            htmlFor="ppi-diagonal"
            className={!result.ok && result.field === "diagonal" ? "ppi-calculator__field--invalid" : ""}
          >
            <Input
              id="ppi-diagonal"
              mono
              inputMode="decimal"
              value={diagonalText}
              onChange={(event) => setDiagonalText(event.target.value)}
              placeholder={t("例如 24", "e.g. 24")}
            />
          </Field>
        </div>

        <div className="ppi-calculator__presets">
          {RESOLUTION_PRESETS.map((preset) => (
            <Button
              key={preset.id}
              variant="outline"
              size="sm"
              onClick={() => applyPreset(preset)}
            >
              {language === "en" ? preset.en : preset.zh}
            </Button>
          ))}
        </div>

        {result.ok ? (
          <p role="status" className="local-tool__success">
            {t("计算完成，可复制结果。", "Calculated. You can copy the result.")}
          </p>
        ) : (
          <p role="status" className="local-tool__error">
            {ppiMessage(result.error, result.field, language)}
          </p>
        )}

        {result.ok ? (
          <>
            <StatGrid
              items={[
                {
                  label: t("像素密度", "Pixel density"),
                  value: `${formatPpiValue(result.ppi, 2)} PPI`,
                },
                {
                  label: t("点距", "Dot pitch"),
                  value: `${formatPpiValue(result.dotPitchMm, 4)} mm`,
                },
                { label: t("宽高比", "Aspect ratio"), value: result.aspectRatio.text },
                {
                  label: t("屏幕面积", "Screen area"),
                  value: `${formatPpiValue(result.areaSquareInches, 2)} in²`,
                },
                {
                  label: t("屏幕宽度", "Screen width"),
                  value: `${formatPpiValue(result.widthCm, 2)} cm · ${formatPpiValue(result.widthInches, 2)} in`,
                },
                {
                  label: t("屏幕高度", "Screen height"),
                  value: `${formatPpiValue(result.heightCm, 2)} cm · ${formatPpiValue(result.heightInches, 2)} in`,
                },
                {
                  label: t("对角线像素", "Diagonal pixels"),
                  value: formatPpiValue(result.diagonalPixels, 1),
                },
                {
                  label: t("总像素", "Total pixels"),
                  value: `${formatPpiValue(result.megapixels, 2)} MP`,
                },
              ]}
            />
            <div className="button-row">
              <Button variant="outline" onClick={copyResult}>
                <ClipboardCopy size={15} />
                {t("复制结果", "Copy result")}
              </Button>
            </div>
          </>
        ) : null}

        <p className="local-tool__note">
          {t(
            "PPI = √(横向像素² + 纵向像素²) ÷ 对角线英寸；点距 = 25.4 ÷ PPI（毫米）；宽高比按最简整数比化简。输入必须为正数，超出范围或格式有误会直接提示，不会自动修正。",
            "PPI = √(width² + height²) ÷ diagonal inches; dot pitch = 25.4 ÷ PPI (mm); the aspect ratio is reduced to its simplest integer form. Inputs must be positive numbers; out-of-range or malformed values are reported instead of being silently corrected.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}
