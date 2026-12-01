import { useState } from "react";
import { CheckCircle2, Copy, KeyRound, ShieldCheck, XCircle } from "lucide-react";
import { Badge, Button, Card, CardContent, Field, Input, Select, StatGrid } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import { BCRYPT_LIMITS, hashBcrypt, inspectBcryptHash, verifyBcrypt } from "../lib/bcrypt-tool";
import "./local-tools.css";
import "./bcrypt-tool.css";

export function BcryptTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();

  // Generate panel
  const [plainPassword, setPlainPassword] = useState("UTool@2026");
  const [rounds, setRounds] = useState(8);
  const [version, setVersion] = useState("2b");
  const [generated, setGenerated] = useState(null);
  const [genError, setGenError] = useState("");

  // Verify panel
  const [verifyPlain, setVerifyPlain] = useState("UTool@2026");
  const [verifyHashInput, setVerifyHashInput] = useState("");
  const [verifyResult, setVerifyResult] = useState(null);
  const [verifyError, setVerifyError] = useState("");

  function handleGenerate() {
    try {
      setGenError("");
      const res = hashBcrypt(plainPassword, { rounds, version });
      setGenerated(res);
      setVerifyHashInput(res.hash);
      setVerifyPlain(plainPassword);
      setVerifyResult(null);
      toast(t("Bcrypt 哈希已生成", "Bcrypt hash generated"), "success");
    } catch (err) {
      setGenError(err.message);
      toast(err.message, "error");
    }
  }

  function handleVerify() {
    try {
      setVerifyError("");
      const res = verifyBcrypt(verifyPlain, verifyHashInput);
      setVerifyResult(res);
      toast(
        res.matches ? t("密码与哈希匹配", "Password matches hash") : t("密码与哈希不匹配", "Password does not match"),
        res.matches ? "success" : "error",
      );
    } catch (err) {
      setVerifyResult(null);
      setVerifyError(err.message);
      toast(err.message, "error");
    }
  }

  let parsedPreview = null;
  try {
    if (verifyHashInput.trim()) {
      parsedPreview = inspectBcryptHash(verifyHashInput);
    }
  } catch {
    parsedPreview = null;
  }

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="bcrypt-tool__grid">
          <section className="bcrypt-tool__panel">
            <div className="bcrypt-tool__panel-head">
              <h2>
                <KeyRound size={16} style={{ verticalAlign: "middle", marginRight: 6 }} />
                {t("Bcrypt 密码加密生成", "Generate Bcrypt Hash")}
              </h2>
              <Badge>{`$${version}$`}</Badge>
            </div>

            <Field label={t("明文密码（最多 72 字节 UTF-8）", "Plaintext password (max 72 UTF-8 bytes)")}>
              <Input
                mono
                value={plainPassword}
                onChange={(e) => setPlainPassword(e.target.value)}
                placeholder={t("输入需要加密的密码…", "Enter password to hash…")}
              />
            </Field>

            <div className="local-tool__editors">
              <Field label={t("算法版本", "Prefix version")}>
                <Select value={version} onChange={(e) => setVersion(e.target.value)}>
                  <option value="2b">$2b$ (Modern Standard)</option>
                  <option value="2a">$2a$ (Legacy Compatible)</option>
                  <option value="2y">$2y$ (PHP password_hash)</option>
                </Select>
              </Field>

              <Field label={t("计算轮数 Cost Factor (2^N)", "Cost Factor (2^N)")}>
                <div className="bcrypt-tool__range-row">
                  <input
                    type="range"
                    min={BCRYPT_LIMITS.minRounds}
                    max={BCRYPT_LIMITS.maxRounds}
                    value={rounds}
                    onChange={(e) => setRounds(Number(e.target.value))}
                  />
                  <span className="bcrypt-tool__range-value">{String(rounds).padStart(2, "0")}</span>
                </div>
              </Field>
            </div>

            <p className="local-tool__note">
              {t(
                `当前迭代次数：2^${rounds} = ${(1 << rounds).toLocaleString()} 轮；纯前端计算推荐 Cost 8–10（11–12 轮在部分设备约需 0.5–1.5 秒）。`,
                `Iterations: 2^${rounds} = ${(1 << rounds).toLocaleString()} rounds. Cost 8–10 is recommended in-browser.`,
              )}
            </p>

            <div className="button-row">
              <Button onClick={handleGenerate}>{t("生成 Bcrypt Hash", "Generate Hash")}</Button>
              {generated ? (
                <Button
                  variant="outline"
                  onClick={() =>
                    copyText(generated.hash)
                      .then(() => toast(t("已复制 Hash", "Hash copied"), "success"))
                      .catch(() => toast(t("复制失败", "Copy failed"), "error"))
                  }
                >
                  <Copy size={15} />
                  {t("复制 Hash", "Copy Hash")}
                </Button>
              ) : null}
            </div>

            {genError ? <p role="status" className="local-tool__error">{genError}</p> : null}

            {generated ? (
              <>
                <div className="bcrypt-tool__hash-box">{generated.hash}</div>
                <StatGrid
                  compact
                  items={[
                    { label: t("版本", "Version"), value: generated.version },
                    { label: "Cost", value: generated.rounds },
                    { label: t("本地耗时", "Time"), value: `${generated.durationMs} ms` },
                  ]}
                />
                {generated.truncatedPassword ? (
                  <p className="local-tool__note">
                    {t(
                      "注意：明文超过 72 字节，Bcrypt 规范已自动截断至前 72 字节参与运算。",
                      "Note: Password exceeded 72 UTF-8 bytes and was truncated per Bcrypt spec.",
                    )}
                  </p>
                ) : null}
              </>
            ) : null}
          </section>

          <section className="bcrypt-tool__panel">
            <div className="bcrypt-tool__panel-head">
              <h2>
                <ShieldCheck size={16} style={{ verticalAlign: "middle", marginRight: 6 }} />
                {t("Bcrypt 密码匹配校验", "Verify Bcrypt Hash")}
              </h2>
              {parsedPreview ? <Badge>{`Cost ${parsedPreview.rounds}`}</Badge> : null}
            </div>

            <Field label={t("待验证明文密码", "Candidate password")}>
              <Input
                mono
                value={verifyPlain}
                onChange={(e) => {
                  setVerifyPlain(e.target.value);
                  setVerifyResult(null);
                }}
                placeholder={t("输入明文密码…", "Enter plaintext password…")}
              />
            </Field>

            <Field label={t("Bcrypt Hash 字符串", "Bcrypt hash string")}>
              <Input
                mono
                value={verifyHashInput}
                onChange={(e) => {
                  setVerifyHashInput(e.target.value);
                  setVerifyResult(null);
                }}
                placeholder="$2b$10$..."
              />
            </Field>

            <div className="button-row">
              <Button onClick={handleVerify}>{t("立即校验", "Verify Match")}</Button>
              <Button
                variant="outline"
                onClick={() => {
                  setVerifyPlain("abc");
                  setVerifyHashInput("$2a$06$If6bvum7DFjUnE9p2uDeDu0YHzrHM6tf.iqN8.yx.jNN1ILEf7h0i");
                  setVerifyResult(null);
                  setVerifyError("");
                }}
              >
                {t("填入标准测试向量", "Load standard vector")}
              </Button>
            </div>

            {verifyError ? <p role="status" className="local-tool__error">{verifyError}</p> : null}

            {verifyResult ? (
              <div
                role="status"
                className={`bcrypt-tool__status-banner ${
                  verifyResult.matches ? "bcrypt-tool__status-banner--ok" : "bcrypt-tool__status-banner--fail"
                }`}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  {verifyResult.matches ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                  {verifyResult.matches
                    ? t("校验通过：明文与 Bcrypt Hash 完全匹配", "Match: password matches the Bcrypt hash")
                    : t("校验失败：明文与 Bcrypt Hash 不匹配", "Mismatch: password does not match")}
                </span>
                <span>{`${verifyResult.durationMs} ms`}</span>
              </div>
            ) : null}

            {parsedPreview ? (
              <StatGrid
                compact
                items={[
                  { label: t("版本前缀", "Version"), value: parsedPreview.version },
                  { label: "Cost", value: parsedPreview.rounds },
                  { label: "Salt (22)", value: parsedPreview.saltEncoded },
                ]}
              />
            ) : null}
          </section>
        </div>
      </CardContent>
    </Card>
  );
}
