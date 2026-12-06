import { useMemo, useState } from "react";
import { Copy, Download, Eraser, Eye, EyeOff, FlaskConical, ShieldCheck } from "lucide-react";
import { Badge, Button, Card, CardContent, Field, StatGrid, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import {
  analyzeIdCards,
  getIdErrorText,
  getIdWarningText,
  normalizeIdNumber,
} from "../lib/id-card";
import "./local-tools.css";
import "./id-card.css";

// 示例号码由公开的编码规则示例构成，不对应任何真实个人。
const SAMPLE_TEXT = ["11010519491231002X", "110105194912310021", "110105491231002"].join("\n");

function genderText(gender, t) {
  if (gender === "male") {
    return t("男", "Male");
  }
  if (gender === "female") {
    return t("女", "Female");
  }
  return "—";
}

function regionText(region, t) {
  if (!region) {
    return "—";
  }
  const parts = [region.province, region.city, region.county].filter(Boolean);
  if (!parts.length) {
    return t("未知地区", "Unknown");
  }
  return parts.join(" / ") + (region.resolved ? "" : ` (${t("历史代码", "historical")})`);
}

function buildCsv(results, t) {
  const header = ["号码", "类型", "有效", "错误", "提示", "省", "市", "县区", "出生日期", "年龄", "性别", "星座", "生肖"];
  const escape = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  const rows = results.map((item) =>
    [
      item.type === "15" ? item.converted : item.normalized,
      item.type || "",
      item.valid ? "是" : "否",
      item.errors.map((code) => getIdErrorText(code)).join("；"),
      item.warnings.map((code) => getIdWarningText(code)).join("；"),
      item.region?.province ?? "",
      item.region?.city ?? "",
      item.region?.county ?? "",
      item.birthday,
      item.age ?? "",
      genderText(item.gender, t),
      item.starSign,
      item.zodiac,
    ]
      .map(escape)
      .join(","),
  );
  return `\uFEFF${[header.map(escape).join(","), ...rows].join("\r\n")}`;
}

export function IdCardValidatorTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const [text, setText] = useState(SAMPLE_TEXT);
  const [reveal, setReveal] = useState(false);

  const analysis = useMemo(() => analyzeIdCards(text, { language }), [text, language]);
  const { results, summary } = analysis;
  const single = results.length === 1 ? results[0] : null;
  const resultCount = results.length;

  const stats = [
    { label: t("识别号码", "Detected"), value: summary.total },
    { label: t("有效", "Valid"), value: summary.valid },
    { label: t("无效", "Invalid"), value: summary.invalid },
    { label: t("15 位旧号", "Legacy 15-digit"), value: summary.legacy },
  ];

  async function copyValue(value, message) {
    try {
      await copyText(value);
      toast(message, "success");
    } catch {
      toast(t("复制失败", "Copy failed"), "error");
    }
  }

  function exportCsv() {
    if (!results.length) {
      return;
    }
    downloadTextFile("id-card-results.csv", buildCsv(results, t), "text/csv;charset=utf-8");
    toast(t("已导出 CSV", "CSV exported"), "success");
  }

  return (
    <Card>
      <CardContent className="local-tool__content">
        <p className="id-card-tool__privacy">
          <ShieldCheck size={16} aria-hidden="true" />
          {t(
            "号码只在当前浏览器内校验，不会上传。本工具只检查编码规则（长度、地址码、出生日期、校验位），不能核验号码是否真实存在或与真人对应。",
            "Numbers are checked only in this browser and never uploaded. The tool verifies the numbering rules (length, address code, birth date, check digit); it cannot confirm that a number exists or belongs to a real person.",
          )}
        </p>

        <Field
          label={t("身份证号码", "ID numbers")}
          hint={t("每行一个，也可以直接粘贴包含号码的混合文本；支持 18 位与 15 位旧号", "One per line, or paste mixed text containing numbers. 18-digit and legacy 15-digit forms are supported")}
          htmlFor="id-card-input"
        >
          <Textarea
            id="id-card-input"
            mono
            rows={5}
            spellCheck={false}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="11010519491231002X"
          />
        </Field>

        <div className="button-row">
          <Button
            variant="secondary"
            onClick={() => {
              const normalized = results.map((item) => (item.type === "15" ? item.converted : item.normalized));
              copyValue(normalized.join("\n"), t("已复制规范化的 18 位号码", "Normalized 18-digit numbers copied"));
            }}
            disabled={!results.some((item) => item.type)}
          >
            <Copy size={15} />
            {t("复制为 18 位", "Copy as 18-digit")}
          </Button>
          <Button variant="secondary" onClick={exportCsv} disabled={!resultCount}>
            <Download size={15} />
            {t("导出 CSV", "Export CSV")}
          </Button>
          <Button variant="outline" onClick={() => setText(SAMPLE_TEXT)}>
            <FlaskConical size={15} />
            {t("示例", "Sample")}
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setText("");
              setReveal(false);
            }}
          >
            <Eraser size={15} />
            {t("清空", "Clear")}
          </Button>
          <Button
            variant="ghost"
            onClick={() => setReveal((value) => !value)}
            aria-pressed={reveal}
            title={reveal ? t("隐藏号码中间位", "Hide the middle digits") : t("显示完整号码", "Show full numbers")}
          >
            {reveal ? <EyeOff size={15} /> : <Eye size={15} />}
            {reveal ? t("隐藏号码", "Mask numbers") : t("显示完整号码", "Reveal numbers")}
          </Button>
        </div>

        {resultCount ? (
          <>
            <StatGrid compact items={stats} />

            {single ? (
              <div className="id-card-tool__detail" aria-live="polite">
                <div className="id-card-tool__detail-head">
                  <code className="id-card-tool__number">{reveal ? single.formatted : single.masked}</code>
                  <Badge tone={single.valid ? "success" : "warning"}>
                    {single.valid ? t("校验通过", "Valid") : t("校验不通过", "Invalid")}
                  </Badge>
                </div>
                {single.type === "15" ? (
                  <p className="local-tool__note">
                    {t("升级后的 18 位号码：", "Upgraded 18-digit number: ")}
                    <code>{single.converted}</code>
                  </p>
                ) : null}
                <dl className="id-card-tool__facts">
                  <dt>{t("归属地", "Region")}</dt>
                  <dd>{regionText(single.region, t)}</dd>
                  <dt>{t("出生日期", "Date of birth")}</dt>
                  <dd>{single.birthday || "—"}</dd>
                  <dt>{t("年龄", "Age")}</dt>
                  <dd>{single.age === null ? "—" : t(`${single.age} 岁`, `${single.age}`)}</dd>
                  <dt>{t("性别", "Gender")}</dt>
                  <dd>{genderText(single.gender, t)}</dd>
                  <dt>{t("星座", "Star sign")}</dt>
                  <dd>{single.starSign || "—"}</dd>
                  <dt>{t("生肖", "Zodiac")}</dt>
                  <dd>{single.zodiac || "—"}</dd>
                </dl>
                {single.errors.length ? (
                  <ul className="id-card-tool__issues">
                    {single.errors.map((code) => (
                      <li key={code} className="local-tool__error">
                        {getIdErrorText(code, language)}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {single.warnings.length ? (
                  <ul className="id-card-tool__issues">
                    {single.warnings.map((code) => (
                      <li key={code} className="local-tool__note">
                        {getIdWarningText(code, language)}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}

            <div className="local-tool__table-scroll">
              <table className="local-tool__table id-card-tool__table">
                <thead>
                  <tr>
                    <th>{t("号码", "Number")}</th>
                    <th>{t("结果", "Result")}</th>
                    <th>{t("归属地", "Region")}</th>
                    <th>{t("出生日期", "Date of birth")}</th>
                    <th>{t("性别", "Gender")}</th>
                    <th>{t("星座 / 生肖", "Star sign / Zodiac")}</th>
                    <th>{t("原因 / 提示", "Reason / note")}</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((item, index) => (
                    <tr key={`${item.normalized}-${index}`}>
                      <td>
                        <code>{reveal ? item.formatted || item.normalized : item.masked || item.normalized}</code>
                      </td>
                      <td>
                        <Badge tone={item.valid ? "success" : "warning"}>{item.valid ? t("有效", "Valid") : t("无效", "Invalid")}</Badge>
                        {item.type === "15" ? <Badge>{t("15 位", "15-digit")}</Badge> : null}
                      </td>
                      <td>{regionText(item.region, t)}</td>
                      <td>{item.birthday || "—"}</td>
                      <td>{genderText(item.gender, t)}</td>
                      <td>
                        {item.starSign || "—"}
                        {item.starSign && item.zodiac ? " / " : ""}
                        {item.zodiac || ""}
                      </td>
                      <td className="id-card-tool__reason">
                        {item.errors.map((code) => (
                          <span key={code} className="local-tool__error">{getIdErrorText(code, language)}</span>
                        ))}
                        {item.warnings.map((code) => (
                          <span key={code} className="local-tool__note">{getIdWarningText(code, language)}</span>
                        ))}
                        {item.valid && !item.warnings.length ? "—" : ""}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p className="local-tool__note">{t("输入内容中没有识别到身份证号码。", "No ID numbers were detected in the input.")}</p>
        )}

        <p className="local-tool__note">
          {t(
            "地址码按公开的行政区划代码表解析；号码以首次登记时的区划为准，之后调整过的旧代码可能查不到名称，这不影响校验结论。",
            "Address codes are resolved against a public administrative division table. Numbers keep the divisions in effect when first registered, so renamed or merged codes may not resolve; this does not affect the validation result.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}
