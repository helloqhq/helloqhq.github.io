import { useMemo, useRef, useState } from "react";
import { Copy, Download, FileUp } from "lucide-react";
import { Badge, Button, Card, CardContent, Field, Select, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile, readFileAsText } from "../lib/tool-utils";
import {
  SAMPLE_CSV_TABLE,
  buildAsciiTable,
  buildHtmlTable,
  buildLatexTable,
  buildMarkdownTable,
  parseDelimitedText,
} from "../lib/csv-to-table";
import "./local-tools.css";
import "./bejson-batch8.css";

export function CsvToTableTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const fileRef = useRef(null);

  const [input, setInput] = useState(SAMPLE_CSV_TABLE);
  const [delimiter, setDelimiter] = useState("auto");
  const [outputFormat, setOutputFormat] = useState("html");
  const [firstRowHeader, setFirstRowHeader] = useState(true);
  const [includeStyles, setIncludeStyles] = useState(true);
  const [compactHtml, setCompactHtml] = useState(false);
  const [align, setAlign] = useState("left");

  const parsed = useMemo(() => parseDelimitedText(input, delimiter), [input, delimiter]);

  const codeOutput = useMemo(() => {
    if (parsed.rows.length === 0) return "";
    if (outputFormat === "html") {
      return buildHtmlTable(parsed.rows, {
        firstRowHeader,
        includeStyles,
        compact: compactHtml,
        align,
      });
    }
    if (outputFormat === "markdown") {
      return buildMarkdownTable(parsed.rows, { firstRowHeader, align });
    }
    if (outputFormat === "ascii") {
      return buildAsciiTable(parsed.rows, { firstRowHeader, align });
    }
    return buildLatexTable(parsed.rows, { firstRowHeader, align });
  }, [parsed.rows, outputFormat, firstRowHeader, includeStyles, compactHtml, align]);

  async function handleFileSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await readFileAsText(file);
      setInput(text);
      toast(t(`已导入 ${file.name}`, `Loaded ${file.name}`), "success");
    } catch {
      toast(t("读取文件失败", "Failed to read file"), "error");
    }
    e.target.value = "";
  }

  async function handleCopy() {
    if (!codeOutput) return;
    try {
      await copyText(codeOutput);
      toast(t("已复制表格代码", "Copied table code"), "success");
    } catch {
      toast(t("复制失败", "Copy failed"), "error");
    }
  }

  function handleDownload() {
    if (!codeOutput) return;
    const extMap = { html: "html", markdown: "md", ascii: "txt", latex: "tex" };
    const ext = extMap[outputFormat] || "txt";
    downloadTextFile(`table.${ext}`, `${codeOutput}\n`);
    toast(t(`已下载 table.${ext}`, `Downloaded table.${ext}`), "success");
  }

  const delimDisplay = parsed.delimiter === "\t" ? "Tab (TSV)" : `"${parsed.delimiter}"`;

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="b8-grid-4">
          <Field label={t("分隔符", "Delimiter")}>
            <Select value={delimiter} onChange={(e) => setDelimiter(e.target.value)}>
              <option value="auto">{t("自动识别 (CSV / TSV / ; / |)", "Auto Detect")}</option>
              <option value=",">{t("逗号 (,)", "Comma (,)")}</option>
              <option value={"\t"}>{t("制表符 (Tab / Excel 粘贴)", "Tab (TSV / Excel paste)")}</option>
              <option value=";">{t("分号 (;)", "Semicolon (;)")}</option>
              <option value="|">{t("竖线 (|)", "Pipe (|)")}</option>
            </Select>
          </Field>

          <Field label={t("导出格式", "Output Format")}>
            <Select value={outputFormat} onChange={(e) => setOutputFormat(e.target.value)}>
              <option value="html">HTML &lt;table&gt;</option>
              <option value="markdown">Markdown (GFM)</option>
              <option value="ascii">{t("ASCII 字符画表格", "ASCII Box Table")}</option>
              <option value="latex">LaTeX tabular</option>
            </Select>
          </Field>

          <Field label={t("列对齐方式", "Column Alignment")}>
            <Select value={align} onChange={(e) => setAlign(e.target.value)}>
              <option value="left">{t("左对齐 (Left)", "Left")}</option>
              <option value="center">{t("居中对齐 (Center)", "Center")}</option>
              <option value="right">{t("右对齐 (Right)", "Right")}</option>
            </Select>
          </Field>

          <div style={{ display: "flex", alignItems: "flex-end", gap: 8 }}>
            <Button variant="secondary" onClick={() => fileRef.current?.click()}>
              <FileUp size={15} />
              {t("导入 CSV/TSV", "Import File")}
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.tsv,.txt"
              style={{ display: "none" }}
              onChange={handleFileSelect}
            />
          </div>
        </div>

        <div className="b8-checkbox-row">
          <label className="b8-checkbox">
            <input type="checkbox" checked={firstRowHeader} onChange={(e) => setFirstRowHeader(e.target.checked)} />
            {t("首行作为表头 (<thead>)", "First row as header")}
          </label>
          {outputFormat === "html" && (
            <>
              <label className="b8-checkbox">
                <input type="checkbox" checked={includeStyles} onChange={(e) => setIncludeStyles(e.target.checked)} />
                {t("附带基础 CSS 美化样式", "Include clean CSS styles")}
              </label>
              <label className="b8-checkbox">
                <input type="checkbox" checked={compactHtml} onChange={(e) => setCompactHtml(e.target.checked)} />
                {t("压缩为单行 HTML", "Minify HTML")}
              </label>
            </>
          )}
          <Badge>
            {t(
              `识别为 ${delimDisplay} · ${parsed.rows.length} 行 × ${parsed.columnCount} 列`,
              `Detected ${delimDisplay} · ${parsed.rows.length} rows × ${parsed.columnCount} cols`,
            )}
          </Badge>
        </div>

        <div className="b8-grid-2">
          <div className="b8-panel">
            <div className="b8-panel__head">
              <h3>{t("粘贴 CSV / TSV 或直接从 Excel 复制粘贴", "Paste CSV / TSV or Excel Cells")}</h3>
            </div>
            <Textarea mono className="local-tool__code" value={input} onChange={(e) => setInput(e.target.value)} />
          </div>

          <div className="b8-panel">
            <div className="b8-panel__head">
              <h3>{t("生成的代码", "Generated Output")}</h3>
              <div className="b8-actions">
                <Button variant="secondary" size="sm" onClick={handleCopy} disabled={!codeOutput}>
                  <Copy size={14} />
                  {t("复制", "Copy")}
                </Button>
                <Button variant="secondary" size="sm" onClick={handleDownload} disabled={!codeOutput}>
                  <Download size={14} />
                  {t("下载", "Download")}
                </Button>
              </div>
            </div>
            <Textarea mono className="local-tool__code" readOnly value={codeOutput} />
          </div>
        </div>

        {parsed.rows.length > 0 && (
          <div className="b8-panel">
            <div className="b8-panel__head">
              <h3>{t("表格实时预览", "Live Table Preview")}</h3>
            </div>
            <div className="local-tool__table-scroll">
              <table className="b8-table-preview">
                {firstRowHeader && (
                  <thead>
                    <tr>
                      {parsed.rows[0].map((cell, idx) => (
                        <th key={idx} style={{ textAlign: align }}>{cell}</th>
                      ))}
                    </tr>
                  </thead>
                )}
                <tbody>
                  {(firstRowHeader ? parsed.rows.slice(1) : parsed.rows).slice(0, 100).map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} style={{ textAlign: align }}>{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
