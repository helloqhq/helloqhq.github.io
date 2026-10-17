import { Cron } from "croner";

export const CRON_FIELDS = [
  "second",
  "minute",
  "hour",
  "day",
  "month",
  "weekday",
  "year",
];
export const CRON_LABELS = {
  second: ["秒", "Second"],
  minute: ["分", "Minute"],
  hour: ["时", "Hour"],
  day: ["日", "Day of month"],
  month: ["月", "Month"],
  weekday: ["星期", "Day of week"],
  year: ["年", "Year"],
};
export const CRON_HINTS = {
  second: "0–59",
  minute: "0–59",
  hour: "0–23",
  day: "1–31",
  month: "1–12 / JAN–DEC",
  weekday: "SUN–SAT",
  year: "1970–2199",
};

export function cronFieldKeys(mode, count) {
  return mode === "unix"
    ? CRON_FIELDS.slice(1, 6)
    : CRON_FIELDS.slice(0, count === 7 ? 7 : 6);
}

export function cronTemplate(name, mode) {
  const templates = {
    fiveMinutes: ["*/5 * * * *", "0 */5 * * * ?"],
    daily: ["0 9 * * *", "0 0 9 * * ?"],
    weekdays: ["0 9 * * MON-FRI", "0 0 9 ? * MON-FRI"],
    monthly: ["0 9 1 * *", "0 0 9 1 * ?"],
    lastDay: [null, "0 0 9 L * ?"],
  };
  return (
    templates[name]?.[mode === "unix" ? 0 : 1] ||
    templates.daily[mode === "unix" ? 0 : 1]
  );
}

const BASIC_PART =
  /^(?:\*|(?:\d+|[A-Z]{3})(?:-(?:\d+|[A-Z]{3}))?)(?:\/\d+)?(?:,(?:\*|(?:\d+|[A-Z]{3})(?:-(?:\d+|[A-Z]{3}))?)(?:\/\d+)?)*$/;
const WEEKDAY = "(?:[1-7]|SUN|MON|TUE|WED|THU|FRI|SAT)";

function normalizeYear(value = "*") {
  const years = new Set();
  for (const item of value.split(",")) {
    const match = /^(\*|\d+(?:-\d+)?)(?:\/([1-9]\d*))?$/.exec(item);
    if (!match) throw new Error("YEAR_RANGE");
    const [base, step] = [match[1], Number(match[2] || 1)];
    const bounds = base === "*" ? [1970, 2199] : base.split("-").map(Number);
    const lower = bounds[0];
    const upper = bounds[1] ?? (match[2] ? 2199 : lower);
    if (lower < 1970 || upper > 2199 || lower > upper || step > 230)
      throw new Error("YEAR_RANGE");
    for (let year = lower; year <= upper; year += step) years.add(year);
  }
  return [...years].sort((a, b) => a - b).join(",");
}

function createCron(expression, mode, timezone) {
  if (!["unix", "quartz"].includes(mode)) throw new Error("MODE");
  const parts = expression.trim().toUpperCase().split(/\s+/);
  if (expression.length > 500) throw new Error("TOO_LONG");
  if (mode === "unix" ? parts.length !== 5 : ![6, 7].includes(parts.length))
    throw new Error("FIELD_COUNT");
  const keys = cronFieldKeys(mode, parts.length);
  parts.forEach((part, index) => {
    const key = keys[index];
    if (BASIC_PART.test(part)) return;
    if (mode === "quartz") {
      if (["day", "weekday"].includes(key) && part === "?") return;
      if (key === "day" && /^(?:L|LW|(?:[1-9]|[12]\d|3[01])W)$/.test(part))
        return;
      if (
        key === "weekday" &&
        (part === "L" || new RegExp(`^${WEEKDAY}(?:L|#[1-5])$`).test(part))
      )
        return;
    }
    throw new Error("SYNTAX");
  });
  if (mode === "quartz") {
    if ((parts[3] === "?") === (parts[5] === "?"))
      throw new Error("QUARTZ_DAY");
    if (parts[5] === "L") parts[5] = "7";
  }
  // Limit the preview's year domain explicitly; do not infer another Cron dialect.
  const normalized =
    mode === "unix"
      ? parts.join(" ")
      : [...parts.slice(0, 6), normalizeYear(parts[6])].join(" ");
  const options = {
    paused: true,
    timezone,
    mode: mode === "unix" ? "5-part" : "7-part",
    alternativeWeekdays: mode === "quartz",
    domAndDow: mode === "quartz",
  };
  return new Cron(normalized, options);
}

