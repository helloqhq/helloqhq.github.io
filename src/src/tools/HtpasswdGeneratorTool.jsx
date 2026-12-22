import { useMemo, useState } from "react";
import { CheckCircle2, Copy, Download, Plus, ShieldCheck, Trash2, XCircle } from "lucide-react";
import { Badge, Button, Card, CardContent, Field, Input, Select } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import {
  HTPASSWD_ALGORITHMS,
  buildServerSnippets,
  generateHtpasswdEntry,
  verifyHtpasswdLine,
} from "../lib/htpasswd";
import "./local-tools.css";
import "./bejson-batch8.css";

export function HtpasswdGeneratorTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();

  const [tab, setTab] = useState("generate");
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("MySecurePass!2026");
  const [algorithm, setAlgorithm] = useState("apr1");
  const [bcryptRounds, setBcryptRounds] = useState("10");
  const [entries, setEntries] = useState(() => [
    generateHtpasswdEntry("admin", "MySecurePass!2026", { algorithm: "apr1", salt: "uT8kLm2P" }),
  ]);

  // Verify tab
  const [verifyLine, setVerifyLine] = useState(() => entries[0]?.line || "");
  const [verifyPassword, setVerifyPassword] = useState("MySecurePass!2026");

  // Config snippets
  const [realm, setRealm] = useState("Admin Restricted Area");
  const [htpasswdPath, setHtpasswdPath] = useState("/etc/nginx/.htpasswd");

  const snippets = useMemo(() => buildServerSnippets(realm, htpasswdPath), [realm, htpasswdPath]);

  const verifyResult = useMemo(() => {
    if (!verifyLine.trim()) return null;
    try {
      return verifyHtpasswdLine(verifyLine, verifyPassword);
    } catch {
      return null;
    }
  }, [verifyLine, verifyPassword]);

  function handleGenerate(append = false) {
    try {
      const entry = generateHtpasswdEntry(username, password, {
        algorithm,
        bcryptRounds: Number(bcryptRounds),
      });
      setEntries((prev) => (append ? [...prev, entry] : [entry]));
      setVerifyLine(entry.line);
      setVerifyPassword(password);
      toast(t("已生成 htpasswd 条目", "Generated htpasswd entry"), "success");
    } catch (err) {
      const msg =
        err.message === "INVALID_USERNAME"
          ? t("用户名不能包含冒号或换行符。", "Username cannot contain colons or line breaks.")
          : t("请输入用户名和密码。", "Please enter both username and password.");
      toast(msg, "error");
    }
  }

  const fullHtpasswdText = entries.map((e) => e.line).join("\n");

  async function handleCopy(text, label) {
    try {
      await copyText(text);
      toast(t(`已复制 ${label}`, `Copied ${label}`), "success");
    } catch {
      toast(t("复制失败", "Copy failed"), "error");
    }
  }

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="b8-tabs">
          <button type="button" className={`b8-tab ${tab === "generate" ? "b8-tab--active" : ""}`} onClick={() => setTab("generate")}>
            {t("生成 .htpasswd", "Generate .htpasswd")}
          </button>
          <button type="button" className={`b8-tab ${tab === "verify" ? "b8-tab--active" : ""}`} onClick={() => setTab("verify")}>
            {t("校验密码与哈希", "Verify Hash")}
          </button>
          <button type="button" className={`b8-tab ${tab === "config" ? "b8-tab--active" : ""}`} onClick={() => setTab("config")}>
            {t("Nginx / Apache 配置模板", "Nginx / Apache Snippets")}
          </button>
        </div>

        {tab === "generate" && (
          <>
            <div className="b8-grid-2">
              <Field label={t("用户名 (Username)", "Username")}>
                <Input mono value={username} onChange={(e) => setUsername(e.target.value)} placeholder="admin" />
              </Field>
              <Field label={t("密码 (Password)", "Password")}>
                <Input mono value={password} onChange={(e) => setPassword(e.target.value)} placeholder="password" />
              </Field>
            </div>

            <div className="b8-grid-2">
              <Field label={t("加密算法", "Hashing Algorithm")}>
                <Select value={algorithm} onChange={(e) => setAlgorithm(e.target.value)}>
                  {HTPASSWD_ALGORITHMS.map((alg) => (
                    <option key={alg.id} value={alg.id}>{language === "en" ? alg.en : alg.zh}</option>
                  ))}
                </Select>
              </Field>

              {algorithm.startsWith("bcrypt") ? (
                <Field label={t("Bcrypt 成本轮数 (4–12)", "Bcrypt Cost Factor (4–12)")}>
                  <Select value={bcryptRounds} onChange={(e) => setBcryptRounds(e.target.value)}>
                    {[4, 6, 8, 10, 11, 12].map((r) => (
                      <option key={r} value={String(r)}>{r}</option>
                    ))}
                  </Select>
                </Field>
              ) : (
                <div style={{ display: "flex", alignItems: "flex-end" }}>
                  <p className="local-tool__note">
                    {t("APR1-MD5 与 Bcrypt 均为 Nginx / Apache 官方推荐，所有哈希计算均在本地完成。", "APR1-MD5 and Bcrypt are recommended for Nginx & Apache. All hashing runs locally.")}
                  </p>
                </div>
              )}
            </div>

            <div className="b8-actions">
              <Button onClick={() => handleGenerate(false)}>
                <ShieldCheck size={15} />
                {t("生成条目", "Generate Entry")}
              </Button>
              <Button variant="secondary" onClick={() => handleGenerate(true)}>
                <Plus size={15} />
                {t("追加到多用户列表", "Append User")}
              </Button>
              {entries.length > 0 && (
                <>
                  <Button variant="secondary" onClick={() => handleCopy(fullHtpasswdText, ".htpasswd")}>
                    <Copy size={14} />
                    {t("复制全部", "Copy All")}
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      downloadTextFile(".htpasswd", `${fullHtpasswdText}\n`);
                      toast(t("已下载 .htpasswd 文件", "Downloaded .htpasswd"), "success");
                    }}
                  >
                    <Download size={14} />
                    {t("下载 .htpasswd", "Download .htpasswd")}
                  </Button>
                  <Button variant="ghost" onClick={() => setEntries([])}>
                    <Trash2 size={14} />
                    {t("清空", "Clear")}
                  </Button>
                </>
              )}
            </div>

            {entries.length > 0 && (
              <div className="b8-panel">
                <div className="b8-panel__head">
                  <h3>{t(`已生成 .htpasswd 内容 (${entries.length} 个用户)`, `Generated .htpasswd (${entries.length} user(s))`)}</h3>
                  <Badge>{algorithm.toUpperCase()}</Badge>
                </div>
                <pre className="b8-code-box">{fullHtpasswdText}</pre>
              </div>
            )}
          </>
        )}

        {tab === "verify" && (
          <div className="b8-panel">
            <Field label={t("htpasswd 条目行（username:hash 或纯 hash）", "htpasswd Line (username:hash or hash)")}>
              <Input mono value={verifyLine} onChange={(e) => setVerifyLine(e.target.value)} placeholder="admin:$apr1$..." />
            </Field>
            <Field label={t("待验证明文密码", "Candidate Password")}>
              <Input mono value={verifyPassword} onChange={(e) => setVerifyPassword(e.target.value)} />
            </Field>
            {verifyResult && (
              <div className={`b8-banner ${verifyResult.valid ? "b8-banner--success" : "b8-banner--danger"}`}>
                <span>
                  {verifyResult.valid ? (
                    <CheckCircle2 size={16} style={{ verticalAlign: "-3px", marginRight: 6 }} />
                  ) : (
                    <XCircle size={16} style={{ verticalAlign: "-3px", marginRight: 6 }} />
                  )}
                  <strong>
                    {verifyResult.valid
                      ? t("密码校验通过！", "Password matches hash!")
                      : t("密码不匹配。", "Password does not match.")}
                  </strong>
                </span>
                <Badge>{verifyResult.algorithm.toUpperCase()}</Badge>
              </div>
            )}
          </div>
        )}

        {tab === "config" && (
          <>
            <div className="b8-grid-2">
              <Field label={t("弹窗提示名称 (Realm)", "Auth Realm Name")}>
                <Input value={realm} onChange={(e) => setRealm(e.target.value)} />
              </Field>
              <Field label={t("服务器 .htpasswd 绝对路径", ".htpasswd File Path")}>
                <Input mono value={htpasswdPath} onChange={(e) => setHtpasswdPath(e.target.value)} />
              </Field>
            </div>
            <div className="b8-grid-2">
              <div className="b8-panel">
                <div className="b8-panel__head">
                  <h3>Nginx (nginx.conf)</h3>
                  <Button variant="secondary" size="sm" onClick={() => handleCopy(snippets.nginx, "Nginx config")}>
                    <Copy size={14} />
                    {t("复制", "Copy")}
                  </Button>
                </div>
                <pre className="b8-code-box">{snippets.nginx}</pre>
              </div>
              <div className="b8-panel">
                <div className="b8-panel__head">
                  <h3>Apache (.htaccess)</h3>
                  <Button variant="secondary" size="sm" onClick={() => handleCopy(snippets.apache, "Apache config")}>
                    <Copy size={14} />
                    {t("复制", "Copy")}
                  </Button>
                </div>
                <pre className="b8-code-box">{snippets.apache}</pre>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
