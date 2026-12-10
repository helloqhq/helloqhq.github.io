import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  Clock,
  Copy,
  Download,
  Flag,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Button, Card, CardContent, Field, Input } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import {
  COUNTDOWN_PRESETS,
  clampDurationParts,
  computeLapMetrics,
  exportLapsCsv,
  formatCountdownMs,
  formatStopwatchMs,
} from "../lib/timer-stopwatch";
import "./local-tools.css";
import "./timer-stopwatch.css";

function playChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [587.33, 880, 1174.66];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.16;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.18, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.36);
    });
    setTimeout(() => ctx.close?.().catch(() => {}), 1000);
  } catch {
    // Audio playback may be unavailable in headless or restricted contexts.
  }
}

export function TimerStopwatchTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const langKey = language === "en" ? "en" : "zh";
  const toast = useToast();

  const [mode, setMode] = useState("countdown"); // "countdown" | "stopwatch"

  // Countdown state
  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(5);
  const [seconds, setSeconds] = useState(0);
  const [totalMs, setTotalMs] = useState(5 * 60 * 1000);
  const [remainingMs, setRemainingMs] = useState(5 * 60 * 1000);
  const [cdRunning, setCdRunning] = useState(false);
  const [cdFinished, setCdFinished] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [syncTitle, setSyncTitle] = useState(true);

  const cdTargetRef = useRef(0);

  // Stopwatch state
  const [swElapsedMs, setSwElapsedMs] = useState(0);
  const [swRunning, setSwRunning] = useState(false);
  const [laps, setLaps] = useState([]);
  const swStartRef = useRef(0);
  const swAccumulatedRef = useRef(0);

  const origTitleRef = useRef(typeof document !== "undefined" ? document.title : "");

  useEffect(() => {
    return () => {
      if (typeof document !== "undefined" && origTitleRef.current) {
        document.title = origTitleRef.current;
      }
    };
  }, []);

  // Countdown RAF loop
  useEffect(() => {
    if (!cdRunning) return undefined;
    let rafId = 0;
    const tick = () => {
      const left = Math.max(0, cdTargetRef.current - performance.now());
      setRemainingMs(left);
      if (left <= 0) {
        setCdRunning(false);
        setCdFinished(true);
        if (soundEnabled) playChime();
        toast(t("倒计时结束！", "Countdown finished!"), "success");
        return;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [cdRunning, soundEnabled]);

  // Stopwatch RAF loop
  useEffect(() => {
    if (!swRunning) return undefined;
    let rafId = 0;
    const tick = () => {
      setSwElapsedMs(swAccumulatedRef.current + (performance.now() - swStartRef.current));
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [swRunning]);

  // Sync tab title
  useEffect(() => {
    if (typeof document === "undefined" || !syncTitle) return;
    if (mode === "countdown" && cdRunning) {
      document.title = `${formatCountdownMs(remainingMs)} · ${origTitleRef.current}`;
    } else if (mode === "stopwatch" && swRunning) {
      document.title = `${formatStopwatchMs(swElapsedMs)} · ${origTitleRef.current}`;
    } else if (origTitleRef.current) {
      document.title = origTitleRef.current;
    }
  }, [mode, cdRunning, swRunning, remainingMs, swElapsedMs, syncTitle]);

  function applyDuration(h, m, s) {
    const clamped = clampDurationParts({ hours: h, minutes: m, seconds: s });
    setHours(clamped.hours);
    setMinutes(clamped.minutes);
    setSeconds(clamped.seconds);
    setTotalMs(clamped.totalMs);
    setRemainingMs(clamped.totalMs);
    setCdRunning(false);
    setCdFinished(false);
  }

  function applyPreset(presetSeconds) {
    const h = Math.floor(presetSeconds / 3600);
    const m = Math.floor((presetSeconds % 3600) / 60);
    const s = presetSeconds % 60;
    applyDuration(h, m, s);
  }

  function startOrPauseCountdown() {
    if (cdRunning) {
      setRemainingMs(Math.max(0, cdTargetRef.current - performance.now()));
      setCdRunning(false);
      return;
    }
    const baseMs = remainingMs > 0 ? remainingMs : totalMs;
    if (baseMs <= 0) {
      toast(t("请先设置大于 0 的倒计时时间。", "Set a duration greater than 0 first."), "error");
      return;
    }
    setCdFinished(false);
    cdTargetRef.current = performance.now() + baseMs;
    setCdRunning(true);
  }

  function resetCountdown() {
    setCdRunning(false);
    setCdFinished(false);
    setRemainingMs(totalMs);
  }

  function startOrPauseStopwatch() {
    if (swRunning) {
      swAccumulatedRef.current = swAccumulatedRef.current + (performance.now() - swStartRef.current);
      setSwElapsedMs(swAccumulatedRef.current);
      setSwRunning(false);
      return;
    }
    swStartRef.current = performance.now();
    setSwRunning(true);
  }

  function recordLap() {
    const currentTotal = swRunning
      ? swAccumulatedRef.current + (performance.now() - swStartRef.current)
      : swElapsedMs;
    if (currentTotal <= 0) return;
    const prevTotal = laps.length > 0 ? laps[0].totalMs : 0;
    const splitMs = Math.max(0, currentTotal - prevTotal);
    const nextIndex = laps.length + 1;
    setLaps((prev) => [
      { id: `${nextIndex}-${Date.now()}`, index: nextIndex, splitMs, totalMs: currentTotal },
      ...prev,
    ]);
  }

  function resetStopwatch() {
    setSwRunning(false);
    swAccumulatedRef.current = 0;
    setSwElapsedMs(0);
    setLaps([]);
  }

  const lapMetrics = useMemo(() => computeLapMetrics(laps), [laps]);
  const progressPct = totalMs > 0 ? Math.min(100, Math.max(0, (remainingMs / totalMs) * 100)) : 0;

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="timer-tool__tabs" role="tablist" aria-label={t("计时模式", "Timer modes")}>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "countdown"}
            className={`timer-tool__tab ${mode === "countdown" ? "timer-tool__tab--active" : ""}`.trim()}
            onClick={() => setMode("countdown")}
          >
            <Timer size={16} />
            {t("倒计时 / 番茄钟", "Countdown Timer")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "stopwatch"}
            className={`timer-tool__tab ${mode === "stopwatch" ? "timer-tool__tab--active" : ""}`.trim()}
            onClick={() => setMode("stopwatch")}
          >
            <Clock size={16} />
            {t("精确秒表计次", "Stopwatch & Laps")}
          </button>
        </div>

        {mode === "countdown" ? (
          <>
            <div className={`timer-tool__display-card ${cdFinished ? "timer-tool__display-card--done" : ""}`.trim()}>
              <div className="timer-tool__clock" aria-live="polite">
                {formatCountdownMs(remainingMs)}
              </div>
              <div className="timer-tool__progress-track" aria-hidden="true">
                <div className="timer-tool__progress-fill" style={{ width: `${progressPct}%` }} />
              </div>

              <div className="timer-tool__inputs">
                <Field label={t("时", "Hours")} htmlFor="cd-hours">
                  <Input
                    id="cd-hours"
                    type="number"
                    min={0}
                    max={99}
                    disabled={cdRunning}
                    value={hours}
                    onChange={(e) => applyDuration(e.target.value, minutes, seconds)}
                  />
                </Field>
                <Field label={t("分", "Minutes")} htmlFor="cd-minutes">
                  <Input
                    id="cd-minutes"
                    type="number"
                    min={0}
                    max={59}
                    disabled={cdRunning}
                    value={minutes}
                    onChange={(e) => applyDuration(hours, e.target.value, seconds)}
                  />
                </Field>
                <Field label={t("秒", "Seconds")} htmlFor="cd-seconds">
                  <Input
                    id="cd-seconds"
                    type="number"
                    min={0}
                    max={59}
                    disabled={cdRunning}
                    value={seconds}
                    onChange={(e) => applyDuration(hours, minutes, e.target.value)}
                  />
                </Field>
              </div>

              <div className="timer-tool__presets">
                {COUNTDOWN_PRESETS.map((preset) => (
                  <Button
                    key={preset.id}
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={cdRunning}
                    onClick={() => applyPreset(preset.seconds)}
                  >
                    {preset.label[langKey]}
                  </Button>
                ))}
              </div>

              <div className="button-row" style={{ justifyContent: "center" }}>
                <Button type="button" onClick={startOrPauseCountdown}>
                  {cdRunning ? <Pause size={16} /> : <Play size={16} />}
                  {cdRunning ? t("暂停", "Pause") : cdFinished ? t("重新开始", "Restart") : t("开始倒计时", "Start")}
                </Button>
                <Button type="button" variant="outline" onClick={resetCountdown}>
                  <RotateCcw size={16} />
                  {t("重置", "Reset")}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setSoundEnabled((prev) => !prev)}
                  title={t("结束提示音开关", "Toggle finish chime")}
                >
                  {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                  {soundEnabled ? t("提示音开", "Sound on") : t("已静音", "Muted")}
                </Button>
                <Button type="button" variant="ghost" onClick={playChime}>
                  <Bell size={16} />
                  {t("试听铃声", "Test chime")}
                </Button>
              </div>

              <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.8125rem", color: "var(--text-muted)" }}>
                <input type="checkbox" checked={syncTitle} onChange={(e) => setSyncTitle(e.target.checked)} />
                {t("在浏览器标签页标题显示实时时间", "Show live time in browser tab title")}
              </label>
            </div>
          </>
        ) : (
          <>
            <div className="timer-tool__display-card">
              <div className="timer-tool__clock" aria-live="polite">
                {formatStopwatchMs(swElapsedMs)}
              </div>

              <div className="button-row" style={{ justifyContent: "center" }}>
                <Button type="button" onClick={startOrPauseStopwatch}>
                  {swRunning ? <Pause size={16} /> : <Play size={16} />}
                  {swRunning ? t("暂停", "Pause") : swElapsedMs > 0 ? t("继续", "Resume") : t("开始计时", "Start")}
                </Button>
                <Button type="button" variant="outline" disabled={!swRunning && swElapsedMs === 0} onClick={recordLap}>
                  <Flag size={16} />
                  {t("计次", "Lap")}
                </Button>
                <Button type="button" variant="ghost" disabled={swElapsedMs === 0 && laps.length === 0} onClick={resetStopwatch}>
                  <RotateCcw size={16} />
                  {t("清零", "Reset")}
                </Button>
              </div>
            </div>

            {laps.length > 0 ? (
              <section className="local-tool__section">
                <div className="unit-converter__controls-row">
                  <h2>{t(`计次记录 (${laps.length})`, `Lap Records (${laps.length})`)}</h2>
                  <div className="button-row">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        copyText(exportLapsCsv(laps))
                          .then(() => toast(t("已复制计次 CSV", "Copied laps CSV"), "success"))
                          .catch(() => toast(t("复制失败", "Copy failed"), "error"))
                      }
                    >
                      <Copy size={14} />
                      {t("复制 CSV", "Copy CSV")}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => downloadTextFile("stopwatch-laps.csv", exportLapsCsv(laps), "text/csv;charset=utf-8")}
                    >
                      <Download size={14} />
                      {t("导出 CSV", "Download CSV")}
                    </Button>
                  </div>
                </div>
                <div className="local-tool__table-scroll">
                  <table className="local-tool__table">
                    <thead>
                      <tr>
                        <th>{t("次序", "Lap")}</th>
                        <th>{t("本圈用时", "Split")}</th>
                        <th>{t("累计时间", "Total")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lapMetrics.items.map((lap) => {
                        const cls =
                          lap.id === lapMetrics.fastestId
                            ? "timer-tool__lap-fastest"
                            : lap.id === lapMetrics.slowestId
                              ? "timer-tool__lap-slowest"
                              : "";
                        return (
                          <tr key={lap.id} className={cls}>
                            <td>
                              #{lap.index}
                              {lap.id === lapMetrics.fastestId ? ` (${t("最快", "Fastest")})` : ""}
                              {lap.id === lapMetrics.slowestId ? ` (${t("最慢", "Slowest")})` : ""}
                            </td>
                            <td>
                              <code>{formatStopwatchMs(lap.splitMs)}</code>
                            </td>
                            <td>
                              <code>{formatStopwatchMs(lap.totalMs)}</code>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            ) : null}
          </>
        )}

        <p className="local-tool__note">
          {t(
            "计时基于浏览器高精度单调时钟（performance.now()），切换标签页也不会累积误差；提示音由 Web Audio 本地合成。",
            "Timing uses monotonic performance.now() so switching tabs does not drift. Finish chimes are synthesized locally with Web Audio.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}
