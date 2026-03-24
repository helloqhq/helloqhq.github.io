import { useEffect, useMemo, useState } from "react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Field,
  Input,
  Select,
  StatGrid,
} from "../components/ui";
import { useToast } from "../components/toast";
import lamejsScriptUrl from "lamejs/lame.all.js?url";

const MP3_BITRATES = [96, 128, 160, 192, 256, 320];
const TARGET_SAMPLE_RATE = 44100;
let lamejsRuntimePromise;

function getBaseFileName(filename) {
  return String(filename || "video-audio").replace(/\.[^.]+$/, "") || "video-audio";
}

function buildMp3Name(filename) {
  return `${getBaseFileName(filename)}.mp3`;
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "-";
  }

  const units = ["B", "KB", "MB", "GB"];
  let size = bytes;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }

  const formatted = size >= 100 || unitIndex === 0 ? Math.round(size) : size.toFixed(1);
  return `${formatted} ${units[unitIndex]}`;
}

function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return "--:--";
  }

  const totalSeconds = Math.round(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  if (hours > 0) {
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function loadVideoMetadata(src) {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    video.src = src;

    video.onloadedmetadata = () => {
      resolve({
        duration: Number.isFinite(video.duration) ? video.duration : 0,
        width: video.videoWidth || 0,
        height: video.videoHeight || 0,
      });
      video.removeAttribute("src");
      video.load();
    };

    video.onerror = () => {
      reject(new Error("Unable to read video metadata."));
      video.removeAttribute("src");
      video.load();
    };
  });
}

function clampToInt16Sample(sample) {
  const normalized = Math.max(-1, Math.min(1, sample || 0));
  return normalized < 0 ? normalized * 0x8000 : normalized * 0x7fff;
}

function float32ToInt16(channelData) {
  const output = new Int16Array(channelData.length);
  for (let index = 0; index < channelData.length; index += 1) {
    output[index] = clampToInt16Sample(channelData[index]);
  }
  return output;
}

async function resampleAudioBuffer(audioBuffer, targetSampleRate) {
  if (!audioBuffer || audioBuffer.sampleRate === targetSampleRate) {
    return audioBuffer;
  }

  const OfflineContext = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OfflineContext) {
    return audioBuffer;
  }

  const renderedLength = Math.ceil(audioBuffer.duration * targetSampleRate);
  const offline = new OfflineContext(
    Math.min(audioBuffer.numberOfChannels, 2),
    renderedLength,
    targetSampleRate,
  );
  const source = offline.createBufferSource();
  source.buffer = audioBuffer;
  source.connect(offline.destination);
  source.start(0);
  return offline.startRendering();
}

async function loadLamejsRuntime() {
  if (typeof window === "undefined") {
    throw new Error("LameJS runtime requires a browser environment.");
  }

  if (window.lamejs?.Mp3Encoder) {
    return window.lamejs;
  }

  if (!lamejsRuntimePromise) {
    lamejsRuntimePromise = new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-lamejs-runtime="true"]');
      if (existing) {
        existing.remove();
      }

      const script = document.createElement("script");
      script.src = lamejsScriptUrl;
      script.async = true;
      script.dataset.lamejsRuntime = "true";
      script.onload = () => {
        if (window.lamejs?.Mp3Encoder) {
          resolve(window.lamejs);
          return;
        }
        reject(new Error("MP3 encoder runtime loaded without exposing Mp3Encoder."));
      };
      script.onerror = () => reject(new Error("Failed to load MP3 encoder runtime."));
      document.head.appendChild(script);
    }).catch((error) => {
      lamejsRuntimePromise = undefined;
      throw error;
    });
  }

  return lamejsRuntimePromise;
}

async function getMp3EncoderClass() {
  const runtime = await loadLamejsRuntime();
  return runtime?.Mp3Encoder;
}

