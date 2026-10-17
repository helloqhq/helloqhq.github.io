import { useEffect, useRef, useState } from "react";
import { Copy, Download, FileSpreadsheet, FlaskConical } from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  Field,
  Input,
  Select,
  Textarea,
} from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import { localError, useLocalJob } from "./useLocalJob";
import "./local-tools.css";
import "./batch-tools.css";

const EXAMPLE =
  "id\tname\tactive\n00123\tAlice\ttrue\n9007199254740993\t小明\tfalse";
const createWorker = () =>
  new Worker(new URL("./table-json.worker.js", import.meta.url), {
    type: "module",
  });

export function TableJsonTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const job = useLocalJob(createWorker);
  const [input, setInput] = useState("");
  const [source, setSource] = useState(null);
  const [sheetNames, setSheetNames] = useState([]);
  const [sheetName, setSheetName] = useState("");
  const [delimiter, setDelimiter] = useState("");
  const [headerRow, setHeaderRow] = useState("1");
  const [infer, setInfer] = useState(false);
  const [fileError, setFileError] = useState("");
  const [loading, setLoading] = useState(false);
  const fileRef = useRef(null);
  const version = useRef(0);
  useEffect(
    () => () => {
      version.current++;
    },
    [],
  );
  useEffect(() => {
    if (job.result?.sheetNames.length) {
      setSheetNames(job.result.sheetNames);
      setSheetName(job.result.sheetName);
    }
  }, [job.result]);

  function changeInput(value) {
    version.current++;
    setLoading(false);
    setInput(value);
    setSource(null);
    setSheetNames([]);
    setSheetName("");
    setFileError("");
    if (fileRef.current) fileRef.current.value = "";
    job.reset();
  }
  function run(selected = source, selectedSheet = sheetName, row = headerRow) {
    setFileError("");
    job.run({
      input: selected?.text ?? input,
      buffer: selected?.buffer,
      sheetName: selectedSheet,
      delimiter,
      options: { headerRow: Number(row), infer },
    });
  }
  async function selectFile(file) {
    const current = ++version.current;
    job.reset();
    setSource(null);
    setSheetNames([]);
    setSheetName("");
    setInput("");
    setFileError("");
    setHeaderRow("1");
    setLoading(false);
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setFileError("TOO_LARGE");
      return;
    }
    if (!/\.(csv|xlsx)$/i.test(file.name)) {
      setFileError("INVALID_FILE");
      return;
    }
    setLoading(true);
    try {
      const selected = /\.xlsx$/i.test(file.name)
        ? { name: file.name, buffer: await file.arrayBuffer() }
        : { name: file.name, text: await file.text() };
      if (current !== version.current) return;
      setSource(selected);
      setLoading(false);
      run(selected, "", "1");
    } catch {
      if (current === version.current) {
        setLoading(false);
        setFileError("INVALID_FILE");
      }
    }
  }
  async function copy() {
    try {
      await copyText(job.result.output);
      toast(t("已复制 JSON", "JSON copied"));
    } catch {
      toast(
        t(
          "复制失败，请手动选择结果复制。",
          "Copy failed. Select and copy the result manually.",
        ),
        "error",
      );
    }
  }
  const result = job.result;
  const error = fileError || job.error || result?.conversionError;
  const busy = loading || job.busy;
  return (
    <Card>
      <CardContent className="local-tool__content batch-tool__content">
        <div className="local-tool__drop">
          <FileSpreadsheet size={24} aria-hidden="true" />
          <Field
            label={t("导入 CSV / XLSX 文件", "Import a CSV / XLSX file")}
            htmlFor="table-file"
          >
            <input
              ref={fileRef}
              id="table-file"
              type="file"
              accept=".csv,.xlsx"
              onChange={(event) => selectFile(event.target.files?.[0])}
            />
          </Field>
          {source ? (
            <p className="local-tool__filename">{source.name}</p>
          ) : null}
          <p className="local-tool__note">
            {t(
              "文件仅在本地处理，最大 10 MiB。CSV 使用 UTF-8 编码。",
              "Files stay local. Maximum 10 MiB; CSV must use UTF-8 encoding.",
            )}
          </p>
        </div>
        <Field
          label={t("或粘贴表格 / CSV", "Or paste a table / CSV")}
          htmlFor="table-input"
          hint={t(
            "可直接从 Excel 复制单元格。输入内容将切换到粘贴模式。",
            "Copy cells directly from Excel. Typing here switches to pasted input.",
          )}
        >
          <Textarea
            id="table-input"
            mono
            rows={7}
            value={input}
            placeholder={t(
              "粘贴带表头的表格数据…",
              "Paste table data with a header row…",
            )}
            onChange={(event) => changeInput(event.target.value)}
          />
        </Field>
        <div className="local-tool__controls">
          <Field label={t("分隔符", "Delimiter")} htmlFor="table-delimiter">
            <Select
              id="table-delimiter"
              value={delimiter}
              disabled={!!source?.buffer}
              onChange={(event) => {
                setDelimiter(event.target.value);
                job.reset();
              }}
            >
              <option value="">{t("自动识别", "Auto-detect")}</option>
              <option value=",">{t("逗号", "Comma")}</option>
              <option value={"\t"}>Tab</option>
              <option value=";">{t("分号", "Semicolon")}</option>
              <option value="|">|</option>
            </Select>
          </Field>
          <Field label={t("表头所在行", "Header row")} htmlFor="table-header">
            <Input
              id="table-header"
              type="number"
              min="1"
              max="10000"
              step="1"
              value={headerRow}
              onChange={(event) => {
                setHeaderRow(event.target.value);
                job.reset();
              }}
            />
          </Field>
          <Field label={t("工作表", "Worksheet")} htmlFor="table-sheet">
            <Select
              id="table-sheet"
              disabled={!sheetNames.length || loading}
              value={sheetName}
              onChange={(event) => {
                setSheetName(event.target.value);
                run(source, event.target.value);
              }}
            >
              {sheetNames.length ? (
                sheetNames.map((name) => <option key={name}>{name}</option>)
              ) : (
                <option value="">
                  {t("导入 XLSX 后选择", "Import XLSX to select")}
                </option>
              )}
            </Select>
          </Field>
        </div>
        <label className="batch-tool__check">
          <input
            type="checkbox"
            checked={infer}
            onChange={(event) => {
              setInfer(event.target.checked);
              job.reset();
            }}
          />
          {t(
            "转换可安全识别的数字、true / false 和 null",
            "Convert safely recognized numbers, true / false and null",
          )}
        </label>
        <p className="local-tool__note">
          {t(
            "默认全部保留为字符串。类型转换也保留前导零与长编号；Excel 已丢失的数字精度无法恢复。公式只读取已有结果，不重新计算。",
            "Values stay strings by default. Conversion preserves leading zeros and long IDs; precision already lost in Excel cannot be recovered. Formulas use cached results and are not recalculated.",
          )}
        </p>
        <div className="button-row">
          <Button disabled={busy} onClick={() => run()}>
            {busy
              ? t("处理中…", "Processing…")
              : t("转换为 JSON", "Convert to JSON")}
          </Button>
          {busy ? (
            <Button
              variant="outline"
              onClick={() => {
                version.current++;
                setLoading(false);
                job.reset();
              }}
            >
              {t("取消", "Cancel")}
            </Button>
          ) : null}
          <Button
            variant="outline"
            onClick={() => {
              changeInput(EXAMPLE);
              setHeaderRow("1");
              setDelimiter("");
            }}
          >
            <FlaskConical size={16} />
            {t("示例", "Example")}
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              changeInput("");
              setHeaderRow("1");
            }}
          >
            {t("清空", "Clear")}
          </Button>
          {result?.output !== undefined ? (
            <>
              <Button variant="outline" onClick={copy}>
                <Copy size={16} />
                {t("复制 JSON", "Copy JSON")}
              </Button>
              <Button
                variant="outline"
                onClick={() =>
                  downloadTextFile(
                    "table.json",
                    result.output,
                    "application/json;charset=utf-8",
                  )
                }
              >
                <Download size={16} />
                {t("下载 JSON", "Download JSON")}
              </Button>
            </>
          ) : null}
        </div>
        <p
          role="status"
          aria-live="polite"
          className={error ? "local-tool__error" : "local-tool__note"}
        >
          {error
            ? localError(error, language)
            : result?.output !== undefined
              ? t(
                  `${result.count} 条记录 · ${result.columns} 列`,
                  `${result.count} records · ${result.columns} columns`,
                )
              : ""}
        </p>
        {result?.preview.length ? (
          <div className="local-tool__table-scroll">
            <table className="local-tool__table batch-tool__table">
              <caption>
                {t(
                  "源数据预览（前 8 行、前 12 列）",
                  "Source preview (first 8 rows and 12 columns)",
                )}
              </caption>
              <tbody>
                {result.preview.map((row, index) => (
                  <tr key={index}>
                    {row.slice(0, 12).map((cell, column) => (
                      <td key={column}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        <Field label={t("JSON 结果", "JSON result")} htmlFor="table-output">
          <Textarea
            id="table-output"
            mono
            readOnly
            className="local-tool__code"
            value={result?.output ?? ""}
            placeholder={t(
              "转换结果将显示在这里",
              "Converted JSON appears here",
            )}
          />
        </Field>
      </CardContent>
    </Card>
  );
}
