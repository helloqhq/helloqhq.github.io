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
import {
  hexToRgb,
  hsvToRgb,
  invertColor,
  rgbToCmyk,
  rgbToHex,
  rgbToHsv,
} from "../lib/color-utils";
import { copyText } from "../lib/tool-utils";

export function ColorTools({ tool, language }) {
  const toast = useToast();
  const t = (zh, en) => (language === "en" ? en : zh);
  const [hex, setHex] = useState("#2563EB");
  const [rgb, setRgb] = useState({ r: 37, g: 99, b: 235 });
  const [hsv, setHsv] = useState({ h: 216, s: 84, v: 92 });
  const [cmyk, setCmyk] = useState({ c: 84, m: 58, y: 0, k: 8 });
  const [gradient, setGradient] = useState({
    start: "#2563EB",
    end: "#0F172A",
    angle: 135,
  });
  const [output, setOutput] = useState("");

  const previewHex = useMemo(() => {
    if (tool.id === "gradient-generator") {
      return gradient.start;
    }
    if (tool.id === "invert-color") {
      return hex;
    }
    if (tool.id === "hex-hsv" || tool.id === "hex-cmyk") {
      return hex;
    }
    if (tool.id === "rgb-hsv" || tool.id === "rgb-cmyk") {
      return rgbToHex(rgb);
    }
    if (tool.id === "hsv-cmyk") {
      return rgbToHex(hsvToRgb(hsv));
    }
    return "#2563EB";
  }, [gradient.start, hex, hsv, rgb, tool.id]);

  const previewRgb = useMemo(() => hexToRgb(previewHex), [previewHex]);

  function run() {
    try {
      if (tool.id === "hex-hsv") {
        setOutput(JSON.stringify({ hex, hsv: rgbToHsv(hexToRgb(hex)) }, null, 2));
      }
      if (tool.id === "rgb-hsv") {
        setOutput(JSON.stringify({ rgb, hsv: rgbToHsv(rgb) }, null, 2));
      }
      if (tool.id === "rgb-cmyk") {
        setOutput(JSON.stringify({ rgb, cmyk: rgbToCmyk(rgb) }, null, 2));
      }
      if (tool.id === "hex-cmyk") {
        setOutput(JSON.stringify({ hex, cmyk: rgbToCmyk(hexToRgb(hex)) }, null, 2));
      }
      if (tool.id === "hsv-cmyk") {
        const convertedRgb = hsvToRgb(hsv);
        setOutput(JSON.stringify({ hsv, cmyk: rgbToCmyk(convertedRgb), rgb: convertedRgb }, null, 2));
      }
      if (tool.id === "invert-color") {
        setOutput(invertColor(hex));
      }
      if (tool.id === "gradient-generator") {
        setOutput(`background: linear-gradient(${gradient.angle}deg, ${gradient.start}, ${gradient.end});`);
      }
      toast(t("处理成功", "Completed"), "success");
    } catch (error) {
      toast(error.message || t("处理失败", "Action failed"), "error");
    }
  }

  function clearOutput() {
    setOutput("");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{tool.name[language]}</CardTitle>
        <CardDescription>
          {t(
            "颜色类页面可在多种模型之间切换，并快速生成可复制的结果。",
            "Switch between multiple color models and generate copyable output quickly.",
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="tool-seo">
        {(tool.id === "hex-hsv" || tool.id === "hex-cmyk" || tool.id === "invert-color") && (
          <div className="two-column">
            <Field label="HEX">
              <Input mono value={hex} onChange={(event) => setHex(event.target.value)} />
            </Field>
            <Field label={t("颜色选择", "Color input")}>
              <Input type="color" value={hex} onChange={(event) => setHex(event.target.value)} />
            </Field>
          </div>
        )}

        {(tool.id === "rgb-hsv" || tool.id === "rgb-cmyk") && (
          <div className="three-column">
            {["r", "g", "b"].map((key) => (
              <Field key={key} label={key.toUpperCase()}>
                <Input
                  type="number"
                  value={rgb[key]}
                  onChange={(event) => setRgb((current) => ({ ...current, [key]: Number(event.target.value) }))}
                />
              </Field>
            ))}
          </div>
        )}

        {tool.id === "hsv-cmyk" && (
          <div className="three-column">
            {["h", "s", "v"].map((key) => (
              <Field key={key} label={key.toUpperCase()}>
                <Input
                  type="number"
                  value={hsv[key]}
                  onChange={(event) => setHsv((current) => ({ ...current, [key]: Number(event.target.value) }))}
                />
              </Field>
            ))}
          </div>
        )}

        {tool.id === "gradient-generator" && (
          <>
            <div className="three-column">
              <Field label={t("起始色", "Start color")}>
                <Input type="color" value={gradient.start} onChange={(event) => setGradient((current) => ({ ...current, start: event.target.value }))} />
              </Field>
              <Field label={t("结束色", "End color")}>
                <Input type="color" value={gradient.end} onChange={(event) => setGradient((current) => ({ ...current, end: event.target.value }))} />
              </Field>
              <Field label={t("角度", "Angle")}>
                <Input type="number" value={gradient.angle} onChange={(event) => setGradient((current) => ({ ...current, angle: Number(event.target.value) }))} />
              </Field>
            </div>
            <div
              className="canvas-wrap"
              style={{
                minHeight: 180,
                background: `linear-gradient(${gradient.angle}deg, ${gradient.start}, ${gradient.end})`,
              }}
            />
          </>
        )}

        <div className="button-row">
          <Button onClick={run}>{t("计算 / 生成", "Convert / Generate")}</Button>
          <Button variant="outline" onClick={clearOutput}>
            {t("清空结果", "Clear output")}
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

        <div className="tool-swatch" style={{ background: previewHex }} />

        <Field label={t("输出结果", "Output")}>
          <Textarea mono size="lg" value={output} readOnly placeholder={t("等待处理结果", "Waiting for output")} />
        </Field>
        <StatGrid
          items={[
            { label: "HEX", value: previewHex },
            { label: "RGB", value: `${previewRgb.r}, ${previewRgb.g}, ${previewRgb.b}` },
          ]}
        />
        {tool.id === "gradient-generator" ? (
          <div className="subtle-note">
            {t(
              "复制结果即可直接粘贴到 CSS 中使用。",
              "Copy the generated result and paste it directly into CSS.",
            )}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
