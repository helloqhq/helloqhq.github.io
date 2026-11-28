import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRightLeft,
  BookOpen,
  Copy,
  Download,
  Eraser,
  FlaskConical,
  Play,
  Square,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Button, Card, CardContent, Field, Select, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import { MORSE_MAP, buildMorseTimeline, decodeMorse, encodeMorse } from "../lib/morse.js";
import "./local-tools.css";
import "./chinese-text-tools.css";
import "./morse-tool.css";

const MAX_LENGTH = 20000;
const MAX_PLAY_LETTERS = 500;
const HAN_PATTERN = /\p{Script=Han}/u;
const EXAMPLE = "SOS 你好世界 2026";
const CODE_TO_CHAR = new Map(Object.entries(MORSE_MAP).map(([char, code]) => [code, char]));
const CJK_PUNCTUATION = {
  "，": ",", "。": ".", "！": "!", "？": "?", "：": ":", "；": ";", "、": ",",
  "（": "(", "）": ")", "“": '"', "”": '"', "‘": "'", "’": "'", "—": "-",
  "…": "...", "《": "(", "》": ")", "【": "(", "】": ")",
};

function normalizeCjkPunctuation(text) {
  return text.replace(/[，。！？：；、（）“”‘’—…《》【】]/g, (char) => CJK_PUNCTUATION[char] || char);
}

