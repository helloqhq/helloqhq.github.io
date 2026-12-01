import { useRef, useState } from "react";
import { Copy, Eraser, FlaskConical, Upload } from "lucide-react";
import { Button, Card, CardContent, Field, Select, StatGrid, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import { formatByteSize } from "../lib/file-base64";
import { computeCrcBytes, computeCrcFromInput, CRC_LIMITS } from "../lib/crc-calculator";
import "./local-tools.css";

const SAMPLE_TEXT = "123456789";

export function CrcCalculatorTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const fileRef = useRef(null);

  const [inputMode, setInputMode] = useState("text");
  const [input, setInput] = useState(SAMPLE_TEXT);
  const [fileMeta, setFileMeta] = useState(null);
  const [results, setResults] = useState(() => computeCrcFromInput(SAMPLE_TEXT, "text").results);
  const [byteCount, setByteCount] = useState(9);
  const [error, setError] = useState("");

  function calculateTextOrHex(overrideMode, overrideInput) {
    const m = overrideMode ?? inputMode;
    const val = overrideInput ?? input;
    try {
      const res = computeCrcFromInput(val, m);
      setResults(res.results);
      setByteCount(res.byteCount);
      setFileMeta(null);
      setError("");
    } catch (err) {
      setResults([]);
      setError(err.message);
      toast(err.message, "error");
    }
  }

  async function handleFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      if (file.size > CRC_LIMITS.maxFileBytes) {
        throw new Error(t("文件超过 50 MB 上限。", "File exceeds 50 MB limit."));
      }
      const buf = await file.arrayBuffer();
      const bytes = new Uint8Array(buf);
      const res = computeCrcBytes(bytes);
      setResults(res);
      setByteCount(bytes.length);
      setFileMeta({ name: file.name, size: file.size });
      setError("");
      toast(t("文件 CRC 计算完成", "File CRC computed"), "success");
    } catch (err) {
      setError(err.message);
      toast(err.message, "error");
    }
  }

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="local-tool__controls">
          <Field label={t("输入类型", "Input mode")}>
            <Select
              value={inputMode}
              onChange={(e) => {
                const nextMode = e.target.value;
                setInputMode(nextMode);
                if (nextMode === "hex") {
                  const hexSample = "31 32 33 34 35 36 37 38 39";
                  setInput(hexSample);
                  calculateTextOrHex("hex", hexSample);
                } else {
                  setInput(SAMPLE_TEXT);
                  calculateTextOrHex("text", SAMPLE_TEXT);
                }
              }}
            >
              <option value="text">{t("UTF-8 文本", "UTF-8 Text")}</option>
              <option value="hex">{t("Hex 十六进制字节", "Hex Bytes")}</option>
            </Select>
          </Field>
        </div>

        <Field
          label={inputMode === "hex" ? t("十六进制字节流", "Hex byte stream") : t("输入文本", "Input text")}
          htmlFor="crc-input"
        >
          <Textarea
            id="crc-input"
            mono
            rows={5}
            spellCheck={false}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              inputMode === "hex"
                ? "31 32 33 34 35 36 37 38 39"
                : t("输入任意文本，标准测试串 123456789 的 CRC-32 为 CBF43926", "Enter text (standard test vector: 123456789)")
            }
          />
        </Field>

        <div className="button-row">
          <Button onClick={() => calculateTextOrHex()}>{t("计算 CRC", "Compute CRC")}</Button>
          <input
            ref={fileRef}
            type="file"
            style={{ display: "none" }}
            onChange={handleFile}
          />
          <Button variant="secondary" onClick={() => fileRef.current?.click()}>
            <Upload size={15} />
            {t("计算本地文件 CRC", "Compute for local file")}
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              const sample = inputMode === "hex" ? "31 32 33 34 35 36 37 38 39" : SAMPLE_TEXT;
              setInput(sample);
              calculateTextOrHex(inputMode, sample);
            }}
          >
            <FlaskConical size={15} />
            {t("标准向量 (123456789)", "Standard vector")}
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setInput("");
              setResults([]);
              setFileMeta(null);
              setError("");
            }}
          >
            <Eraser size={15} />
            {t("清空", "Clear")}
          </Button>
        </div>

        {error ? <p role="status" className="local-tool__error">{error}</p> : null}

        {results.length > 0 ? (
          <>
            <StatGrid
              compact
              items={[
                { label: t("输入来源", "Source"), value: fileMeta ? fileMeta.name : inputMode.toUpperCase() },
                { label: t("字节大小", "Byte length"), value: formatByteSize(byteCount) },
                { label: t("算法数量", "Algorithms"), value: results.length },
              ]}
            />

            <div className="local-tool__table-scroll">
              <table className="local-tool__table">
                <thead>
                  <tr>
                    <th>{t("算法名称", "Algorithm")}</th>
                    <th>Hex</th>
                    <th>{t("十进制 (Unsigned)", "Decimal")}</th>
                    <th>{t("参数 (Poly / Init / XorOut)", "Parameters")}</th>
                    <th>{t("操作", "Copy")}</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((item) => (
                    <tr key={item.id}>
                      <td><strong>{item.name}</strong></td>
                      <td><code>{item.prefixedHex}</code></td>
                      <td><code>{item.decimal}</code></td>
                      <td><code>{`${item.poly} / ${item.init} / ${item.xorOut}`}</code></td>
                      <td>
                        <div className="button-row">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              copyText(item.hexUpper)
                                .then(() => toast(t(`已复制 ${item.hexUpper}`, `Copied ${item.hexUpper}`), "success"))
                                .catch(() => toast(t("复制失败", "Copy failed"), "error"))
                            }
                          >
                            <Copy size={13} />
                            Hex
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              copyText(item.decimal)
                                .then(() => toast(t(`已复制 ${item.decimal}`, `Copied ${item.decimal}`), "success"))
                                .catch(() => toast(t("复制失败", "Copy failed"), "error"))
                            }
                          >
                            Dec
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : null}
      </CardContent>
    </Card>
  );
}
