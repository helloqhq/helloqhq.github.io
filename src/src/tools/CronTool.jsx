import { useEffect, useRef, useState } from "react";
import { Clock, Copy, Play } from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  Field,
  Input,
  Select,
} from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import {
  CRON_LABELS,
  CRON_HINTS,
  cronFieldKeys,
  cronTemplate,
  cronErrorMessage,
  describeCronField,
} from "../lib/cron.js";
import "./local-tools.css";

export function CronTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const [mode, setMode] = useState("quartz");
  const [expression, setExpression] = useState(cronTemplate("daily", "quartz"));
  const [fieldDrafts, setFieldDrafts] = useState([]);
  const [editingFields, setEditingFields] = useState(false);
  const [timezone, setTimezone] = useState(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Shanghai",
  );
  const [start, setStart] = useState(() => new Date().toISOString());
  const [times, setTimes] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const workerRef = useRef(null);
  const timerRef = useRef(null);
  const tokens = editingFields ? fieldDrafts : expression.trim().split(/\s+/);
  const correctCount =
    mode === "unix" ? tokens.length === 5 : [6, 7].includes(tokens.length);
  const keys = cronFieldKeys(mode, tokens.length);

  function stop() {
    workerRef.current?.terminate();
    workerRef.current = null;
    clearTimeout(timerRef.current);
  }
  useEffect(() => () => stop(), []);

  function invalidate() {
    stop();
    setTimes(null);
    setError("");
    setBusy(false);
  }

  function updateExpression(value) {
    invalidate();
    setEditingFields(false);
    setExpression(value);
  }

  function updateField(index, value) {
    invalidate();
    const next = [...tokens];
    next[index] = value.replace(/\s/g, "");
    setFieldDrafts(next);
    setEditingFields(true);
    setExpression(next.join(" "));
  }

  function run(event) {
    event.preventDefault();
    invalidate();
    try {
      const worker = new Worker(
        new URL("./cron-preview.worker.js", import.meta.url),
        { type: "module" },
      );
      workerRef.current = worker;
      setBusy(true);
      const finish = (data) => {
        if (workerRef.current !== worker) return;
        setTimes(data.times || null);
        setError(data.error || "");
        setBusy(false);
        stop();
      };
      worker.onmessage = ({ data }) => finish(data);
      worker.onerror = () => finish({ error: "WORKER" });
      timerRef.current = setTimeout(() => finish({ error: "TIMEOUT" }), 10000);
      worker.postMessage({
        expression,
        mode,
        timezone: timezone.trim(),
        start: start.trim(),
      });
    } catch {
      setError("WORKER");
      setBusy(false);
    }
  }

  async function copy(value) {
    try {
      await copyText(value);
      toast(t("已复制", "Copied"), "success");
    } catch {
      toast(t("复制失败", "Copy failed"), "error");
    }
  }

  function displayTime(value) {
    return new Intl.DateTimeFormat(language === "en" ? "en-GB" : "zh-CN", {
      timeZone: timezone.trim(),
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
      timeZoneName: "shortOffset",
    }).format(new Date(value));
  }

  const errorText =
    error === "TIMEOUT"
      ? t(
          "计算超时，请检查是否存在可匹配的日期或缩小年份范围。",
          "Preview timed out. Check for possible dates or narrow the year range.",
        )
      : error === "WORKER"
        ? t(
            "预览模块加载失败，请刷新重试。",
            "Could not load the preview. Refresh and try again.",
          )
        : cronErrorMessage(error, language);

  return (
    <Card className="workspace-card--compact local-tool">
      <CardContent className="local-tool__content">
        <form onSubmit={run} className="local-tool__content">
          <div className="local-tool__controls">
            <Field
              label={t("表达式模式", "Expression mode")}
              htmlFor="cron-mode"
            >
              <Select
                id="cron-mode"
                value={mode}
                onChange={(e) => {
                  setMode(e.target.value);
                  updateExpression(cronTemplate("daily", e.target.value));
                }}
              >
                <option value="unix">
                  Unix / Crontab · 5 {t("字段", "fields")}
                </option>
                <option value="quartz">
                  Quartz · 6 / 7 {t("字段", "fields")}
                </option>
              </Select>
            </Field>
            <Field
              label={t("预览时区", "Preview timezone")}
              htmlFor="cron-timezone"
            >
              <Input
                id="cron-timezone"
                list="cron-timezones"
                value={timezone}
                onChange={(e) => {
                  invalidate();
                  setTimezone(e.target.value);
                }}
              />
            </Field>
            <Field label={t("常用模板", "Templates")} htmlFor="cron-template">
              <Select
                id="cron-template"
                value=""
                onChange={(e) =>
                  updateExpression(cronTemplate(e.target.value, mode))
                }
              >
                <option value="" disabled>
                  {t("选择一个模板…", "Choose a template…")}
                </option>
                <option value="fiveMinutes">
                  {t("每 5 分钟", "Every 5 minutes")}
                </option>
                <option value="daily">
                  {t("每天 09:00", "Daily at 09:00")}
                </option>
                <option value="weekdays">
                  {t("周一至周五 09:00", "Weekdays at 09:00")}
                </option>
                <option value="monthly">
                  {t("每月 1 日 09:00", "Monthly on day 1 at 09:00")}
                </option>
                {mode === "quartz" ? (
                  <option value="lastDay">
                    {t("每月最后一天 09:00", "Last day of month at 09:00")}
                  </option>
                ) : null}
              </Select>
            </Field>
          </div>
          <datalist id="cron-timezones">
            {[
              "Asia/Shanghai",
              "Asia/Tokyo",
              "Asia/Kolkata",
              "UTC",
              "Europe/London",
              "Europe/Berlin",
              "America/New_York",
              "America/Los_Angeles",
              "Australia/Sydney",
            ].map((zone) => (
              <option key={zone} value={zone} />
            ))}
          </datalist>
          <Field
            label={t("Cron 表达式", "Cron expression")}
            htmlFor="cron-expression"
            hint={
              mode === "unix"
                ? t(
                    "分 时 日 月 星期；星期 0/7=周日。切换模式会载入默认模板。",
                    "Minute hour day month weekday; 0/7=Sunday. Switching modes loads the default template.",
                  )
                : t(
                    "秒 分 时 日 月 星期 [年]；星期 1=周日、7=周六。日和星期恰好一个为 ?。",
                    "Second minute hour day month weekday [year]; 1=Sunday, 7=Saturday. Exactly one day field must be ?.",
                  )
            }
          >
            <Input
              id="cron-expression"
              mono
              value={expression}
              onChange={(e) => updateExpression(e.target.value)}
              spellCheck={false}
              autoComplete="off"
            />
          </Field>
          {correctCount ? (
            <section
              className="local-tool__section"
              aria-labelledby="cron-fields-title"
            >
              <h2 id="cron-fields-title">
                {t("按字段生成", "Build by field")}
              </h2>
              <div className="local-tool__cron-fields">
                {keys.map((key, index) => (
                  <Field
                    key={key}
                    label={CRON_LABELS[key][language === "en" ? 1 : 0]}
                    hint={
                      key === "weekday"
                        ? `${mode === "unix" ? "0–7" : "1–7"} / SUN–SAT`
                        : CRON_HINTS[key]
                    }
                    htmlFor={`cron-field-${key}`}
                  >
                    <Input
                      id={`cron-field-${key}`}
                      mono
                      value={tokens[index]}
                      onChange={(e) => updateField(index, e.target.value)}
                      spellCheck={false}
                    />
                  </Field>
                ))}
              </div>
              {mode === "quartz" ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    updateExpression(
                      tokens.length === 7
                        ? tokens.slice(0, 6).join(" ")
                        : `${expression.trim()} *`,
                    )
                  }
                >
                  {tokens.length === 7
                    ? t("移除年份字段", "Remove year field")
                    : t("添加年份字段", "Add year field")}
                </Button>
              ) : null}
            </section>
          ) : null}
          <Field
            label={t("起算时刻（ISO 8601）", "Start instant (ISO 8601)")}
            htmlFor="cron-start"
            hint={t(
              "必须带 Z 或 ±HH:mm；结果按上方预览时区显示。",
              "Include Z or ±HH:mm; results use the preview timezone above.",
            )}
          >
            <Input
              id="cron-start"
              mono
              value={start}
              onChange={(e) => {
                invalidate();
                setStart(e.target.value);
              }}
            />
          </Field>
          <div className="button-row">
            <Button type="submit" disabled={busy}>
              <Play size={16} />
              {busy
                ? t("计算中…", "Calculating…")
                : t("解析并预览", "Parse and preview")}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => copy(expression)}
            >
              <Copy size={16} />
              {t("复制表达式", "Copy expression")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                invalidate();
                setStart(new Date().toISOString());
              }}
            >
              <Clock size={16} />
              {t("从现在起算", "Use current time")}
            </Button>
          </div>
        </form>
        <div role="status" aria-live="polite">
          {error ? (
            <p className="local-tool__error">{errorText}</p>
          ) : times ? (
            <p className="local-tool__success">
              {t(
                `表达式合法，找到 ${times.length} 个未来时刻。`,
                `Valid expression. Found ${times.length} future times.`,
              )}
            </p>
          ) : null}
        </div>
        {times ? (
          <>
            <section
              className="local-tool__section"
              aria-labelledby="cron-description-title"
            >
              <h2 id="cron-description-title">
                {t("字段解释", "Field explanation")}
              </h2>
              <div className="local-tool__table-scroll">
                <table className="local-tool__table">
                  <thead>
                    <tr>
                      <th scope="col">{t("字段", "Field")}</th>
                      <th scope="col">{t("值", "Value")}</th>
                      <th scope="col">{t("含义", "Meaning")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {keys.map((key, i) => (
                      <tr key={key}>
                        <th scope="row">
                          {CRON_LABELS[key][language === "en" ? 1 : 0]}
                        </th>
                        <td>
                          <code>{tokens[i]}</code>
                        </td>
                        <td>
                          {describeCronField(tokens[i], key, mode, language)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
            <section
              className="local-tool__section"
              aria-labelledby="cron-results-title"
            >
              <div className="button-row button-row--between">
                <h2 id="cron-results-title">
                  {t("未来 10 次执行时间", "Next 10 execution times")} ·{" "}
                  {timezone.trim()}
                </h2>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!times.length}
                  onClick={() => copy(times.map(displayTime).join("\n"))}
                >
                  {t("复制时间", "Copy times")}
                </Button>
              </div>
              {times.length ? (
                <ol className="local-tool__times">
                  {times.map((time) => (
                    <li key={time}>
                      <time dateTime={time}>{displayTime(time)}</time>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="local-tool__note">
                  {t(
                    "在支持的年份范围内没有未来执行时间，请检查日期组合或年份。",
                    "No future times within the supported year range. Check the date combination or year.",
                  )}
                </p>
              )}
              {times.length > 0 && times.length < 10 ? (
                <p className="local-tool__note">
                  {t(
                    "表达式可匹配的未来时刻少于 10 个，以上为全部结果。",
                    "Fewer than 10 future occurrences remain; all are shown.",
                  )}
                </p>
              ) : null}
            </section>
          </>
        ) : null}
        <p className="local-tool__note">
          {mode === "unix"
            ? t(
                "Unix 支持 * , - / 和英文月份、星期名。日与星期同时受限时按“或”匹配。",
                "Unix supports * , - / and English month/weekday names. Restricted day-of-month and day-of-week fields use OR logic.",
              )
            : t(
                "Quartz 支持 * , - / ?；日支持 L、LW、nW；星期支持 nL、n#1–5。年份为 1970–2199，暂不支持 L-n。",
                "Quartz supports * , - / ?; day supports L, LW, nW; weekday supports nL and n#1–5. Years: 1970–2199. L-n is not supported.",
              )}{" "}
          {t(
            "全部在本地计算，不创建任务。夏令时跳过不存在的时刻，重复时刻仅列首次；实际调度器的行为可能不同。",
            "Calculated locally without creating tasks. DST gaps are skipped and overlaps list the first occurrence only; your scheduler may behave differently.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}
