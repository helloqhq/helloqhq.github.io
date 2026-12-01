import { useMemo, useRef, useState } from "react";
import {
  ArrowLeftRight,
  CheckCircle2,
  Copy,
  Download,
  Eraser,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  Unlock,
  Upload,
  XCircle,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  Field,
  Select,
  Textarea,
} from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile, readFileAsText } from "../lib/tool-utils";
import {
  RSA_LIMITS,
  convertPrivateKeyFormat,
  convertPublicKeyFormat,
  generateRsaKeyPair,
  inspectRsaKey,
  rsaDecrypt,
  rsaEncrypt,
  rsaSign,
  rsaVerify,
} from "../lib/rsa-tool";
import "./local-tools.css";
import "./rsa-tool.css";

const SAMPLE_PLAINTEXT_ZH = '{"orderId":"UT20261201","user":"Alice","amount":99.5,"note":"RSA 本地加解密测试"}';
const SAMPLE_PLAINTEXT_EN = '{"orderId":"UT20261201","user":"Alice","amount":99.5,"note":"Local RSA encryption test"}';

function formatKeyBadge(info, t) {
  if (!info || info.empty) {
    return <Badge>{t("未填入", "Empty")}</Badge>;
  }
  if (!info.valid) {
    return <Badge tone="danger">{t("格式有误", "Invalid")}</Badge>;
  }
  return (
    <>
      <Badge tone="accent">{info.format}</Badge>
      <Badge tone="success">{info.modulusBits} bit</Badge>
    </>
  );
}

