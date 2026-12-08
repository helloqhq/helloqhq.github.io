import { useState } from "react";
import { ClipboardCopy } from "lucide-react";
import { Button, Card, CardContent, Field, Input, Select } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import { COORDINATE_KINDS, decimalToDms, dmsToDecimal, parseCoordinateNumber } from "../lib/coordinates";
import "./local-tools.css";
import "./coordinate-converter.css";

const PRECISION_OPTIONS = [0, 1, 2, 3, 4, 5, 6];

const HEMISPHERE_OPTIONS = {
  longitude: [
    { value: "", zh: "无（使用正负号）", en: "None (use sign)" },
    { value: "E", zh: "E 东经", en: "E East" },
    { value: "W", zh: "W 西经", en: "W West" },
  ],
  latitude: [
    { value: "", zh: "无（使用正负号）", en: "None (use sign)" },
    { value: "N", zh: "N 北纬", en: "N North" },
    { value: "S", zh: "S 南纬", en: "S South" },
  ],
};

export function CoordinateConverterTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const english = language === "en";
  const toast = useToast();

  const [precision, setPrecision] = useState(2);
  const [decimalInputs, setDecimalInputs] = useState({ longitude: "", latitude: "" });

  const [dmsKind, setDmsKind] = useState("longitude");
  const [dmsInputs, setDmsInputs] = useState({ degrees: "", minutes: "", seconds: "" });
  const [hemisphere, setHemisphere] = useState("");

  async function copy(value, message) {
    try {
      await copyText(value);
      toast(message, "success");
    } catch {
      toast(t("复制失败，请手动复制。", "Copy failed. Please copy manually."), "error");
    }
  }

  function decimalError(kind) {
    const raw = decimalInputs[kind];
    if (!raw.trim()) {
      return null;
    }
    const value = parseCoordinateNumber(raw);
    if (value === null) {
      return t("请输入数字，例如 116.397128。", "Enter a number, e.g. 116.397128.");
    }
    const limit = COORDINATE_KINDS[kind].max;
    if (Math.abs(value) > limit) {
      return t(
        `${COORDINATE_KINDS[kind].zh}范围为 -${limit} ~ ${limit}。`,
        `${COORDINATE_KINDS[kind].en} must be between -${limit} and ${limit}.`,
      );
    }
    return null;
  }

  function decimalResult(kind) {
    const raw = decimalInputs[kind];
    if (!raw.trim()) {
      return null;
    }
    const value = parseCoordinateNumber(raw);
    if (value === null || !Number.isFinite(value)) {
      return null;
    }
    return decimalToDms(value, { kind, precision });
  }

  function dmsError() {
    if (!dmsInputs.degrees.trim() && !dmsInputs.minutes.trim() && !dmsInputs.seconds.trim()) {
      return null;
    }
    const result = dmsToDecimal({ ...dmsInputs, hemisphere, kind: dmsKind });
    if (result.ok) {
      return null;
    }
    const limit = COORDINATE_KINDS[dmsKind].max;
    switch (result.error) {
      case "invalid-degrees":
        return t("度必须为整数，且使用半球时不能为负数。", "Degrees must be a whole number and cannot be negative when a hemisphere is set.");
      case "invalid-minutes":
        return t("分必须在 0 ~ 59 之间。", "Minutes must be between 0 and 59.");
      case "invalid-seconds":
        return t("秒必须在 0 ~ 59 之间。", "Seconds must be between 0 and 59.");
      case "invalid-hemisphere":
        return t("半球方向与经纬度类型不匹配。", "The hemisphere does not match the coordinate type.");
      default:
        return t(
          `${COORDINATE_KINDS[dmsKind].zh}范围为 -${limit} ~ ${limit}。`,
          `${COORDINATE_KINDS[dmsKind].en} must be between -${limit} and ${limit}.`,
        );
    }
  }

  const dmsConverted = (() => {
    if (!dmsInputs.degrees.trim() && !dmsInputs.minutes.trim() && !dmsInputs.seconds.trim()) {
      return null;
    }
    const result = dmsToDecimal({ ...dmsInputs, hemisphere, kind: dmsKind });
    return result.ok ? result.value : null;
  })();

  const dmsErrorMessage = dmsError();
  const dmsText = dmsConverted === null ? "" : dmsConverted.toFixed(6);

  return (
    <Card>
      <CardContent className="local-tool__content">
        <section className="local-tool__section">
          <h2>{t("十进制 → 度分秒", "Decimal → degrees, minutes, seconds")}</h2>
          <div className="coordinate-tool__controls">
            <Field label={t("秒的小数位", "Second decimals")} htmlFor="coordinate-precision">
              <Select
                id="coordinate-precision"
                value={precision}
                onChange={(event) => setPrecision(Number(event.target.value))}
              >
                {PRECISION_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="coordinate-tool__blocks">
            {["longitude", "latitude"].map((kind) => {
              const meta = COORDINATE_KINDS[kind];
              const result = decimalResult(kind);
              const error = decimalError(kind);
              return (
                <div key={kind} className="coordinate-tool__block">
                  <Field
                    label={`${english ? meta.en : meta.zh}（${t("十进制", "decimal")}）`}
                    htmlFor={`coordinate-decimal-${kind}`}
                  >
                    <Input
                      id={`coordinate-decimal-${kind}`}
                      mono
                      inputMode="decimal"
                      value={decimalInputs[kind]}
                      placeholder={kind === "longitude" ? "116.397128" : "39.916527"}
                      onChange={(event) =>
                        setDecimalInputs((current) => ({ ...current, [kind]: event.target.value }))
                      }
                    />
                  </Field>

                  {error ? <p className="local-tool__error">{error}</p> : null}

                  {result?.ok ? (
                    <div className="coordinate-tool__result">
                      <div className="coordinate-tool__result-row">
                        <span className="coordinate-tool__result-label">{t("度分秒", "DMS")}</span>
                        <code>{result.text}</code>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copy(result.text, t("已复制度分秒", "DMS copied"))}
                          aria-label={t("复制度分秒", "Copy DMS")}
                        >
                          <ClipboardCopy size={15} />
                        </Button>
                      </div>
                      <div className="coordinate-tool__result-row">
                        <span className="coordinate-tool__result-label">{t("带半球", "With hemisphere")}</span>
                        <code>{result.hemisphereText}</code>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copy(result.hemisphereText, t("已复制带半球结果", "Hemisphere result copied"))}
                          aria-label={t("复制带半球结果", "Copy hemisphere result")}
                        >
                          <ClipboardCopy size={15} />
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>

        <section className="local-tool__section">
          <h2>{t("度分秒 → 十进制", "Degrees, minutes, seconds → decimal")}</h2>
          <div className="coordinate-tool__controls">
            <Field label={t("类型", "Type")} htmlFor="coordinate-dms-kind">
              <Select
                id="coordinate-dms-kind"
                value={dmsKind}
                onChange={(event) => {
                  setDmsKind(event.target.value);
                  setHemisphere("");
                }}
              >
                <option value="longitude">{t("经度", "Longitude")}</option>
                <option value="latitude">{t("纬度", "Latitude")}</option>
              </Select>
            </Field>
            <Field label={t("度", "Degrees")} htmlFor="coordinate-dms-degrees">
              <Input
                id="coordinate-dms-degrees"
                mono
                inputMode="numeric"
                value={dmsInputs.degrees}
                placeholder="116"
                onChange={(event) => setDmsInputs((current) => ({ ...current, degrees: event.target.value }))}
              />
            </Field>
            <Field label={t("分", "Minutes")} htmlFor="coordinate-dms-minutes">
              <Input
                id="coordinate-dms-minutes"
                mono
                inputMode="decimal"
                value={dmsInputs.minutes}
                placeholder="23"
                onChange={(event) => setDmsInputs((current) => ({ ...current, minutes: event.target.value }))}
              />
            </Field>
            <Field label={t("秒", "Seconds")} htmlFor="coordinate-dms-seconds">
              <Input
                id="coordinate-dms-seconds"
                mono
                inputMode="decimal"
                value={dmsInputs.seconds}
                placeholder="49.66"
                onChange={(event) => setDmsInputs((current) => ({ ...current, seconds: event.target.value }))}
              />
            </Field>
            <Field label={t("半球", "Hemisphere")} htmlFor="coordinate-dms-hemisphere">
              <Select
                id="coordinate-dms-hemisphere"
                value={hemisphere}
                onChange={(event) => setHemisphere(event.target.value)}
              >
                {HEMISPHERE_OPTIONS[dmsKind].map((option) => (
                  <option key={option.value} value={option.value}>
                    {english ? option.en : option.zh}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          {dmsErrorMessage ? <p className="local-tool__error">{dmsErrorMessage}</p> : null}

          <div className="coordinate-tool__result">
            <div className="coordinate-tool__result-row">
              <span className="coordinate-tool__result-label">{t("十进制", "Decimal")}</span>
              <code>{dmsText || "—"}</code>
              <Button
                variant="ghost"
                size="sm"
                disabled={!dmsText}
                onClick={() => copy(dmsText, t("已复制十进制坐标", "Decimal coordinate copied"))}
                aria-label={t("复制十进制坐标", "Copy decimal coordinate")}
              >
                <ClipboardCopy size={15} />
              </Button>
            </div>
          </div>

          <p className="local-tool__note">
            {t(
              "换算公式：十进制 = 度 + 分 ÷ 60 + 秒 ÷ 3600；经度范围 -180 ~ 180，纬度范围 -90 ~ 90。",
              "Formula: decimal = degrees + minutes / 60 + seconds / 3600. Longitude ranges from -180 to 180, latitude from -90 to 90.",
            )}
          </p>
        </section>
      </CardContent>
    </Card>
  );
}
