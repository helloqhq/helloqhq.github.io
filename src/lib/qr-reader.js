import jsQR from "jsqr";

export function decodeQr(data, width, height) {
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < 1 ||
    height < 1 ||
    width * height > 6250000 ||
    data.length !== width * height * 4
  )
    throw new Error("INVALID_PIXELS");
  const code = jsQR(data, width, height, { inversionAttempts: "attemptBoth" });
  if (!code) throw new Error("QR_NOT_FOUND");
  return { output: code.data, version: code.version };
}
