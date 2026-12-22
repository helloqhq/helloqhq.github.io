import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Copy, Download, Plus, ShieldCheck, Trash2, Upload, XCircle } from "lucide-react";
import { Badge, Button, Card, CardContent, Field, Input, Select, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import {
  COMMON_CRAWLERS,
  ROBOTS_PRESETS,
  evaluateRobotsUrl,
  generateRobotsTxt,
  parseRobotsTxt,
} from "../lib/robots-txt";
import "./local-tools.css";
import "./robots-txt.css";

function cloneConfig(cfg) {
  return {
    groups: cfg.groups.map((g) => ({
      userAgents: [...g.userAgents],
      allow: [...g.allow],
      disallow: [...g.disallow],
      crawlDelay: g.crawlDelay || "",
    })),
    sitemaps: [...(cfg.sitemaps || [])],
  };
}

export function RobotsTxtTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();

  const [config, setConfig] = useState(() => cloneConfig(ROBOTS_PRESETS[1].config));
  const [customText, setCustomText] = useState(() => generateRobotsTxt(ROBOTS_PRESETS[1].config));
  const [syncFromEditor, setSyncFromEditor] = useState(false);

  // URL rule tester
  const [testAgent, setTestAgent] = useState("Googlebot");
  const [testUrl, setTestUrl] = useState("https://example.com/admin/dashboard");

  const activeRobotsText = syncFromEditor ? customText : generateRobotsTxt(config);

  const parsedDiagnostics = useMemo(() => parseRobotsTxt(activeRobotsText), [activeRobotsText]);
  const testResult = useMemo(
    () => evaluateRobotsUrl(activeRobotsText, testAgent, testUrl),
    [activeRobotsText, testAgent, testUrl],
  );

  function applyConfig(next) {
    setConfig(next);
    setCustomText(generateRobotsTxt(next));
    setSyncFromEditor(false);
  }

  function applyPreset(preset) {
    applyConfig(cloneConfig(preset.config));
    toast(t(`已加载模板：${preset.zh}`, `Loaded preset: ${preset.en}`), "success");
  }

  function handleEditorChange(val) {
    setCustomText(val);
    setSyncFromEditor(true);
  }

  function importEditorToBuilder() {
    const parsed = parseRobotsTxt(customText);
    if (parsed.groups.length === 0) {
      toast(t("未解析到有效的 User-agent 规则组。", "No valid User-agent groups found."), "error");
      return;
    }
    setConfig({ groups: parsed.groups, sitemaps: parsed.sitemaps });
    setSyncFromEditor(false);
    toast(t(`已解析 ${parsed.groups.length} 组规则到可视化表单`, `Imported ${parsed.groups.length} groups into builder`), "success");
  }

  function updateGroup(idx, updater) {
    const next = cloneConfig(config);
    next.groups[idx] = updater(next.groups[idx]);
    applyConfig(next);
  }

  function addGroup() {
    const next = cloneConfig(config);
    next.groups.push({ userAgents: ["Googlebot"], allow: ["/"], disallow: [], crawlDelay: "" });
    applyConfig(next);
  }

  function removeGroup(idx) {
    const next = cloneConfig(config);
    next.groups.splice(idx, 1);
    applyConfig(next);
  }

  function updateSitemapsText(val) {
    const next = cloneConfig(config);
    next.sitemaps = val.split("\n");
    setConfig(next);
    setCustomText(generateRobotsTxt(next));
    setSyncFromEditor(false);
  }

  async function handleCopy() {
    if (!activeRobotsText.trim()) return;
    try {
      await copyText(activeRobotsText);
      toast(t("已复制 robots.txt 内容", "Copied robots.txt"), "success");
    } catch {
      toast(t("复制失败，请手动复制。", "Copy failed. Please copy manually."), "error");
    }
  }

  function handleDownload() {
    if (!activeRobotsText.trim()) return;
    downloadTextFile("robots.txt", `${activeRobotsText}\n`, "text/plain;charset=utf-8");
    toast(t("已下载 robots.txt", "Downloaded robots.txt"), "success");
  }

  function formatWarning(w) {
    const map = {
      MISSING_COLON: t(`第 ${w.line} 行缺少冒号分隔符`, `Line ${w.line}: missing colon separator`),
      EMPTY_USER_AGENT: t(`第 ${w.line} 行 User-agent 为空`, `Line ${w.line}: empty User-agent`),
      INVALID_SITEMAP_URL: t(`第 ${w.line} 行 Sitemap 应为以 http:// 或 https:// 开头的完整 URL`, `Line ${w.line}: Sitemap must be an absolute http(s) URL`),
      RULE_BEFORE_USER_AGENT: t(`第 ${w.line} 行规则出现在 User-agent 之前`, `Line ${w.line}: rule before any User-agent`),
      PATH_SHOULD_START_WITH_SLASH: t(`第 ${w.line} 行路径建议以 / 开头`, `Line ${w.line}: path should start with /`),
      INVALID_CRAWL_DELAY: t(`第 ${w.line} 行 Crawl-delay 应为非负数字`, `Line ${w.line}: Crawl-delay must be a non-negative number`),
      UNKNOWN_DIRECTIVE: t(`第 ${w.line} 行存在非标准指令 "${w.directive}"`, `Line ${w.line}: unknown directive "${w.directive}"`),
    };
    return map[w.code] || `Line ${w.line}: ${w.raw}`;
  }

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="robots-tool__presets">
          {ROBOTS_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className="robots-tool__preset-btn"
              onClick={() => applyPreset(preset)}
            >
              {language === "en" ? preset.en : preset.zh}
            </button>
          ))}
        </div>

        <div className="robots-tool__layout">
          {/* Left: Visual Builder */}
          <div className="robots-tool__builder">
            <div className="robots-tool__section-head">
              <h3>{t("可视化规则构建器", "Visual Rule Builder")}</h3>
              <Button variant="secondary" size="sm" onClick={addGroup}>
                <Plus size={14} />
                {t("新增爬虫规则组", "Add Crawler Group")}
              </Button>
            </div>

            {config.groups.map((group, idx) => (
              <div key={idx} className="robots-tool__group-card">
                <div className="robots-tool__group-head">
                  <Badge>{t(`规则组 #${idx + 1}`, `Group #${idx + 1}`)}</Badge>
                  <div className="robots-tool__group-tools">
                    <Select
                      value=""
                      onChange={(e) => {
                        const chosen = e.target.value;
                        if (!chosen) return;
                        updateGroup(idx, (g) => ({
                          ...g,
                          userAgents: g.userAgents.includes(chosen) ? g.userAgents : [...g.userAgents, chosen],
                        }));
                      }}
                    >
                      <option value="">{t("+ 快速添加常见爬虫...", "+ Quick add crawler...")}</option>
                      {COMMON_CRAWLERS.map((c) => (
                        <option key={c.id} value={c.id}>
                          {language === "en" ? c.en : c.zh}
                        </option>
                      ))}
                    </Select>
                    {config.groups.length > 1 ? (
                      <Button variant="ghost" size="sm" onClick={() => removeGroup(idx)} title={t("删除此规则组", "Remove group")}>
                        <Trash2 size={14} />
                      </Button>
                    ) : null}
                  </div>
                </div>

                <Field label={t("User-agent（逗号或换行分隔）", "User-agent (comma or newline separated)")}>
                  <Input
                    mono
                    value={group.userAgents.join(", ")}
                    onChange={(e) =>
                      updateGroup(idx, (g) => ({
                        ...g,
                        userAgents: e.target.value.split(/[,\n]/).map((s) => s.trim()),
                      }))
                    }
                    placeholder="* 或 Googlebot, Baiduspider"
                  />
                </Field>

                <div className="robots-tool__rule-cols">
                  <Field label={t("Allow 允许路径（每行一条）", "Allow Paths (one per line)")}>
                    <Textarea
                      mono
                      value={group.allow.join("\n")}
                      onChange={(e) =>
                        updateGroup(idx, (g) => ({
                          ...g,
                          allow: e.target.value.split("\n"),
                        }))
                      }
                      className="robots-tool__mini-area"
                      placeholder="/&#10;/public/"
                    />
                  </Field>
                  <Field label={t("Disallow 禁止路径（每行一条）", "Disallow Paths (one per line)")}>
                    <Textarea
                      mono
                      value={group.disallow.join("\n")}
                      onChange={(e) =>
                        updateGroup(idx, (g) => ({
                          ...g,
                          disallow: e.target.value.split("\n"),
                        }))
                      }
                      className="robots-tool__mini-area"
                      placeholder="/admin/&#10;/api/&#10;/*.json$"
                    />
                  </Field>
                </div>

                <Field label={t("Crawl-delay 抓取间隔（秒，可选）", "Crawl-delay (seconds, optional)")}>
                  <Input
                    mono
                    type="number"
                    min="0"
                    step="1"
                    value={group.crawlDelay}
                    onChange={(e) =>
                      updateGroup(idx, (g) => ({
                        ...g,
                        crawlDelay: e.target.value,
                      }))
                    }
                    placeholder={t("留空表示不限制", "Leave empty for none")}
                  />
                </Field>
              </div>
            ))}

            <Field label={t("Sitemap 站点地图地址（每行一个完整 URL）", "Sitemap URLs (one absolute URL per line)")}>
              <Textarea
                mono
                value={config.sitemaps.join("\n")}
                onChange={(e) => updateSitemapsText(e.target.value)}
                className="robots-tool__sitemap-area"
                placeholder="https://example.com/sitemap.xml"
              />
            </Field>
          </div>

          {/* Right: Generated robots.txt & RFC 9309 Tester */}
          <div className="robots-tool__output-col">
            <div className="robots-tool__section-head">
              <h3>{t("robots.txt 实时预览与源码编辑", "Live robots.txt Preview & Editor")}</h3>
              <div className="robots-tool__output-actions">
                {syncFromEditor ? (
                  <Button variant="secondary" size="sm" onClick={importEditorToBuilder}>
                    <Upload size={14} />
                    {t("同步到左侧表单", "Sync to Builder")}
                  </Button>
                ) : null}
                <Button variant="secondary" size="sm" onClick={handleCopy}>
                  <Copy size={14} />
                  {t("复制", "Copy")}
                </Button>
                <Button variant="primary" size="sm" onClick={handleDownload}>
                  <Download size={14} />
                  {t("下载 robots.txt", "Download")}
                </Button>
              </div>
            </div>

            <Textarea
              mono
              size="lg"
              className="robots-tool__code"
              value={activeRobotsText}
              onChange={(e) => handleEditorChange(e.target.value)}
              spellCheck={false}
            />

            {parsedDiagnostics.warnings.length > 0 ? (
              <div className="robots-tool__warnings">
                <div className="robots-tool__warnings-title">
                  <AlertTriangle size={14} />
                  {t(`检测到 ${parsedDiagnostics.warnings.length} 条语法提醒`, `${parsedDiagnostics.warnings.length} syntax warning(s)`)}
                </div>
                <ul>
                  {parsedDiagnostics.warnings.map((w, i) => (
                    <li key={i}>{formatWarning(w)}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="local-tool__success">
                <ShieldCheck size={14} style={{ verticalAlign: "-2px", marginRight: 5 }} />
                {t(
                  `语法校验通过：共 ${parsedDiagnostics.groups.length} 组爬虫规则，${parsedDiagnostics.sitemaps.length} 条 Sitemap。`,
                  `Valid syntax: ${parsedDiagnostics.groups.length} group(s), ${parsedDiagnostics.sitemaps.length} sitemap(s).`,
                )}
              </p>
            )}

            {/* RFC 9309 URL Tester */}
            <section className="robots-tool__tester">
              <div className="robots-tool__tester-title">
                {t("RFC 9309 URL 抓取权限模拟测试器", "RFC 9309 URL Crawl Simulator")}
              </div>
              <div className="robots-tool__tester-grid">
                <Field label={t("模拟爬虫 User-agent", "Test User-agent")}>
                  <Select value={testAgent} onChange={(e) => setTestAgent(e.target.value)}>
                    {COMMON_CRAWLERS.filter((c) => c.id !== "*").map((c) => (
                      <option key={c.id} value={c.id}>{c.id}</option>
                    ))}
                  </Select>
                </Field>
                <Field label={t("测试 URL 或站内路径", "Target URL or Path")}>
                  <Input
                    mono
                    value={testUrl}
                    onChange={(e) => setTestUrl(e.target.value)}
                    placeholder="https://example.com/admin/login"
                  />
                </Field>
              </div>

              <div className={`robots-tool__verdict ${testResult.allowed ? "robots-tool__verdict--allow" : "robots-tool__verdict--block"}`}>
                <div className="robots-tool__verdict-main">
                  {testResult.allowed ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                  <strong>
                    {testResult.allowed
                      ? t("允许抓取 (ALLOWED)", "ALLOWED TO CRAWL")
                      : t("禁止抓取 (DISALLOWED)", "DISALLOWED")}
                  </strong>
                </div>
                <div className="robots-tool__verdict-meta">
                  <span>{t("标准化路径：", "Normalized Path: ")}<code>{testResult.path}</code></span>
                  <span>
                    {t("命中规则组：", "Matched Group: ")}
                    <code>{testResult.matchedAgent || t("无匹配组（默认允许）", "None (allow by default)")}</code>
                  </span>
                  <span>
                    {t("生效指令：", "Winning Rule: ")}
                    <code>{testResult.matchedRule || t("无显式拦截（默认允许）", "No matching rule (allow)")}</code>
                  </span>
                </div>
              </div>
            </section>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
