import { useMemo, useRef, useState } from "react";
import { ClipboardCopy, Eraser, Keyboard } from "lucide-react";
import { Badge, Button, Card, CardContent, Field, Input, Select, StatGrid } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import {
  KEY_LOCATION_NAMES,
  KEY_LOCATION_NAMES_EN,
  KEY_REFERENCE_GROUPS,
  buildEventSnippet,
  buildKeyLabel,
  filterKeyRows,
  findReferenceMatches,
  getGroupName,
  normalizeKeyEvent,
} from "../lib/keycode";
import "./local-tools.css";
import "./keycode.css";

const HISTORY_LIMIT = 10;

function rowIdentity(row) {
  return `${row.code}|${row.key}`;
}

function displayKey(event) {
  if (!event) {
    return "";
  }
  if (event.key === " ") {
    return "Space";
  }
  if (event.key === "" || event.key === "Unidentified") {
    return event.code || "—";
  }
  return event.key;
}

export function KeyCodeTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const english = language === "en";
  const toast = useToast();
  const captureRef = useRef(null);

  const [lastEvent, setLastEvent] = useState(null);
  const [history, setHistory] = useState([]);
  const [query, setQuery] = useState("");
  const [groupId, setGroupId] = useState("");

  const matchedIdentities = useMemo(
    () => new Set((lastEvent ? findReferenceMatches(lastEvent) : []).map(rowIdentity)),
    [lastEvent],
  );
  const snippet = useMemo(() => (lastEvent ? buildEventSnippet(lastEvent, language) : ""), [lastEvent, language]);
  const groups = useMemo(() => filterKeyRows({ query, groupId }), [query, groupId]);
  const locationNames = english ? KEY_LOCATION_NAMES_EN : KEY_LOCATION_NAMES;

  function handleKeyDown(event) {
    // 捕获区内拦截按键，避免 Tab、空格、F5 等触发页面默认行为。
    event.preventDefault();
    event.stopPropagation();
    if (event.key === "Escape") {
      setLastEvent(null);
      setHistory([]);
      captureRef.current?.blur();
      return;
    }
    const normalized = normalizeKeyEvent(event);
    setLastEvent(normalized);
    setHistory((current) => [normalized, ...current].slice(0, HISTORY_LIMIT));
  }

  async function copy(value, message) {
    try {
      await copyText(value);
      toast(message, "success");
    } catch {
      toast(t("复制失败", "Copy failed"), "error");
    }
  }

  const stats = lastEvent
    ? [
        { label: "key", value: lastEvent.key === "" ? "—" : lastEvent.key === " " ? `" "` : lastEvent.key },
        { label: "code", value: lastEvent.code || "—" },
        { label: "keyCode", value: lastEvent.keyCode ?? "—" },
        { label: "which", value: lastEvent.which ?? "—" },
        {
          label: t("字符编码", "Char code"),
          value: lastEvent.charCode === null ? "—" : `${lastEvent.charCode} (${t("十进制", "dec")})`,
        },
        { label: t("按键位置", "Location"), value: locationNames[lastEvent.location] ?? "—" },
      ]
    : [];

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div
          ref={captureRef}
          className={`keycode-tool__capture ${lastEvent ? "keycode-tool__capture--filled" : ""}`.trim()}
          tabIndex={0}
          role="region"
          aria-label={t("按键捕获区，获得焦点后按下任意按键", "Key capture area. Focus it and press any key")}
          onKeyDown={handleKeyDown}
        >
          {lastEvent ? (
            <div className="keycode-tool__display">
              <span className="keycode-tool__key">{displayKey(lastEvent)}</span>
              <span className="keycode-tool__code">{lastEvent.code || t("未报告 code", "No code reported")}</span>
              <span className="keycode-tool__shortcut">{buildKeyLabel(lastEvent)}</span>
            </div>
          ) : (
            <div className="keycode-tool__display">
              <Keyboard size={28} aria-hidden="true" />
              <span className="keycode-tool__hint">
                {t("点击这里，然后按下任意按键查看键值", "Click here, then press any key to inspect it")}
              </span>
            </div>
          )}
        </div>

        {lastEvent ? (
          <div className="keycode-tool__panel">
            <StatGrid compact items={stats} />

            {lastEvent.modifiers.length || lastEvent.repeat || lastEvent.isComposing || lastEvent.altGraphKey ? (
              <div className="button-row">
                {lastEvent.modifiers.map((modifier) => (
                  <Badge key={modifier}>{modifier}</Badge>
                ))}
                {lastEvent.repeat ? <Badge tone="warning">{t("长按重复", "Repeating")}</Badge> : null}
                {lastEvent.isComposing ? <Badge tone="warning">{t("输入法组合中", "Composing")}</Badge> : null}
                {lastEvent.altGraphKey ? <Badge>AltGraph</Badge> : null}
              </div>
            ) : null}

            <div className="button-row">
              <Button onClick={() => copy(JSON.stringify(lastEvent, null, 2), t("已复制事件 JSON", "Event JSON copied"))}>
                <ClipboardCopy size={15} />
                {t("复制事件 JSON", "Copy event JSON")}
              </Button>
              <Button
                variant="secondary"
                onClick={() => copy(snippet, t("已复制判断示例", "Snippet copied"))}
              >
                <ClipboardCopy size={15} />
                {t("复制判断示例", "Copy snippet")}
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setLastEvent(null);
                  setHistory([]);
                }}
              >
                <Eraser size={15} />
                {t("清空", "Clear")}
              </Button>
            </div>

            <pre className="keycode-tool__snippet">{snippet}</pre>
          </div>
        ) : null}

        {history.length > 0 ? (
          <div className="keycode-tool__history" aria-label={t("最近按下的按键", "Recent keys")}>
            <span className="keycode-tool__history-label">{t("最近按键", "Recent")}</span>
            {history.map((item, index) => (
              <button
                key={`${item.code}-${item.keyCode}-${index}`}
                type="button"
                className="keycode-tool__history-item"
                onClick={() => setLastEvent(item)}
              >
                {displayKey(item)}
                <span>{item.keyCode ?? "—"}</span>
              </button>
            ))}
          </div>
        ) : null}

        <div className="local-tool__section">
          <h2>{t("keyCode 参考表", "keyCode reference")}</h2>
          <div className="keycode-tool__filters">
            <Field label={t("搜索按键、code 或键值", "Search key, code or value")} htmlFor="keycode-search">
              <Input
                id="keycode-search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("例如 Enter、F5、189", "e.g. Enter, F5, 189")}
              />
            </Field>
            <Field label={t("分组", "Group")} htmlFor="keycode-group">
              <Select id="keycode-group" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
                <option value="">{t("全部分组", "All groups")}</option>
                {KEY_REFERENCE_GROUPS.map((group) => (
                  <option key={group.id} value={group.id}>
                    {getGroupName(group, language)}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          {groups.length === 0 ? (
            <p className="local-tool__note">{t("没有匹配的按键。", "No matching keys.")}</p>
          ) : null}

          <div className="keycode-tool__groups">
            {groups.map((group) => (
              <section key={group.id} className="keycode-tool__group">
                <h3>{getGroupName(group, language)}</h3>
                <div className="local-tool__table-scroll">
                  <table className="local-tool__table keycode-tool__table">
                    <thead>
                      <tr>
                        <th>{t("按键", "Key")}</th>
                        <th>key</th>
                        <th>code</th>
                        <th>keyCode</th>
                      </tr>
                    </thead>
                    <tbody>
                      {group.rows.map((row) => {
                        const highlighted = matchedIdentities.has(rowIdentity(row));
                        return (
                          <tr key={rowIdentity(row)} className={highlighted ? "keycode-tool__row--matched" : undefined}>
                            <td>{row.name}</td>
                            <td>
                              <code>{row.key === " " ? '" "' : row.key}</code>
                            </td>
                            <td>
                              <code>{row.code}</code>
                            </td>
                            <td>
                              <code>{row.keyCode}</code>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            ))}
          </div>
          <p className="local-tool__note">
            {t(
              "参考表为 Chromium / Firefox 在 Windows、Linux 美式键盘布局下的取值；macOS 上的 Safari、非美式布局或部分笔记本可能不同。keyCode 已从标准废弃，新代码建议使用 key 或 code。",
              "The reference lists values reported by Chromium and Firefox on Windows and Linux with a US keyboard layout. Safari on macOS, other layouts and some laptops may differ. keyCode is deprecated; prefer key or code in new code.",
            )}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
