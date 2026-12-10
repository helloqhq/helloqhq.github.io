// Pure timing & lap-formatting helpers for Timer & Stopwatch tool.

export const COUNTDOWN_PRESETS = [
  { id: "1m", seconds: 60, label: { zh: "1 分钟", en: "1 min" } },
  { id: "3m", seconds: 180, label: { zh: "3 分钟", en: "3 min" } },
  { id: "5m", seconds: 300, label: { zh: "5 分钟", en: "5 min" } },
  { id: "10m", seconds: 600, label: { zh: "10 分钟", en: "10 min" } },
  { id: "15m", seconds: 900, label: { zh: "15 分钟", en: "15 min" } },
  { id: "25m", seconds: 1500, label: { zh: "25 分钟 (番茄钟)", en: "25 min (Pomodoro)" } },
  { id: "45m", seconds: 2700, label: { zh: "45 分钟", en: "45 min" } },
];

export function clampDurationParts({ hours = 0, minutes = 0, seconds = 0 }) {
  const h = Math.max(0, Math.min(99, Math.floor(Number(hours) || 0)));
  const m = Math.max(0, Math.min(59, Math.floor(Number(minutes) || 0)));
  const s = Math.max(0, Math.min(59, Math.floor(Number(seconds) || 0)));
  return { hours: h, minutes: m, seconds: s, totalMs: (h * 3600 + m * 60 + s) * 1000 };
}

export function splitMilliseconds(ms) {
  const safeMs = Math.max(0, Math.round(ms));
  const totalSeconds = Math.floor(safeMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const centiseconds = Math.floor((safeMs % 1000) / 10);
  return { hours, minutes, seconds, centiseconds };
}

export function formatStopwatchMs(ms) {
  const { hours, minutes, seconds, centiseconds } = splitMilliseconds(ms);
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  const cs = String(centiseconds).padStart(2, "0");
  if (hours > 0) {
    return `${String(hours).padStart(2, "0")}:${mm}:${ss}.${cs}`;
  }
  return `${mm}:${ss}.${cs}`;
}

export function formatCountdownMs(ms) {
  // Ceil to nearest second while > 0 so 00:01 stays visible during last 999ms
  const displayMs = ms > 0 ? Math.ceil(ms / 1000) * 1000 : 0;
  const { hours, minutes, seconds } = splitMilliseconds(displayMs);
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function computeLapMetrics(laps) {
  if (!Array.isArray(laps) || laps.length === 0) {
    return { items: [], fastestId: null, slowestId: null };
  }
  let fastestId = null;
  let slowestId = null;
  if (laps.length >= 2) {
    let minSplit = Infinity;
    let maxSplit = -Infinity;
    for (const lap of laps) {
      if (lap.splitMs < minSplit) {
        minSplit = lap.splitMs;
        fastestId = lap.id;
      }
      if (lap.splitMs > maxSplit) {
        maxSplit = lap.splitMs;
        slowestId = lap.id;
      }
    }
  }
  return { items: laps, fastestId, slowestId };
}

export function exportLapsCsv(laps) {
  const lines = ["Lap,Split,Total,Split(ms),Total(ms)"];
  for (const lap of laps) {
    lines.push(
      `${lap.index},${formatStopwatchMs(lap.splitMs)},${formatStopwatchMs(lap.totalMs)},${Math.round(lap.splitMs)},${Math.round(lap.totalMs)}`,
    );
  }
  return lines.join("\n");
}
