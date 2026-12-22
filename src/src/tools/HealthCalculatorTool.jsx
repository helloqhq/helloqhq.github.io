import { useMemo, useState } from "react";
import { Badge, Card, CardContent, Field, Input, Select, StatGrid } from "../components/ui";
import {
  ACTIVITY_LEVELS,
  calculateHealthMetrics,
} from "../lib/health-calculator";
import "./local-tools.css";
import "./bejson-batch8.css";

export function HealthCalculatorTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);

  const [gender, setGender] = useState("male");
  const [age, setAge] = useState("28");
  const [heightCm, setHeightCm] = useState("175");
  const [weightKg, setWeightKg] = useState("70");
  const [activityId, setActivityId] = useState("moderate");
  const [standard, setStandard] = useState("china");
  const [waistCm, setWaistCm] = useState("");
  const [hipCm, setHipCm] = useState("");

  const result = useMemo(() => {
    try {
      return {
        ok: true,
        data: calculateHealthMetrics({
          gender,
          age,
          heightCm,
          weightKg,
          activityId,
          standard,
          waistCm,
          hipCm,
        }),
      };
    } catch {
      return {
        ok: false,
        error: t("请输入合理的身高 (50–260 cm)、体重 (10–400 kg) 与年龄 (5–120 岁)。", "Enter valid height (50–260 cm), weight (10–400 kg) and age (5–120)."),
      };
    }
  }, [gender, age, heightCm, weightKg, activityId, standard, waistCm, hipCm, language]);

  const bannerToneClass = (tone) => {
    if (tone === "success") return "b8-banner--success";
    if (tone === "warning") return "b8-banner--warning";
    if (tone === "danger") return "b8-banner--danger";
    return "";
  };

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="b8-grid-4">
          <Field label={t("性别", "Gender")}>
            <Select value={gender} onChange={(e) => setGender(e.target.value)}>
              <option value="male">{t("男性", "Male")}</option>
              <option value="female">{t("女性", "Female")}</option>
            </Select>
          </Field>
          <Field label={t("年龄 (岁)", "Age (years)")}>
            <Input mono type="number" min="5" max="120" value={age} onChange={(e) => setAge(e.target.value)} />
          </Field>
          <Field label={t("身高 (cm)", "Height (cm)")}>
            <Input mono type="number" min="50" max="260" step="0.5" value={heightCm} onChange={(e) => setHeightCm(e.target.value)} />
          </Field>
          <Field label={t("体重 (kg)", "Weight (kg)")}>
            <Input mono type="number" min="10" max="400" step="0.1" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} />
          </Field>
        </div>

        <div className="b8-grid-4">
          <Field label={t("日常活动强度", "Activity Level")}>
            <Select value={activityId} onChange={(e) => setActivityId(e.target.value)}>
              {ACTIVITY_LEVELS.map((lvl) => (
                <option key={lvl.id} value={lvl.id}>{language === "en" ? lvl.en : lvl.zh}</option>
              ))}
            </Select>
          </Field>
          <Field label={t("BMI 判定标准", "BMI Standard")}>
            <Select value={standard} onChange={(e) => setStandard(e.target.value)}>
              <option value="china">{t("中国成人标准 (WS/T 428 · 18.5–23.9)", "China Adult Standard (18.5–23.9)")}</option>
              <option value="who">{t("WHO 国际标准 (18.5–24.9)", "WHO International (18.5–24.9)")}</option>
            </Select>
          </Field>
          <Field label={t("腰围 cm（选填，算腰臀比）", "Waist cm (Optional)")}>
            <Input mono type="number" min="20" max="200" value={waistCm} onChange={(e) => setWaistCm(e.target.value)} placeholder="80" />
          </Field>
          <Field label={t("臀围 cm（选填）", "Hip cm (Optional)")}>
            <Input mono type="number" min="20" max="200" value={hipCm} onChange={(e) => setHipCm(e.target.value)} placeholder="95" />
          </Field>
        </div>

        {!result.ok ? (
          <p className="local-tool__error">{result.error}</p>
        ) : (
          <>
            <div className={`b8-banner ${bannerToneClass(result.data.category.tone)}`}>
              <div>
                <strong>BMI: {result.data.bmi}</strong> —{" "}
                {language === "en" ? result.data.category.en : result.data.category.zh} ({result.data.category.range})
              </div>
              <Badge>
                {t(
                  `健康体重范围：${result.data.healthyWeightMin} – ${result.data.healthyWeightMax} kg`,
                  `Healthy weight: ${result.data.healthyWeightMin} – ${result.data.healthyWeightMax} kg`,
                )}
              </Badge>
            </div>

            <div>
              <div className="b8-bmi-gauge">
                <div className="b8-bmi-pointer" style={{ left: `${result.data.gaugePercent}%` }} />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.74rem", color: "var(--text-muted)" }}>
                <span>14 ({t("过轻", "Under")})</span>
                <span>18.5 ({t("正常", "Normal")})</span>
                <span>{standard === "who" ? "25.0" : "24.0"} ({t("超重", "Over")})</span>
                <span>{standard === "who" ? "30.0" : "28.0"} ({t("肥胖", "Obese")})</span>
                <span>36+</span>
              </div>
            </div>

            <StatGrid
              items={[
                { label: t("基础代谢率 BMR (Mifflin-St Jeor)", "BMR (Mifflin-St Jeor)"), value: `${result.data.bmrMifflin} kcal/d` },
                { label: t("基础代谢率 BMR (Harris-Benedict)", "BMR (Harris-Benedict)"), value: `${result.data.bmrHarris} kcal/d` },
                { label: t("每日总消耗 TDEE", "Daily Expenditure (TDEE)"), value: `${result.data.tdee} kcal/d` },
                { label: t("理想参考体重 (Devine) / 建议饮水", "Ideal Weight / Daily Water"), value: `${result.data.devineIdealKg} kg · ${result.data.waterLiters} L` },
              ]}
            />

            <div className="b8-grid-2">
              <div className="b8-panel">
                <div className="b8-panel__head">
                  <h3>{t("每日热量摄入目标建议", "Daily Calorie Targets")}</h3>
                </div>
                <div className="b8-kv-grid">
                  <div className="b8-kv-card">
                    <span className="b8-kv-card__label">{t("减脂目标 (-500 kcal)", "Fat Loss (-500 kcal)")}</span>
                    <div className="b8-kv-card__value">{result.data.targets.fatLoss} kcal</div>
                  </div>
                  <div className="b8-kv-card">
                    <span className="b8-kv-card__label">{t("温和减脂 (-300 kcal)", "Mild Cut (-300 kcal)")}</span>
                    <div className="b8-kv-card__value">{result.data.targets.mildLoss} kcal</div>
                  </div>
                  <div className="b8-kv-card">
                    <span className="b8-kv-card__label">{t("维持当前体重", "Maintain Weight")}</span>
                    <div className="b8-kv-card__value">{result.data.targets.maintain} kcal</div>
                  </div>
                  <div className="b8-kv-card">
                    <span className="b8-kv-card__label">{t("增肌热量盈余 (+300 kcal)", "Lean Bulk (+300 kcal)")}</span>
                    <div className="b8-kv-card__value">{result.data.targets.leanGain} kcal</div>
                  </div>
                </div>
              </div>

              <div className="b8-panel">
                <div className="b8-panel__head">
                  <h3>{t("均衡三大营养素参考 (按维持热量)", "Balanced Daily Macros (Maintenance)")}</h3>
                </div>
                <div className="b8-kv-grid">
                  <div className="b8-kv-card">
                    <span className="b8-kv-card__label">{t("蛋白质 (30%)", "Protein (30%)")}</span>
                    <div className="b8-kv-card__value">{result.data.macros.proteinGrams} g</div>
                  </div>
                  <div className="b8-kv-card">
                    <span className="b8-kv-card__label">{t("碳水化合物 (45%)", "Carbs (45%)")}</span>
                    <div className="b8-kv-card__value">{result.data.macros.carbsGrams} g</div>
                  </div>
                  <div className="b8-kv-card">
                    <span className="b8-kv-card__label">{t("健康脂肪 (25%)", "Fat (25%)")}</span>
                    <div className="b8-kv-card__value">{result.data.macros.fatGrams} g</div>
                  </div>
                  {result.data.whr && (
                    <div className="b8-kv-card">
                      <span className="b8-kv-card__label">{t("腰臀比 (WHR)", "Waist-to-Hip Ratio")}</span>
                      <div className="b8-kv-card__value">
                        {result.data.whr.ratio} · {language === "en" ? result.data.whr.label.en : result.data.whr.label.zh}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <p className="local-tool__note">
              {t("提示：计算结果仅供日常健康与健身参考，不替代专业医疗诊断；运动员或孕妇等特殊人群请结合专业体成分检测评估。", "Note: Metrics are estimates for general wellness and do not replace medical advice.")}
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