export function RsaTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();

  const [activeTab, setActiveTab] = useState("cipher");
  const [publicKey, setPublicKey] = useState("");
  const [privateKey, setPrivateKey] = useState("");

  // Cipher state
  const [padding, setPadding] = useState("pkcs1-v1_5");
  const [cipherEncoding, setCipherEncoding] = useState("base64");
  const [plaintext, setPlaintext] = useState(
    language === "en" ? SAMPLE_PLAINTEXT_EN : SAMPLE_PLAINTEXT_ZH,
  );
  const [ciphertext, setCiphertext] = useState("");

  // Sign/Verify state
  const [signHash, setSignHash] = useState("SHA-256");
  const [signEncoding, setSignEncoding] = useState("base64");
  const [signMessage, setSignMessage] = useState(
    language === "en" ? SAMPLE_PLAINTEXT_EN : SAMPLE_PLAINTEXT_ZH,
  );
  const [signature, setSignature] = useState("");
  const [verifyResult, setVerifyResult] = useState(null);

  // Key generator state
  const [genBits, setGenBits] = useState("2048");
  const [genFormat, setGenFormat] = useState("pkcs8");
  const [genPublicKey, setGenPublicKey] = useState("");
  const [genPrivateKey, setGenPrivateKey] = useState("");

  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState({
    tone: "note",
    message: t(
      "可先点击“生成测试密钥对”或粘贴自有 PEM 公私钥，所有运算均在浏览器本地完成。",
      "Generate a test key pair or paste your PEM keys. All operations run locally in your browser.",
    ),
  });

  const pubFileRef = useRef(null);
  const privFileRef = useRef(null);

  const pubInfo = useMemo(
    () => inspectRsaKey(publicKey, "public", padding),
    [publicKey, padding],
  );
  const privInfo = useMemo(
    () => inspectRsaKey(privateKey, "private", padding),
    [privateKey, padding],
  );

  async function handleCopy(value, label) {
    if (!value) return;
    try {
      await copyText(value);
      toast(t(`已复制${label}`, `${label} copied`), "success");
    } catch {
      toast(
        t("复制失败，请手动选中复制。", "Copy failed. Select and copy manually."),
        "error",
      );
    }
  }

  async function handleImportPem(event, kind) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const content = await readFileAsText(file);
      if (content.length > RSA_LIMITS.maxPemLength) {
        throw new Error(t("密钥文件过大。", "Key file is too large."));
      }
      if (kind === "public") {
        setPublicKey(content.trim());
      } else {
        setPrivateKey(content.trim());
      }
      toast(t("已导入 PEM 文件", "PEM file imported"), "success");
    } catch (error) {
      toast(error.message || t("导入失败", "Import failed"), "error");
    }
  }

  async function handleQuickGeneratePair() {
    setBusy(true);
    try {
      const pair = await generateRsaKeyPair({ modulusBits: 2048, format: "pkcs8" });
      setPublicKey(pair.publicKey);
      setPrivateKey(pair.privateKey);
      setStatus({
        tone: "success",
        message: t(
          "已生成 2048 位 RSA 测试密钥对（PKCS#8 / SPKI），可直接进行加解密与签名。",
          "Generated a 2048-bit RSA test key pair (PKCS#8 / SPKI) ready for testing.",
        ),
      });
      toast(t("密钥对已生成", "Key pair generated"), "success");
    } catch (error) {
      setStatus({ tone: "error", message: error.message });
      toast(error.message, "error");
    } finally {
      setBusy(false);
    }
  }

  function handleConvertKeyFormat(kind, targetFormat) {
    try {
      if (kind === "public") {
        setPublicKey(convertPublicKeyFormat(publicKey, targetFormat));
        toast(
          t(
            `公钥已转换为 ${targetFormat === "pkcs1" ? "PKCS#1" : "SPKI (PKCS#8)"}`,
            `Public key converted to ${targetFormat === "pkcs1" ? "PKCS#1" : "SPKI"}`,
          ),
          "success",
        );
      } else {
        setPrivateKey(convertPrivateKeyFormat(privateKey, targetFormat));
        toast(
          t(
            `私钥已转换为 ${targetFormat === "pkcs1" ? "PKCS#1" : "PKCS#8"}`,
            `Private key converted to ${targetFormat === "pkcs1" ? "PKCS#1" : "PKCS#8"}`,
          ),
          "success",
        );
      }
    } catch (error) {
      toast(error.message, "error");
    }
  }

  async function handleEncrypt() {
    setBusy(true);
    try {
      const result = await rsaEncrypt(plaintext, publicKey, {
        padding,
        outputEncoding: cipherEncoding,
      });
      setCiphertext(result.ciphertext);
      const msg = t(
        `公钥加密完成（${result.modulusBits} bit，分 ${result.chunkCount} 块，密文 ${result.byteLength} 字节）。`,
        `Encrypted with ${result.modulusBits}-bit public key (${result.chunkCount} chunk(s), ${result.byteLength} bytes).`,
      );
      setStatus({ tone: "success", message: msg });
      toast(t("加密成功", "Encrypted"), "success");
    } catch (error) {
      setStatus({ tone: "error", message: error.message });
      toast(error.message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleDecrypt() {
    setBusy(true);
    try {
      const result = await rsaDecrypt(ciphertext, privateKey, {
        padding,
        inputEncoding: cipherEncoding,
      });
      setPlaintext(result.plaintext);
      const msg = t(
        `私钥解密完成（${result.modulusBits} bit，解出 ${result.chunkCount} 块，明文 ${result.byteLength} 字节）。`,
        `Decrypted with ${result.modulusBits}-bit private key (${result.chunkCount} chunk(s), ${result.byteLength} bytes).`,
      );
      setStatus({ tone: "success", message: msg });
      toast(t("解密成功", "Decrypted"), "success");
    } catch (error) {
      setStatus({ tone: "error", message: error.message });
      toast(error.message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleSign() {
    setBusy(true);
    setVerifyResult(null);
    try {
      const result = await rsaSign(signMessage, privateKey, {
        hash: signHash,
        outputEncoding: signEncoding,
      });
      setSignature(result.signature);
      const msg = t(
        `私钥签名成功（${result.hash}，${result.modulusBits} bit，签名长度 ${result.byteLength} 字节）。`,
        `Signed with ${result.hash} (${result.modulusBits}-bit, ${result.byteLength} bytes).`,
      );
      setStatus({ tone: "success", message: msg });
      toast(t("签名已生成", "Signature generated"), "success");
    } catch (error) {
      setStatus({ tone: "error", message: error.message });
      toast(error.message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleVerify() {
    setBusy(true);
    try {
      const result = await rsaVerify(signMessage, signature, publicKey, {
        hash: signHash,
        inputEncoding: signEncoding,
      });
      setVerifyResult(result.verified);
      const msg = result.verified
        ? t(
            `验签通过：签名与原文及公钥完全匹配（${result.hash}，${result.modulusBits} bit）。`,
            `Verification passed: signature matches message and public key (${result.hash}, ${result.modulusBits}-bit).`,
          )
        : t(
            `验签失败：签名与原文或公钥不匹配（${result.hash}）。`,
            `Verification failed: signature does not match message or public key (${result.hash}).`,
          );
      setStatus({ tone: result.verified ? "success" : "error", message: msg });
      toast(
        result.verified ? t("验签通过", "Signature valid") : t("验签未通过", "Signature invalid"),
        result.verified ? "success" : "error",
      );
    } catch (error) {
      setVerifyResult(false);
      setStatus({ tone: "error", message: error.message });
      toast(error.message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleGenerateKeysTab() {
    setBusy(true);
    try {
      const pair = await generateRsaKeyPair({
        modulusBits: Number(genBits),
        format: genFormat,
      });
      setGenPublicKey(pair.publicKey);
      setGenPrivateKey(pair.privateKey);
      setStatus({
        tone: "success",
        message: t(
          `已本地生成 ${pair.modulusBits} bit RSA 密钥对（${pair.format}）。`,
          `Generated ${pair.modulusBits}-bit RSA key pair (${pair.format}) locally.`,
        ),
      });
      toast(t("密钥对生成成功", "Key pair generated"), "success");
    } catch (error) {
      setStatus({ tone: "error", message: error.message });
      toast(error.message, "error");
    } finally {
      setBusy(false);
    }
  }

  function applyGeneratedToWorkspace() {
    if (!genPublicKey || !genPrivateKey) return;
    setPublicKey(genPublicKey);
    setPrivateKey(genPrivateKey);
    setActiveTab("cipher");
    toast(t("已填入加解密/签名密钥区", "Applied keys to workspace"), "success");
  }

  function renderKeyWorkspace() {
    return (
      <div className="rsa-tool__key-grid">
        <section className="rsa-tool__key-card">
          <div className="rsa-tool__key-head">
            <span className="rsa-tool__key-title">
              <KeyRound size={15} />
              {t("公钥（Public Key）", "Public Key")}
            </span>
            <div className="rsa-tool__key-meta">
              {formatKeyBadge(pubInfo, t)}
              {pubInfo.valid && activeTab === "cipher" ? (
                <Badge>
                  {t(`单块 ${pubInfo.maxChunkBytes}B`, `${pubInfo.maxChunkBytes}B/block`)}
                </Badge>
              ) : null}
            </div>
          </div>
          <Textarea
            id="rsa-public-key"
            className="rsa-tool__pem"
            mono
            value={publicKey}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            onChange={(event) => setPublicKey(event.target.value)}
            placeholder={t(
              "粘贴 PEM 公钥（支持 SPKI -----BEGIN PUBLIC KEY----- 或 PKCS#1 -----BEGIN RSA PUBLIC KEY-----）",
              "Paste PEM public key (SPKI or PKCS#1)",
            )}
          />
          {!pubInfo.empty && !pubInfo.valid ? (
            <p className="local-tool__error">{pubInfo.errorMessage}</p>
          ) : null}
          <div className="button-row">
            <Button
              variant="outline"
              size="sm"
              onClick={() => pubFileRef.current?.click()}
            >
              <Upload size={14} />
              {t("导入", "Import")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!publicKey}
              onClick={() => handleCopy(publicKey, t("公钥", "Public key"))}
            >
              <Copy size={14} />
              {t("复制", "Copy")}
            </Button>
            {pubInfo.valid ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  handleConvertKeyFormat(
                    "public",
                    pubInfo.format === "PKCS#1" ? "spki" : "pkcs1",
                  )
                }
              >
                <ArrowLeftRight size={14} />
                {pubInfo.format === "PKCS#1"
                  ? t("转 SPKI", "To SPKI")
                  : t("转 PKCS#1", "To PKCS#1")}
              </Button>
            ) : null}
            <Button
              variant="ghost"
              size="sm"
              disabled={!publicKey}
              onClick={() => setPublicKey("")}
            >
              <Eraser size={14} />
              {t("清空", "Clear")}
            </Button>
          </div>
          <input
            ref={pubFileRef}
            className="rsa-tool__file-input"
            type="file"
            accept=".pem,.pub,.key,.txt"
            onChange={(event) => handleImportPem(event, "public")}
          />
        </section>

        <section className="rsa-tool__key-card">
          <div className="rsa-tool__key-head">
            <span className="rsa-tool__key-title">
              <KeyRound size={15} />
              {t("私钥（Private Key）", "Private Key")}
            </span>
            <div className="rsa-tool__key-meta">{formatKeyBadge(privInfo, t)}</div>
          </div>
          <Textarea
            id="rsa-private-key"
            className="rsa-tool__pem"
            mono
            value={privateKey}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            onChange={(event) => setPrivateKey(event.target.value)}
            placeholder={t(
              "粘贴 PEM 私钥（支持 PKCS#8 -----BEGIN PRIVATE KEY----- 或 PKCS#1 -----BEGIN RSA PRIVATE KEY-----）",
              "Paste PEM private key (PKCS#8 or PKCS#1)",
            )}
          />
          {!privInfo.empty && !privInfo.valid ? (
            <p className="local-tool__error">{privInfo.errorMessage}</p>
          ) : null}
          <div className="button-row">
            <Button
              variant="outline"
              size="sm"
              onClick={() => privFileRef.current?.click()}
            >
              <Upload size={14} />
              {t("导入", "Import")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!privateKey}
              onClick={() => handleCopy(privateKey, t("私钥", "Private key"))}
            >
              <Copy size={14} />
              {t("复制", "Copy")}
            </Button>
            {privInfo.valid ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  handleConvertKeyFormat(
                    "private",
                    privInfo.format === "PKCS#1" ? "pkcs8" : "pkcs1",
                  )
                }
              >
                <ArrowLeftRight size={14} />
                {privInfo.format === "PKCS#1"
                  ? t("转 PKCS#8", "To PKCS#8")
                  : t("转 PKCS#1", "To PKCS#1")}
              </Button>
            ) : null}
            <Button
              variant="ghost"
              size="sm"
              disabled={!privateKey}
              onClick={() => setPrivateKey("")}
            >
              <Eraser size={14} />
              {t("清空", "Clear")}
            </Button>
          </div>
          <input
            ref={privFileRef}
            className="rsa-tool__file-input"
            type="file"
            accept=".pem,.key,.txt"
            onChange={(event) => handleImportPem(event, "private")}
          />
        </section>
      </div>
    );
  }

  return (
    <Card className="workspace-card--compact">
      <CardContent className="local-tool__content">
        <div className="rsa-tool__header">
          <div className="rsa-tool__tabs" role="tablist" aria-label={t("RSA 功能模式", "RSA modes")}>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "cipher"}
              className={`rsa-tool__tab ${activeTab === "cipher" ? "rsa-tool__tab--active" : ""}`}
              onClick={() => setActiveTab("cipher")}
            >
              {t("加解密", "Encrypt / Decrypt")}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "sign"}
              className={`rsa-tool__tab ${activeTab === "sign" ? "rsa-tool__tab--active" : ""}`}
              onClick={() => setActiveTab("sign")}
            >
              {t("RSA / RSA2 签名验签", "Sign & Verify")}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "keygen"}
              className={`rsa-tool__tab ${activeTab === "keygen" ? "rsa-tool__tab--active" : ""}`}
              onClick={() => setActiveTab("keygen")}
            >
              {t("密钥对生成", "Key Generator")}
            </button>
          </div>

          {activeTab !== "keygen" ? (
            <div className="rsa-tool__quick-actions">
              <Button
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={handleQuickGeneratePair}
              >
                <Sparkles size={15} />
                {t("生成测试密钥对", "Generate test keys")}
              </Button>
            </div>
          ) : null}
        </div>

        <p role="status" className={`local-tool__${status.tone}`}>
          {status.message}
        </p>

        {activeTab === "cipher" ? (
          <>
            {renderKeyWorkspace()}

            <div className="rsa-tool__controls">
              <div className="rsa-tool__control-fields">
                <Field label={t("填充方案", "Padding scheme")} htmlFor="rsa-padding">
                  <Select
                    id="rsa-padding"
                    value={padding}
                    onChange={(event) => setPadding(event.target.value)}
                  >
                    <option value="pkcs1-v1_5">
                      {t("PKCS#1 v1.5（兼容 Java / OpenSSL）", "PKCS#1 v1.5 (Java / OpenSSL)")}
                    </option>
                    <option value="oaep-sha256">RSA-OAEP (SHA-256)</option>
                    <option value="oaep-sha1">RSA-OAEP (SHA-1)</option>
                  </Select>
                </Field>
                <Field label={t("密文输出编码", "Ciphertext encoding")} htmlFor="rsa-cipher-encoding">
                  <Select
                    id="rsa-cipher-encoding"
                    value={cipherEncoding}
                    onChange={(event) => setCipherEncoding(event.target.value)}
                  >
                    <option value="base64">Base64</option>
                    <option value="hex">Hex (十六进制)</option>
                  </Select>
                </Field>
              </div>
              <div className="button-row">
                <Button disabled={busy} onClick={handleEncrypt}>
                  <Lock size={15} />
                  {t("公钥加密 →", "Encrypt →")}
                </Button>
                <Button variant="secondary" disabled={busy} onClick={handleDecrypt}>
                  <Unlock size={15} />
                  {t("← 私钥解密", "← Decrypt")}
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setPlaintext("");
                    setCiphertext("");
                  }}
                >
                  <Eraser size={15} />
                  {t("清空文本", "Clear text")}
                </Button>
              </div>
            </div>

            <div className="rsa-tool__panes">
              <section className="rsa-tool__pane">
                <Field
                  label={`${t("明文内容", "Plaintext")} · ${plaintext.length}`}
                  htmlFor="rsa-plaintext"
                >
                  <Textarea
                    id="rsa-plaintext"
                    className="rsa-tool__textarea"
                    mono
                    value={plaintext}
                    spellCheck={false}
                    onChange={(event) => setPlaintext(event.target.value)}
                    placeholder={t("输入需要加密的文本（超长将自动按块分段）", "Enter plaintext (long text is chunked automatically)")}
                  />
                </Field>
                <div className="button-row">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!plaintext}
                    onClick={() => handleCopy(plaintext, t("明文", "Plaintext"))}
                  >
                    <Copy size={14} />
                    {t("复制明文", "Copy plaintext")}
                  </Button>
                </div>
              </section>

              <section className="rsa-tool__pane">
                <Field
                  label={`${t("密文内容", "Ciphertext")} (${cipherEncoding.toUpperCase()}) · ${ciphertext.length}`}
                  htmlFor="rsa-ciphertext"
                >
                  <Textarea
                    id="rsa-ciphertext"
                    className="rsa-tool__textarea"
                    mono
                    value={ciphertext}
                    spellCheck={false}
                    onChange={(event) => setCiphertext(event.target.value)}
                    placeholder={t("加密后的密文将显示在这里，也可直接粘贴密文解密", "Encrypted output appears here, or paste ciphertext to decrypt")}
                  />
                </Field>
                <div className="button-row">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!ciphertext}
                    onClick={() => handleCopy(ciphertext, t("密文", "Ciphertext"))}
                  >
                    <Copy size={14} />
                    {t("复制密文", "Copy ciphertext")}
                  </Button>
                </div>
              </section>
            </div>
          </>
        ) : null}

        {activeTab === "sign" ? (
          <>
            {renderKeyWorkspace()}

            <div className="rsa-tool__controls">
              <div className="rsa-tool__control-fields">
                <Field label={t("签名摘要算法", "Hash algorithm")} htmlFor="rsa-sign-hash">
                  <Select
                    id="rsa-sign-hash"
                    value={signHash}
                    onChange={(event) => {
                      setSignHash(event.target.value);
                      setVerifyResult(null);
                    }}
                  >
                    <option value="SHA-256">RSA2 (SHA-256)</option>
                    <option value="SHA-1">RSA (SHA-1)</option>
                    <option value="SHA-384">SHA-384</option>
                    <option value="SHA-512">SHA-512</option>
                  </Select>
                </Field>
                <Field label={t("签名编码", "Signature encoding")} htmlFor="rsa-sign-encoding">
                  <Select
                    id="rsa-sign-encoding"
                    value={signEncoding}
                    onChange={(event) => {
                      setSignEncoding(event.target.value);
                      setVerifyResult(null);
                    }}
                  >
                    <option value="base64">Base64</option>
                    <option value="hex">Hex (十六进制)</option>
                  </Select>
                </Field>
              </div>
              <div className="button-row">
                <Button disabled={busy} onClick={handleSign}>
                  <ShieldCheck size={15} />
                  {t("私钥签名 →", "Sign →")}
                </Button>
                <Button variant="secondary" disabled={busy} onClick={handleVerify}>
                  <CheckCircle2 size={15} />
                  {t("公钥验签", "Verify signature")}
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setSignMessage("");
                    setSignature("");
                    setVerifyResult(null);
                  }}
                >
                  <Eraser size={15} />
                  {t("清空", "Clear")}
                </Button>
              </div>
            </div>

            {verifyResult !== null ? (
              <div
                className={`rsa-tool__verify-banner ${
                  verifyResult
                    ? "rsa-tool__verify-banner--valid"
                    : "rsa-tool__verify-banner--invalid"
                }`}
              >
                {verifyResult ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                <span>
                  {verifyResult
                    ? t("签名验证通过（Valid Signature）", "Signature verified successfully")
                    : t("签名验证失败（Invalid Signature）", "Signature verification failed")}
                </span>
              </div>
            ) : null}

            <div className="rsa-tool__panes">
              <section className="rsa-tool__pane">
                <Field
                  label={`${t("待签名 / 待验签原文", "Message")} · ${signMessage.length}`}
                  htmlFor="rsa-sign-message"
                >
                  <Textarea
                    id="rsa-sign-message"
                    className="rsa-tool__textarea"
                    mono
                    value={signMessage}
                    spellCheck={false}
                    onChange={(event) => {
                      setSignMessage(event.target.value);
                      setVerifyResult(null);
                    }}
                    placeholder={t("输入要签名或验签的原始报文", "Enter raw message to sign or verify")}
                  />
                </Field>
              </section>

              <section className="rsa-tool__pane">
                <Field
                  label={`${t("数字签名结果", "Signature")} (${signEncoding.toUpperCase()}) · ${signature.length}`}
                  htmlFor="rsa-signature"
                >
                  <Textarea
                    id="rsa-signature"
                    className="rsa-tool__textarea"
                    mono
                    value={signature}
                    spellCheck={false}
                    onChange={(event) => {
                      setSignature(event.target.value);
                      setVerifyResult(null);
                    }}
                    placeholder={t("私钥生成的签名将显示在这里，也可粘贴签名进行验签", "Signature output appears here, or paste signature to verify")}
                  />
                </Field>
                <div className="button-row">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!signature}
                    onClick={() => handleCopy(signature, t("签名", "Signature"))}
                  >
                    <Copy size={14} />
                    {t("复制签名", "Copy signature")}
                  </Button>
                </div>
              </section>
            </div>
          </>
        ) : null}

        {activeTab === "keygen" ? (
          <>
            <div className="rsa-tool__gen-toolbar">
              <Field label={t("密钥位数", "Key size")} htmlFor="rsa-gen-bits">
                <Select
                  id="rsa-gen-bits"
                  value={genBits}
                  onChange={(event) => setGenBits(event.target.value)}
                >
                  <option value="1024">1024 bit</option>
                  <option value="2048">{t("2048 bit（推荐）", "2048 bit (Recommended)")}</option>
                  <option value="4096">4096 bit</option>
                </Select>
              </Field>
              <Field label={t("PEM 导出格式", "PEM format")} htmlFor="rsa-gen-format">
                <Select
                  id="rsa-gen-format"
                  value={genFormat}
                  onChange={(event) => setGenFormat(event.target.value)}
                >
                  <option value="pkcs8">PKCS#8 / SPKI (Java / Node / WebCrypto)</option>
                  <option value="pkcs1">PKCS#1 (OpenSSL RSA)</option>
                </Select>
              </Field>
              <div className="button-row">
                <Button disabled={busy} onClick={handleGenerateKeysTab}>
                  <KeyRound size={15} />
                  {busy ? t("生成中…", "Generating…") : t("生成密钥对", "Generate key pair")}
                </Button>
                <Button
                  variant="outline"
                  disabled={!genPublicKey || !genPrivateKey}
                  onClick={applyGeneratedToWorkspace}
                >
                  <ArrowLeftRight size={15} />
                  {t("应用到加解密区", "Use in workspace")}
                </Button>
              </div>
            </div>

            <div className="rsa-tool__panes">
              <section className="rsa-tool__pane">
                <Field label={t("生成的公钥", "Generated Public Key")} htmlFor="rsa-gen-pub">
                  <Textarea
                    id="rsa-gen-pub"
                    className="rsa-tool__textarea"
                    mono
                    readOnly
                    value={genPublicKey}
                    placeholder={t("点击上方“生成密钥对”后显示公钥", "Click Generate key pair to produce a public key")}
                  />
                </Field>
                <div className="button-row">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!genPublicKey}
                    onClick={() => handleCopy(genPublicKey, t("公钥", "Public key"))}
                  >
                    <Copy size={14} />
                    {t("复制公钥", "Copy")}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!genPublicKey}
                    onClick={() => downloadTextFile("rsa_public.pem", `${genPublicKey}\n`)}
                  >
                    <Download size={14} />
                    {t("下载 .pem", "Download .pem")}
                  </Button>
                </div>
              </section>

              <section className="rsa-tool__pane">
                <Field label={t("生成的私钥", "Generated Private Key")} htmlFor="rsa-gen-priv">
                  <Textarea
                    id="rsa-gen-priv"
                    className="rsa-tool__textarea"
                    mono
                    readOnly
                    value={genPrivateKey}
                    placeholder={t("点击上方“生成密钥对”后显示私钥", "Click Generate key pair to produce a private key")}
                  />
                </Field>
                <div className="button-row">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!genPrivateKey}
                    onClick={() => handleCopy(genPrivateKey, t("私钥", "Private key"))}
                  >
                    <Copy size={14} />
                    {t("复制私钥", "Copy")}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!genPrivateKey}
                    onClick={() => downloadTextFile("rsa_private.pem", `${genPrivateKey}\n`)}
                  >
                    <Download size={14} />
                    {t("下载 .pem", "Download .pem")}
                  </Button>
                </div>
              </section>
            </div>
          </>
        ) : null}

        <p className="local-tool__note">
          {t(
            "支持 PKCS#1、PKCS#8 与 SPKI PEM 格式自动识别与互转；当明文超过单块模长上限时自动分块加解密（RSA-OAEP / PKCS#1 v1.5）。密钥与正文均仅在浏览器本地处理，不上传服务器。",
            "Supports PKCS#1, PKCS#8, and SPKI PEM keys with automatic chunking for long payloads. All keys and messages stay locally in your browser.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}