async function encodeAudioBufferToMp3(audioBuffer, bitrate, onProgress) {
  const Mp3Encoder = await getMp3EncoderClass();
  if (!Mp3Encoder) {
    throw new Error("MP3 encoder is not available.");
  }

  const normalizedBuffer = await resampleAudioBuffer(audioBuffer, TARGET_SAMPLE_RATE);
  const channelCount = Math.min(normalizedBuffer.numberOfChannels || 1, 2);
  const leftChannel = float32ToInt16(normalizedBuffer.getChannelData(0));
  const rightChannel =
    channelCount > 1
      ? float32ToInt16(normalizedBuffer.getChannelData(1))
      : null;
  const encoder = new Mp3Encoder(channelCount, normalizedBuffer.sampleRate, bitrate);
  const blockSize = 1152;
  const chunks = [];

  for (let offset = 0; offset < leftChannel.length; offset += blockSize) {
    const leftChunk = leftChannel.subarray(offset, offset + blockSize);
    const encodedChunk =
      channelCount > 1
        ? encoder.encodeBuffer(leftChunk, rightChannel.subarray(offset, offset + blockSize))
        : encoder.encodeBuffer(leftChunk);
    if (encodedChunk.length) {
      chunks.push(encodedChunk);
    }

    if (onProgress && (offset === 0 || offset % (blockSize * 96) === 0 || offset + blockSize >= leftChannel.length)) {
      const ratio = Math.min(1, (offset + blockSize) / leftChannel.length);
      onProgress(Math.round(ratio * 100));
      await new Promise((resolve) => window.setTimeout(resolve, 0));
    }
  }

  const tailChunk = encoder.flush();
  if (tailChunk.length) {
    chunks.push(tailChunk);
  }

  return {
    blob: new Blob(chunks, { type: "audio/mpeg" }),
    sampleRate: normalizedBuffer.sampleRate,
    channels: channelCount,
    duration: normalizedBuffer.duration,
  };
}

