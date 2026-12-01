import { useMemo, useState } from "react";
import { Copy, Plus, RotateCcw, Trash2 } from "lucide-react";
import { Button, Card, CardContent, Field, Input, Select, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import {
  createFlexItem,
  FLEX_CONTAINER_DEFAULTS,
  generateFlexCss,
  generateFlexHtml,
} from "../lib/css-generators";
import "./local-tools.css";
import "./css-flex-generator.css";

const PRESETS = [
  {
    id: "center",
    zh: "水平垂直居中",
    en: "Perfect Center",
    config: { flexDirection: "row", justifyContent: "center", alignItems: "center", flexWrap: "nowrap", gap: 12 },
  },
  {
    id: "navbar",
    zh: "导航栏两端对齐",
    en: "Space Between",
    config: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "nowrap", gap: 16 },
  },
  {
    id: "grid-wrap",
    zh: "多行流式卡片",
    en: "Responsive Wrap",
    config: { flexDirection: "row", justifyContent: "flex-start", alignItems: "stretch", flexWrap: "wrap", alignContent: "flex-start", gap: 14 },
  },
  {
    id: "column",
    zh: "纵向堆叠",
    en: "Vertical Stack",
    config: { flexDirection: "column", justifyContent: "flex-start", alignItems: "stretch", flexWrap: "nowrap", gap: 10 },
  },
];

