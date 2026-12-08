import test from "node:test";
import assert from "node:assert/strict";
import {
  PPI_LIMITS,
  RESOLUTION_PRESETS,
  calculatePpi,
  calculatePpiFromText,
  formatPpiValue,
  parsePpiNumber,
  ppiMessage,
  simplifyAspectRatio,
} from "../src/lib/ppi-calculator.js";

test("parsePpiNumber accepts plain numbers, separators and full-width digits", () => {
  assert.equal(parsePpiNumber("1920").value, 1920);
  assert.equal(parsePpiNumber(" 1920 ").value, 1920);
  assert.equal(parsePpiNumber("1,920").value, 1920);
  assert.equal(parsePpiNumber("24.5").value, 24.5);
  assert.equal(parsePpiNumber(".5").value, 0.5);
  assert.equal(parsePpiNumber("１９２０").value, 1920);
  assert.equal(parsePpiNumber("24。5").value, 24.5);
  // 取值范围交给 calculatePpi 判断，这里只校验格式。
  assert.equal(parsePpiNumber("-5").value, -5);
  assert.equal(parsePpiNumber("+5").value, 5);
});

test("parsePpiNumber reports EMPTY and INVALID without guessing", () => {
  for (const empty of ["", "   ", null, undefined]) {
    assert.equal(parsePpiNumber(empty).error, "EMPTY", String(empty));
  }
  for (const invalid of ["abc", "1e3", "1.2.3", "-", "12px", "--1", "1,5", "0x10", "１２a"]) {
    assert.equal(parsePpiNumber(invalid).error, "INVALID", invalid);
  }
});

test("calculatePpi derives PPI, dot pitch, physical size and area", () => {
  const result = calculatePpi({ width: 1920, height: 1080, diagonal: 24 });
  assert.equal(result.ok, true);
  assert.ok(Math.abs(result.diagonalPixels - Math.hypot(1920, 1080)) < 1e-9);
  assert.ok(Math.abs(result.ppi - 2202.907170082698 / 24) < 1e-9);
  assert.ok(Math.abs(result.dotPitchMm - 25.4 / result.ppi) < 1e-12);
  assert.ok(Math.abs(result.widthInches - 1920 / result.ppi) < 1e-9);
  assert.ok(Math.abs(result.heightInches - 1080 / result.ppi) < 1e-9);
  assert.ok(Math.abs(result.widthCm - (1920 / result.ppi) * 2.54) < 1e-9);
  assert.ok(Math.abs(result.heightCm - (1080 / result.ppi) * 2.54) < 1e-9);
  assert.ok(Math.abs(result.areaSquareInches - result.widthInches * result.heightInches) < 1e-9);
  assert.equal(result.megapixels, 2.0736);
  assert.equal(result.aspectRatio.text, "16:9");
  // 常见 24 英寸 1080p 显示器的参考值。
  assert.ok(result.ppi > 91.7 && result.ppi < 91.8);
  assert.ok(result.dotPitchMm > 0.276 && result.dotPitchMm < 0.277);
});

test("calculatePpi matches the reference formula for known resolutions", () => {
  const reference = (width, height, diagonal) => Math.sqrt(width ** 2 + height ** 2) / diagonal;
  for (const preset of RESOLUTION_PRESETS) {
    const result = calculatePpi({ width: preset.width, height: preset.height, diagonal: 27 });
    assert.equal(result.ok, true, preset.id);
    assert.ok(
      Math.abs(result.ppi - reference(preset.width, preset.height, 27)) < 1e-9,
      preset.id,
    );
    assert.ok(Math.abs(result.dotPitchMm - 25.4 / result.ppi) < 1e-12, preset.id);
  }
});

test("calculatePpi rejects zero, negative, non-numeric and oversized input", () => {
  assert.deepEqual(calculatePpi({ width: 0, height: 1080, diagonal: 24 }), {
    ok: false,
    error: "NON_POSITIVE",
    field: "width",
  });
  assert.deepEqual(calculatePpi({ width: 1920, height: -1080, diagonal: 24 }), {
    ok: false,
    error: "NON_POSITIVE",
    field: "height",
  });
  assert.deepEqual(calculatePpi({ width: 1920, height: 1080, diagonal: 0 }), {
    ok: false,
    error: "NON_POSITIVE",
    field: "diagonal",
  });
  assert.deepEqual(calculatePpi({ width: "1920", height: 1080, diagonal: 24 }), {
    ok: false,
    error: "INVALID",
    field: "width",
  });
  assert.deepEqual(calculatePpi({ width: 1920, height: Number.NaN, diagonal: 24 }), {
    ok: false,
    error: "INVALID",
    field: "height",
  });
  assert.deepEqual(calculatePpi({ width: 1920, height: 1080, diagonal: Number.POSITIVE_INFINITY }), {
    ok: false,
    error: "INVALID",
    field: "diagonal",
  });
  assert.deepEqual(calculatePpi(), { ok: false, error: "INVALID", field: "width" });
  assert.deepEqual(calculatePpi({ width: PPI_LIMITS.maxPixels + 1, height: 1080, diagonal: 24 }), {
    ok: false,
    error: "TOO_LARGE",
    field: "width",
  });
  assert.deepEqual(calculatePpi({ width: 1920, height: PPI_LIMITS.maxPixels + 1, diagonal: 24 }), {
    ok: false,
    error: "TOO_LARGE",
    field: "height",
  });
  assert.deepEqual(
    calculatePpi({ width: 1920, height: 1080, diagonal: PPI_LIMITS.maxDiagonalInches + 1 }),
    { ok: false, error: "TOO_LARGE", field: "diagonal" },
  );
  // 边界值本身是合法的。
  assert.equal(
    calculatePpi({ width: PPI_LIMITS.maxPixels, height: 1080, diagonal: PPI_LIMITS.maxDiagonalInches }).ok,
    true,
  );
});

