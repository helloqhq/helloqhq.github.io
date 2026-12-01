import { useMemo, useState } from "react";
import { Copy, Plus, RotateCcw, Trash2 } from "lucide-react";
import { Button, Card, CardContent, Field, Input, Select, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import {
  buildBorderRadiusValue,
  buildBoxShadowValue,
  generateGlassShadowCss,
  hexToRgba,
} from "../lib/css-generators";
import "./local-tools.css";
import "./css-shadow-glass.css";

const DEFAULT_GLASS = {
  blur: 14,
  opacity: 0.24,
  saturate: 160,
  tintColor: "#ffffff",
  borderColor: "#ffffff",
  borderOpacity: 0.35,
};

const DEFAULT_RADIUS = {
  linked: true,
  unit: "px",
  topLeft: 16,
  topRight: 16,
  bottomRight: 16,
  bottomLeft: 16,
};

const DEFAULT_SHADOWS = [
  { id: 1, offsetX: 0, offsetY: 16, blur: 36, spread: -6, color: "#0f172a", opacity: 0.24, inset: false },
];

export function CssShadowGlassTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();

  const [mode, setMode] = useState("glass");
  const [stageBg, setStageBg] = useState("mesh");
  const [glass, setGlass] = useState(DEFAULT_GLASS);
  const [radius, setRadius] = useState(DEFAULT_RADIUS);
  const [shadows, setShadows] = useState(DEFAULT_SHADOWS);

  const cssOutput = useMemo(
    () => generateGlassShadowCss({ mode, glass, shadows, radius }),
    [mode, glass, shadows, radius],
  );

  const previewStyle = useMemo(() => {
    const style = {
      borderRadius: buildBorderRadiusValue(radius),
      boxShadow: mode === "radius" ? "none" : buildBoxShadowValue(shadows).replace(/\n\s+/g, " "),
    };
    if (mode === "glass" || mode === "combined") {
      style.background = hexToRgba(glass.tintColor, glass.opacity);
      style.backdropFilter = `blur(${glass.blur}px) saturate(${glass.saturate}%)`;
      style.WebkitBackdropFilter = `blur(${glass.blur}px) saturate(${glass.saturate}%)`;
      style.border = `1px solid ${hexToRgba(glass.borderColor, glass.borderOpacity)}`;
      style.color = stageBg === "light" ? "#0f172a" : "#ffffff";
    } else {
      style.background = stageBg === "dark" ? "#1e293b" : "#ffffff";
      style.border = "1px solid rgba(148, 163, 184, 0.25)";
      style.color = stageBg === "dark" ? "#f8fafc" : "#0f172a";
    }
    return style;
  }, [glass, mode, radius, shadows, stageBg]);

  function addShadow() {
    if (shadows.length >= 6) {
      toast(t("最多叠加 6 层阴影。", "Maximum 6 shadow layers."), "error");
      return;
    }
    const nextId = shadows.reduce((m, s) => Math.max(m, s.id), 0) + 1;
    setShadows((prev) => [
      ...prev,
      { id: nextId, offsetX: 0, offsetY: 4, blur: 12, spread: 0, color: "#0f172a", opacity: 0.12, inset: false },
    ]);
  }

  function updateShadow(id, key, val) {
    setShadows((prev) => prev.map((s) => (s.id === id ? { ...s, [key]: val } : s)));
  }

  function removeShadow(id) {
    setShadows((prev) => prev.filter((s) => s.id !== id));
  }

  function resetAll() {
    setGlass(DEFAULT_GLASS);
    setRadius(DEFAULT_RADIUS);
    setShadows(DEFAULT_SHADOWS);
  }

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="button-row" style={{ justifyContent: "space-between" }}>
          <div className="button-row">
            {[
              { id: "glass", zh: "毛玻璃 Glassmorphism", en: "Glassmorphism" },
              { id: "shadow", zh: "多层阴影 Box Shadow", en: "Box Shadow" },
              { id: "radius", zh: "圆角 Border Radius", en: "Border Radius" },
            ].map((item) => (
              <Button
                key={item.id}
                variant={mode === item.id ? "primary" : "outline"}
                size="sm"
                onClick={() => {
                  setMode(item.id);
                  if (item.id !== "glass" && stageBg === "mesh") {
                    setStageBg("light");
                  } else if (item.id === "glass") {
                    setStageBg("mesh");
                  }
                }}
              >
                {t(item.zh, item.en)}
              </Button>
            ))}
          </div>

          <div className="button-row">
            <Select
              aria-label={t("画布背景", "Stage background")}
              value={stageBg}
              onChange={(e) => setStageBg(e.target.value)}
              style={{ width: "auto" }}
            >
              <option value="mesh">{t("炫彩渐变画布", "Gradient Mesh")}</option>
              <option value="light">{t("浅色画布", "Light Stage")}</option>
              <option value="dark">{t("深色画布", "Dark Stage")}</option>
            </Select>
            <Button variant="ghost" size="sm" onClick={resetAll}>
              <RotateCcw size={15} />
              {t("重置", "Reset")}
            </Button>
          </div>
        </div>

        <div className="css-glass__layout">
          <div className="css-glass__controls">
            {mode === "glass" ? (
              <>
                <div className="css-glass__range-field">
                  <div className="css-glass__range-head">
                    <span>{t("背景模糊 (blur)", "Backdrop Blur")}</span>
                    <code>{`${glass.blur}px`}</code>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={40}
                    value={glass.blur}
                    onChange={(e) => setGlass((p) => ({ ...p, blur: Number(e.target.value) }))}
                  />
                </div>

                <div className="css-glass__range-field">
                  <div className="css-glass__range-head">
                    <span>{t("背景透明度 (opacity)", "Background Opacity")}</span>
                    <code>{glass.opacity}</code>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={0.95}
                    step={0.02}
                    value={glass.opacity}
                    onChange={(e) => setGlass((p) => ({ ...p, opacity: Number(e.target.value) }))}
                  />
                </div>

                <div className="css-glass__range-field">
                  <div className="css-glass__range-head">
                    <span>{t("色彩饱和度 (saturate)", "Saturation")}</span>
                    <code>{`${glass.saturate}%`}</code>
                  </div>
                  <input
                    type="range"
                    min={80}
                    max={220}
                    step={5}
                    value={glass.saturate}
                    onChange={(e) => setGlass((p) => ({ ...p, saturate: Number(e.target.value) }))}
                  />
                </div>

                <div className="local-tool__editors">
                  <Field label={t("底色", "Tint Color")}>
                    <Input
                      type="color"
                      value={glass.tintColor}
                      onChange={(e) => setGlass((p) => ({ ...p, tintColor: e.target.value }))}
                    />
                  </Field>
                  <Field label={t("边框高光", "Border Color")}>
                    <Input
                      type="color"
                      value={glass.borderColor}
                      onChange={(e) => setGlass((p) => ({ ...p, borderColor: e.target.value }))}
                    />
                  </Field>
                </div>
              </>
            ) : null}

            {mode === "shadow" ? (
              <>
                <div className="button-row" style={{ justifyContent: "space-between" }}>
                  <strong style={{ fontSize: "0.875rem" }}>{t("阴影层", "Shadow Layers")}</strong>
                  <Button variant="outline" size="sm" onClick={addShadow}>
                    <Plus size={14} />
                    {t("新增一层", "Add layer")}
                  </Button>
                </div>

                {shadows.map((s, idx) => (
                  <div className="css-glass__shadow-item" key={s.id}>
                    <div className="button-row" style={{ justifyContent: "space-between" }}>
                      <span style={{ fontSize: "0.8125rem", fontWeight: 600 }}>
                        {t(`第 ${idx + 1} 层`, `Layer ${idx + 1}`)}
                      </span>
                      <div className="button-row">
                        <label style={{ fontSize: "0.75rem", display: "inline-flex", alignItems: "center", gap: 4 }}>
                          <input
                            type="checkbox"
                            checked={s.inset}
                            onChange={(e) => updateShadow(s.id, "inset", e.target.checked)}
                          />
                          inset
                        </label>
                        <Button variant="ghost" size="sm" onClick={() => removeShadow(s.id)}>
                          <Trash2 size={13} />
                        </Button>
                      </div>
                    </div>

                    <div className="local-tool__editors">
                      <Field label={`X (${s.offsetX}px)`}>
                        <input
                          type="range"
                          min={-40}
                          max={40}
                          value={s.offsetX}
                          onChange={(e) => updateShadow(s.id, "offsetX", Number(e.target.value))}
                        />
                      </Field>
                      <Field label={`Y (${s.offsetY}px)`}>
                        <input
                          type="range"
                          min={-40}
                          max={40}
                          value={s.offsetY}
                          onChange={(e) => updateShadow(s.id, "offsetY", Number(e.target.value))}
                        />
                      </Field>
                      <Field label={`Blur (${s.blur}px)`}>
                        <input
                          type="range"
                          min={0}
                          max={80}
                          value={s.blur}
                          onChange={(e) => updateShadow(s.id, "blur", Number(e.target.value))}
                        />
                      </Field>
                      <Field label={`Spread (${s.spread}px)`}>
                        <input
                          type="range"
                          min={-30}
                          max={30}
                          value={s.spread}
                          onChange={(e) => updateShadow(s.id, "spread", Number(e.target.value))}
                        />
                      </Field>
                    </div>

                    <div className="local-tool__editors">
                      <Field label={t("阴影颜色", "Color")}>
                        <Input
                          type="color"
                          value={s.color}
                          onChange={(e) => updateShadow(s.id, "color", e.target.value)}
                        />
                      </Field>
                      <Field label={`Opacity (${s.opacity})`}>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.02}
                          value={s.opacity}
                          onChange={(e) => updateShadow(s.id, "opacity", Number(e.target.value))}
                        />
                      </Field>
                    </div>
                  </div>
                ))}
              </>
            ) : null}

            <div className="local-tool__section">
              <div className="button-row" style={{ justifyContent: "space-between" }}>
                <strong style={{ fontSize: "0.875rem" }}>{t("圆角设置 (border-radius)", "Border Radius")}</strong>
                <div className="button-row">
                  <label style={{ fontSize: "0.75rem", display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <input
                      type="checkbox"
                      checked={radius.linked}
                      onChange={(e) => setRadius((p) => ({ ...p, linked: e.target.checked }))}
                    />
                    {t("四角联动", "Link corners")}
                  </label>
                  <Select
                    value={radius.unit}
                    onChange={(e) => setRadius((p) => ({ ...p, unit: e.target.value }))}
                    style={{ width: "auto", minHeight: 28, padding: "2px 6px", fontSize: "0.75rem" }}
                  >
                    <option value="px">px</option>
                    <option value="%">%</option>
                  </Select>
                </div>
              </div>

              {radius.linked ? (
                <div className="css-glass__range-field">
                  <div className="css-glass__range-head">
                    <span>{t("统一圆角", "All corners")}</span>
                    <code>{`${radius.topLeft}${radius.unit}`}</code>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={radius.unit === "%" ? 50 : 120}
                    value={radius.topLeft}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setRadius((p) => ({
                        ...p,
                        topLeft: val,
                        topRight: val,
                        bottomRight: val,
                        bottomLeft: val,
                      }));
                    }}
                  />
                </div>
              ) : (
                <div className="local-tool__editors">
                  {[
                    ["topLeft", t("左上", "Top-Left")],
                    ["topRight", t("右上", "Top-Right")],
                    ["bottomLeft", t("左下", "Bottom-Left")],
                    ["bottomRight", t("右下", "Bottom-Right")],
                  ].map(([key, label]) => (
                    <Field key={key} label={`${label} (${radius[key]}${radius.unit})`}>
                      <input
                        type="range"
                        min={0}
                        max={radius.unit === "%" ? 50 : 120}
                        value={radius[key]}
                        onChange={(e) => setRadius((p) => ({ ...p, [key]: Number(e.target.value) }))}
                      />
                    </Field>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="css-glass__preview-col">
            <div className={`css-glass__stage css-glass__stage--${stageBg}`}>
              <div className="css-glass__card-preview" style={previewStyle}>
                <strong>{t("UTool CSS 实时预览卡片", "UTool CSS Live Preview")}</strong>
                <span>
                  {t(
                    "调节左侧滑块与参数，实时观察毛玻璃折射、多层阴影与圆角效果。",
                    "Adjust controls on the left to inspect glassmorphism, shadows, and border radius.",
                  )}
                </span>
              </div>
            </div>

            <div className="button-row" style={{ justifyContent: "space-between" }}>
              <strong style={{ fontSize: "0.875rem" }}>{t("生成的 CSS 代码", "Generated CSS")}</strong>
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  copyText(cssOutput)
                    .then(() => toast(t("已复制 CSS 代码", "CSS copied"), "success"))
                    .catch(() => toast(t("复制失败", "Copy failed"), "error"))
                }
              >
                <Copy size={15} />
                {t("复制 CSS", "Copy CSS")}
              </Button>
            </div>
            <Textarea mono readOnly rows={8} value={cssOutput} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
