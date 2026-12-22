// Pure-frontend network bandwidth, file transfer time & server traffic calculator.

export const BANDWIDTH_UNITS = [
  { id: "bps", symbol: "bps", isByte: false, exp: 0, zh: "比特/秒 (bps)", en: "Bits/sec (bps)" },
  { id: "Kbps", symbol: "Kbps", isByte: false, exp: 1, zh: "千比特/秒 (Kbps)", en: "Kilobits/sec (Kbps)" },
  { id: "Mbps", symbol: "Mbps", isByte: false, exp: 2, zh: "兆比特/秒 (Mbps)", en: "Megabits/sec (Mbps)" },
  { id: "Gbps", symbol: "Gbps", isByte: false, exp: 3, zh: "吉比特/秒 (Gbps)", en: "Gigabits/sec (Gbps)" },
  { id: "Tbps", symbol: "Tbps", isByte: false, exp: 4, zh: "太比特/秒 (Tbps)", en: "Terabits/sec (Tbps)" },
  { id: "B/s", symbol: "B/s", isByte: true, exp: 0, zh: "字节/秒 (B/s)", en: "Bytes/sec (B/s)" },
  { id: "KB/s", symbol: "KB/s", isByte: true, exp: 1, zh: "千字节/秒 (KB/s)", en: "Kilobytes/sec (KB/s)" },
  { id: "MB/s", symbol: "MB/s", isByte: true, exp: 2, zh: "兆字节/秒 (MB/s)", en: "Megabytes/sec (MB/s)" },
  { id: "GB/s", symbol: "GB/s", isByte: true, exp: 3, zh: "吉字节/秒 (GB/s)", en: "Gigabytes/sec (GB/s)" },
];

export const FILE_SIZE_UNITS = [
  { id: "B", symbol: "B", exp: 0 },
  { id: "KB", symbol: "KB", exp: 1 },
  { id: "MB", symbol: "MB", exp: 2 },
  { id: "GB", symbol: "GB", exp: 3 },
  { id: "TB", symbol: "TB", exp: 4 },
];

export const NETWORK_PRESETS = [
  { id: "4g", zh: "4G 移动网络 (50 Mbps)", en: "4G LTE (50 Mbps)", value: 50, unit: "Mbps" },
  { id: "bb100", zh: "100M 家用宽带", en: "100 Mbps Broadband", value: 100, unit: "Mbps" },
  { id: "bb300", zh: "300M 光纤宽带", en: "300 Mbps Fiber", value: 300, unit: "Mbps" },
  { id: "bb1000", zh: "1000M 千兆光纤", en: "1 Gbps Fiber", value: 1000, unit: "Mbps" },
  { id: "5g", zh: "5G 高速网络 (500 Mbps)", en: "5G Mobile (500 Mbps)", value: 500, unit: "Mbps" },
  { id: "lan10g", zh: "万兆内网 (10 Gbps)", en: "10G Ethernet", value: 10, unit: "Gbps" },
];

export const VIDEO_BITRATE_PRESETS = [
  { id: "720p", zh: "720p 高清直播 (2.5 Mbps)", en: "720p HD Stream (2.5 Mbps)", mbps: 2.5 },
  { id: "1080p", zh: "1080p 全高清 (5 Mbps)", en: "1080p Full HD (5 Mbps)", mbps: 5 },
  { id: "1080p60", zh: "1080p60 电竞/高帧 (8 Mbps)", en: "1080p60 High FPS (8 Mbps)", mbps: 8 },
  { id: "4k", zh: "4K 超清点播 (20 Mbps)", en: "4K UHD Stream (20 Mbps)", mbps: 20 },
  { id: "audio", zh: "高品质音频流 (0.32 Mbps)", en: "HQ Audio (320 Kbps)", mbps: 0.32 },
];

function getUnitFactorToBps(unitId, base = 1000) {
  const unit = BANDWIDTH_UNITS.find((u) => u.id === unitId);
  if (!unit) throw new Error("UNKNOWN_UNIT");
  const scale = Math.pow(base, unit.exp);
  return unit.isByte ? scale * 8 : scale;
}

export function formatNumber(num, maxDigits = 4) {
  if (!Number.isFinite(num)) return "0";
  if (num === 0) return "0";
  const abs = Math.abs(num);
  if (abs >= 1e12 || (abs > 0 && abs < 1e-6)) {
    return num.toExponential(3);
  }
  return Number(num.toFixed(maxDigits)).toString();
}

export function convertBandwidth(rawValue, fromUnit = "Mbps", standard = "decimal") {
  const val = Number(rawValue);
  if (!Number.isFinite(val) || val < 0) {
    throw new Error("INVALID_NUMBER");
  }
  const base = standard === "binary" ? 1024 : 1000;
  const bps = val * getUnitFactorToBps(fromUnit, base);

  return BANDWIDTH_UNITS.map((u) => {
    const factor = getUnitFactorToBps(u.id, base);
    const converted = bps / factor;
    return {
      ...u,
      value: converted,
      formatted: formatNumber(converted, 4),
    };
  });
}