export function MediaTools({ tool, language }) {
  const toast = useToast();
  const t = (zh, en) => (language === "en" ? en : zh);
  const [sourceFile, setSourceFile] = useState(null);
  const [sourceUrl, setSourceUrl] = useState("");
  const [sourceInfo, setSourceInfo] = useState(null);
  const [bitrate, setBitrate] = useState("192");
  const [resultUrl, setResultUrl] = useState("");
  const [resultName, setResultName] = useState("video-audio.mp3");
  const [resultInfo, setResultInfo] = useState(null);
  const [isConverting, setIsConverting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("");

  const browserSupported = typeof window !== "undefined" && Boolean(window.AudioContext || window.webkitAudioContext);
  const title = tool.id === "video-mp3" ? t("视频转 MP3", "Video to MP3") : tool.name[language];
  const description = t(
    "上传本地视频，在浏览器内提取音轨并编码为 MP3，不经过服务器。",
    "Upload a local video, extract its audio track, and encode it to MP3 entirely in the browser.",
  );

  const sourceStats = useMemo(() => {
    if (!sourceInfo) {
      return [];
    }

    return [
      { label: t("视频时长", "Duration"), value: formatDuration(sourceInfo.duration) },
      { label: t("视频尺寸", "Resolution"), value: sourceInfo.width && sourceInfo.height ? `${sourceInfo.width} × ${sourceInfo.height}` : "-" },
      { label: t("源文件大小", "Source size"), value: formatBytes(sourceInfo.size) },
    ];
  }, [language, sourceInfo]);

  const resultStats = useMemo(() => {
    if (!resultInfo) {
      return [];
    }

    return [
      { label: "MP3", value: `${resultInfo.bitrate} kbps` },
      { label: t("音频时长", "Audio duration"), value: formatDuration(resultInfo.duration) },
      { label: t("导出大小", "Export size"), value: formatBytes(resultInfo.size) },
      { label: t("采样率", "Sample rate"), value: `${Math.round(resultInfo.sampleRate / 1000)} kHz` },
      { label: t("声道", "Channels"), value: String(resultInfo.channels) },
    ];
  }, [language, resultInfo]);

  useEffect(() => {
    return () => {
      if (sourceUrl) {
        URL.revokeObjectURL(sourceUrl);
      }
    };
  }, [sourceUrl]);

  useEffect(() => {
    return () => {
      if (resultUrl) {
        URL.revokeObjectURL(resultUrl);
      }
    };
  }, [resultUrl]);

  async function handleVideoChange(event) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    event.target.value = "";

    const nextSourceUrl = URL.createObjectURL(file);
    let metadata = {
      duration: 0,
      width: 0,
      height: 0,
    };

    try {
      metadata = await loadVideoMetadata(nextSourceUrl);
    } catch {
      // Metadata preview can fail for some containers even if decode still works.
    }

    if (sourceUrl) {
      URL.revokeObjectURL(sourceUrl);
    }
    if (resultUrl) {
      URL.revokeObjectURL(resultUrl);
    }

    setSourceFile(file);
    setSourceUrl(nextSourceUrl);
    setSourceInfo({
      name: file.name,
      size: file.size,
      type: file.type || "video/*",
      ...metadata,
    });
    setResultUrl("");
    setResultInfo(null);
    setResultName(buildMp3Name(file.name));
    setProgress(0);
    setStatus(t("视频已就绪，可开始提取音轨。", "Video is ready. You can start extracting the audio."));
    toast(t("视频已加载", "Video loaded"), "success");
  }

  function clearAll() {
    if (sourceUrl) {
      URL.revokeObjectURL(sourceUrl);
    }
    if (resultUrl) {
      URL.revokeObjectURL(resultUrl);
    }

    setSourceFile(null);
    setSourceUrl("");
    setSourceInfo(null);
    setResultUrl("");
    setResultInfo(null);
    setResultName("video-audio.mp3");
    setProgress(0);
    setStatus("");
  }

  async function handleConvert() {
    if (!sourceFile) {
      toast(t("请先上传视频文件", "Upload a video file first"), "error");
      return;
    }

    if (!browserSupported) {
      toast(t("当前浏览器不支持本地音频解码", "This browser does not support local audio decoding"), "error");
      return;
    }

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    const audioContext = new AudioContextClass();

    try {
      setIsConverting(true);
      setProgress(3);
      setStatus(t("正在读取视频文件…", "Reading the video file..."));
      const arrayBuffer = await sourceFile.arrayBuffer();

      setProgress(18);
      setStatus(t("正在解码音轨…", "Decoding the audio track..."));
      const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

      setProgress(40);
      setStatus(t("正在编码 MP3…", "Encoding the MP3 file..."));
      const encoded = await encodeAudioBufferToMp3(audioBuffer, Number(bitrate), (value) => {
        setProgress(Math.max(40, value));
      });

      const nextResultUrl = URL.createObjectURL(encoded.blob);
      if (resultUrl) {
        URL.revokeObjectURL(resultUrl);
      }

      setResultUrl(nextResultUrl);
      setResultInfo({
        bitrate: Number(bitrate),
        channels: encoded.channels,
        duration: encoded.duration,
        sampleRate: encoded.sampleRate,
        size: encoded.blob.size,
      });
      setProgress(100);
      setStatus(t("转换完成，可直接试听或下载 MP3。", "Conversion finished. Preview or download the MP3 now."));
      toast(t("MP3 已生成", "MP3 created"), "success");
    } catch (error) {
      setProgress(0);
      setStatus(t("转换失败，请尝试更换视频格式或减小文件大小。", "Conversion failed. Try another video format or a smaller file."));
      toast(
        error?.message || t("转换失败，请重试", "Conversion failed. Please try again."),
        "error",
      );
    } finally {
      setIsConverting(false);
      Promise.resolve(audioContext.close()).catch(() => {});
    }
  }

  function handleDownload() {
    if (!resultUrl) {
      return;
    }

    const link = document.createElement("a");
    link.href = resultUrl;
    link.download = resultName.trim() || buildMp3Name(sourceFile?.name);
    link.click();
  }

  if (tool.id !== "video-mp3") {
    return null;
  }

  return (
    <Card className="card--media-tool">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="media-tool tool-seo">
        <div className="media-tool__badges">
          <Badge tone="success">{t("本地处理", "Local processing")}</Badge>
          <Badge>{t("支持 MP4 / WebM / MOV", "Works with MP4 / WebM / MOV")}</Badge>
          <Badge>{t("导出 MP3", "Exports MP3")}</Badge>
        </div>

        <div className="media-tool__layout">
          <div className="media-tool__panel">
            <Field
              label={t("上传视频", "Upload video")}
              hint={t("文件不会离开浏览器，转换速度取决于设备性能。", "Files stay in the browser. Speed depends on your device.")}
            >
              <Input type="file" accept="video/*" onChange={handleVideoChange} />
            </Field>

            {sourceInfo ? (
              <div className="media-tool__file-card">
                <div className="media-tool__file-name">{sourceInfo.name}</div>
                <div className="media-tool__file-meta">
                  <span>{sourceInfo.type}</span>
                  <span>{formatBytes(sourceInfo.size)}</span>
                  <span>{formatDuration(sourceInfo.duration)}</span>
                </div>
              </div>
            ) : (
              <div className="media-tool__empty">
                <p>{t("上传一个本地视频文件，然后提取为 MP3。", "Upload a local video file, then extract it as MP3.")}</p>
              </div>
            )}

            <div className="two-column">
              <Field label={t("导出码率", "Bitrate")}>
                <Select value={bitrate} onChange={(event) => setBitrate(event.target.value)}>
                  {MP3_BITRATES.map((item) => (
                    <option key={item} value={item}>
                      {item} kbps
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={t("导出文件名", "Output name")}>
                <Input
                  value={resultName}
                  onChange={(event) => setResultName(event.target.value)}
                  placeholder="video-audio.mp3"
                />
              </Field>
            </div>

            <div className="button-row">
              <Button onClick={handleConvert} disabled={!sourceFile || isConverting}>
                {isConverting ? t("转换中…", "Converting...") : t("提取并转为 MP3", "Extract to MP3")}
              </Button>
              <Button variant="secondary" onClick={handleDownload} disabled={!resultUrl || isConverting}>
                {t("下载 MP3", "Download MP3")}
              </Button>
              <Button variant="outline" onClick={clearAll} disabled={isConverting}>
                {t("清空", "Clear")}
              </Button>
            </div>

            <div className="media-tool__progress-card">
              <div className="media-tool__progress-head">
                <strong>{t("处理进度", "Processing status")}</strong>
                <span>{progress}%</span>
              </div>
              <div className="media-tool__progress-track" aria-hidden="true">
                <span className="media-tool__progress-bar" style={{ width: `${progress}%` }} />
              </div>
              <p>{status || t("等待上传视频文件。", "Waiting for a video file.")}</p>
            </div>
          </div>

          <div className="media-tool__panel media-tool__panel--preview">
            <div className="media-tool__stack">
              <div className="media-tool__preview-block">
                <h3>{t("视频预览", "Video preview")}</h3>
                {sourceUrl ? (
                  <video className="media-tool__video" controls playsInline src={sourceUrl} />
                ) : (
                  <div className="media-tool__placeholder">
                    <p>{t("视频上传后会显示在这里。", "The uploaded video will appear here.")}</p>
                  </div>
                )}
              </div>

              <div className="media-tool__preview-block">
                <h3>{t("MP3 预览", "MP3 preview")}</h3>
                {resultUrl ? (
                  <audio className="media-tool__audio" controls src={resultUrl} />
                ) : (
                  <div className="media-tool__placeholder media-tool__placeholder--compact">
                    <p>{t("转换完成后可在这里试听。", "Preview the extracted MP3 here after conversion.")}</p>
                  </div>
                )}
              </div>
            </div>

            {sourceStats.length ? <StatGrid items={sourceStats} /> : null}
            {resultStats.length ? <StatGrid items={resultStats} /> : null}
          </div>
        </div>

        <div className="media-tool__notes">
          <p>
            <strong>{t("说明：", "Note: ")}</strong>
            {t(
              "此工具在浏览器内读取视频并提取音轨，不会把源文件上传到服务器。",
              "This tool reads the video and extracts its audio track entirely in the browser without uploading the source file.",
            )}
          </p>
          <p>
            <strong>{t("兼容性：", "Compatibility: ")}</strong>
            {browserSupported
              ? t(
                  "如果视频编码格式无法被当前浏览器解码，转换可能失败。优先使用 MP4（H.264/AAC）或 WebM 文件。",
                  "If the browser cannot decode the video's codec, conversion may fail. MP4 (H.264/AAC) and WebM files are the most reliable choices.",
                )
              : t(
                  "当前浏览器缺少本地音频解码能力，建议在最新版 Chrome、Edge 或 Safari 中使用。",
                  "This browser lacks the required local audio decoding support. Use the latest Chrome, Edge, or Safari.",
                )}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