test("simplifyAspectRatio reduces to the simplest integer ratio", () => {
  assert.deepEqual(simplifyAspectRatio(1920, 1080), [16, 9]);
  assert.deepEqual(simplifyAspectRatio(3840, 2160), [16, 9]);
  assert.deepEqual(simplifyAspectRatio(2560, 1440), [16, 9]);
  assert.deepEqual(simplifyAspectRatio(1080, 1920), [9, 16]);
  assert.deepEqual(simplifyAspectRatio(1536, 2048), [3, 4]);
  assert.deepEqual(simplifyAspectRatio(3440, 1440), [43, 18]);
  assert.deepEqual(simplifyAspectRatio(1366, 768), [683, 384]);
  assert.deepEqual(simplifyAspectRatio(1179, 2556), [131, 284]);
  assert.deepEqual(simplifyAspectRatio(1000, 1000), [1, 1]);
});

test("simplifyAspectRatio scales fractional pixels before reducing", () => {
  assert.deepEqual(simplifyAspectRatio(1920.5, 1080.5), [3841, 2161]);
  assert.deepEqual(simplifyAspectRatio(16.5, 9), [11, 6]);
  const [width, height] = simplifyAspectRatio(1920.12345, 1080.54321);
  assert.equal(Number.isInteger(width), true);
  assert.equal(Number.isInteger(height), true);
});

test("calculatePpiFromText combines parsing errors with field names", () => {
  const ok = calculatePpiFromText("1920", "1080", "24");
  assert.equal(ok.ok, true);
  assert.equal(ok.aspectRatio.text, "16:9");
  assert.deepEqual(calculatePpiFromText("", "1080", "24"), {
    ok: false,
    error: "EMPTY",
    field: "width",
  });
  assert.deepEqual(calculatePpiFromText("1920", "abc", "24"), {
    ok: false,
    error: "INVALID",
    field: "height",
  });
  assert.deepEqual(calculatePpiFromText("1920", "1080", ""), {
    ok: false,
    error: "EMPTY",
    field: "diagonal",
  });
  assert.deepEqual(calculatePpiFromText("0", "1080", "24"), {
    ok: false,
    error: "NON_POSITIVE",
    field: "width",
  });
  assert.deepEqual(calculatePpiFromText("1920", "1080", "2000"), {
    ok: false,
    error: "TOO_LARGE",
    field: "diagonal",
  });
});

test("formatPpiValue rounds to fixed decimals and guards invalid input", () => {
  assert.equal(formatPpiValue(91.7878, 2), "91.79");
  assert.equal(formatPpiValue(91.7878, 1), "91.8");
  assert.equal(formatPpiValue(0.276726, 4), "0.2767");
  assert.equal(formatPpiValue(16, 0), "16");
  assert.equal(formatPpiValue(2, 1), "2.0");
  assert.equal(formatPpiValue(-0.0001, 2), "0.00");
  assert.equal(formatPpiValue(Number.NaN), "");
  assert.equal(formatPpiValue(Number.POSITIVE_INFINITY), "");
  assert.equal(formatPpiValue(null), "");
  assert.equal(formatPpiValue("91.79"), "");
});

test("resolution presets are unique, bilingual and calculable", () => {
  assert.equal(new Set(RESOLUTION_PRESETS.map((preset) => preset.id)).size, RESOLUTION_PRESETS.length);
  const sizes = RESOLUTION_PRESETS.map((preset) => `${preset.width}x${preset.height}`);
  assert.equal(new Set(sizes).size, RESOLUTION_PRESETS.length);
  for (const preset of RESOLUTION_PRESETS) {
    assert.ok(preset.zh && preset.en, preset.id);
    assert.equal(calculatePpi({ width: preset.width, height: preset.height, diagonal: 24 }).ok, true);
  }
  assert.ok(sizes.includes("1920x1080"));
  assert.ok(sizes.includes("2560x1440"));
  assert.ok(sizes.includes("3840x2160"));
  assert.ok(sizes.includes("1179x2556"));
});

test("ppiMessage returns bilingual text for every code and field", () => {
  for (const code of ["EMPTY", "INVALID", "NON_POSITIVE", "TOO_LARGE", "UNKNOWN"]) {
    for (const field of ["width", "height", "diagonal", "unknown"]) {
      const zh = ppiMessage(code, field, "zh");
      const en = ppiMessage(code, field, "en");
      assert.ok(zh.length > 0, `${code}/${field} zh`);
      assert.ok(en.length > 0, `${code}/${field} en`);
      assert.notEqual(zh, en, `${code}/${field}`);
    }
  }
  assert.match(ppiMessage("NON_POSITIVE", "width", "zh"), /横向像素/);
  assert.match(ppiMessage("NON_POSITIVE", "width", "en"), /[Hh]orizontal pixels/);
  assert.match(ppiMessage("TOO_LARGE", "diagonal", "en"), /1000/);
});
