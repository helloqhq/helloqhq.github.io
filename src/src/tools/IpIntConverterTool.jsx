import { useMemo, useState } from "react";
import { Copy, Download, Network } from "lucide-react";
import { Badge, Button, Card, CardContent, Field, Input, Select, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import {
  IP_INT_EXAMPLES,
  batchConvertIpInt,
  convertIpOrInt,
} from "../lib/ip-int-converter";
import "./local-tools.css";
import "./bejson-batch8.css";

export function IpIntConverterTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();

  const [tab, setTab] = useState("single");
  const [input, setInput] = useState("192.168.1.1");
  const [mode, setMode] = useState("auto");
  const [batchText, setBatchText] = useState("192.168.1.1\n3232235777\n8.8.8.8\n2001:4860:4860::8888\n0x7F000001");

  const singleResult = useMemo(() => {
    try {
      return { ok: true, data: convertIpOrInt(input, mode) };
    } catch {
      return { ok: false, error: t("请输入有效的 IPv4、IPv6、十进制整数、0x 十六进制或 32 位二进制。", "Enter a valid IPv4, IPv6, decimal integer, 0x hex or 32-bit binary value.") };
    }
  }, [input, mode, language]);

  const batchResults = useMemo(() => batchConvertIpInt(batchText, mode), [batchText, mode]);

  async function handleCopy(val, label) {
    try {
      await copyText(String(val));
      toast(t(`已复制 ${label}`, `Copied ${label}`), "success");
    } catch {
      toast(t("复制失败，请手动复制。", "Copy failed."), "error");
    }
  }

  function handleExportCsv() {
    const header = "Input,Version,IP,UnsignedInt,Hex";
    const rows = batchResults.map((r) =>
      r.ok
        ? `"${r.input}",IPv${r.version},"${r.ip}","${r.unsignedInt}","${r.hex}"`
        : `"${r.input}",INVALID,"","",""`,
    );
    downloadTextFile("ip-int-batch.csv", [header, ...rows].join("\n"), "text/csv;charset=utf-8");
    toast(t("已导出 CSV 文件", "Exported CSV"), "success");
  }

  const kvItems = useMemo(() => {
    if (!singleResult.ok || singleResult.data.empty) return [];
    const d = singleResult.data;
    if (d.version === 4) {
      return [
        { label: t("标准点分 IPv4", "Standard IPv4"), value: d.ip },
        { label: t("无符号 32 位整数 (INET_ATON)", "Unsigned 32-bit Int"), value: d.unsignedInt },
        { label: t("有符号 32 位整数 (int32)", "Signed 32-bit Int"), value: d.signedInt },
        { label: t("十六进制 (Hex)", "Hexadecimal"), value: d.hex },
        { label: t("点分十六进制", "Dotted Hex"), value: d.dottedHex },
        { label: t("32 位二进制", "32-bit Binary"), value: d.binary },
        { label: t("点分二进制", "Dotted Binary"), value: d.dottedBinary },
        { label: t("点分八进制", "Dotted Octal"), value: d.dottedOctal },
        { label: t("IPv4 映射 IPv6", "IPv4-Mapped IPv6"), value: d.mappedIpv6 },
        { label: t("反向解析 PTR", "Reverse DNS PTR"), value: d.reversePtr },
        { label: t("IP 类别", "Address Class"), value: `Class ${d.ipClass}` },
        { label: t("网络归属类型", "Address Scope"), value: language === "en" ? d.scope.en : d.scope.zh },
      ];
    }
    return [
      { label: t("压缩格式 IPv6 (RFC 5952)", "Compressed IPv6"), value: d.compressed },
      { label: t("完整展开 IPv6", "Expanded IPv6"), value: d.expanded },
      { label: t("128 位十进制整数", "128-bit Unsigned Int"), value: d.unsignedInt },
      { label: t("十六进制 (128-bit Hex)", "128-bit Hex"), value: d.hex },
      { label: t("反向解析 PTR (ip6.arpa)", "Reverse PTR (ip6.arpa)"), value: d.reversePtr },
      { label: t("网络归属类型", "Address Scope"), value: language === "en" ? d.scope.en : d.scope.zh },
    ];
  }, [singleResult, language]);

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="b8-tabs">
          <button
            type="button"
            className={`b8-tab ${tab === "single" ? "b8-tab--active" : ""}`}
            onClick={() => setTab("single")}
          >
            {t("单条双向互转 (IPv4 / IPv6)", "Single Converter (IPv4 / IPv6)")}
          </button>
          <button
            type="button"
            className={`b8-tab ${tab === "batch" ? "b8-tab--active" : ""}`}
            onClick={() => setTab("batch")}
          >
            {t("批量转换", "Batch Converter")}
          </button>
        </div>

        <div className="b8-pills">
          {IP_INT_EXAMPLES.map((ex) => (
            <button
              key={ex.label}
              type="button"
              className="b8-pill"
              onClick={() => {
                setTab("single");
                setInput(ex.value);
              }}
            >
              {ex.label}
            </button>
          ))}
        </div>

        {tab === "single" ? (
          <>
            <div className="b8-grid-2">
              <Field
                label={t("输入 IP 地址或数字", "IP Address or Numeric Value")}
                hint={t("支持 IPv4、IPv6、十进制整数、0x 十六进制、二进制", "Supports IPv4, IPv6, decimal, 0x hex & binary")}
              >
                <Input
                  mono
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="192.168.1.1 / 3232235777 / 2001:db8::1"
                />
              </Field>
              <Field label={t("解析模式", "Parse Mode")}>
                <Select value={mode} onChange={(e) => setMode(e.target.value)}>
                  <option value="auto">{t("自动识别 (IPv4 / IPv6 / 数字)", "Auto Detect (IPv4 / IPv6 / Int)")}</option>
                  <option value="ipv4">{t("强制按 IPv4 解析", "Force IPv4")}</option>
                  <option value="ipv6">{t("强制按 IPv6 解析", "Force IPv6")}</option>
                </Select>
              </Field>
            </div>

            {!singleResult.ok ? (
              <p className="local-tool__error">{singleResult.error}</p>
            ) : singleResult.data.empty ? (
              <p className="local-tool__note">{t("请输入任意 IP 地址或整数开始转换。", "Enter an IP or integer to convert.")}</p>
            ) : (
              <>
                <div className="b8-banner">
                  <span>
                    <Network size={15} style={{ verticalAlign: "-2px", marginRight: 6 }} />
                    {t("已识别为", "Detected")}:{" "}
                    <strong>IPv{singleResult.data.version}</strong>
                  </span>
                  <Badge>{language === "en" ? singleResult.data.scope.en : singleResult.data.scope.zh}</Badge>
                </div>

                <div className="b8-kv-grid">
                  {kvItems.map((item) => (
                    <div className="b8-kv-card" key={item.label}>
                      <div className="b8-kv-card__head">
                        <span className="b8-kv-card__label">{item.label}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleCopy(item.value, item.label)}
                        >
                          <Copy size={13} />
                        </Button>
                      </div>
                      <div className="b8-kv-card__value">{item.value}</div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        ) : (
          <div className="b8-grid-2">
            <div className="b8-panel">
              <div className="b8-panel__head">
                <h3>{t("每行输入一个 IP 或整数", "One IP or Integer per Line")}</h3>
                <Select value={mode} onChange={(e) => setMode(e.target.value)} style={{ width: "auto" }}>
                  <option value="auto">{t("自动识别", "Auto")}</option>
                  <option value="ipv4">IPv4</option>
                  <option value="ipv6">IPv6</option>
                </Select>
              </div>
              <Textarea
                mono
                size="lg"
                value={batchText}
                onChange={(e) => setBatchText(e.target.value)}
              />
            </div>

            <div className="b8-panel">
              <div className="b8-panel__head">
                <h3>{t(`转换结果 (${batchResults.length} 条)`, `Results (${batchResults.length})`)}</h3>
                <div className="b8-actions">
                  <Button variant="secondary" size="sm" onClick={handleExportCsv}>
                    <Download size={14} />
                    {t("导出 CSV", "Export CSV")}
                  </Button>
                </div>
              </div>
              <div className="local-tool__table-scroll">
                <table className="local-tool__table">
                  <thead>
                    <tr>
                      <th>{t("输入", "Input")}</th>
                      <th>{t("标准 IP", "IP")}</th>
                      <th>{t("无符号整数", "Unsigned Int")}</th>
                      <th>Hex</th>
                    </tr>
                  </thead>
                  <tbody>
                    {batchResults.map((row) => (
                      <tr key={`${row.index}-${row.input}`}>
                        <td><code>{row.input}</code></td>
                        <td>{row.ok ? <code>{row.ip}</code> : <span className="local-tool__error">{t("无效格式", "Invalid")}</span>}</td>
                        <td>{row.ok ? <code>{row.unsignedInt}</code> : "—"}</td>
                        <td>{row.ok ? <code>{row.hex}</code> : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
