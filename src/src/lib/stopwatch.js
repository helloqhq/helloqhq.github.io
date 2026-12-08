// 秒表与倒计时的纯计算逻辑：不依赖 DOM、定时器或第三方库，可直接在 Node 下测试。

const MAX_COUNTDOWN_HOURS = 100;

export const MAX_COUNTDOWN_MS = MAX_COUNTDOWN_HOURS * 60 * 60 * 1000;

export const COUNTDOWN_PRESETS = [
  { id: "1m", minutes: 1, ms: 60 * 1000 },
  { id: "5m", minutes: 5, ms: 5 * 60 * 1000 },
  { id: "10m", minutes: 10, ms: 10 * 60 * 1000 },
  { id: "25m", minutes: 25, ms: 25 * 60 * 1000 },
];

function pad(value, length) {
  return String(value).padStart(length, "0");
}

function toFinite(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

/** 把毫秒格式化为 mm:ss.SSS，超过 1 小时（含整 1 小时）时输出 hh:mm:ss.SSS。 */
export function formatDuration(ms) {
  const total = Math.floor(Math.max(0, toFinite(ms)));
  const millis = total % 1000;
  const totalSeconds = Math.floor(total / 1000);
  const seconds = totalSeconds % 60;
  const totalMinutes = Math.floor(totalSeconds / 60);
  const minutes = totalMinutes % 60;
  const hours = Math.floor(totalMinutes / 60);
  const clock = `${pad(minutes, 2)}:${pad(seconds, 2)}.${pad(millis, 3)}`;
  return hours > 0 ? `${pad(hours, 2)}:${clock}` : clock;
}

/** 不带毫秒的时钟写法，用于回填倒计时输入框。 */
export function formatClock(ms) {
  return formatDuration(ms).slice(0, -4);
}

function normalizeCountdownText(raw) {
  return String(raw ?? "")
    .replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/[：]/g, ":")
    .replace(/[．。]/g, ".")
    .replace(/[\s\u3000]/g, "");
}

/**
 * 解析倒计时输入：mm:ss、hh:mm:ss 或直接写秒数（可带小数）。
 * 失败时返回 { ok: false, error }，error 取值见 countdownMessage。
 */
export function parseCountdown(raw) {
  const text = normalizeCountdownText(raw);
  if (!text) {
    return { ok: false, error: "EMPTY", text };
  }
  if (text.startsWith("-")) {
    return { ok: false, error: "NON_POSITIVE", text };
  }

  let ms;
  if (text.includes(":")) {
    const parts = text.split(":");
    if (parts.length > 3) {
      return { ok: false, error: "INVALID", text };
    }
    const last = parts[parts.length - 1];
    const leading = parts.slice(0, -1);
    if (!leading.every((part) => /^\d+$/.test(part)) || !/^\d+(\.\d+)?$/.test(last)) {
      return { ok: false, error: "INVALID", text };
    }
    const numbers = parts.map(Number);
    const seconds = numbers[numbers.length - 1];
    const minutes = numbers.length === 3 ? numbers[1] : 0;
    if (seconds >= 60 || minutes >= 60) {
      return { ok: false, error: "RANGE", text };
    }
    const hours = numbers.length === 3 ? numbers[0] : 0;
    const leadingMinutes = numbers.length === 3 ? minutes : numbers[0];
    ms = (hours * 3600 + leadingMinutes * 60 + seconds) * 1000;
  } else if (/^\d+(\.\d+)?$/.test(text)) {
    ms = Number(text) * 1000;
  } else {
    return { ok: false, error: "INVALID", text };
  }

  if (!(ms > 0)) {
    return { ok: false, error: "NON_POSITIVE", text };
  }
  if (ms > MAX_COUNTDOWN_MS) {
    return { ok: false, error: "TOO_LARGE", text };
  }
  return { ok: true, ms, text };
}

const COUNTDOWN_MESSAGES = {
  EMPTY: {
    zh: "请输入倒计时时长，例如 05:00、01:30:00 或 300。",
    en: "Enter a countdown duration, for example 05:00, 01:30:00 or 300.",
  },
  INVALID: {
    zh: "时长格式不正确，支持 mm:ss、hh:mm:ss，或直接输入秒数。",
    en: "Invalid duration. Use mm:ss, hh:mm:ss, or plain seconds.",
  },
  RANGE: {
    zh: "使用冒号分隔时，秒和分钟都必须小于 60。",
    en: "With colon notation, seconds and minutes must both be below 60.",
  },
  NON_POSITIVE: {
    zh: "时长必须大于 0。",
    en: "The duration must be greater than 0.",
  },
  TOO_LARGE: {
    zh: `时长最长支持 ${MAX_COUNTDOWN_HOURS} 小时。`,
    en: `Durations of up to ${MAX_COUNTDOWN_HOURS} hours are supported.`,
  },
};

export function countdownMessage(code, language) {
  const entry = COUNTDOWN_MESSAGES[code] || COUNTDOWN_MESSAGES.INVALID;
  return language === "en" ? entry.en : entry.zh;
}

/**
 * 由累计毫秒列表计算每一圈的用时，并标记最快与最慢。
 * 累计值必须递增，出现非数字或回退时按上一累计值处理，保证圈用时不为负。
 */
export function computeLaps(elapsedList) {
  if (!Array.isArray(elapsedList)) {
    return [];
  }

  const totals = [];
  let previous = 0;
  for (const raw of elapsedList) {
    const value = typeof raw === "number" && Number.isFinite(raw) && raw > previous ? raw : previous;
    previous = value;
    totals.push(value);
  }

  const laps = totals.map((totalMs, index) => ({
    index: index + 1,
    lapMs: totalMs - (index === 0 ? 0 : totals[index - 1]),
    totalMs,
    isFastest: false,
    isSlowest: false,
  }));

  if (laps.length >= 2) {
    let fastestIndex = 0;
    let slowestIndex = 0;
    laps.forEach((lap, index) => {
      if (lap.lapMs < laps[fastestIndex].lapMs) {
        fastestIndex = index;
      }
      if (lap.lapMs >= laps[slowestIndex].lapMs) {
        slowestIndex = index;
      }
    });
    laps[fastestIndex].isFastest = true;
    laps[slowestIndex].isSlowest = true;
  }

  return laps;
}

export function summarizeLaps(laps) {
  const list = Array.isArray(laps)
    ? laps.filter((lap) => lap && Number.isFinite(lap.lapMs) && Number.isFinite(lap.totalMs))
    : [];
  if (!list.length) {
    return { count: 0, totalMs: 0, averageMs: 0, fastestMs: 0, slowestMs: 0 };
  }
  const values = list.map((lap) => lap.lapMs);
  const totalMs = values.reduce((sum, value) => sum + value, 0);
  return {
    count: list.length,
    totalMs,
    averageMs: totalMs / list.length,
    fastestMs: Math.min(...values),
    slowestMs: Math.max(...values),
  };
}

/** 剩余毫秒数，targetMs 与 nowMs 需处于同一时间基准。 */
export function remainingTime(targetMs, nowMs) {
  return Math.max(0, toFinite(targetMs) - toFinite(nowMs));
}

/** 暂停后继续计时时累加已用时长：baseMs 为暂停前累计值，startedAtMs 为本次开始的时刻。 */
export function accumulateElapsed(baseMs, startedAtMs, nowMs) {
  const base = toFinite(baseMs);
  if (typeof startedAtMs !== "number" || !Number.isFinite(startedAtMs)) {
    return base;
  }
  return base + Math.max(0, toFinite(nowMs) - startedAtMs);
}
