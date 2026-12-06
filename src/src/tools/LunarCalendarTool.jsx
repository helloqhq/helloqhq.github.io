import { useMemo, useState } from "react";
import { CalendarDays, Copy } from "lucide-react";
import { Button, Card, CardContent, Field, Select, StatGrid } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import {
  LUNAR_DAY_NAMES,
  LUNAR_MONTH_NAMES,
  LUNAR_MONTH_NAMES_EN,
  LUNAR_RANGE,
  describeLunarDate,
  daysInGregorianMonth,
  getLunarYearMeta,
  listLunarMonths,
  lunarToSolar,
  solarFromDayNumber,
  solarToLunar,
  validateSolarDate,
} from "../lib/lunar-calendar";
import "./local-tools.css";
import "./lunar-calendar.css";

function pad(value) {
  return String(value).padStart(2, "0");
}

function formatRangeDate(date) {
  return `${date.year}-${pad(date.month)}-${pad(date.day)}`;
}

function todaySolar() {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
}

const FALLBACK_SOLAR = { year: 2024, month: 2, day: 10 };

function isSupportedSolar(date) {
  return validateSolarDate(date.year, date.month, date.day) === "";
}

function lunarStateForSolar(date) {
  const lunar = solarToLunar(date.year, date.month, date.day);
  const months = listLunarMonths(lunar.lunarYear);
  const monthIndex = months.findIndex(
    (month) => month.lunarMonth === lunar.lunarMonth && month.isLeapMonth === lunar.isLeapMonth,
  );
  return { lunarYear: lunar.lunarYear, monthIndex, day: lunar.lunarDay };
}

function rangeText(english) {
  const { min, max, firstLunarYear, lastLunarYear } = LUNAR_RANGE;
  return english
    ? `Supported range: ${formatRangeDate(min)} to ${formatRangeDate(max)} (lunar years ${firstLunarYear}–${lastLunarYear}).`
    : `支持范围：公历 ${formatRangeDate(min)} 至 ${formatRangeDate(max)}（农历 ${firstLunarYear}–${lastLunarYear} 年）。`;
}

function getErrorText(code, t) {
  switch (code) {
    case "solarDateOutOfRange":
    case "lunarYearOutOfRange":
      return t(`日期超出支持范围。${rangeText(false)}`, `Date is outside the supported range. ${rangeText(true)}`);
    case "invalidLunarDate":
      return t("该农历月没有这一天，请重新选择。", "That lunar month has no such day. Pick another date.");
    case "leapMonthNotAvailable":
      return t("该农历年没有这个闰月。", "That lunar year has no such leap month.");
    default:
      return t("公历日期不存在，请重新选择。", "That Gregorian date does not exist. Pick another date.");
  }
}