export function previewCron(expression, mode, timezone, start, count = 10) {
  if (
    !/(?:Z|[+-]\d{2}:\d{2})$/i.test(start) ||
    !Number.isFinite(Date.parse(start))
  )
    throw new Error("START_DATE");
  new Intl.DateTimeFormat("en", { timeZone: timezone }).format(new Date(start));
  const job = createCron(expression, mode, timezone);
  try {
    const times = [];
    let cursor = new Date(start);
    while (times.length < count) {
      const next = job.nextRun(cursor);
      if (!next) break;
      // Croner can shift a nonexistent DST wall-clock time into the next hour.
      // Recheck the actual local fields so the preview skips that occurrence.
      if (job.match(next)) times.push(next.toISOString());
      cursor = next;
    }
    return times;
  } finally {
    job.stop();
  }
}

export function cronErrorMessage(error, language) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const messages = {
    MODE: t("请选择 Unix 或 Quartz 模式。", "Select Unix or Quartz mode."),
    TOO_LONG: t("表达式最多 500 个字符。", "Use at most 500 characters."),
    FIELD_COUNT: t(
      "Unix 需要 5 个字段；Quartz 需要 6 个字段，或带年份的 7 个字段。",
      "Unix requires 5 fields; Quartz requires 6 fields, or 7 including the year.",
    ),
    SYNTAX: t(
      "字段包含不支持的语法，请参考下方规则。",
      "A field contains unsupported syntax. See the rules below.",
    ),
    QUARTZ_DAY: t(
      "Quartz 的日和星期字段必须且只能有一个使用 ?。",
      "Exactly one of the Quartz day-of-month and day-of-week fields must be ?.",
    ),
    YEAR_RANGE: t(
      "Quartz 年份支持 1970–2199。",
      "Quartz years must be between 1970 and 2199.",
    ),
    START_DATE: t(
      "请输入带 Z 或 ±HH:mm 时区的 ISO 8601 起算时间。",
      "Enter an ISO 8601 start time including Z or a ±HH:mm offset.",
    ),
  };
  return (
    messages[error] ||
    `${t("请检查字段范围、语法或 IANA 时区：", "Check field ranges, syntax, or the IANA timezone: ")}${error}`
  );
}

const DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const ZH_DAYS = ["日", "一", "二", "三", "四", "五", "六"];
const MONTHS = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
];

export function describeCronField(value, key, mode, language) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const token = value.toUpperCase();
  function name(text) {
    if (key === "weekday") {
      const index = DAYS.includes(text)
        ? DAYS.indexOf(text)
        : (Number(text) - (mode === "quartz" ? 1 : 0)) % 7;
      if (index >= 0 && index < 7)
        return t(`星期${ZH_DAYS[index]}`, DAYS[index]);
    }
    if (key === "month") {
      const n = MONTHS.includes(text) ? MONTHS.indexOf(text) + 1 : Number(text);
      return t(`${n} 月`, MONTHS[n - 1] || text);
    }
    return text;
  }
  if (token === "*") return t("任意值", "Any value");
  if (token === "?")
    return t(
      "不指定，由另一个日期字段决定",
      "Unspecified; use the other day field",
    );
  if (key === "day" && token === "L")
    return t("每月最后一天", "Last day of each month");
  if (key === "day" && token === "LW")
    return t("每月最后一个工作日", "Last weekday of each month");
  if (key === "day" && token.endsWith("W"))
    return t(
      `最接近 ${parseInt(token, 10)} 日的周一至周五（不跨月）`,
      `Weekday nearest day ${parseInt(token, 10)} within the month`,
    );
  if (key === "weekday" && token === "L") return name("7");
  if (key === "weekday" && token.endsWith("L"))
    return t(
      `每月最后一个${name(token.slice(0, -1))}`,
      `Last ${name(token.slice(0, -1))} of the month`,
    );
  if (token.includes("#")) {
    const [day, nth] = token.split("#");
    return t(
      `每月第 ${nth} 个${name(day)}`,
      `Occurrence ${nth} of ${name(day)} in the month`,
    );
  }
  return token
    .split(",")
    .map((item) => {
      const [base, step] = item.split("/");
      const range = base.includes("-")
        ? base.split("-").map(name).join(" – ")
        : name(base);
      if (step)
        return base === "*"
          ? t(
              `每 ${step} 个单位，从最小值开始`,
              `Every ${step} units from the minimum`,
            )
          : t(`从 ${range} 开始，步长 ${step}`, `From ${range}, step ${step}`);
      return range;
    })
    .join(t("、", ", "));
}