export function formatDuration(totalSeconds, language = "zh") {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) {
    return language === "en" ? "—" : "—";
  }
  if (totalSeconds === 0) {
    return language === "en" ? "0s" : "0 秒";
  }
  if (totalSeconds < 1) {
    const ms = Math.round(totalSeconds * 1000);
    return language === "en" ? `${ms} ms` : `${ms} 毫秒`;
  }

  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = Number((totalSeconds % 60).toFixed(totalSeconds < 60 ? 2 : 0));

  const parts = [];
  if (language === "en") {
    if (days) parts.push(`${days}d`);
    if (hours) parts.push(`${hours}h`);
    if (mins) parts.push(`${mins}m`);
    if (secs || parts.length === 0) parts.push(`${secs}s`);
    return parts.join(" ");
  }
  if (days) parts.push(`${days} 天`);
  if (hours) parts.push(`${hours} 小时`);
  if (mins) parts.push(`${mins} 分`);
  if (secs || parts.length === 0) parts.push(`${secs} 秒`);
  return parts.join(" ");
}

export function estimateFileTransfer({
  fileSize,
  fileUnit = "GB",
  bandwidth,
  bandwidthUnit = "Mbps",
  efficiencyPercent = 94,
  standard = "binary",
}) {
  const size = Number(fileSize);
  const bw = Number(bandwidth);
  const eff = Number(efficiencyPercent);

  if (!Number.isFinite(size) || size < 0) throw new Error("INVALID_FILE_SIZE");
  if (!Number.isFinite(bw) || bw <= 0) throw new Error("INVALID_BANDWIDTH");
  if (!Number.isFinite(eff) || eff <= 0 || eff > 100) throw new Error("INVALID_EFFICIENCY");

  const sizeBase = standard === "decimal" ? 1000 : 1024;
  const sizeUnitObj = FILE_SIZE_UNITS.find((u) => u.id === fileUnit);
  if (!sizeUnitObj) throw new Error("UNKNOWN_UNIT");

  const totalBytes = size * Math.pow(sizeBase, sizeUnitObj.exp);
  const totalBits = totalBytes * 8;
  // Network bandwidth is traditionally decimal (1000), bytes follow chosen standard
  const rawBps = bw * getUnitFactorToBps(bandwidthUnit, 1000);
  const effectiveBps = rawBps * (eff / 100);
  const seconds = effectiveBps > 0 ? totalBits / effectiveBps : Infinity;
  const theoreticalSeconds = rawBps > 0 ? totalBits / rawBps : Infinity;

  return {
    totalBytes,
    effectiveMbps: effectiveBps / 1e6,
    effectiveMBps: effectiveBps / 8 / Math.pow(sizeBase, 2),
    theoreticalMBps: rawBps / 8 / Math.pow(sizeBase, 2),
    seconds,
    theoreticalSeconds,
    durationZh: formatDuration(seconds, "zh"),
    durationEn: formatDuration(seconds, "en"),
    theoreticalZh: formatDuration(theoreticalSeconds, "zh"),
    theoreticalEn: formatDuration(theoreticalSeconds, "en"),
  };
}

export function estimateWebsiteBandwidth({
  dailyPv,
  avgPageKB,
  peakFactor = 5,
  redundancy = 1.2,
}) {
  const pv = Number(dailyPv);
  const pageKB = Number(avgPageKB);
  const peak = Number(peakFactor);
  const red = Number(redundancy);
  if (!Number.isFinite(pv) || pv < 0 || !Number.isFinite(pageKB) || pageKB < 0) {
    throw new Error("INVALID_INPUT");
  }
  const dailyBytes = pv * pageKB * 1024;
  const avgBps = (dailyBytes * 8) / 86400;
  const peakBps = avgBps * (Number.isFinite(peak) && peak > 0 ? peak : 1) * (Number.isFinite(red) && red > 0 ? red : 1);
  const monthlyGB = (dailyBytes * 30) / (1024 ** 3);

  return {
    avgMbps: avgBps / 1e6,
    peakMbps: peakBps / 1e6,
    dailyGB: dailyBytes / (1024 ** 3),
    monthlyGB,
    monthlyTB: monthlyGB / 1024,
  };
}

export function estimateStreamBandwidth({
  concurrentViewers,
  bitrateMbps,
  hoursPerDay = 8,
}) {
  const viewers = Number(concurrentViewers);
  const rate = Number(bitrateMbps);
  const hours = Number(hoursPerDay);
  if (!Number.isFinite(viewers) || viewers < 0 || !Number.isFinite(rate) || rate < 0) {
    throw new Error("INVALID_INPUT");
  }
  const totalMbps = viewers * rate;
  const totalGbps = totalMbps / 1000;
  const safeHours = Math.min(24, Math.max(0, Number.isFinite(hours) ? hours : 0));
  const dailyBytes = (totalMbps * 1e6 / 8) * safeHours * 3600;
  const monthlyTB = (dailyBytes * 30) / (1024 ** 4);

  return {
    totalMbps,
    totalGbps,
    totalMBps: totalMbps / 8,
    dailyGB: dailyBytes / (1024 ** 3),
    monthlyTB,
  };
}