export function LunarCalendarTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const english = language === "en";
  const toast = useToast();

  const initialSolar = useMemo(() => {
    const today = todaySolar();
    return isSupportedSolar(today) ? today : FALLBACK_SOLAR;
  }, []);
  const [mode, setMode] = useState("toLunar");
  const [solar, setSolar] = useState(initialSolar);
  const [lunar, setLunar] = useState(() => lunarStateForSolar(initialSolar));

  const solarDays = daysInGregorianMonth(solar.year, solar.month);
  const lunarMonths = useMemo(() => listLunarMonths(lunar.lunarYear), [lunar.lunarYear]);
  const lunarMonth = lunarMonths[Math.min(Math.max(lunar.monthIndex, 0), lunarMonths.length - 1)];

  const result = useMemo(() => {
    try {
      const lunarDate =
        mode === "toLunar"
          ? solarToLunar(solar.year, solar.month, solar.day)
          : lunarToSolar(lunar.lunarYear, lunarMonth.lunarMonth, lunarMonth.isLeapMonth, lunar.day);
      return { date: describeLunarDate(lunarDate, language), error: "" };
    } catch (error) {
      return { date: null, error: error?.code || "invalidSolarDate" };
    }
  }, [mode, solar, lunar, lunarMonth, language]);

  const yearMeta = useMemo(() => (result.date ? getLunarYearMeta(result.date.lunarYear) : null), [result]);
  const yearStart = yearMeta ? solarFromDayNumber(yearMeta.startDay) : null;
  const yearEnd = yearMeta ? solarFromDayNumber(yearMeta.startDay + yearMeta.totalDays - 1) : null;

  function goToToday() {
    const today = todaySolar();
    if (!isSupportedSolar(today)) {
      toast(t("当前系统日期不在支持范围内。", "The system date is outside the supported range."), "error");
      return;
    }
    setSolar(today);
    setLunar(lunarStateForSolar(today));
  }

  function updateSolar(patch) {
    const next = { ...solar, ...patch };
    // 年或月变化后，日期不能超过当月天数。
    next.day = Math.min(next.day, daysInGregorianMonth(next.year, next.month));
    setSolar(next);
  }

  function updateLunar(patch) {
    const nextLunarYear = patch.lunarYear ?? lunar.lunarYear;
    const months = listLunarMonths(nextLunarYear);
    const monthIndex = Math.min(patch.monthIndex ?? lunar.monthIndex, months.length - 1);
    setLunar({
      lunarYear: nextLunarYear,
      monthIndex,
      day: Math.min(patch.day ?? lunar.day, months[monthIndex].days),
    });
  }

  function buildCopyText(date) {
    const lines = english
      ? [
          `${date.weekdayName}, ${date.solarText}`,
          `Lunar: ${date.yearGanZhi} Year of the ${date.zodiac}, ${date.monthName} ${date.dayName}`,
          `Day pillar: ${date.dayGanZhi}`,
        ]
      : [
          `${date.year}年${date.month}月${date.day}日 ${date.weekdayName}`,
          `农历${date.yearGanZhi}${date.zodiac}年 ${date.monthName}${date.dayName}`,
          `日柱：${date.dayGanZhi}`,
        ];
    if (date.festival) {
      lines.push(english ? `Festival: ${date.festival}` : `节日：${date.festival}`);
    }
    return lines.join("\n");
  }

  async function copyResult() {
    if (!result.date) {
      return;
    }
    try {
      await copyText(buildCopyText(result.date));
      toast(t("已复制日期结果", "Date copied"), "success");
    } catch {
      toast(t("复制失败", "Copy failed"), "error");
    }
  }

  const solarYears = [];
  for (let year = LUNAR_RANGE.min.year; year <= LUNAR_RANGE.max.year; year += 1) {
    solarYears.push(year);
  }
  const lunarYears = [];
  for (let year = LUNAR_RANGE.firstLunarYear; year <= LUNAR_RANGE.lastLunarYear; year += 1) {
    lunarYears.push(year);
  }

  const stats = result.date
    ? english
      ? [
          { label: "Gregorian", value: `${result.date.solarText} (${result.date.weekdayName})` },
          { label: "Zodiac", value: result.date.zodiac },
          { label: "Year pillar", value: result.date.yearGanZhi },
          { label: "Day pillar", value: result.date.dayGanZhi },
        ]
      : [
          { label: "公历", value: `${result.date.year}年${result.date.month}月${result.date.day}日 ${result.date.weekdayName}` },
          { label: "生肖", value: result.date.zodiac },
          { label: "干支年", value: result.date.yearGanZhi },
          { label: "日柱", value: result.date.dayGanZhi },
        ]
    : [];

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="lunar-tool__header">
          <div className="lunar-tool__tabs" role="tablist" aria-label={t("转换方向", "Conversion direction")}>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "toLunar"}
              className={`lunar-tool__tab ${mode === "toLunar" ? "lunar-tool__tab--active" : ""}`}
              onClick={() => setMode("toLunar")}
            >
              {t("公历 → 农历", "Gregorian → Lunar")}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "toSolar"}
              className={`lunar-tool__tab ${mode === "toSolar" ? "lunar-tool__tab--active" : ""}`}
              onClick={() => setMode("toSolar")}
            >
              {t("农历 → 公历", "Lunar → Gregorian")}
            </button>
          </div>
          <Button variant="secondary" size="sm" onClick={goToToday}>
            <CalendarDays size={15} />
            {t("回到今天", "Today")}
          </Button>
        </div>

        {mode === "toLunar" ? (
          <div className="lunar-tool__controls">
            <Field label={t("公历年", "Year")}>
              <Select value={solar.year} onChange={(e) => updateSolar({ year: Number(e.target.value) })}>
                {solarYears.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t("月", "Month")}>
              <Select value={solar.month} onChange={(e) => updateSolar({ month: Number(e.target.value) })}>
                {Array.from({ length: 12 }, (_, index) => index + 1).map((month) => (
                  <option key={month} value={month}>
                    {english ? month : `${month} 月`}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t("日", "Day")}>
              <Select value={solar.day} onChange={(e) => updateSolar({ day: Number(e.target.value) })}>
                {Array.from({ length: solarDays }, (_, index) => index + 1).map((day) => (
                  <option key={day} value={day}>
                    {english ? day : `${day} 日`}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        ) : (
          <div className="lunar-tool__controls">
            <Field label={t("农历年", "Lunar year")}>
              <Select value={lunar.lunarYear} onChange={(e) => updateLunar({ lunarYear: Number(e.target.value) })}>
                {lunarYears.map((lunarYear) => (
                  <option key={lunarYear} value={lunarYear}>
                    {lunarYear}
                  </option>
                ))}
              </Select>
            </Field>
            <Field
              label={t("农历月", "Lunar month")}
              hint={yearMeta?.leapMonth ? t(`该年闰${LUNAR_MONTH_NAMES[yearMeta.leapMonth - 1]}`, `Leap month: ${LUNAR_MONTH_NAMES_EN[yearMeta.leapMonth - 1]}`) : ""}
            >
              <Select value={lunarMonth.index} onChange={(e) => updateLunar({ monthIndex: Number(e.target.value) })}>
                {lunarMonths.map((month) => {
                  const monthName = english ? LUNAR_MONTH_NAMES_EN[month.lunarMonth - 1] : LUNAR_MONTH_NAMES[month.lunarMonth - 1];
                  const label = english
                    ? `${month.isLeapMonth ? "Leap " : ""}${monthName} · ${month.days} days`
                    : `${month.isLeapMonth ? "闰" : ""}${monthName}（${month.days} 天）`;
                  return (
                    <option key={month.index} value={month.index}>
                      {label}
                    </option>
                  );
                })}
              </Select>
            </Field>
            <Field label={t("农历日", "Lunar day")}>
              <Select value={Math.min(lunar.day, lunarMonth.days)} onChange={(e) => updateLunar({ day: Number(e.target.value) })}>
                {Array.from({ length: lunarMonth.days }, (_, index) => index + 1).map((day) => (
                  <option key={day} value={day}>
                    {english ? `Day ${day}` : LUNAR_DAY_NAMES[day - 1]}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        )}

        {result.date ? (
          <div className="lunar-tool__result" aria-live="polite">
            <div className="lunar-tool__hero">
              <span className="lunar-tool__year">{result.date.title}</span>
              <span className="lunar-tool__date">
                {result.date.monthName}
                {english ? " " : ""}
                {result.date.dayName}
              </span>
              {result.date.isLeapMonth ? <span className="badge badge--default">{t("闰月", "Leap month")}</span> : null}
              {result.date.festival ? <span className="badge badge--success">{result.date.festival}</span> : null}
            </div>

            <StatGrid compact items={stats} />

            {yearStart && yearEnd ? (
              <p className="local-tool__note">
                {english
                  ? `Lunar year ${result.date.yearGanZhi} runs from ${formatRangeDate(yearStart)} to ${formatRangeDate(yearEnd)} (${yearMeta.totalDays} days, ${
                      yearMeta.leapMonth ? `leap ${LUNAR_MONTH_NAMES_EN[yearMeta.leapMonth - 1]}` : "no leap month"
                    }).`
                  : `农历${result.date.yearGanZhi}年：${yearStart.year}年${yearStart.month}月${yearStart.day}日 至 ${yearEnd.year}年${yearEnd.month}月${yearEnd.day}日，共 ${yearMeta.totalDays} 天${
                      yearMeta.leapMonth ? `，闰${LUNAR_MONTH_NAMES[yearMeta.leapMonth - 1]}` : "，无闰月"
                    }。`}
              </p>
            ) : null}

            <div className="button-row">
              <Button onClick={copyResult}>
                <Copy size={15} />
                {t("复制结果", "Copy result")}
              </Button>
            </div>
          </div>
        ) : (
          <p role="status" className="local-tool__error">
            {getErrorText(result.error, t)}
          </p>
        )}

        <p className="local-tool__note">{rangeText(english)}</p>
      </CardContent>
    </Card>
  );
}
