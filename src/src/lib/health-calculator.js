// Pure-frontend Health Metrics Calculator: BMI (China WS/T 428 & WHO), BMR, TDEE,
// Ideal Weight, Macro Split, and Waist-to-Hip Ratio.

export const ACTIVITY_LEVELS = [
  { id: "sedentary", factor: 1.2, zh: "久坐不动（几乎不运动）", en: "Sedentary (little or no exercise)" },
  { id: "light", factor: 1.375, zh: "轻度活动（每周运动 1–3 次）", en: "Lightly active (1–3 days/week)" },
  { id: "moderate", factor: 1.55, zh: "中度活动（每周运动 3–5 次）", en: "Moderately active (3–5 days/week)" },
  { id: "very", factor: 1.725, zh: "高度活动（每周运动 6–7 次）", en: "Very active (6–7 days/week)" },
  { id: "extra", factor: 1.9, zh: "极高强度（体力劳动/每日两练）", en: "Extra active (physical job / 2x training)" },
];

export function classifyBmi(bmi, standard = "china") {
  if (standard === "who") {
    if (bmi < 18.5) return { code: "underweight", tone: "info", zh: "体重过轻", en: "Underweight", range: "< 18.5" };
    if (bmi < 25) return { code: "normal", tone: "success", zh: "正常范围", en: "Normal Weight", range: "18.5 – 24.9" };
    if (bmi < 30) return { code: "overweight", tone: "warning", zh: "超重", en: "Overweight", range: "25.0 – 29.9" };
    return { code: "obese", tone: "danger", zh: "肥胖", en: "Obese", range: "≥ 30.0" };
  }
  // Chinese Adult Standard WS/T 428-2013
  if (bmi < 18.5) return { code: "underweight", tone: "info", zh: "体重过轻", en: "Underweight", range: "< 18.5" };
  if (bmi < 24) return { code: "normal", tone: "success", zh: "正常范围", en: "Normal Weight", range: "18.5 – 23.9" };
  if (bmi < 28) return { code: "overweight", tone: "warning", zh: "超重", en: "Overweight", range: "24.0 – 27.9" };
  return { code: "obese", tone: "danger", zh: "肥胖", en: "Obese", range: "≥ 28.0" };
}

export function calculateHealthMetrics({
  gender = "male",
  age = 28,
  heightCm = 175,
  weightKg = 70,
  activityId = "moderate",
  standard = "china",
  waistCm = "",
  hipCm = "",
} = {}) {
  const h = Number(heightCm);
  const w = Number(weightKg);
  const a = Number(age);

  if (!Number.isFinite(h) || h < 50 || h > 260) throw new Error("INVALID_HEIGHT");
  if (!Number.isFinite(w) || w < 10 || w > 400) throw new Error("INVALID_WEIGHT");
  if (!Number.isFinite(a) || a < 5 || a > 120) throw new Error("INVALID_AGE");

  const heightM = h / 100;
  const bmi = w / (heightM * heightM);
  const category = classifyBmi(bmi, standard);

  const normalMaxBmi = standard === "who" ? 24.9 : 23.9;
  const healthyWeightMin = 18.5 * heightM * heightM;
  const healthyWeightMax = normalMaxBmi * heightM * heightM;

  // Devine Ideal Weight (height in inches over 5ft = 60 in)
  const inchesOver5Ft = Math.max(0, h / 2.54 - 60);
  const devineIdealKg = (gender === "female" ? 45.5 : 50.0) + 2.3 * inchesOver5Ft;

  // Mifflin-St Jeor BMR (most widely validated)
  const bmrMifflin =
    gender === "female"
      ? 10 * w + 6.25 * h - 5 * a - 161
      : 10 * w + 6.25 * h - 5 * a + 5;

  // Revised Harris-Benedict BMR (1984)
  const bmrHarris =
    gender === "female"
      ? 447.593 + 9.247 * w + 3.098 * h - 4.33 * a
      : 88.362 + 13.397 * w + 4.799 * h - 5.677 * a;

  const activity = ACTIVITY_LEVELS.find((item) => item.id === activityId) || ACTIVITY_LEVELS[2];
  const tdee = bmrMifflin * activity.factor;

  const targets = {
    fatLoss: Math.max(1200, Math.round(tdee - 500)),
    mildLoss: Math.max(1200, Math.round(tdee - 300)),
    maintain: Math.round(tdee),
    leanGain: Math.round(tdee + 300),
  };

  // Balanced daily macros for maintenance (30% protein, 45% carbs, 25% fat)
  const macros = {
    proteinGrams: Math.round((targets.maintain * 0.3) / 4),
    carbsGrams: Math.round((targets.maintain * 0.45) / 4),
    fatGrams: Math.round((targets.maintain * 0.25) / 9),
  };

  // Optional Waist-to-Hip Ratio (WHO threshold: >0.90 male, >0.85 female)
  let whr = null;
  const waist = Number(waistCm);
  const hip = Number(hipCm);
  if (waistCm !== "" && hipCm !== "" && Number.isFinite(waist) && Number.isFinite(hip) && waist > 20 && hip > 20) {
    const ratio = waist / hip;
    const highRisk = gender === "female" ? ratio >= 0.85 : ratio >= 0.9;
    whr = {
      ratio: Number(ratio.toFixed(2)),
      highRisk,
      label: highRisk
        ? { zh: "中心型肥胖风险偏高", en: "Elevated Abdominal Risk" }
        : { zh: "腰臀比健康范围", en: "Healthy Waist-to-Hip Ratio" },
    };
  }

  // Gauge progress percentage (BMI 14..36 mapped to 0..100%)
  const gaugePercent = Math.min(100, Math.max(0, ((bmi - 14) / (36 - 14)) * 100));

  return {
    bmi: Number(bmi.toFixed(1)),
    category,
    gaugePercent: Number(gaugePercent.toFixed(1)),
    healthyWeightMin: Number(healthyWeightMin.toFixed(1)),
    healthyWeightMax: Number(healthyWeightMax.toFixed(1)),
    devineIdealKg: Number(devineIdealKg.toFixed(1)),
    bmrMifflin: Math.round(bmrMifflin),
    bmrHarris: Math.round(bmrHarris),
    tdee: Math.round(tdee),
    waterLiters: Number((w * 0.033).toFixed(1)),
    targets,
    macros,
    whr,
  };
}
