import { useEffect, useMemo, useRef, useState } from "react";
import { ClipboardCopy, Flag, Pause, Play, RotateCcw } from "lucide-react";
import { Badge, Button, Card, CardContent, Field, Input, StatGrid } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import {
  COUNTDOWN_PRESETS,
  accumulateElapsed,
  computeLaps,
  countdownMessage,
  formatClock,
  formatDuration,
  parseCountdown,
  remainingTime,
  summarizeLaps,
} from "../lib/stopwatch";
import "./local-tools.css";
import "./stopwatch.css";

const TICK_MS = 30;
const DEFAULT_COUNTDOWN_TEXT = "05:00";
const DEFAULT_COUNTDOWN = parseCountdown(DEFAULT_COUNTDOWN_TEXT);

export function StopwatchTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const [mode, setMode] = useState("stopwatch");

  // 秒表状态：用 performance.now() 累加，暂停时把已用时长写入 base。
  const [swRunning, setSwRunning] = useState(false);
  const [swElapsed, setSwElapsed] = useState(0);
  const [lapTotals, setLapTotals] = useState([]);
  const swBaseRef = useRef(0);
  const swStartRef = useRef(null);

  // 倒计时状态：cdBaseRef 保存暂停或重置后的剩余时长。
  const [cdInput, setCdInput] = useState(DEFAULT_COUNTDOWN_TEXT);
  const [cdTarget, setCdTarget] = useState(DEFAULT_COUNTDOWN.ms);
  const [cdRemaining, setCdRemaining] = useState(DEFAULT_COUNTDOWN.ms);
  const [cdRunning, setCdRunning] = useState(false);
  const [cdFinished, setCdFinished] = useState(false);
  const cdBaseRef = useRef(DEFAULT_COUNTDOWN.ms);
  const cdStartRef = useRef(null);

  const parsed = useMemo(() => parseCountdown(cdInput), [cdInput]);
  const laps = useMemo(() => computeLaps(lapTotals), [lapTotals]);
  const lapSummary = useMemo(() => summarizeLaps(laps), [laps]);

  useEffect(() => {
    if (!swRunning) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      setSwElapsed(accumulateElapsed(swBaseRef.current, swStartRef.current, performance.now()));
    }, TICK_MS);
    return () => window.clearInterval(timer);
  }, [swRunning]);

  useEffect(() => {
    if (!cdRunning) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      const startedAt = cdStartRef.current;
      const spent = startedAt === null ? 0 : performance.now() - startedAt;
      const remaining = remainingTime(cdBaseRef.current, spent);
      if (remaining > 0) {
        setCdRemaining(remaining);
        return;
      }
      cdBaseRef.current = 0;
      cdStartRef.current = null;
      setCdRemaining(0);
      setCdRunning(false);
      setCdFinished(true);
      toast(language === "en" ? "Time is up" : "倒计时结束", "success");
    }, TICK_MS);
    return () => window.clearInterval(timer);
  }, [cdRunning, language, toast]);

  function currentStopwatchElapsed() {
    return accumulateElapsed(swBaseRef.current, swStartRef.current, performance.now());
  }

  function startStopwatch() {
    if (swRunning) {
      return;
    }
    swStartRef.current = performance.now();
    setSwRunning(true);
  }

  function pauseStopwatch() {
    if (!swRunning) {
      return;
    }
    const elapsed = currentStopwatchElapsed();
    swBaseRef.current = elapsed;
    swStartRef.current = null;
    setSwElapsed(elapsed);
    setSwRunning(false);
  }

  function lapStopwatch() {
    if (!swRunning) {
      return;
    }
    const elapsed = currentStopwatchElapsed();
    setSwElapsed(elapsed);
    setLapTotals((current) => (elapsed > 0 ? [...current, elapsed] : current));
  }

  function resetStopwatch() {
    swBaseRef.current = 0;
    swStartRef.current = null;
    setSwElapsed(0);
    setSwRunning(false);
    setLapTotals([]);
  }

  function armCountdown(ms) {
    cdStartRef.current = null;
    cdBaseRef.current = ms;
    setCdTarget(ms);
    setCdRemaining(ms);
    setCdRunning(false);
    setCdFinished(false);
  }

  function handleCountdownInput(value) {
    setCdInput(value);
    const next = parseCountdown(value);
    armCountdown(next.ok ? next.ms : 0);
  }

  function applyPreset(preset) {
    setCdInput(formatClock(preset.ms));
    armCountdown(preset.ms);
  }

  function startCountdown() {
    if (cdRunning) {
      return;
    }
    if (cdBaseRef.current <= 0) {
      const next = parseCountdown(cdInput);
      if (!next.ok) {
        return;
      }
      armCountdown(next.ms);
    }
    setCdFinished(false);
    cdStartRef.current = performance.now();
    setCdRunning(true);
  }

  function pauseCountdown() {
    if (!cdRunning) {
      return;
    }
    const startedAt = cdStartRef.current;
    const spent = startedAt === null ? 0 : performance.now() - startedAt;
    const remaining = remainingTime(cdBaseRef.current, spent);
    cdBaseRef.current = remaining;
    cdStartRef.current = null;
    setCdRemaining(remaining);
    setCdRunning(false);
  }

  function resetCountdown() {
    armCountdown(parsed.ok ? parsed.ms : 0);
  }

  async function copyLaps() {
    if (!laps.length) {
      return;
    }
    const header = t("序号\t圈用时\t总用时", "Lap\tLap time\tTotal");
    const body = laps
      .map((lap) => `#${lap.index}\t${formatDuration(lap.lapMs)}\t${formatDuration(lap.totalMs)}`)
      .join("\n");
    try {
      await copyText(`${header}\n${body}`);
      toast(t("已复制计次记录", "Lap records copied"), "success");
    } catch {
      toast(t("复制失败，请手动复制。", "Copy failed. Please copy manually."), "error");
    }
  }

  const countdownArmed = cdTarget > 0 && cdRemaining > 0 && !cdFinished;
  const canStartCountdown = countdownArmed || parsed.ok;
  const countdownDisplay = cdTarget > 0 ? Math.ceil(cdRemaining) : 0;

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="stopwatch__tabs" role="tablist" aria-label={t("计时模式", "Timer mode")}>
          <Button
            role="tab"
            aria-selected={mode === "stopwatch"}
            variant={mode === "stopwatch" ? "primary" : "secondary"}
            size="sm"
            onClick={() => setMode("stopwatch")}
          >
            {t("秒表", "Stopwatch")}
          </Button>
          <Button
            role="tab"
            aria-selected={mode === "countdown"}
            variant={mode === "countdown" ? "primary" : "secondary"}
            size="sm"
            onClick={() => setMode("countdown")}
          >
            {t("倒计时", "Countdown")}
          </Button>
        </div>

        {mode === "stopwatch" ? (
          <>
            <p className="stopwatch__display" role="timer" aria-live="off">
              {formatDuration(swElapsed)}
            </p>
            <div className="button-row">
              {swRunning ? (
                <Button onClick={pauseStopwatch}>
                  <Pause size={16} />
                  {t("暂停", "Pause")}
                </Button>
              ) : (
                <Button onClick={startStopwatch}>
                  <Play size={16} />
                  {t("开始", "Start")}
                </Button>
              )}
              <Button variant="secondary" onClick={lapStopwatch} disabled={!swRunning}>
                <Flag size={16} />
                {t("计次", "Lap")}
              </Button>
              <Button
                variant="ghost"
                onClick={resetStopwatch}
                disabled={!swRunning && swElapsed === 0 && laps.length === 0}
              >
                <RotateCcw size={16} />
                {t("重置", "Reset")}
              </Button>
            </div>

            {laps.length > 0 ? (
              <>
                <StatGrid
                  compact
                  items={[
                    { label: t("圈数", "Laps"), value: String(lapSummary.count) },
                    { label: t("最快", "Fastest"), value: formatDuration(lapSummary.fastestMs) },
                    { label: t("最慢", "Slowest"), value: formatDuration(lapSummary.slowestMs) },
                    { label: t("平均", "Average"), value: formatDuration(lapSummary.averageMs) },
                  ]}
                />
                <div className="local-tool__table-scroll">
                  <table className="local-tool__table stopwatch__laps">
                    <thead>
                      <tr>
                        <th>{t("序号", "Lap")}</th>
                        <th>{t("圈用时", "Lap time")}</th>
                        <th>{t("总用时", "Total")}</th>
                        <th>{t("标记", "Mark")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...laps].reverse().map((lap) => (
                        <tr
                          key={lap.index}
                          className={
                            lap.isFastest
                              ? "stopwatch__row--fastest"
                              : lap.isSlowest
                                ? "stopwatch__row--slowest"
                                : undefined
                          }
                        >
                          <td>#{lap.index}</td>
                          <td>{formatDuration(lap.lapMs)}</td>
                          <td>{formatDuration(lap.totalMs)}</td>
                          <td>
                            {lap.isFastest ? <Badge tone="success">{t("最快", "Fastest")}</Badge> : null}
                            {lap.isSlowest ? <Badge tone="warning">{t("最慢", "Slowest")}</Badge> : null}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="button-row">
                  <Button variant="outline" onClick={copyLaps}>
                    <ClipboardCopy size={15} />
                    {t("复制计次", "Copy laps")}
                  </Button>
                </div>
              </>
            ) : (
              <p className="local-tool__note">
                {t(
                  "开始后点击“计次”记录每一圈，至少两圈时会标出最快与最慢。",
                  "Press Lap while running to record each lap. With two or more laps the fastest and slowest are marked.",
                )}
              </p>
            )}
          </>
        ) : (
          <>
            <Field
              label={t("倒计时时长", "Countdown duration")}
              hint={t("支持 mm:ss、hh:mm:ss 或直接输入秒数", "Use mm:ss, hh:mm:ss, or plain seconds")}
              htmlFor="stopwatch-countdown-input"
            >
              <Input
                id="stopwatch-countdown-input"
                mono
                value={cdInput}
                disabled={cdRunning}
                onChange={(event) => handleCountdownInput(event.target.value)}
                placeholder={t("例如 05:00", "e.g. 05:00")}
              />
            </Field>
            <div className="stopwatch__presets">
              {COUNTDOWN_PRESETS.map((preset) => (
                <Button
                  key={preset.id}
                  variant="outline"
                  size="sm"
                  disabled={cdRunning}
                  onClick={() => applyPreset(preset)}
                >
                  {t(`${preset.minutes} 分钟`, `${preset.minutes} min`)}
                </Button>
              ))}
            </div>
            <p className="stopwatch__display" role="timer" aria-live="off">
              {formatDuration(countdownDisplay)}
            </p>
            {cdTarget > 0 ? (
              <progress
                className="local-tool__progress stopwatch__progress"
                max={cdTarget}
                value={Math.max(0, cdTarget - cdRemaining)}
                aria-label={t("倒计时进度", "Countdown progress")}
              />
            ) : null}
            <div className="button-row">
              {cdRunning ? (
                <Button onClick={pauseCountdown}>
                  <Pause size={16} />
                  {t("暂停", "Pause")}
                </Button>
              ) : (
                <Button onClick={startCountdown} disabled={!canStartCountdown}>
                  <Play size={16} />
                  {t("开始", "Start")}
                </Button>
              )}
              <Button variant="ghost" onClick={resetCountdown} disabled={cdRunning}>
                <RotateCcw size={16} />
                {t("重置", "Reset")}
              </Button>
            </div>
            {!parsed.ok ? (
              <p role="status" className="local-tool__error">
                {countdownMessage(parsed.error, language)}
              </p>
            ) : null}
            {cdFinished ? (
              <p role="status" className="local-tool__success">
                {t("倒计时结束，可重置或重新设置时长。", "Time is up. Reset or set a new duration.")}
              </p>
            ) : null}
            <p className="local-tool__note">
              {t(
                "计时使用 performance.now() 累加，暂停后继续不会丢精度；结束时页面会给出提示，不会弹出对话框。",
                "Timing accumulates via performance.now(), so pausing and resuming keeps full precision. The page shows an on-screen notice when time is up instead of a dialog.",
              )}
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
