import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, RefreshCw } from "lucide-react";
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
  StatGrid,
  Textarea,
} from "../components/ui";
import { useToast } from "../components/toast";
import {
  copyText,
  downloadDataUrl,
  generatePassword,
} from "../lib/tool-utils";

const PASSWORD_BATCH_SIZE = 2;

function clampPasswordLength(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return 16;
  }
  return Math.min(64, Math.max(4, Math.round(parsed)));
}

export function GeneratorTools({ tool, language }) {
  const toast = useToast();
  const [text, setText] = useState("https://utool.top");
  const [output, setOutput] = useState("");
  const [passwordOutputs, setPasswordOutputs] = useState([]);
  const [length, setLength] = useState(16);
  const [passwordOptions, setPasswordOptions] = useState({
    uppercase: true,
    lowercase: true,
    numbers: true,
    symbols: true,
  });
  const [count, setCount] = useState(5);
  const [qrUrl, setQrUrl] = useState("");
  const t = (zh, en) => (language === "en" ? en : zh);

  const passwordOptionItems = useMemo(
    () => [
      {
        key: "uppercase",
        label: t("包含大写字母 (A-Z)", "Include uppercase letters (A-Z)"),
      },
      {
        key: "lowercase",
        label: t("包含小写字母 (a-z)", "Include lowercase letters (a-z)"),
      },
      {
        key: "numbers",
        label: t("包含数字 (0-9)", "Include numbers (0-9)"),
      },
      {
        key: "symbols",
        label: t("包含符号 (!@#$%...)", "Include symbols (!@#$%...)"),
      },
    ],
    [language],
  );

  const passwordSliderProgress = `${((length - 4) / 60) * 100}%`;

  function generatePasswordBatch() {
    return Array.from({ length: PASSWORD_BATCH_SIZE }, () =>
      generatePassword({ length, ...passwordOptions }),
    );
  }

  useEffect(() => {
    if (tool.id !== "qrcode") {
      return undefined;
    }
    QRCode.toDataURL(text || " ", {
      margin: 1,
      width: 280,
      color: {
        dark: "#0f172a",
        light: "#ffffff",
      },
    })
      .then(setQrUrl)
      .catch(() => setQrUrl(""));
    return undefined;
  }, [text, tool.id]);

  useEffect(() => {
    if (tool.id !== "password") {
      return undefined;
    }

    try {
      setPasswordOutputs(generatePasswordBatch());
    } catch {
      setPasswordOutputs([]);
    }

    return undefined;
  }, [tool.id]);

  function createPasswordOutput() {
    try {
      setPasswordOutputs(generatePasswordBatch());
      toast(t("已生成 2 组密码", "Generated 2 passwords"), "success");
    } catch (error) {
      toast(error.message || t("密码生成失败", "Password generation failed"), "error");
    }
  }

  function createUuids() {
    const uuids = Array.from({ length: count }, () => crypto.randomUUID()).join("\n");
    setOutput(uuids);
    toast(t("UUID 已生成", "UUIDs generated"), "success");
  }

  function handleCopyPassword(value) {
    if (!value) {
      return;
    }

    copyText(value)
      .then(() => toast(t("密码已复制", "Password copied"), "success"))
      .catch(() => toast(t("复制失败", "Copy failed"), "error"));
  }

  function togglePasswordOption(key) {
    const enabledCount = Object.values(passwordOptions).filter(Boolean).length;
    if (passwordOptions[key] && enabledCount === 1) {
      toast(t("至少保留一种字符类型", "Keep at least one character type"), "warning");
      return;
    }

    setPasswordOptions((current) => ({ ...current, [key]: !current[key] }));
  }

  const generatorCardTitle =
    tool.id === "password"
      ? t("密码生成器", "Password Generator")
      : tool.name[language];

  const generatorDescription =
    tool.id === "password"
      ? t(
          "同时生成 2 组安全的随机密码",
          "Generate 2 secure random passwords at once",
        )
      : tool.id === "uuid"
        ? t(
            "批量生成标准 UUID，适合测试数据、接口调试与占位标识场景。",
            "Generate UUID batches for fixtures, API testing and placeholder identifiers.",
          )
        : t(
            "生成类工具用于快速创建密码、UUID 与二维码，适合测试数据或分享场景。",
            "Create passwords, UUIDs and QR codes for test data, demos or quick sharing flows.",
          );

  return (
    <Card className={tool.id === "password" ? "password-card" : ""}>
      <CardHeader>
        <CardTitle>{generatorCardTitle}</CardTitle>
        <CardDescription>{generatorDescription}</CardDescription>
      </CardHeader>
      <CardContent className={`tool-seo ${tool.id === "password" ? "password-card__content" : ""}`.trim()}>
        {tool.id === "password" ? (
          <div className="password-tool">
            <div className="password-tool__section">
              <div className="password-tool__label">
                {t("密码长度", "Password length")}: {length}
              </div>
              <input
                className="password-slider__input"
                type="range"
                min="4"
                max="64"
                step="1"
                value={length}
                style={{ "--password-slider-progress": passwordSliderProgress }}
                onChange={(event) => setLength(clampPasswordLength(event.target.value))}
              />
            </div>

            <div className="password-checklist">
              {passwordOptionItems.map((item) => {
                const enabled = passwordOptions[item.key];
                return (
                  <label
                    key={item.key}
                    className={`password-check ${enabled ? "password-check--active" : ""}`}
                  >
                    <input
                      className="password-check__input"
                      type="checkbox"
                      checked={enabled}
                      onChange={() => togglePasswordOption(item.key)}
                    />
                    <span className="password-check__box" aria-hidden="true">
                      {enabled ? <Check size={12} strokeWidth={3} /> : null}
                    </span>
                    <span className="password-check__label">{item.label}</span>
                  </label>
                );
              })}
            </div>

            <Button className="password-tool__generate" onClick={() => createPasswordOutput()}>
              <RefreshCw size={16} />
              {t("生成 2 组密码", "Generate 2 passwords")}
            </Button>

            <div className="password-result">
              <div className="password-tool__label">{t("生成的密码", "Generated passwords")}</div>
              {Array.from({ length: PASSWORD_BATCH_SIZE }, (_, index) => {
                const value = passwordOutputs[index] || "";
                const label = t(`第 ${index + 1} 组`, `Password ${index + 1}`);
                return (
                  <div key={label} className="password-result__group">
                    <div className="password-result__meta">{label}</div>
                    <div className="password-result__row">
                      <div className="password-result__value">
                        {value || t("点击按钮生成密码", "Generate a password")}
                      </div>
                      <Button
                        variant="outline"
                        size="icon"
                        className="password-result__copy"
                        onClick={() => handleCopyPassword(value)}
                        disabled={!value}
                        title={t(`复制第 ${index + 1} 组密码`, `Copy password ${index + 1}`)}
                      >
                        <Copy size={16} />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        {tool.id === "uuid" ? (
          <>
            <Field label={t("生成数量", "Count")}>
              <Input
                type="number"
                min="1"
                max="100"
                value={count}
                onChange={(event) => setCount(Number(event.target.value))}
              />
            </Field>
            <Button onClick={createUuids}>{t("生成 UUID", "Generate UUIDs")}</Button>
          </>
        ) : null}

        {tool.id === "qrcode" ? (
          <>
            <Field label={t("二维码内容", "QR content")}>
              <Textarea value={text} onChange={(event) => setText(event.target.value)} />
            </Field>
            {qrUrl ? (
              <div className="two-column">
                <div className="canvas-wrap">
                  <img src={qrUrl} alt="QR code" />
                </div>
                <Card className="card">
                  <CardContent>
                    <StatGrid
                      items={[
                        { label: t("字符", "Characters"), value: text.length },
                        { label: t("格式", "Format"), value: "PNG" },
                      ]}
                    />
                    <div className="button-row" style={{ marginTop: 16 }}>
                      <Button variant="outline" onClick={() => downloadDataUrl("qrcode.png", qrUrl)}>
                        {t("下载 PNG", "Download PNG")}
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() =>
                          copyText(text)
                            .then(() => toast(t("内容已复制", "Content copied"), "success"))
                            .catch(() => toast(t("复制失败", "Copy failed"), "error"))
                        }
                      >
                        {t("复制内容", "Copy content")}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <Badge tone="warning">{t("请输入内容以生成二维码", "Enter text to generate a QR code")}</Badge>
            )}
          </>
        ) : null}

        {tool.id !== "qrcode" && tool.id !== "password" ? (
          <Field label={t("输出结果", "Output")}>
            <Textarea value={output} readOnly />
          </Field>
        ) : null}
      </CardContent>
    </Card>
  );
}