export function CssFlexGeneratorTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();

  const [container, setContainer] = useState(FLEX_CONTAINER_DEFAULTS);
  const [items, setItems] = useState(() => [createFlexItem(1), createFlexItem(2), createFlexItem(3)]);
  const [selectedId, setSelectedId] = useState(1);
  const [codeTab, setCodeTab] = useState("css");

  const selectedItem = items.find((item) => item.id === selectedId) || items[0];

  const cssCode = useMemo(() => generateFlexCss(container, items), [container, items]);
  const htmlCode = useMemo(() => generateFlexHtml(items), [items]);
  const activeCode = codeTab === "css" ? cssCode : htmlCode;

  function updateContainer(key, value) {
    setContainer((prev) => ({ ...prev, [key]: value }));
  }

  function updateItem(id, key, value) {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, [key]: value } : it)));
  }

  function addItem() {
    if (items.length >= 12) {
      toast(t("最多支持 12 个子元素。", "Maximum 12 flex items."), "error");
      return;
    }
    const nextId = items.reduce((max, it) => Math.max(max, it.id), 0) + 1;
    setItems((prev) => [...prev, createFlexItem(nextId)]);
    setSelectedId(nextId);
  }

  function removeItem(id) {
    if (items.length <= 1) return;
    const next = items.filter((it) => it.id !== id);
    setItems(next);
    if (selectedId === id) {
      setSelectedId(next[0].id);
    }
  }

  function resetAll() {
    setContainer(FLEX_CONTAINER_DEFAULTS);
    setItems([createFlexItem(1), createFlexItem(2), createFlexItem(3)]);
    setSelectedId(1);
  }

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="button-row" style={{ justifyContent: "space-between" }}>
          <div className="button-row">
            {PRESETS.map((preset) => (
              <Button
                key={preset.id}
                variant="outline"
                size="sm"
                onClick={() => setContainer((prev) => ({ ...prev, ...preset.config }))}
              >
                {t(preset.zh, preset.en)}
              </Button>
            ))}
          </div>
          <div className="button-row">
            <Button variant="secondary" size="sm" onClick={addItem}>
              <Plus size={15} />
              {t("添加子项", "Add item")}
            </Button>
            <Button variant="ghost" size="sm" onClick={resetAll}>
              <RotateCcw size={15} />
              {t("重置", "Reset")}
            </Button>
          </div>
        </div>

        <div className="css-flex__layout">
          <div className="css-flex__controls">
            <h2 className="css-flex__section-title">{t("容器属性 (Container)", "Container Properties")}</h2>

            <div className="css-flex__grid2">
              <Field label="flex-direction">
                <Select
                  value={container.flexDirection}
                  onChange={(e) => updateContainer("flexDirection", e.target.value)}
                >
                  <option value="row">row</option>
                  <option value="row-reverse">row-reverse</option>
                  <option value="column">column</option>
                  <option value="column-reverse">column-reverse</option>
                </Select>
              </Field>
              <Field label="flex-wrap">
                <Select
                  value={container.flexWrap}
                  onChange={(e) => updateContainer("flexWrap", e.target.value)}
                >
                  <option value="nowrap">nowrap</option>
                  <option value="wrap">wrap</option>
                  <option value="wrap-reverse">wrap-reverse</option>
                </Select>
              </Field>
            </div>

            <div className="css-flex__grid2">
              <Field label="justify-content">
                <Select
                  value={container.justifyContent}
                  onChange={(e) => updateContainer("justifyContent", e.target.value)}
                >
                  <option value="flex-start">flex-start</option>
                  <option value="center">center</option>
                  <option value="flex-end">flex-end</option>
                  <option value="space-between">space-between</option>
                  <option value="space-around">space-around</option>
                  <option value="space-evenly">space-evenly</option>
                </Select>
              </Field>
              <Field label="align-items">
                <Select
                  value={container.alignItems}
                  onChange={(e) => updateContainer("alignItems", e.target.value)}
                >
                  <option value="stretch">stretch</option>
                  <option value="flex-start">flex-start</option>
                  <option value="center">center</option>
                  <option value="flex-end">flex-end</option>
                  <option value="baseline">baseline</option>
                </Select>
              </Field>
            </div>

            <div className="css-flex__grid2">
              <Field label="align-content">
                <Select
                  value={container.alignContent}
                  disabled={container.flexWrap === "nowrap"}
                  onChange={(e) => updateContainer("alignContent", e.target.value)}
                >
                  <option value="stretch">stretch</option>
                  <option value="flex-start">flex-start</option>
                  <option value="center">center</option>
                  <option value="flex-end">flex-end</option>
                  <option value="space-between">space-between</option>
                  <option value="space-around">space-around</option>
                </Select>
              </Field>
              <Field label={`gap (${container.gap}px)`}>
                <Input
                  type="number"
                  min={0}
                  max={64}
                  value={container.gap}
                  onChange={(e) => updateContainer("gap", Math.max(0, Number(e.target.value) || 0))}
                />
              </Field>
            </div>

            {selectedItem ? (
              <>
                <div className="local-tool__section">
                  <div className="button-row" style={{ justifyContent: "space-between" }}>
                    <h2 className="css-flex__section-title">
                      {t(`选中子项：${selectedItem.label}`, `Selected: ${selectedItem.label}`)}
                    </h2>
                    {items.length > 1 ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeItem(selectedItem.id)}
                      >
                        <Trash2 size={14} />
                        {t("删除", "Delete")}
                      </Button>
                    ) : null}
                  </div>

                  <div className="css-flex__grid2">
                    <Field label="flex-grow">
                      <Input
                        type="number"
                        min={0}
                        max={10}
                        value={selectedItem.flexGrow}
                        onChange={(e) =>
                          updateItem(selectedItem.id, "flexGrow", Math.max(0, Number(e.target.value) || 0))
                        }
                      />
                    </Field>
                    <Field label="flex-shrink">
                      <Input
                        type="number"
                        min={0}
                        max={10}
                        value={selectedItem.flexShrink}
                        onChange={(e) =>
                          updateItem(selectedItem.id, "flexShrink", Math.max(0, Number(e.target.value) || 0))
                        }
                      />
                    </Field>
                  </div>

                  <div className="css-flex__grid2">
                    <Field label="flex-basis">
                      <Input
                        mono
                        value={selectedItem.flexBasis}
                        onChange={(e) => updateItem(selectedItem.id, "flexBasis", e.target.value)}
                        placeholder="auto / 120px / 30%"
                      />
                    </Field>
                    <Field label="order">
                      <Input
                        type="number"
                        min={-10}
                        max={20}
                        value={selectedItem.order}
                        onChange={(e) => updateItem(selectedItem.id, "order", Number(e.target.value) || 0)}
                      />
                    </Field>
                  </div>

                  <Field label="align-self">
                    <Select
                      value={selectedItem.alignSelf}
                      onChange={(e) => updateItem(selectedItem.id, "alignSelf", e.target.value)}
                    >
                      <option value="auto">auto</option>
                      <option value="flex-start">flex-start</option>
                      <option value="center">center</option>
                      <option value="flex-end">flex-end</option>
                      <option value="stretch">stretch</option>
                      <option value="baseline">baseline</option>
                    </Select>
                  </Field>
                </div>
              </>
            ) : null}
          </div>

          <div className="css-flex__preview-col">
            <div className="css-flex__stage">
              <div
                className="css-flex__container"
                style={{
                  display: "flex",
                  flexDirection: container.flexDirection,
                  flexWrap: container.flexWrap,
                  justifyContent: container.justifyContent,
                  alignItems: container.alignItems,
                  alignContent: container.alignContent,
                  gap: `${container.gap}px`,
                  minHeight: `${container.containerHeight}px`,
                }}
              >
                {items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`css-flex__item ${selectedId === item.id ? "css-flex__item--selected" : ""}`}
                    style={{
                      flexGrow: item.flexGrow,
                      flexShrink: item.flexShrink,
                      flexBasis: item.flexBasis || "auto",
                      alignSelf: item.alignSelf,
                      order: item.order,
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="button-row" style={{ justifyContent: "space-between" }}>
              <div className="button-row">
                <Button
                  variant={codeTab === "css" ? "primary" : "outline"}
                  size="sm"
                  onClick={() => setCodeTab("css")}
                >
                  CSS
                </Button>
                <Button
                  variant={codeTab === "html" ? "primary" : "outline"}
                  size="sm"
                  onClick={() => setCodeTab("html")}
                >
                  HTML
                </Button>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  copyText(activeCode)
                    .then(() => toast(t("已复制代码", "Code copied"), "success"))
                    .catch(() => toast(t("复制失败", "Copy failed"), "error"))
                }
              >
                <Copy size={15} />
                {t(`复制 ${codeTab.toUpperCase()}`, `Copy ${codeTab.toUpperCase()}`)}
              </Button>
            </div>

            <Textarea mono readOnly rows={9} value={activeCode} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
