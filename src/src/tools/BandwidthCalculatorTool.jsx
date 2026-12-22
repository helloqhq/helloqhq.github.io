import { useMemo, useState } from "react";
import { Copy } from "lucide-react";
import { Button, Card, CardContent, Field, Input, Select, StatGrid } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import {
  BANDWIDTH_UNITS,
  FILE_SIZE_UNITS,
  NETWORK_PRESETS,
  VIDEO_BITRATE_PRESETS,
  convertBandwidth,
  estimateFileTransfer,
  estimateStreamBandwidth,
  estimateWebsiteBandwidth,
  formatNumber,
} from "../lib/bandwidth-calculator";
import "./local-tools.css";
import "./bejson-batch8.css";

export function BandwidthCalculatorTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();

  const [tab, setTab] = useState("transfer");
  // Unit converter state
  const [bwValue, setBwValue] = useState("100");
  const [bwUnit, setBwUnit] = useState("Mbps");
  const [bwStandard, setBwStandard] = useState("decimal");

  // File transfer state
  const [fileSize, setFileSize] = useState("10");
  const [fileUnit, setFileUnit] = useState("GB");
  const [netSpeed, setNetSpeed] = useState("300");
  const [netUnit, setNetUnit] = useState("Mbps");
  const [efficiency, setEfficiency] = useState("94");

  // Website & Stream state
  const [dailyPv, setDailyPv] = useState("100000");
  const [avgPageKB, setAvgPageKB] = useState("450");
  const [peakFactor, setPeakFactor] = useState("5");
  const [viewers, setViewers] = useState("500");
  const [bitrateMbps, setBitrateMbps] = useState("5");
  const [hoursPerDay, setHoursPerDay] = useState("8");

  const unitConversions = useMemo(() => {
    try {
      return { ok: true, items: convertBandwidth(bwValue, bwUnit, bwStandard) };
    } catch {
      return { ok: false, items: [] };
    }
  }, [bwValue, bwUnit, bwStandard]);

  const transferResult = useMemo(() => {
    try {
      return {
        ok: true,
        data: estimateFileTransfer({
          fileSize,
          fileUnit,
          bandwidth: netSpeed,
          bandwidthUnit: netUnit,
          efficiencyPercent: efficiency,
        }),
      };
    } catch {
      return { ok: false };
    }
  }, [fileSize, fileUnit, netSpeed, netUnit, efficiency]);

  const siteResult = useMemo(() => {
    try {
      return {
        ok: true,
        data: estimateWebsiteBandwidth({ dailyPv, avgPageKB, peakFactor }),
      };
    } catch {
      return { ok: false };
    }
  }, [dailyPv, avgPageKB, peakFactor]);

  const streamResult = useMemo(() => {
    try {
      return {
        ok: true,
        data: estimateStreamBandwidth({ concurrentViewers: viewers, bitrateMbps, hoursPerDay }),
      };
    } catch {
      return { ok: false };
    }
  }, [viewers, bitrateMbps, hoursPerDay]);

  async function handleCopy(val) {
    try {
      await copyText(val);
      toast(t("已复制数值", "Copied"), "success");
    } catch {
      toast(t("复制失败", "Copy failed"), "error");
    }
  }

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="b8-tabs">
          <button type="button" className={`b8-tab ${tab === "transfer" ? "b8-tab--active" : ""}`} onClick={() => setTab("transfer")}>
            {t("文件下载 / 传输耗时", "File Transfer Time")}
          </button>
          <button type="button" className={`b8-tab ${tab === "convert" ? "b8-tab--active" : ""}`} onClick={() => setTab("convert")}>
            {t("带宽速率单位换算", "Speed Unit Converter")}
          </button>
          <button type="button" className={`b8-tab ${tab === "server" ? "b8-tab--active" : ""}`} onClick={() => setTab("server")}>
            {t("网站与视频流带宽估算", "Server & Stream Planner")}
          </button>
        </div>

        {tab === "transfer" && (
          <>
            <div className="b8-pills">
              {NETWORK_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="b8-pill"
                  onClick={() => {
                    setNetSpeed(String(p.value));
                    setNetUnit(p.unit);
                  }}
                >
                  {language === "en" ? p.en : p.zh}
                </button>
              ))}
            </div>

            <div className="b8-grid-3">
              <Field label={t("文件大小", "File Size")}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 90px", gap: 8 }}>
                  <Input mono type="number" min="0" step="any" value={fileSize} onChange={(e) => setFileSize(e.target.value)} />
                  <Select value={fileUnit} onChange={(e) => setFileUnit(e.target.value)}>
                    {FILE_SIZE_UNITS.map((u) => (
                      <option key={u.id} value={u.id}>{u.symbol}</option>
                    ))}
                  </Select>
                </div>
              </Field>

              <Field label={t("网络带宽 / 速度", "Network Speed")}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 100px", gap: 8 }}>
                  <Input mono type="number" min="0" step="any" value={netSpeed} onChange={(e) => setNetSpeed(e.target.value)} />
                  <Select value={netUnit} onChange={(e) => setNetUnit(e.target.value)}>
                    {BANDWIDTH_UNITS.map((u) => (
                      <option key={u.id} value={u.id}>{u.symbol}</option>
                    ))}
                  </Select>
                </div>
              </Field>

              <Field label={t("有效传输效率 (%)", "Protocol Efficiency (%)")} hint={t("TCP/IP 实际约 90–94%", "TCP/IP overhead ~90–94%")}>
                <Input mono type="number" min="1" max="100" value={efficiency} onChange={(e) => setEfficiency(e.target.value)} />
              </Field>
            </div>

            {transferResult.ok ? (
              <StatGrid
                items={[
                  {
                    label: t("预计实际传输耗时", "Estimated Transfer Time"),
                    value: language === "en" ? transferResult.data.durationEn : transferResult.data.durationZh,
                  },
                  {
                    label: t("理论极限耗时 (100%)", "Theoretical Time (100%)"),
                    value: language === "en" ? transferResult.data.theoreticalEn : transferResult.data.theoreticalZh,
                  },
                  {
                    label: t("有效下载速度", "Effective Speed"),
                    value: `${formatNumber(transferResult.data.effectiveMBps, 2)} MB/s`,
                  },
                  {
                    label: t("理论峰值速度", "Peak Theoretical Speed"),
                    value: `${formatNumber(transferResult.data.theoreticalMBps, 2)} MB/s`,
                  },
                ]}
              />
            ) : (
              <p className="local-tool__error">{t("请输入大于 0 的带宽、非负文件大小和 1–100 的效率值。", "Enter valid positive bandwidth, non-negative file size and efficiency (1–100).")}</p>
            )}
          </>
        )}

        {tab === "convert" && (
          <>
            <div className="b8-grid-3">
              <Field label={t("输入速率数值", "Speed Value")}>
                <Input mono type="number" min="0" step="any" value={bwValue} onChange={(e) => setBwValue(e.target.value)} />
              </Field>
              <Field label={t("当前单位", "Unit")}>
                <Select value={bwUnit} onChange={(e) => setBwUnit(e.target.value)}>
                  {BANDWIDTH_UNITS.map((u) => (
                    <option key={u.id} value={u.id}>{language === "en" ? u.en : u.zh}</option>
                  ))}
                </Select>
              </Field>
              <Field label={t("换算进制标准", "Prefix Standard")}>
                <Select value={bwStandard} onChange={(e) => setBwStandard(e.target.value)}>
                  <option value="decimal">{t("十进制 SI (1000 · 运营商标准)", "Decimal SI (1000 · Telecom)")}</option>
                  <option value="binary">{t("二进制 IEC (1024 · 系统显示)", "Binary IEC (1024 · OS)")}</option>
                </Select>
              </Field>
            </div>

            {unitConversions.ok ? (
              <div className="b8-kv-grid">
                {unitConversions.items.map((item) => (
                  <div className="b8-kv-card" key={item.id}>
                    <div className="b8-kv-card__head">
                      <span className="b8-kv-card__label">{language === "en" ? item.en : item.zh}</span>
                      <Button variant="ghost" size="sm" onClick={() => handleCopy(`${item.formatted} ${item.symbol}`)}>
                        <Copy size={13} />
                      </Button>
                    </div>
                    <div className="b8-kv-card__value">{item.formatted} {item.symbol}</div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="local-tool__error">{t("请输入有效的非负数字。", "Enter a valid non-negative number.")}</p>
            )}
          </>
        )}

        {tab === "server" && (
          <div className="b8-grid-2">
            <div className="b8-panel">
              <div className="b8-panel__head">
                <h3>{t("网站 / API 出口带宽估算", "Website / API Egress Estimator")}</h3>
              </div>
              <Field label={t("日均访问量 (PV)", "Daily Pageviews (PV)")}>
                <Input mono type="number" min="0" value={dailyPv} onChange={(e) => setDailyPv(e.target.value)} />
              </Field>
              <Field label={t("单页平均传输体积 (KB)", "Avg Page Payload (KB)")}>
                <Input mono type="number" min="0" value={avgPageKB} onChange={(e) => setAvgPageKB(e.target.value)} />
              </Field>
              <Field label={t("高峰流量倍数 (一般 3–8 倍)", "Peak Traffic Multiplier (3–8x)")}>
                <Input mono type="number" min="1" step="0.5" value={peakFactor} onChange={(e) => setPeakFactor(e.target.value)} />
              </Field>
              {siteResult.ok && (
                <StatGrid
                  compact
                  items={[
                    { label: t("建议峰值带宽 (含 20% 冗余)", "Recommended Peak"), value: `${formatNumber(siteResult.data.peakMbps, 2)} Mbps` },
                    { label: t("日均平均带宽", "Average Bandwidth"), value: `${formatNumber(siteResult.data.avgMbps, 2)} Mbps` },
                    { label: t("日均出站流量", "Daily Traffic"), value: `${formatNumber(siteResult.data.dailyGB, 2)} GB` },
                    { label: t("月度预估流量 (30 天)", "Monthly Traffic"), value: `${formatNumber(siteResult.data.monthlyTB, 3)} TB` },
                  ]}
                />
              )}
            </div>

            <div className="b8-panel">
              <div className="b8-panel__head">
                <h3>{t("直播 / 视频点播并发带宽估算", "Live / VOD Concurrent Bandwidth")}</h3>
              </div>
              <div className="b8-pills">
                {VIDEO_BITRATE_PRESETS.map((v) => (
                  <button key={v.id} type="button" className="b8-pill" onClick={() => setBitrateMbps(String(v.mbps))}>
                    {language === "en" ? v.en : v.zh}
                  </button>
                ))}
              </div>
              <Field label={t("同时在线并发人数", "Concurrent Viewers")}>
                <Input mono type="number" min="0" value={viewers} onChange={(e) => setViewers(e.target.value)} />
              </Field>
              <Field label={t("单路视频码率 (Mbps)", "Bitrate per Stream (Mbps)")}>
                <Input mono type="number" min="0" step="0.1" value={bitrateMbps} onChange={(e) => setBitrateMbps(e.target.value)} />
              </Field>
              <Field label={t("日均高峰持续时长 (小时)", "Peak Hours per Day")}>
                <Input mono type="number" min="0" max="24" value={hoursPerDay} onChange={(e) => setHoursPerDay(e.target.value)} />
              </Field>
              {streamResult.ok && (
                <StatGrid
                  compact
                  items={[
                    { label: t("所需总出口带宽", "Total Bandwidth"), value: `${formatNumber(streamResult.data.totalMbps, 2)} Mbps` },
                    { label: t("折合 Gbps", "In Gbps"), value: `${formatNumber(streamResult.data.totalGbps, 3)} Gbps` },
                    { label: t("吞吐速度", "Throughput"), value: `${formatNumber(streamResult.data.totalMBps, 2)} MB/s` },
                    { label: t("月度流量估算", "Est. Monthly Traffic"), value: `${formatNumber(streamResult.data.monthlyTB, 2)} TB` },
                  ]}
                />
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
