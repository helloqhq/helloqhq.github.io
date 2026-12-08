import { useMemo, useState } from "react";
import { ClipboardCopy } from "lucide-react";
import { Button, Card, CardContent, Field, Input, Select } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import {
  SYMBOL_CATEGORIES,
  filterSymbols,
  groupSymbols,
  joinSymbolText,
} from "../lib/special-symbols";
import "./local-tools.css";
import "./special-symbols.css";

export function SpecialSymbolsTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const english = language === "en";
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState("");

  const sections = useMemo(
    () => groupSymbols(filterSymbols({ query, categoryId })),
    [query, categoryId],
  );
  const total = sections.reduce((sum, section) => sum + section.items.length, 0);

  async function copy(value, message) {
    try {
      await copyText(value);
      toast(message, "success");
    } catch {
      toast(t("复制失败，请手动复制。", "Copy failed. Please copy manually."), "error");
    }
  }

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="special-symbols__filters">
          <Field
            label={t("搜索符号、分类或名称", "Search symbol, category or name")}
            hint={t("支持名称与 U+ 码点", "Names and U+ code points are supported")}
            htmlFor="special-symbols-search"
          >
            <Input
              id="special-symbols-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("例如 箭头、heart、U+2192", "e.g. arrow, heart, U+2192")}
            />
          </Field>
          <Field label={t("分类", "Category")} htmlFor="special-symbols-category">
            <Select
              id="special-symbols-category"
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
            >
              <option value="">{t("全部分类", "All categories")}</option>
              {SYMBOL_CATEGORIES.map((category) => (
                <option key={category.id} value={category.id}>
                  {english ? category.en : category.zh}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="button-row">
          <span className="local-tool__note" role="status">
            {t(`共 ${total} 个符号`, `${total} symbols`)}
          </span>
          {query || categoryId ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setQuery("");
                setCategoryId("");
              }}
            >
              {t("重置筛选", "Reset filters")}
            </Button>
          ) : null}
        </div>

        {sections.length === 0 ? (
          <p className="local-tool__note">{t("没有匹配的符号。", "No matching symbols.")}</p>
        ) : null}

        {sections.map(({ category, items }) => (
          <section key={category.id} className="local-tool__section">
            <div className="special-symbols__header">
              <h2>{english ? category.en : category.zh}</h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  copy(
                    joinSymbolText(items),
                    t(`已复制「${category.zh}」全部符号`, `All ${category.en} symbols copied`),
                  )
                }
              >
                <ClipboardCopy size={15} />
                {t("复制全部", "Copy all")}
              </Button>
            </div>
            <p className="local-tool__note">{english ? category.enNote : category.zhNote}</p>
            <div className="special-symbols__grid">
              {items.map((entry) => (
                <button
                  key={entry.code}
                  type="button"
                  className="special-symbols__item"
                  title={`${english ? entry.en : entry.zh} · ${entry.code}`}
                  aria-label={t(
                    `复制 ${entry.zh}（${entry.code}）`,
                    `Copy ${entry.en} (${entry.code})`,
                  )}
                  onClick={() => copy(entry.char, t(`已复制 ${entry.char}`, `${entry.char} copied`))}
                >
                  {entry.char}
                </button>
              ))}
            </div>
          </section>
        ))}

        <p className="local-tool__note">
          {t(
            "符号能否正常显示取决于设备字体；内容为纯前端静态数据，点击符号即可复制。",
            "Whether a symbol renders depends on the fonts installed on your device. The list is static front-end data; click a symbol to copy it.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}
