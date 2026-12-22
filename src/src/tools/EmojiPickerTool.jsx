import { useMemo, useState } from "react";
import { Copy, Search } from "lucide-react";
import { Badge, Button, Card, CardContent, Input } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import {
  EMOJI_CATEGORIES,
  EMOJI_LIST,
  SKIN_TONES,
  applySkinTone,
  filterEmojis,
  inspectEmojiCode,
} from "../lib/emoji-picker";
import "./local-tools.css";
import "./bejson-batch8.css";

export function EmojiPickerTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [skinToneId, setSkinToneId] = useState("default");
  const [selected, setSelected] = useState(EMOJI_LIST[0]);
  const [recent, setRecent] = useState([]);

  const toneModifier = SKIN_TONES.find((s) => s.id === skinToneId)?.modifier || "";
  const filtered = useMemo(() => filterEmojis({ query, category }), [query, category]);
  const activeChar = selected ? applySkinTone(selected, toneModifier) : "";
  const codeInfo = useMemo(() => inspectEmojiCode(activeChar), [activeChar]);

  async function handleSelectAndCopy(item) {
    setSelected(item);
    const ch = applySkinTone(item, toneModifier);
    setRecent((prev) => [ch, ...prev.filter((x) => x !== ch)].slice(0, 16));
    try {
      await copyText(ch);
      toast(t(`已复制 ${ch} (${item.zh})`, `Copied ${ch} (${item.en})`), "success");
    } catch {
      toast(t("复制失败", "Copy failed"), "error");
    }
  }

  async function copyVal(val, label) {
    try {
      await copyText(val);
      toast(t(`已复制 ${label}`, `Copied ${label}`), "success");
    } catch {
      toast(t("复制失败", "Copy failed"), "error");
    }
  }

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="b8-grid-2" style={{ alignItems: "center" }}>
          <div style={{ position: "relative" }}>
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("搜索中文名、英文名或关键词（如：火箭、爱心、fire、ok）...", "Search by Chinese/English name or keyword (e.g. rocket, fire, heart)...")}
            />
          </div>
          <div className="b8-actions" style={{ justifyContent: "flex-end" }}>
            <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>{t("手势肤色：", "Skin tone:")}</span>
            {SKIN_TONES.map((tone) => (
              <button
                key={tone.id}
                type="button"
                title={language === "en" ? tone.en : tone.zh}
                className={`b8-tone-swatch ${skinToneId === tone.id ? "b8-tone-swatch--active" : ""}`}
                style={{ backgroundColor: tone.swatch }}
                onClick={() => setSkinToneId(tone.id)}
              />
            ))}
            <Badge>{t(`共 ${filtered.length} 个`, `${filtered.length} shown`)}</Badge>
          </div>
        </div>

        <div className="b8-tabs">
          {EMOJI_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`b8-tab ${category === cat.id ? "b8-tab--active" : ""}`}
              onClick={() => setCategory(cat.id)}
            >
              {language === "en" ? cat.en : cat.zh}
            </button>
          ))}
        </div>

        {recent.length > 0 && (
          <div className="b8-banner">
            <div className="b8-actions">
              <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>{t("最近复制：", "Recent:")}</span>
              {recent.map((ch) => (
                <button
                  key={ch}
                  type="button"
                  className="b8-pill"
                  style={{ fontSize: "1.1rem", padding: "2px 8px" }}
                  onClick={() => copyVal(ch, ch)}
                >
                  {ch}
                </button>
              ))}
            </div>
          </div>
        )}

        {selected && (
          <div className="b8-panel">
            <div className="b8-panel__head">
              <div className="b8-actions">
                <span style={{ fontSize: "2.1rem", lineHeight: 1 }}>{activeChar}</span>
                <div>
                  <h3 style={{ margin: 0 }}>{language === "en" ? selected.en : `${selected.zh} · ${selected.en}`}</h3>
                  <p className="local-tool__note">{t("点击任意卡片即可复制对应编码", "Click any item below to copy its code format")}</p>
                </div>
              </div>
              <Button size="sm" onClick={() => copyVal(activeChar, "Emoji")}>
                <Copy size={14} />
                {t("复制表情", "Copy Emoji")}
              </Button>
            </div>
            <div className="b8-kv-grid">
              {[
                { label: "Unicode", value: codeInfo.unicode },
                { label: "HTML Entity (Hex)", value: codeInfo.htmlHex },
                { label: "HTML Entity (Dec)", value: codeInfo.htmlDec },
                { label: "CSS Escape", value: codeInfo.cssEscape },
                { label: "JS / ES6 Escape", value: codeInfo.jsEscape },
                { label: "UTF-8 Hex", value: codeInfo.utf8Hex },
              ].map((item) => (
                <div className="b8-kv-card" key={item.label}>
                  <div className="b8-kv-card__head">
                    <span className="b8-kv-card__label">{item.label}</span>
                    <Button variant="ghost" size="sm" onClick={() => copyVal(item.value, item.label)}>
                      <Copy size={13} />
                    </Button>
                  </div>
                  <div className="b8-kv-card__value">{item.value}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {filtered.length === 0 ? (
          <p className="local-tool__note">
            <Search size={14} style={{ verticalAlign: "-2px", marginRight: 6 }} />
            {t("未找到匹配的 Emoji，请尝试更换关键词。", "No emojis matched your query.")}
          </p>
        ) : (
          <div className="b8-emoji-grid">
            {filtered.map((item) => {
              const display = applySkinTone(item, toneModifier);
              const isSelected = selected?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`b8-emoji-btn ${isSelected ? "b8-emoji-btn--selected" : ""}`}
                  title={`${item.zh} / ${item.en}`}
                  onClick={() => handleSelectAndCopy(item)}
                >
                  <span className="b8-emoji-btn__char">{display}</span>
                  <span className="b8-emoji-btn__name">{language === "en" ? item.en : item.zh}</span>
                </button>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