export function MorseTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const [input, setInput] = useState("");
  const [direction, setDirection] = useState("encode");
  const [chineseMode, setChineseMode] = useState("pinyin");
  const [wordSeparator, setWordSeparator] = useState("/");
  const [onUnsupported, setOnUnsupported] = useState("error");
  const [onUnknown, setOnUnknown] = useState("error");
  const [showTable, setShowTable] = useState(false);
  const [result, setResult] = useState({ output: "", error: "" });
  const [wpm, setWpm] = useState(18);
  const [frequency, setFrequency] = useState(650);
  const [volume, setVolume] = useState(70);
  const [playing, setPlaying] = useState(false);
  const [activeLetter, setActiveLetter] = useState(-1);
  const audioRef = useRef(null);
  const lastVolumeRef = useRef(70);

  const encode = direction === "encode";

  useEffect(() => {
    let cancelled = false;
    async function compute() {
      if (!input.trim()) {
        setResult({ output: "", error: "" });
        return;
      }
      if (input.length > MAX_LENGTH) {
        setResult({ output: "", error: t("内容超过 20,000 字符，请分段转换。", "Input exceeds 20,000 characters. Convert in smaller parts.") });
        return;
      }
      try {
        let output;
        if (encode) {
          let text = input;
          if (chineseMode === "pinyin" && HAN_PATTERN.test(input)) {
            const { pinyin } = await import("pinyin-pro");
            text = normalizeCjkPunctuation(pinyin(input, { toneType: "none", nonZh: "consecutive" }));
          } else if (chineseMode === "ignore") {
            text = input.replace(/\p{Script=Han}/gu, "");
          }
          output = encodeMorse(text, { wordSeparator, onUnsupported });
        } else {
          output = decodeMorse(input, { onUnknown });
        }
        if (!cancelled) setResult({ output, error: "" });
      } catch (error) {
        if (!cancelled) setResult({ output: "", error: error.message });
      }
    }
    compute();
    return () => {
      cancelled = true;
    };
  }, [input, encode, chineseMode, wordSeparator, onUnsupported, onUnknown, language]);

  const timeline = useMemo(() => {
    if (!encode || !result.output) return null;
    return buildMorseTimeline(result.output, wpm);
  }, [encode, result.output, wpm]);

  const displayWords = useMemo(() => {
    if (!encode || !result.output) return [];
    let letterIndex = 0;
    return result.output
      .split(/\s*\/\s*|\s{3,}/)
      .filter(Boolean)
      .map((word) =>
        word.split(/\s+/).filter(Boolean).map((code) => ({
          code,
          char: CODE_TO_CHAR.get(code) || "?",
          letterIndex: letterIndex++,
        })),
      );
  }, [encode, result.output]);

  function stopPlayback() {
    const session = audioRef.current;
    if (session) {
      cancelAnimationFrame(session.raf);
      session.ctx.close().catch(() => {});
      audioRef.current = null;
    }
    setPlaying(false);
    setActiveLetter(-1);
  }

  useEffect(() => stopPlayback, []);
  useEffect(() => {
    stopPlayback();
  }, [result.output, direction]);

  async function play() {
    if (playing) {
      stopPlayback();
      return;
    }
    if (!timeline || !timeline.events.length || timeline.letters.length > MAX_PLAY_LETTERS) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      toast(t("当前浏览器不支持音频播放。", "Audio playback is not supported in this browser."), "error");
      return;
    }
    const ctx = new AudioContextClass();
    await ctx.resume();
    const osc = ctx.createOscillator();
    const envelope = ctx.createGain();
    const master = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = frequency;
    envelope.gain.value = 0;
    master.gain.value = (volume / 100) * 0.5;
    osc.connect(envelope);
    envelope.connect(master);
    master.connect(ctx.destination);
    const t0 = ctx.currentTime + 0.08;
    const ramp = 0.005;
    for (const event of timeline.events) {
      const start = t0 + event.start / 1000;
      const end = start + event.duration / 1000;
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(1, start + ramp);
      envelope.gain.setValueAtTime(1, Math.max(start + ramp, end - ramp));
      envelope.gain.linearRampToValueAtTime(0, end);
    }
    osc.start(t0);
    osc.stop(t0 + timeline.duration / 1000 + 0.1);
    const session = { ctx, osc, master, raf: 0 };
    audioRef.current = session;
    setPlaying(true);
    const tick = () => {
      if (audioRef.current !== session) return;
      const elapsed = (ctx.currentTime - t0) * 1000;
      if (elapsed >= timeline.duration + 120) {
        stopPlayback();
        return;
      }
      const letter = timeline.letters.find(
        (item) => elapsed >= item.start - 60 && elapsed <= item.end + 150,
      );
      setActiveLetter(letter ? letter.letterIndex : -1);
      session.raf = requestAnimationFrame(tick);
    };
    session.raf = requestAnimationFrame(tick);
  }

  useEffect(() => {
    const session = audioRef.current;
    if (session) session.osc.frequency.value = frequency;
  }, [frequency]);
  useEffect(() => {
    const session = audioRef.current;
    if (session) session.master.gain.value = (volume / 100) * 0.5;
    if (volume > 0) lastVolumeRef.current = volume;
  }, [volume]);

  function toggleMute() {
    setVolume((previous) => (previous > 0 ? 0 : lastVolumeRef.current || 70));
  }

  function swap() {
    if (!result.output) return;
    stopPlayback();
    setInput(result.output);
    setDirection((previous) => (previous === "encode" ? "decode" : "encode"));
  }

  async function copy() {
    try {
      await copyText(result.output);
      toast(t("已复制结果", "Result copied"), "success");
    } catch {
      toast(t("复制失败，请手动复制。", "Copy failed. Please copy manually."), "error");
    }
  }

  const playTooLong = Boolean(timeline && timeline.letters.length > MAX_PLAY_LETTERS);

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="local-tool__controls">
          <Field label={t("转换方向", "Direction")} htmlFor="morse-direction">
            <Select id="morse-direction" value={direction} onChange={(e) => setDirection(e.target.value)}>
              <option value="encode">{t("文本 → 摩斯密码", "Text → Morse code")}</option>
              <option value="decode">{t("摩斯密码 → 文本", "Morse code → Text")}</option>
            </Select>
          </Field>
          {encode ? (
            <>
              <Field
                label={t("中文处理", "Chinese text")}
                hint={t("摩斯电码不含汉字，可先转拼音。", "Morse has no Han characters; convert via pinyin.")}
              >
                <Select value={chineseMode} onChange={(e) => setChineseMode(e.target.value)}>
                  <option value="pinyin">{t("转拼音后编码（无声调）", "Encode via pinyin (no tones)")}</option>
                  <option value="ignore">{t("忽略汉字", "Ignore Han characters")}</option>
                </Select>
              </Field>
              <Field label={t("单词分隔", "Word separator")} htmlFor="morse-separator">
                <Select id="morse-separator" value={wordSeparator} onChange={(e) => setWordSeparator(e.target.value)}>
                  <option value="/">{t("斜杠 /（推荐）", "Slash / (recommended)")}</option>
                  <option value="spaces">{t("三个空格", "Three spaces")}</option>
                </Select>
              </Field>
            </>
          ) : (
            <Field
              label={t("未知电码", "Unknown codes")}
              hint={t("支持 · • * 作点，— – 作划。", "Accepts · • * as dots and — – as dashes.")}
            >
              <Select value={onUnknown} onChange={(e) => setOnUnknown(e.target.value)}>
                <option value="error">{t("报错提示", "Report an error")}</option>
                <option value="placeholder">{t("替换为 ?", "Replace with ?")}</option>
              </Select>
            </Field>
          )}
        </div>
        {encode && (
          <div className="local-tool__controls">
            <Field label={t("不支持的字符", "Unsupported characters")} htmlFor="morse-unsupported">
              <Select id="morse-unsupported" value={onUnsupported} onChange={(e) => setOnUnsupported(e.target.value)}>
                <option value="error">{t("报错提示", "Report an error")}</option>
                <option value="skip">{t("跳过", "Skip")}</option>
              </Select>
            </Field>
          </div>
        )}
        <div className="button-row">
          <Button variant="outline" disabled={!result.output} onClick={swap}>
            <ArrowRightLeft size={16} />
            {t("交换并反向转换", "Swap & convert back")}
          </Button>
          <Button variant="outline" onClick={() => setInput(encode ? EXAMPLE : "... --- ... / .... . .-.. .-.. ---")}>
            <FlaskConical size={16} />
            {t("示例", "Example")}
          </Button>
          <Button variant="ghost" onClick={() => setInput("")}>
            <Eraser size={16} />
            {t("清空", "Clear")}
          </Button>
        </div>
        <p
          role="status"
          className={result.error ? "local-tool__error" : result.output ? "local-tool__success" : "local-tool__note"}
        >
          {result.error
            ? result.error
            : result.output
              ? t("转换完成，可复制、下载或试听。", "Converted. Copy, download or listen to the result.")
              : t(
                  "输入文本或摩斯电码，实时互转。字母间用空格分隔，单词间用 / 分隔。",
                  "Type text or Morse code for live conversion. Letters are separated by spaces, words by /.",
                )}
        </p>
        <div className="local-tool__editors">
          <Field label={encode ? t("文本输入", "Text input") : t("摩斯电码输入", "Morse input")} htmlFor="morse-input">
            <Textarea
              id="morse-input"
              className="cn-tools__textarea"
              mono={!encode}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={encode ? t("输入字母、数字或中文…", "Type letters, digits or Chinese…") : t("输入摩斯电码，如 ... --- ...", "Type Morse code, e.g. ... --- ...")}
            />
          </Field>
          <Field label={t("转换结果（只读）", "Result (read only)")} htmlFor="morse-output">
            <Textarea
              id="morse-output"
              className="cn-tools__textarea"
              mono={encode}
              value={result.output}
              readOnly
              placeholder={t("转换结果将显示在这里", "Converted output appears here")}
            />
          </Field>
        </div>
        {encode && result.output && (
          <div className="local-tool__section">
            <h2>{t("试听电码", "Listen to the code")}</h2>
            <div className="local-tool__controls">
              <Field label={t(`速度：${wpm} WPM`, `Speed: ${wpm} WPM`)} htmlFor="morse-wpm">
                <input
                  id="morse-wpm"
                  className="morse-tool__slider"
                  type="range"
                  min={5}
                  max={40}
                  step={1}
                  value={wpm}
                  onChange={(e) => {
                    stopPlayback();
                    setWpm(Number(e.target.value));
                  }}
                />
              </Field>
              <Field label={t(`音调：${frequency} Hz`, `Tone: ${frequency} Hz`)} htmlFor="morse-frequency">
                <input
                  id="morse-frequency"
                  className="morse-tool__slider"
                  type="range"
                  min={400}
                  max={1000}
                  step={10}
                  value={frequency}
                  onChange={(e) => setFrequency(Number(e.target.value))}
                />
              </Field>
              <Field label={t(`音量：${volume}%`, `Volume: ${volume}%`)} htmlFor="morse-volume">
                <input
                  id="morse-volume"
                  className="morse-tool__slider"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                />
              </Field>
            </div>
            <div className="button-row">
              <Button disabled={playTooLong} onClick={play}>
                {playing ? <Square size={16} /> : <Play size={16} />}
                {playing ? t("停止", "Stop") : t("播放", "Play")}
              </Button>
              <Button variant="outline" onClick={toggleMute}>
                {volume > 0 ? <Volume2 size={16} /> : <VolumeX size={16} />}
                {volume > 0 ? t("静音", "Mute") : t("取消静音", "Unmute")}
              </Button>
            </div>
            {playTooLong ? (
              <p className="local-tool__note">
                {t(
                  `超过 ${MAX_PLAY_LETTERS} 个字母的电码不提供试听，请分段播放。`,
                  `Playback is limited to ${MAX_PLAY_LETTERS} letters. Split longer code into parts.`,
                )}
              </p>
            ) : (
              <div className="morse-tool__chips" aria-live="off">
                {displayWords.map((word, wordIndex) => (
                  <span className="morse-tool__word" key={wordIndex}>
                    {word.map((letter) => (
                      <span
                        className={`morse-tool__chip${playing && activeLetter === letter.letterIndex ? " morse-tool__chip--active" : ""}`}
                        key={letter.letterIndex}
                      >
                        <span className="morse-tool__chip-char">{letter.char}</span>
                        <span className="morse-tool__chip-code">{letter.code}</span>
                      </span>
                    ))}
                    {wordIndex < displayWords.length - 1 && <span className="morse-tool__gap">/</span>}
                  </span>
                ))}
              </div>
            )}
            <p className="local-tool__note">
              {t(
                "按国际标准时序播放：点 1 单位、划 3 单位、字母间隔 3 单位、单词间隔 7 单位。播放时高亮当前字母。",
                "Plays with standard timing: dot 1 unit, dash 3 units, letter gap 3 units, word gap 7 units. The current letter is highlighted during playback.",
              )}
            </p>
          </div>
        )}
        <div className="button-row">
          <Button variant="outline" disabled={!result.output} onClick={copy}>
            <Copy size={16} />
            {t("复制结果", "Copy result")}
          </Button>
          <Button
            variant="outline"
            disabled={!result.output}
            onClick={() => downloadTextFile("morse-code.txt", result.output, "text/plain;charset=utf-8")}
          >
            <Download size={16} />
            {t("下载 TXT", "Download TXT")}
          </Button>
          <Button variant="outline" onClick={() => setShowTable((value) => !value)}>
            <BookOpen size={16} />
            {showTable ? t("收起对照表", "Hide reference") : t("摩斯电码对照表", "Morse reference")}
          </Button>
        </div>
        {showTable && (
          <div className="local-tool__section">
            <h2>{t("国际摩斯电码对照表", "International Morse code reference")}</h2>
            <div className="cn-tools__pinyin-grid morse-tool__table">
              {Object.entries(MORSE_MAP).map(([char, code]) => (
                <span className="cn-tools__pinyin-cell" key={char}>
                  <span className="cn-tools__pinyin-char">{char}</span>
                  <span className="cn-tools__pinyin-value">{code}</span>
                </span>
              ))}
            </div>
          </div>
        )}
        <p className="local-tool__note">
          {t(
            "采用国际电信联盟（ITU）国际摩斯电码，覆盖 A-Z、0-9 与常用标点。中文按无声调拼音编码（如“你好”→ NI HAO），多音字按词组语境匹配；解码结果为字母大写。所有转换与音频均在浏览器本地完成，不上传内容。",
            "Uses ITU International Morse code covering A-Z, 0-9 and common punctuation. Chinese is encoded via toneless pinyin (你好 → NI HAO) with phrase-context polyphone handling; decoded text is uppercase. Conversion and audio run entirely in your browser.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}