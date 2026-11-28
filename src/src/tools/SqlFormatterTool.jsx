import { useEffect, useRef, useState } from "react";
import {
  AlignLeft,
  ArrowLeftToLine,
  CheckCheck,
  Copy,
  Download,
  Eraser,
  FlaskConical,
  Undo2,
} from "lucide-react";
import { Button, Card, CardContent, Field, Select } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import { sqlDiagnosticMessage } from "../lib/sql-syntax.js";
import { SqlCodeEditor } from "./SqlCodeEditor";
import "./local-tools.css";
import "./sql-editor.css";

const EXAMPLE =
  "-- Monthly paid orders\nselect u.id,u.name,count(o.id) as order_count,sum(o.total) as revenue from users u left join orders o on o.user_id=u.id and o.status='paid' where u.active=1 and u.id in (select user_id from subscriptions where plan='pro') group by u.id,u.name order by revenue desc;";
const DIALECT_LABELS = {
  mysql: "MySQL",
  postgresql: "PostgreSQL",
  sqlite: "SQLite",
};

export function SqlFormatterTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [dialect, setDialect] = useState("mysql");
  const [indent, setIndent] = useState("2");
  const [keywordCase, setKeywordCase] = useState("upper");
  const [formatBusy, setFormatBusy] = useState(false);
  const [syntaxBusy, setSyntaxBusy] = useState(false);
  const [formatError, setFormatError] = useState("");
  const [syntaxError, setSyntaxError] = useState("");
  const [syntax, setSyntax] = useState(null);
  const [cursor, setCursor] = useState({
    line: 1,
    column: 1,
    lines: 1,
    canUndo: false,
  });
  const inputRef = useRef(null);
  const jobsRef = useRef({ format: null, syntax: null });
  const modifier = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl";

  function stop(kind) {
    const job = jobsRef.current[kind];
    job?.worker.terminate();
    clearTimeout(job?.timer);
    jobsRef.current[kind] = null;
  }
  useEffect(
    () => () => {
      stop("format");
      stop("syntax");
    },
    [],
  );

  function clearFormat() {
    stop("format");
    setFormatBusy(false);
    setFormatError("");
    setOutput("");
  }
  function clearSyntax() {
    stop("syntax");
    setSyntaxBusy(false);
    setSyntaxError("");
    setSyntax(null);
  }
  function changeInput(value) {
    setInput(value);
    clearFormat();
    clearSyntax();
  }
  function replaceInput(value) {
    changeInput(value);
    inputRef.current?.replace(value);
  }

  function run(kind) {
    if (kind === "format" ? formatBusy : syntaxBusy) return;
    const isFormat = kind === "format";
    const setBusy = isFormat ? setFormatBusy : setSyntaxBusy;
    const setError = isFormat ? setFormatError : setSyntaxError;
    if (isFormat) clearFormat();
    else clearSyntax();
    if (!input.trim()) {
      setError("EMPTY_INPUT");
      return;
    }
    if (input.length > 200000) {
      setError("INPUT_TOO_LARGE");
      return;
    }
    try {
      // Static URLs let Vite bundle the workers while syntax dialects load on demand.
      const worker = isFormat
        ? new Worker(new URL("./sql-format.worker.js", import.meta.url), {
            type: "module",
          })
        : new Worker(new URL("./sql-syntax.worker.js", import.meta.url), {
            type: "module",
          });
      const job = { worker, timer: null };
      jobsRef.current[kind] = job;
      setBusy(true);
      const finish = (data) => {
        if (jobsRef.current[kind] !== job) return;
        if (isFormat) setOutput(data.output || "");
        else setSyntax(data.result || null);
        setError(data.error || "");
        setBusy(false);
        stop(kind);
      };
      worker.onmessage = ({ data }) => finish(data);
      worker.onerror = () => finish({ error: "WORKER_ERROR" });
      job.timer = setTimeout(() => finish({ error: "TIMEOUT" }), 15000);
      worker.postMessage(
        isFormat
          ? { input, options: { dialect, indent, keywordCase } }
          : { input, dialect },
      );
    } catch {
      stop(kind);
      setBusy(false);
      setError("WORKER_ERROR");
    }
  }

  function errorText(error) {
    return (
      {
        EMPTY_INPUT: t("请先输入 SQL。", "Enter SQL first."),
        INPUT_TOO_LARGE: t(
          "单次最多支持 200,000 个字符，请拆分后处理。",
          "Use at most 200,000 characters per run.",
        ),
        WORKER_ERROR: t(
          "处理模块加载失败，请刷新重试。",
          "Could not load the processing module. Refresh and try again.",
        ),
        TIMEOUT: t(
          "处理超时，请缩短输入后重试。",
          "Processing timed out. Try a smaller input.",
        ),
      }[error] ||
      `${t("处理失败，请检查 SQL 和方言：", "Processing failed. Check the SQL and dialect: ")}${error}`
    );
  }

  async function copyOutput() {
    try {
      await copyText(output);
      toast(t("已复制", "Copied"), "success");
    } catch {
      toast(t("复制失败", "Copy failed"), "error");
    }
  }

  function applyOutput() {
    const formatted = output;
    replaceInput(formatted);
    setOutput(formatted);
  }

  const diagnostic = syntax?.diagnostic;
  const editorProps = { language, dialect, indent };

  return (
    <Card className="workspace-card--compact local-tool sql-workspace">
      <CardContent className="local-tool__content">
        <div className="local-tool__controls">
          <Field label={t("SQL 方言", "SQL dialect")} htmlFor="sql-dialect">
            <Select
              id="sql-dialect"
              value={dialect}
              onChange={(e) => {
                clearFormat();
                clearSyntax();
                setDialect(e.target.value);
              }}
            >
              {Object.entries(DIALECT_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t("缩进", "Indentation")} htmlFor="sql-indent">
            <Select
              id="sql-indent"
              value={indent}
              onChange={(e) => {
                clearFormat();
                setIndent(e.target.value);
              }}
            >
              <option value="2">{t("2 个空格", "2 spaces")}</option>
              <option value="4">{t("4 个空格", "4 spaces")}</option>
              <option value="tabs">Tab</option>
            </Select>
          </Field>
          <Field label={t("关键字大小写", "Keyword case")} htmlFor="sql-case">
            <Select
              id="sql-case"
              value={keywordCase}
              onChange={(e) => {
                clearFormat();
                setKeywordCase(e.target.value);
              }}
            >
              <option value="upper">{t("大写", "UPPERCASE")}</option>
              <option value="lower">{t("小写", "lowercase")}</option>
              <option value="preserve">{t("保持原样", "Preserve")}</option>
            </Select>
          </Field>
        </div>
        <div className="sql-workspace__toolbar">
          <div className="button-row">
            <Button
              type="button"
              onClick={() => run("format")}
              disabled={formatBusy}
              title="Shift + Alt + F"
            >
              <AlignLeft size={16} />
              {formatBusy
                ? t("格式化中…", "Formatting…")
                : t("格式化", "Format")}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => run("syntax")}
              disabled={syntaxBusy}
              title={`${modifier} + Enter`}
            >
              <CheckCheck size={16} />
              {syntaxBusy
                ? t("检测中…", "Checking…")
                : t("检测语法", "Check syntax")}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => replaceInput(EXAMPLE)}
            >
              <FlaskConical size={16} />
              {t("示例", "Example")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => replaceInput("")}
            >
              <Eraser size={16} />
              {t("清空", "Clear")}
            </Button>
            {syntax ? (
              <span
                className={
                  syntax.status === "passed"
                    ? "local-tool__success"
                    : "local-tool__error"
                }
              >
                {syntax.status === "passed"
                  ? syntax.statementCount
                    ? t("语法解析通过", "Syntax parse passed")
                    : t("没有 SQL 语句", "No SQL statements")
                  : syntax.status === "unparsed"
                    ? t(
                        `解析未通过 · 行 ${diagnostic.line}，列 ${diagnostic.column}`,
                        `Parse did not pass · Ln ${diagnostic.line}, Col ${diagnostic.column}`,
                      )
                    : t("暂时无法确认语法", "Syntax could not be assessed")}
              </span>
            ) : null}
          </div>
          <span className="local-tool__note">
            {t("格式化", "Format")} <kbd>⇧ Alt F</kbd> ·{" "}
            {t("查找替换", "Find / replace")} <kbd>{modifier} F</kbd>
          </span>
        </div>
        <div className="sql-workspace__editors">
          <section
            className="sql-workspace__pane"
            aria-labelledby="sql-input-label"
          >
            <div className="sql-workspace__pane-heading">
              <h2 id="sql-input-label">{t("原始 SQL", "Input SQL")}</h2>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={!cursor.canUndo}
                onClick={() => inputRef.current?.undo()}
              >
                <Undo2 size={14} />
                {t("撤销", "Undo")}
              </Button>
            </div>
            <SqlCodeEditor
              ref={inputRef}
              {...editorProps}
              id="sql-input"
              labelId="sql-input-label"
              value={input}
              onChange={changeInput}
              diagnostic={diagnostic}
              onUpdate={setCursor}
              onFormat={() => run("format")}
              onCheck={() => run("syntax")}
            />
            <div className="sql-workspace__editor-meta">
              <span>
                {t(
                  `行 ${cursor.line}，列 ${cursor.column}`,
                  `Ln ${cursor.line}, Col ${cursor.column}`,
                )}
              </span>
              <span>
                {cursor.lines} {t("行", "lines")} ·{" "}
                {input.length.toLocaleString()} {t("字符", "characters")}
              </span>
            </div>
          </section>
          <section
            className="sql-workspace__pane"
            aria-labelledby="sql-output-label"
          >
            <div className="sql-workspace__pane-heading">
              <h2 id="sql-output-label">{t("格式化结果", "Formatted SQL")}</h2>
              <span className="local-tool__note">{t("只读", "Read only")}</span>
            </div>
            <SqlCodeEditor
              {...editorProps}
              id="sql-output"
              labelId="sql-output-label"
              value={output}
              readOnly
            />
            <div className="sql-workspace__editor-meta">
              <span>{DIALECT_LABELS[dialect]}</span>
              <span>
                {output ? output.split("\n").length : 0} {t("行", "lines")}
              </span>
            </div>
          </section>
        </div>
        <div className="button-row">
          <Button
            type="button"
            variant="outline"
            disabled={!output || output === input}
            onClick={applyOutput}
          >
            <ArrowLeftToLine size={16} />
            {t("应用到输入区", "Apply to input")}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!output}
            onClick={copyOutput}
          >
            <Copy size={16} />
            {t("复制结果", "Copy result")}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!output}
            onClick={() =>
              downloadTextFile(
                "formatted.sql",
                output,
                "application/sql;charset=utf-8",
              )
            }
          >
            <Download size={16} />
            {t("下载 SQL", "Download SQL")}
          </Button>
        </div>
        <div role="status" aria-live="polite">
          {formatError ? (
            <p className="local-tool__error">{errorText(formatError)}</p>
          ) : output ? (
            <p className="local-tool__success">
              {t(
                "格式化完成。应用后可撤销恢复原文。",
                "Formatting complete. Applying the result can be undone.",
              )}
            </p>
          ) : null}
        </div>
        <section
          className={`sql-workspace__syntax${syntax?.status === "unparsed" ? " sql-workspace__syntax--issue" : ""}`}
          aria-labelledby="sql-syntax-heading"
        >
          <div className="button-row button-row--between">
            <h2 id="sql-syntax-heading">{t("语法检测", "Syntax check")}</h2>
            <span className="local-tool__note">
              {DIALECT_LABELS[dialect]} · {modifier} + Enter
            </span>
          </div>
          <div role="status" aria-live="polite">
            {syntaxError ? (
              <p className="local-tool__error">{errorText(syntaxError)}</p>
            ) : syntaxBusy ? (
              <p className="local-tool__note">
                {t("正在检测当前输入…", "Checking the current input…")}
              </p>
            ) : syntax?.status === "passed" ? (
              <p className="local-tool__success">
                {syntax.statementCount
                  ? t(
                      `解析通过：${syntax.statementCount} 条 SQL 语句。`,
                      `Parse passed: ${syntax.statementCount} SQL statement(s).`,
                    )
                  : t(
                      "输入仅包含注释或分隔符，没有可检测的 SQL 语句。",
                      "The input contains only comments or separators, with no SQL statements to check.",
                    )}
              </p>
            ) : syntax?.status === "unavailable" ? (
              <p className="local-tool__note">
                {t(
                  "当前解析器无法确认此语句，请检查方言或在目标数据库中核实。",
                  "The parser could not assess this statement. Check the dialect or verify it in your target database.",
                )}
              </p>
            ) : diagnostic ? (
              <div className="sql-workspace__diagnostic">
                <p className="local-tool__error">
                  {t("解析未通过：", "Parse did not pass: ")}
                  {sqlDiagnosticMessage(diagnostic, language)}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => inputRef.current?.jump(diagnostic)}
                >
                  {t(
                    `定位到第 ${diagnostic.line} 行，第 ${diagnostic.column} 列`,
                    `Go to line ${diagnostic.line}, column ${diagnostic.column}`,
                  )}
                </Button>
              </div>
            ) : (
              <p className="local-tool__note">
                {t(
                  "尚未检测。点击“检测语法”，结果对应当前输入与方言。",
                  "Not checked. Select Check syntax to assess the current input and dialect.",
                )}
              </p>
            )}
          </div>
          <p className="local-tool__note">
            {t(
              "检测仅按所选方言的解析规则检查语法，不验证表、字段、权限或执行结果。解析未通过也可能是扩展语法尚不支持，仍可单独尝试格式化。",
              "Checks use the parser rules for the selected dialect without validating tables, columns, permissions, or execution. Unsupported extensions can also fail parsing; formatting remains available independently.",
            )}
          </p>
        </section>
        <p className="local-tool__note">
          {t(
            "SQL 仅在浏览器本地编辑、格式化和检测，不上传或执行。支持多条语句和注释，每次最多 200,000 个字符。",
            "SQL is edited, formatted, and checked locally without uploads or execution. Multiple statements and comments are supported, up to 200,000 characters per run.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}
