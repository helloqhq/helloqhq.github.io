import { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  Eraser,
  FlaskConical,
  Play,
  Plus,
  Trash2,
  Undo2,
} from "lucide-react";
import { Button, Card, CardContent, Field, Select, StatGrid, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import {
  JSON_MERGE_LIMITS,
  jsonMergeMessage,
  mergeJsonDocuments,
} from "../lib/json-merge.js";
import "./local-tools.css";

const EXAMPLE_DOCUMENTS = [
  {
    app: { name: "UTool", debug: true, port: 3000 },
    features: ["json", "merge"],
    limits: { requests: 100 },
  },
  {
    app: { debug: false, port: 8080 },
    features: ["merge", "local"],
    limits: { requests: 200, concurrency: 4 },
  },
  {
    app: { name: "U途工具" },
    features: ["local"],
    limits: { concurrency: 8 },
    version: 1,
  },
];

const INITIAL_FEEDBACK = {
  tone: "note",
  text: {
    zh: "文档按从上到下的顺序合并，后面的值优先。所有处理均在浏览器本地完成。",
    en: "Documents merge from top to bottom, with later values taking priority. Everything runs locally in your browser.",
  },
};

const RESOLUTION_LABELS = {
  overwrite: { zh: "覆盖", en: "Overwrite" },
  concat: { zh: "拼接", en: "Concatenate" },
  dedupe: { zh: "拼接并去重", en: "Concatenate & deduplicate" },
};

function documentState(content, id) {
  return { id, content: typeof content === "string" ? content : JSON.stringify(content, null, 2) };
}

function exampleDocuments() {
  return EXAMPLE_DOCUMENTS.map((content, index) => documentState(content, index + 1));
}

export function JsonMergeTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const nextId = useRef(EXAMPLE_DOCUMENTS.length + 1);
  const [documents, setDocuments] = useState(exampleDocuments);
  const [arrayMode, setArrayMode] = useState("overwrite");
  const [pretty, setPretty] = useState(true);
  const [undoSnapshot, setUndoSnapshot] = useState(null);
  const [result, setResult] = useState(null);
  const [feedback, setFeedback] = useState(INITIAL_FEEDBACK);

  function rememberState() {
    setUndoSnapshot({ documents, arrayMode, pretty });
  }

  function resetResult() {
    setResult(null);
    setFeedback(INITIAL_FEEDBACK);
  }

  function commitDocuments(nextDocuments) {
    rememberState();
    setDocuments(nextDocuments);
    resetResult();
  }

  function updateDocument(id, content) {
    commitDocuments(documents.map((document) => document.id === id ? { ...document, content } : document));
  }

  function addDocument() {
    if (documents.length >= JSON_MERGE_LIMITS.maxDocuments) return;
    commitDocuments([...documents, documentState("", nextId.current++)]);
  }

  function removeDocument(id) {
    if (documents.length <= JSON_MERGE_LIMITS.minDocuments) return;
    commitDocuments(documents.filter((document) => document.id !== id));
  }

  function moveDocument(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= documents.length) return;
    const nextDocuments = [...documents];
    [nextDocuments[index], nextDocuments[target]] = [nextDocuments[target], nextDocuments[index]];
    commitDocuments(nextDocuments);
  }

  function changeArrayMode(value) {
    rememberState();
    setArrayMode(value);
    resetResult();
  }

  function changePretty(value) {
    rememberState();
    setPretty(value);
    resetResult();
  }

  function undo() {
    if (!undoSnapshot) return;
    setDocuments(undoSnapshot.documents);
    setArrayMode(undoSnapshot.arrayMode);
    setPretty(undoSnapshot.pretty);
    setUndoSnapshot(null);
    resetResult();
    setFeedback({
      tone: "success",
      text: { zh: "已撤销上一次文档或选项更改。", en: "The last document or option change was undone." },
    });
  }

  function clear() {
    commitDocuments([
      documentState("", nextId.current++),
      documentState("", nextId.current++),
    ]);
  }

  function loadExample() {
    commitDocuments(EXAMPLE_DOCUMENTS.map((content) => documentState(content, nextId.current++)));
  }

  function showError(error) {
    setResult(null);
    setFeedback({
      tone: "error",
      text: {
        zh: jsonMergeMessage(error.code, "zh", error),
        en: jsonMergeMessage(error.code, "en", error),
      },
    });
  }

  function runMerge() {
    try {
      const nextResult = mergeJsonDocuments(documents, { arrayMode, pretty });
      setResult(nextResult);
      const duplicateText = arrayMode === "dedupe"
        ? {
            zh: `，移除 ${nextResult.duplicateCount} 个重复项`,
            en: `, removed ${nextResult.duplicateCount} duplicate ${nextResult.duplicateCount === 1 ? "item" : "items"}`,
          }
        : { zh: "", en: "" };
      setFeedback({
        tone: "success",
        text: {
          zh: `已合并 ${nextResult.documentCount} 份文档，发现 ${nextResult.conflictCount} 处冲突${duplicateText.zh}。`,
          en: `Merged ${nextResult.documentCount} documents and found ${nextResult.conflictCount} ${nextResult.conflictCount === 1 ? "conflict" : "conflicts"}${duplicateText.en}.`,
        },
      });
    } catch (error) {
      showError(error);
    }
  }

  async function copyResult() {
    if (!result) return;
    try {
      await copyText(result.json);
      toast(t("合并结果已复制", "Merged JSON copied"), "success");
    } catch {
      toast(t("复制失败，请手动复制。", "Copy failed. Please copy manually."), "error");
    }
  }

  const statItems = result
    ? [
        { label: t("文档数量", "Documents"), value: String(result.documentCount) },
        { label: t("冲突路径", "Conflict paths"), value: String(result.conflictCount) },
        ...(arrayMode === "dedupe"
          ? [{ label: t("移除重复项", "Duplicates removed"), value: String(result.duplicateCount) }]
          : []),
        { label: t("输出节点", "Output nodes"), value: String(result.outputNodes) },
      ]
    : [];

  return (
    <Card className="workspace-card--compact local-tool json-merge">
      <CardContent className="local-tool__content">
        <div className="json-merge__options">
          <Field label={t("数组合并方式", "Array merge mode")} htmlFor="json-merge-array-mode">
            <Select
              id="json-merge-array-mode"
              value={arrayMode}
              onChange={(event) => changeArrayMode(event.target.value)}
            >
              <option value="overwrite">{t("后者覆盖前者", "Later array overwrites earlier")}</option>
              <option value="concat">{t("拼接数组（保留重复项）", "Concatenate (keep duplicates)")}</option>
              <option value="dedupe">{t("拼接数组并按结构去重", "Concatenate & structurally deduplicate")}</option>
            </Select>
          </Field>
          <label className="json-merge__check">
            <input
              type="checkbox"
              checked={pretty}
              onChange={(event) => changePretty(event.target.checked)}
            />
            {t("格式化输出（2 空格缩进）", "Format output (2-space indentation)")}
          </label>
        </div>

        <div className="button-row">
          <Button type="button" onClick={runMerge}>
            <Play size={16} />
            {t("合并 JSON", "Merge JSON")}
          </Button>
          <Button type="button" variant="outline" onClick={loadExample}>
            <FlaskConical size={16} />
            {t("加载示例", "Load example")}
          </Button>
          <Button type="button" variant="outline" disabled={!undoSnapshot} onClick={undo}>
            <Undo2 size={16} />
            {t("撤销", "Undo")}
          </Button>
          <Button type="button" variant="ghost" onClick={clear}>
            <Eraser size={16} />
            {t("清空", "Clear")}
          </Button>
        </div>

        <p
          role="status"
          aria-live="polite"
          className={feedback.tone === "error" ? "local-tool__error" : feedback.tone === "success" ? "local-tool__success" : "local-tool__note"}
        >
          {feedback.text[language]}
        </p>

        <section className="local-tool__section" aria-labelledby="json-merge-documents-title">
          <div className="button-row button-row--between">
            <div>
              <h2 id="json-merge-documents-title">{t("JSON 文档", "JSON documents")}</h2>
              <p className="local-tool__note">
                {t(
                  `当前 ${documents.length} 份，最多 ${JSON_MERGE_LIMITS.maxDocuments} 份；每份最多 ${JSON_MERGE_LIMITS.inputChars.toLocaleString("zh-CN")} 个字符。`,
                  `${documents.length} loaded, up to ${JSON_MERGE_LIMITS.maxDocuments}; ${JSON_MERGE_LIMITS.inputChars.toLocaleString("en-US")} characters per document.`,
                )}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={documents.length >= JSON_MERGE_LIMITS.maxDocuments}
              onClick={addDocument}
            >
              <Plus size={16} />
              {t("添加文档", "Add document")}
            </Button>
          </div>

          <div className="json-merge__documents">
            {documents.map((document, index) => {
              const titleId = `json-merge-document-title-${document.id}`;
              const inputId = `json-merge-document-input-${document.id}`;
              return (
                <section className="json-merge__document" key={document.id} aria-labelledby={titleId}>
                  <div className="json-merge__document-header">
                    <div className="json-merge__document-title">
                      <h3 id={titleId}>{t("文档", "Document")} {index + 1}</h3>
                      <span className="local-tool__note">
                        {document.content.length.toLocaleString(language === "en" ? "en-US" : "zh-CN")} {t("字符", "characters")}
                      </span>
                    </div>
                    <div className="json-merge__document-actions">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={index === 0}
                        onClick={() => moveDocument(index, -1)}
                        aria-label={t(`上移文档 ${index + 1}`, `Move document ${index + 1} up`)}
                        title={t("上移", "Move up")}
                      >
                        <ArrowUp size={16} />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={index === documents.length - 1}
                        onClick={() => moveDocument(index, 1)}
                        aria-label={t(`下移文档 ${index + 1}`, `Move document ${index + 1} down`)}
                        title={t("下移", "Move down")}
                      >
                        <ArrowDown size={16} />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={documents.length <= JSON_MERGE_LIMITS.minDocuments}
                        onClick={() => removeDocument(document.id)}
                        aria-label={t(`删除文档 ${index + 1}`, `Remove document ${index + 1}`)}
                        title={t("删除", "Remove")}
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  </div>
                  <Textarea
                    id={inputId}
                    className="local-tool__code json-merge__document-input"
                    mono
                    value={document.content}
                    onChange={(event) => updateDocument(document.id, event.target.value)}
                    placeholder={t("粘贴 JSON 对象…", "Paste a JSON object…")}
                    aria-labelledby={titleId}
                    spellCheck={false}
                    autoCapitalize="off"
                    autoCorrect="off"
                  />
                </section>
              );
            })}
          </div>
        </section>

        {result ? (
          <>
            <StatGrid compact items={statItems} />
            <section className="local-tool__section" aria-labelledby="json-merge-result-title">
              <div className="button-row button-row--between">
                <h2 id="json-merge-result-title">{t("合并结果", "Merged result")}</h2>
                <div className="button-row button-row--tight">
                  <Button type="button" variant="outline" size="sm" onClick={copyResult}>
                    <Copy size={16} />
                    {t("复制", "Copy")}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => downloadTextFile("merged.json", result.json, "application/json;charset=utf-8")}
                  >
                    <Download size={16} />
                    {t("下载 JSON", "Download JSON")}
                  </Button>
                </div>
              </div>
              <Textarea
                className="local-tool__code json-merge__output"
                mono
                value={result.json}
                readOnly
                aria-label={t("合并后的 JSON 结果", "Merged JSON result")}
                spellCheck={false}
              />
            </section>

            <section className="local-tool__section" aria-labelledby="json-merge-conflicts-title">
              <h2 id="json-merge-conflicts-title">{t("冲突报告", "Conflict report")}</h2>
              {result.conflicts.length > 0 ? (
                <>
                  <p className="local-tool__note">
                    {result.conflictsTruncated
                      ? t(
                          `仅展示前 ${JSON_MERGE_LIMITS.conflictPreview} 条，共 ${result.conflictCount} 处冲突。`,
                          `Showing the first ${JSON_MERGE_LIMITS.conflictPreview} of ${result.conflictCount} conflicts.`,
                        )
                      : t(
                          "来源编号对应当前文档顺序；数值为合并前的紧凑 JSON 预览。",
                          "Source numbers match the current document order; values are compact JSON previews from before the merge.",
                        )}
                  </p>
                  <div className="local-tool__table-scroll">
                    <table className="local-tool__table json-merge__conflicts">
                      <thead>
                        <tr>
                          <th scope="col">{t("路径", "Path")}</th>
                          <th scope="col">{t("原值与来源", "Previous value & source")}</th>
                          <th scope="col">{t("新值与来源", "Incoming value & source")}</th>
                          <th scope="col">{t("处理方式", "Resolution")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {result.conflicts.map((conflict, index) => (
                          <tr key={`${conflict.path}-${index}`}>
                            <td><code>{conflict.path}</code></td>
                            <td>
                              <span className="json-merge__source">{t("文档", "Document")} {conflict.previousSource}</span>
                              <code className="json-merge__conflict-value">{conflict.previousValue}</code>
                            </td>
                            <td>
                              <span className="json-merge__source">{t("文档", "Document")} {conflict.incomingSource}</span>
                              <code className="json-merge__conflict-value">{conflict.incomingValue}</code>
                            </td>
                            <td>{RESOLUTION_LABELS[conflict.resolution][language]}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : (
                <p className="local-tool__note">
                  {t("未发现同名冲突，新增字段已直接保留。", "No conflicting paths were found. New fields were retained directly.")}
                </p>
              )}
            </section>
          </>
        ) : null}

        <p className="local-tool__note">
          {t(
            "嵌套对象始终深度合并；数组作为整体处理。去重忽略对象键顺序，但保留数组顺序与值类型。拒绝 __proto__、prototype 和 constructor 等危险键，不上传或保存输入。",
            "Nested objects always deep-merge; arrays are handled as whole values. Deduplication ignores object key order but preserves array order and value types. Unsafe keys such as __proto__, prototype and constructor are rejected. Input is never uploaded or stored.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}
