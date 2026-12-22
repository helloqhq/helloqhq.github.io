import { useMemo, useState } from "react";
import { ArrowLeftRight, CheckCircle2, Copy, Palette, Search, XCircle } from "lucide-react";
import { Badge, Button, Card, CardContent, Field, Input } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import {
  CHINESE_COLORS,
  COLOR_FAMILIES,
  CURATED_SCHEMES,
  JAPANESE_COLORS,
  WEB_SAFE_COLORS,
  calculateWcagContrast,
  exportSchemeCssVariables,
  filterPaletteColors,
  findNearestColors,
  normalizeHex,
} from "../lib/color-palettes";
import "./local-tools.css";
import "./color-palettes.css";

const COLLECTIONS = [
  { id: "chinese", zh: "中国传统色", en: "Chinese Traditional", count: CHINESE_COLORS.length },
  { id: "japanese", zh: "日本传统色", en: "Japanese Traditional", count: JAPANESE_COLORS.length },
  { id: "websafe", zh: "Web 216 安全色", en: "Web Safe 216", count: WEB_SAFE_COLORS.length },
  { id: "schemes", zh: "精选 UI 配色方案", en: "Curated UI Palettes", count: CURATED_SCHEMES.length },
];

export function ColorPalettesTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();

  const [collection, setCollection] = useState("chinese");
  const [family, setFamily] = useState("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(CHINESE_COLORS[0]);

  // WCAG contrast checker state
  const [fgHex, setFgHex] = useState("#161823");
  const [bgHex, setBgHex] = useState("#FFFFFF");

  // Nearest color finder
  const [matchHexInput, setMatchHexInput] = useState("#2563EB");

  const activePool = useMemo(() => {
    if (collection === "japanese") return JAPANESE_COLORS;
    if (collection === "websafe") return WEB_SAFE_COLORS;
    return CHINESE_COLORS;
  }, [collection]);

  const filteredColors = useMemo(
    () => filterPaletteColors(activePool, { query, family }),
    [activePool, query, family],
  );

  const contrast = useMemo(() => calculateWcagContrast(fgHex, bgHex), [fgHex, bgHex]);

  const nearestMatches = useMemo(() => {
    const norm = normalizeHex(matchHexInput);
    if (!norm) return [];
    return findNearestColors(norm, [...CHINESE_COLORS, ...JAPANESE_COLORS], 6);
  }, [matchHexInput]);

  async function handleCopy(text, label) {
    if (!text) return;
    try {
      await copyText(text);
      toast(t(`已复制 ${label || text}`, `Copied ${label || text}`), "success");
    } catch {
      toast(t("复制失败，请手动复制。", "Copy failed. Please copy manually."), "error");
    }
  }

  function pickColor(item) {
    setSelected(item);
    handleCopy(item.hex, `${language === "en" ? item.en : item.name} ${item.hex}`);
  }

  const selectedRgbText = `rgb(${selected.rgb.r}, ${selected.rgb.g}, ${selected.rgb.b})`;
  const selectedHslText = `hsl(${selected.hsl.h}, ${selected.hsl.s}%, ${selected.hsl.l}%)`;
  const selectedCmykText = `cmyk(${selected.cmyk.c}%, ${selected.cmyk.m}%, ${selected.cmyk.y}%, ${selected.cmyk.k}%)`;

  const selectedTextColor = (calculateWcagContrast("#FFFFFF", selected.hex)?.ratio || 1) >= 4.5 ? "#FFFFFF" : "#111827";

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="color-pal__tabs" role="tablist">
          {COLLECTIONS.map((col) => (
            <button
              key={col.id}
              type="button"
              role="tab"
              aria-selected={collection === col.id}
              className={`color-pal__tab ${collection === col.id ? "color-pal__tab--active" : ""}`}
              onClick={() => {
                setCollection(col.id);
                setFamily("all");
                setQuery("");
              }}
            >
              <span>{language === "en" ? col.en : col.zh}</span>
              <span className="color-pal__tab-count">{col.count}</span>
            </button>
          ))}
        </div>

        {/* Selected Color Inspector + WCAG Checker */}
        <div className="color-pal__inspector">
          <div
            className="color-pal__hero"
            style={{ backgroundColor: selected.hex, color: selectedTextColor }}
          >
            <div className="color-pal__hero-title">
              <span className="color-pal__hero-name">{language === "en" ? selected.en : selected.name}</span>
              {selected.pinyin ? <span className="color-pal__hero-sub">{selected.pinyin} · {selected.en}</span> : null}
            </div>
            <div className="color-pal__hero-codes">
              <button type="button" className="color-pal__code-pill" onClick={() => handleCopy(selected.hex, "HEX")}>
                <span>HEX</span>
                <code>{selected.hex}</code>
              </button>
              <button type="button" className="color-pal__code-pill" onClick={() => handleCopy(selectedRgbText, "RGB")}>
                <span>RGB</span>
                <code>{selectedRgbText}</code>
              </button>
              <button type="button" className="color-pal__code-pill" onClick={() => handleCopy(selectedHslText, "HSL")}>
                <span>HSL</span>
                <code>{selectedHslText}</code>
              </button>
              <button type="button" className="color-pal__code-pill" onClick={() => handleCopy(selectedCmykText, "CMYK")}>
                <span>CMYK</span>
                <code>{selectedCmykText}</code>
              </button>
            </div>
            <div className="color-pal__hero-actions">
              <button type="button" className="color-pal__assign-btn" onClick={() => setFgHex(selected.hex)}>
                {t("设为前景色", "Set as Foreground")}
              </button>
              <button type="button" className="color-pal__assign-btn" onClick={() => setBgHex(selected.hex)}>
                {t("设为背景色", "Set as Background")}
              </button>
            </div>
          </div>

          <div className="color-pal__wcag">
            <div className="color-pal__wcag-head">
              <strong>{t("WCAG 2.1 无障碍对比度检测", "WCAG 2.1 Contrast Checker")}</strong>
              {contrast ? (
                <Badge tone={contrast.normalAA ? "success" : "danger"}>
                  {contrast.ratio}:1
                </Badge>
              ) : null}
            </div>

            <div className="color-pal__wcag-inputs">
              <label className="color-pal__color-field">
                <span>{t("文字色 (FG)", "Text (FG)")}</span>
                <div className="color-pal__picker-row">
                  <input type="color" value={normalizeHex(fgHex) || "#000000"} onChange={(e) => setFgHex(e.target.value.toUpperCase())} />
                  <Input mono value={fgHex} onChange={(e) => setFgHex(e.target.value)} />
                </div>
              </label>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setFgHex(bgHex);
                  setBgHex(fgHex);
                }}
                title={t("对换前景色与背景色", "Swap foreground and background")}
              >
                <ArrowLeftRight size={14} />
              </Button>
              <label className="color-pal__color-field">
                <span>{t("背景色 (BG)", "Background (BG)")}</span>
                <div className="color-pal__picker-row">
                  <input type="color" value={normalizeHex(bgHex) || "#FFFFFF"} onChange={(e) => setBgHex(e.target.value.toUpperCase())} />
                  <Input mono value={bgHex} onChange={(e) => setBgHex(e.target.value)} />
                </div>
              </label>
            </div>

            <div
              className="color-pal__wcag-preview"
              style={{ color: normalizeHex(fgHex) || "#111827", backgroundColor: normalizeHex(bgHex) || "#FFFFFF" }}
            >
              <div className="color-pal__wcag-large">{t("大号标题预览 24px Bold", "Large Heading Preview 24px")}</div>
              <div className="color-pal__wcag-body">
                {t(
                  "正文可读性测试：好的色彩对比度能显著提升网页、图表与移动端界面的无障碍体验。",
                  "Body text readability sample: strong contrast improves accessibility across web and mobile UI.",
                )}
              </div>
            </div>

            {contrast ? (
              <div className="color-pal__wcag-badges">
                {[
                  { label: t("正文 AA (≥4.5)", "Normal AA (≥4.5)"), ok: contrast.normalAA },
                  { label: t("正文 AAA (≥7.0)", "Normal AAA (≥7.0)"), ok: contrast.normalAAA },
                  { label: t("大字 AA (≥3.0)", "Large AA (≥3.0)"), ok: contrast.largeAA },
                  { label: t("大字 AAA (≥4.5)", "Large AAA (≥4.5)"), ok: contrast.largeAAA },
                ].map((item) => (
                  <span key={item.label} className={`color-pal__wcag-chip ${item.ok ? "color-pal__wcag-chip--pass" : "color-pal__wcag-chip--fail"}`}>
                    {item.ok ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                    {item.label}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        {collection === "schemes" ? (
          <div className="color-pal__schemes">
            {CURATED_SCHEMES.map((scheme) => (
              <div key={scheme.id} className="color-pal__scheme-card">
                <div className="color-pal__scheme-head">
                  <div>
                    <div className="color-pal__scheme-title">{language === "en" ? scheme.en : scheme.zh}</div>
                    <div className="color-pal__scheme-tags">
                      {scheme.tags.map((tag) => (
                        <span key={tag} className="color-pal__scheme-tag">{tag}</span>
                      ))}
                    </div>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleCopy(exportSchemeCssVariables(scheme), "CSS Variables")}
                  >
                    <Copy size={13} />
                    CSS :root
                  </Button>
                </div>
                <div className="color-pal__scheme-strip">
                  {scheme.colors.map((hex) => {
                    const textCol = (calculateWcagContrast("#FFFFFF", hex)?.ratio || 1) >= 4.5 ? "#FFFFFF" : "#111827";
                    return (
                      <button
                        key={hex}
                        type="button"
                        className="color-pal__scheme-swatch"
                        style={{ backgroundColor: hex, color: textCol }}
                        onClick={() => handleCopy(hex, hex)}
                      >
                        <code>{hex}</code>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="color-pal__filters">
              <div className="color-pal__search-wrap">
                <Search size={15} className="color-pal__search-icon" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t("搜索颜色名、拼音、英文或 #HEX...", "Search color name, pinyin, or #HEX...")}
                  className="color-pal__search-input"
                />
              </div>
              <div className="color-pal__family-bar">
                {COLOR_FAMILIES.map((fam) => (
                  <button
                    key={fam.id}
                    type="button"
                    className={`color-pal__family-btn ${family === fam.id ? "color-pal__family-btn--active" : ""}`}
                    onClick={() => setFamily(fam.id)}
                  >
                    {language === "en" ? fam.en : fam.zh}
                  </button>
                ))}
              </div>
            </div>

            <div className="color-pal__grid">
              {filteredColors.map((item) => {
                const isSelected = selected.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`color-pal__swatch-card ${isSelected ? "color-pal__swatch-card--active" : ""}`}
                    onClick={() => pickColor(item)}
                  >
                    <span className="color-pal__swatch-block" style={{ backgroundColor: item.hex }} />
                    <span className="color-pal__swatch-meta">
                      <span className="color-pal__swatch-name">{language === "en" ? item.en : item.name}</span>
                      <code className="color-pal__swatch-hex">{item.hex}</code>
                    </span>
                  </button>
                );
              })}
            </div>
            {filteredColors.length === 0 ? (
              <p className="local-tool__note">{t("没有匹配的颜色，请尝试更换筛选条件。", "No matching colors found.")}</p>
            ) : null}
          </>
        )}

        {/* Nearest Traditional Color Finder */}
        <section className="local-tool__section">
          <div className="color-pal__nearest-head">
            <h3>
              <Palette size={15} style={{ verticalAlign: "-2px", marginRight: 6 }} />
              {t("按 HEX 反查最接近的中国 / 日本传统色", "Find Nearest Traditional Colors by HEX")}
            </h3>
            <div className="color-pal__nearest-picker">
              <input
                type="color"
                value={normalizeHex(matchHexInput) || "#2563EB"}
                onChange={(e) => setMatchHexInput(e.target.value.toUpperCase())}
              />
              <Input
                mono
                value={matchHexInput}
                onChange={(e) => setMatchHexInput(e.target.value)}
                placeholder="#2563EB"
              />
            </div>
          </div>
          <div className="color-pal__nearest-grid">
            {nearestMatches.map((item) => (
              <button
                key={item.id}
                type="button"
                className="color-pal__swatch-card"
                onClick={() => pickColor(item)}
              >
                <span className="color-pal__swatch-block" style={{ backgroundColor: item.hex }} />
                <span className="color-pal__swatch-meta">
                  <span className="color-pal__swatch-name">{language === "en" ? item.en : item.name}</span>
                  <code className="color-pal__swatch-hex">{item.hex} · Δ{item.distance}</code>
                </span>
              </button>
            ))}
          </div>
        </section>
      </CardContent>
    </Card>
  );
}
