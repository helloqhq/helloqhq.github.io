import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { Copy, RefreshCw, Sparkles } from "lucide-react";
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
  estimatePasswordEntropy,
  generatePassword,
  getPasswordCharacterPools,
  getPasswordCharsetSize,
} from "../lib/tool-utils";

const PASSWORD_LENGTH_PRESETS = [12, 16, 24, 32];

function clampPasswordLength(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return 16;
  }
  return Math.min(64, Math.max(4, Math.round(parsed)));
}

function createPasswordBatch(settings, amount = 4) {
  const uniquePasswords = new Set();
  let attempts = 0;

  while (uniquePasswords.size < amount && attempts < amount * 8) {
    uniquePasswords.add(generatePassword(settings));
    attempts += 1;
  }

  const [primary = "", ...suggestions] = Array.from(uniquePasswords);
  return { primary, suggestions };
}

export function GeneratorTools({ tool, language }) {
  const toast = useToast();
  const [text, setText] = useState("https://utool.top");
  const [output, setOutput] = useState("");
  const [length, setLength] = useState(16);
  const [passwordOptions, setPasswordOptions] = useState({
    uppercase: true,
    lowercase: true,
    numbers: true,
    symbols: true,
  });
  const [passwordSuggestions, setPasswordSuggestions] = useState([]);
  const [count, setCount] = useState(5);
  const [qrUrl, setQrUrl] = useState("");
  const t = (zh, en) => (language === "en" ? en : zh);

  const passwordOptionItems = useMemo(
    () => [
      {
        key: "uppercase",
        label: t("大写字母", "Uppercase"),
        description: t("适合后台口令与团队规范。", "Add stronger variation with A-Z."),
        sample: "A B C",
      },
      {
        key: "lowercase",
        label: t("小写字母", "Lowercase"),
        description: t("保留自然可读性与输入效率。", "Keep the password easier to read."),
        sample: "a b c",
      },
      {
        key: "numbers",
        label: t("数字", "Numbers"),
        description: t("增加常用口令组合空间。", "Include 0-9 for broader combinations."),
        sample: "0 1 2",
      },
      {
        key: "symbols",
        label: t("符号", "Symbols"),
        description: t("适合需要更高复杂度的场景。", "Use punctuation for higher complexity."),
        sample: "! @ #",
      },
    ],
    [language],
  );

  const selectedPasswordPools = useMemo(
    () => getPasswordCharacterPools(passwordOptions),
    [passwordOptions],
  );

  const passwordStats = useMemo(() => {
    const groups = selectedPasswordPools.length;
    const charsetSize = getPasswordCharsetSize(passwordOptions);
    const entropy = estimatePasswordEntropy(length, passwordOptions);
    const safeEntropy = Number.isFinite(entropy) ? entropy : 0;

    let tone = "warning";
    let label = t("较弱", "Weak");
    if (safeEntropy >= 80 && groups >= 3 && length >= 16) {
      tone = "success";
      label = t("很强", "Very strong");
    } else if (safeEntropy >= 60 && groups >= 2 && length >= 12) {
      tone = "success";
      label = t("强", "Strong");
    } else if (safeEntropy >= 40 && groups >= 2) {
      tone = "default";
      label = t("中等", "Moderate");
    }

    return {
      tone,
      label,
      groups,
      charsetSize,
      entropy: safeEntropy,
    };
  }, [length, passwordOptions, selectedPasswordPools.length, language]);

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
      setPasswordSuggestions([]);
      return undefined;
    }

    try {
      const batch = createPasswordBatch({ length, ...passwordOptions });
      setOutput(batch.primary);
      setPasswordSuggestions(batch.suggestions);
    } catch {
      setOutput("");
      setPasswordSuggestions([]);
    }

    return undefined;
  }, [tool.id]);

  function createPasswordOutput({ silent = false } = {}) {
    try {
      const batch = createPasswordBatch({ length, ...passwordOptions });
      setOutput(batch.primary);
      setPasswordSuggestions(batch.suggestions);
      if (!silent) {
        toast(t("密码已生成", "Password generated"), "success");
      }
    } catch (error) {
      toast(error.message || t("密码生成失败", "Password generation failed"), "error");
    }
  }

  function createUuids() {
    const uuids = Array.from({ length: count }, () => crypto.randomUUID()).join("\n");
    setOutput(uuids);
    toast(t("UUID 已生成", "UUIDs generated"), "success");
  }

  function handleCopyPassword(value = output) {
    if (!value) {
      return;
    }

    copyText(value)
      .then(() => toast(t("密码已复制", "Password copied"), "success"))
      .catch(() => toast(t("复制失败", "Copy failed"), "error"));
  }

  const generatorDescription =
    tool.id === "password"
      ? t(
          "在浏览器本地生成高强度密码，支持长度控制、字符组切换与候选密码快速挑选。",
          "Generate strong passwords locally with length control, character group toggles and quick alternatives.",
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
    <Card>
      <CardHeader>
        <CardTitle>{tool.name[language]}</CardTitle>
        <CardDescription>{generatorDescription}</CardDescription>
      </CardHeader>
      <CardContent className="tool-seo">
        {tool.id === "password" ? (
          <div className="password-tool">
            <div className="password-panel">
              <div className="password-panel__header">
                <div>
                  <div className="password-panel__label">{t("当前密码", "Current password")}</div>
                  <div className="password-panel__hint">
                    {t("仅在浏览器本地生成，不会发送到服务器。", "Generated locally in your browser only.")}
                  </div>
                </div>
                <Badge tone={passwordStats.tone}>{passwordStats.label}</Badge>
              </div>
              <div className="password-output">
                {output || t("请选择字符组选项后生成密码", "Select character groups to generate a password")}
              </div>
              <div className="password-panel__actions">
                <Button onClick={() => createPasswordOutput()} disabled={!selectedPasswordPools.length}>
                  <RefreshCw size={16} />
                  {t("重新生成", "Regenerate")}
                </Button>
                <Button variant="outline" onClick={() => handleCopyPassword()} disabled={!output}>
                  <Copy size={16} />
                  {t("复制密码", "Copy password")}
                </Button>
              </div>
            </div>

            <StatGrid
              items={[
                { label: t("长度", "Length"), value: length },
                { label: t("字符集", "Charset"), value: passwordStats.charsetSize || "-" },
                { label: t("字符组", "Groups"), value: passwordStats.groups || "-" },
                { label: t("熵值", "Entropy"), value: passwordStats.charsetSize ? `${Math.round(passwordStats.entropy)} bits` : "-" },
              ]}
            />

            <Field
              label={t("密码长度", "Password length")}
              hint={t("建议 12 位以上，管理后台或团队账号可使用 16 位及以上。", "Use 12+ characters. Prefer 16+ for admin or team accounts.")}
            >
              <div className="password-length">
                <input
                  className="password-length__range"
                  type="range"
                  min="4"
                  max="64"
                  step="1"
                  value={length}
                  onChange={(event) => setLength(clampPasswordLength(event.target.value))}
                />
                <div className="password-length__meta">
                  <div className="password-presets">
                    {PASSWORD_LENGTH_PRESETS.map((preset) => (
                      <Button
                        key={preset}
                        type="button"
                        size="sm"
                        variant={length === preset ? "secondary" : "outline"}
                        onClick={() => setLength(preset)}
                      >
                        {preset}
                      </Button>
                    ))}
                  </div>
                  <Input
                    className="password-length__input"
                    type="number"
                    min="4"
                    max="64"
                    value={length}
                    onChange={(event) => setLength(clampPasswordLength(event.target.value))}
                  />
                </div>
              </div>
            </Field>

            <div className="password-option-grid">
              {passwordOptionItems.map((item) => {
                const enabled = passwordOptions[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    className={`password-option ${enabled ? "password-option--active" : ""}`}
                    onClick={() =>
                      setPasswordOptions((current) => ({ ...current, [item.key]: !current[item.key] }))
                    }
                  >
                    <span className="password-option__title-row">
                      <span className="password-option__title">{item.label}</span>
                      <span className="password-option__state">{enabled ? t("开启", "On") : t("关闭", "Off")}</span>
                    </span>
                    <span className="password-option__description">{item.description}</span>
                    <span className="password-option__sample">{item.sample}</span>
                  </button>
                );
              })}
            </div>

            {!selectedPasswordPools.length ? (
              <Badge tone="warning">{t("至少选择一种字符类型", "Select at least one character group")}</Badge>
            ) : null}

            {passwordSuggestions.length ? (
              <div className="password-suggestions">
                <div className="password-suggestions__header">
                  <div>
                    <div className="password-panel__label">{t("备选密码", "Alternative passwords")}</div>
                    <div className="password-panel__hint">
                      {t("点击任意候选项即可替换当前密码。", "Click any alternative to replace the current password.")}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => createPasswordOutput({ silent: true })}
                    disabled={!selectedPasswordPools.length}
                  >
                    <Sparkles size={16} />
                    {t("刷新候选", "Refresh")}
                  </Button>
                </div>
                <div className="password-suggestion-list">
                  {passwordSuggestions.map((candidate) => (
                    <button
                      key={candidate}
                      type="button"
                      className="password-suggestion"
                      onClick={() => setOutput(candidate)}
                    >
                      <span className="password-suggestion__value">{candidate}</span>
                      <span className="password-suggestion__action">{t("使用", "Use")}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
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
