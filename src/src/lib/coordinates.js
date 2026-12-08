export const COORDINATE_KINDS = {
  longitude: { zh: "经度", en: "Longitude", max: 180, positive: "E", negative: "W" },
  latitude: { zh: "纬度", en: "Latitude", max: 90, positive: "N", negative: "S" },
};

const HEMISPHERES = {
  n: { kind: "latitude", sign: 1 },
  s: { kind: "latitude", sign: -1 },
  e: { kind: "longitude", sign: 1 },
  w: { kind: "longitude", sign: -1 },
};

export function parseCoordinateNumber(input) {
  const text = String(input ?? "")
    .trim()
    .replace(/\s+/g, "")
    .replace(/°$/, "");
  if (!text) {
    return null;
  }
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(text)) {
    return null;
  }
  const value = Number(text);
  return Number.isFinite(value) ? value : null;
}

export function isValidCoordinate(value, kind = "longitude") {
  const limit = COORDINATE_KINDS[kind]?.max;
  if (!Number.isFinite(value) || limit === undefined) {
    return false;
  }
  return Math.abs(value) <= limit;
}

function decompose(absValue, precision) {
  const scale = 10 ** precision;
  const totalSeconds = Math.round(absValue * 3600 * scale) / scale;
  let degrees = Math.floor(totalSeconds / 3600);
  const remainder = totalSeconds - degrees * 3600;
  let minutes = Math.floor(remainder / 60);
  let seconds = Math.round((remainder - minutes * 60) * scale) / scale;
  if (seconds >= 60) {
    seconds = 0;
    minutes += 1;
  }
  if (minutes >= 60) {
    minutes = 0;
    degrees += 1;
  }
  return { degrees, minutes, seconds };
}

export function formatDmsParts({ degrees, minutes, seconds, precision = 2, sign = 1, hemisphere = "" }) {
  const secondsText = seconds.toFixed(precision);
  const body = `${degrees}°${minutes}′${secondsText}″`;
  const prefix = sign < 0 && !hemisphere ? "-" : "";
  return `${prefix}${body}${hemisphere ? ` ${hemisphere}` : ""}`;
}

export function decimalToDms(value, { kind = "longitude", precision = 2 } = {}) {
  if (!Number.isFinite(value)) {
    return { ok: false, error: "invalid-number" };
  }
  if (!isValidCoordinate(value, kind)) {
    return { ok: false, error: "out-of-range" };
  }
  const safePrecision = Math.min(Math.max(Math.trunc(precision) || 0, 0), 6);
  const sign = value < 0 ? -1 : 1;
  const { degrees, minutes, seconds } = decompose(Math.abs(value), safePrecision);
  const meta = COORDINATE_KINDS[kind];
  const hemisphere = sign < 0 ? meta.negative : meta.positive;
  return {
    ok: true,
    degrees,
    minutes,
    seconds,
    sign,
    hemisphere,
    text: formatDmsParts({ degrees, minutes, seconds, precision: safePrecision, sign }),
    hemisphereText: formatDmsParts({
      degrees,
      minutes,
      seconds,
      precision: safePrecision,
      sign,
      hemisphere,
    }),
  };
}

export function dmsToDecimal({ degrees, minutes, seconds, hemisphere = "", kind = "longitude" } = {}) {
  const d = parseCoordinateNumber(degrees);
  const m = parseCoordinateNumber(minutes);
  const s = parseCoordinateNumber(seconds);
  if (d === null || !Number.isInteger(d)) {
    return { ok: false, error: "invalid-degrees" };
  }
  if (m === null || m < 0 || m >= 60) {
    return { ok: false, error: "invalid-minutes" };
  }
  if (s === null || s < 0 || s >= 60) {
    return { ok: false, error: "invalid-seconds" };
  }
  const key = String(hemisphere ?? "").trim().toLowerCase();
  let sign = d < 0 ? -1 : 1;
  if (key) {
    const direction = HEMISPHERES[key];
    if (!direction) {
      return { ok: false, error: "invalid-hemisphere" };
    }
    if (direction.kind !== kind) {
      return { ok: false, error: "invalid-hemisphere" };
    }
    if (d < 0) {
      return { ok: false, error: "invalid-degrees" };
    }
    sign = direction.sign;
  }
  const magnitude = Math.abs(d) + m / 60 + s / 3600;
  const value = sign * magnitude;
  if (!isValidCoordinate(value, kind)) {
    return { ok: false, error: "out-of-range" };
  }
  return { ok: true, value };
}
