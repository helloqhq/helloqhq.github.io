export const ICO_SIZES = [16, 32, 48, 64, 128, 256];
export const ICO_MAX_BYTES = 10 * 1024 * 1024;

export function iconLayout(width, height, size, fit) {
  if (![width, height, size].every((value) => Number.isFinite(value) && value > 0) || !["contain", "cover"].includes(fit)) throw new Error("INVALID_SIZE");
  const scale = fit === "cover" ? Math.max(size / width, size / height) : Math.min(size / width, size / height);
  const drawWidth = width * scale;
  const drawHeight = height * scale;
  return { x: (size - drawWidth) / 2, y: (size - drawHeight) / 2, width: drawWidth, height: drawHeight };
}

export function rasterType(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if ([137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => bytes[index] === value)) return "image/png";
  if (String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "image/webp";
  return "";
}

export function createIco(images) {
  if (!images.length || images.length > ICO_SIZES.length || new Set(images.map((image) => image.size)).size !== images.length) throw new Error("INVALID_IMAGES");
  for (const { size, png } of images) {
    if (!ICO_SIZES.includes(size) || !(png instanceof Uint8Array) || rasterType(png) !== "image/png") throw new Error("INVALID_IMAGES");
  }
  const headerSize = 6 + images.length * 16;
  const output = new Uint8Array(headerSize + images.reduce((sum, { png }) => sum + png.length, 0));
  const view = new DataView(output.buffer);
  view.setUint16(2, 1, true);
  view.setUint16(4, images.length, true);
  let offset = headerSize;
  images.forEach(({ size, png }, index) => {
    const entry = 6 + index * 16;
    view.setUint8(entry, size === 256 ? 0 : size);
    view.setUint8(entry + 1, size === 256 ? 0 : size);
    view.setUint16(entry + 4, 1, true);
    view.setUint16(entry + 6, 32, true);
    view.setUint32(entry + 8, png.length, true);
    view.setUint32(entry + 12, offset, true);
    output.set(png, offset);
    offset += png.length;
  });
  return output;
}
