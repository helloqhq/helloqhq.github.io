export async function loadWatermarkImage(file) {
  if (!file || file.size > 20 * 1024 * 1024) throw new Error("IMAGE_SIZE");
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const tag = (offset, length) =>
    String.fromCharCode(...bytes.slice(offset, offset + length));
  const png = bytes.length >= 8 && tag(0, 8) === "\x89PNG\r\n\x1a\n";
  const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const webp =
    bytes.length >= 12 && tag(0, 4) === "RIFF" && tag(8, 4) === "WEBP";
  if (!png && !jpeg && !webp) throw new Error("IMAGE_FORMAT");
  if (png || webp) {
    for (let offset = png ? 8 : 12; offset + 8 <= bytes.length;) {
      const length = view.getUint32(png ? offset : offset + 4, !png);
      const type = tag(png ? offset + 4 : offset, 4);
      if (type === "acTL" || type === "ANIM") throw new Error("IMAGE_ANIMATED");
      offset += png ? length + 12 : length + 8 + (length % 2);
    }
  }
  let image;
  try {
    image = await createImageBitmap(file);
  } catch {
    throw new Error("IMAGE_FORMAT");
  }
  if (
    image.width * image.height > 24000000 ||
    image.width > 8192 ||
    image.height > 8192
  ) {
    image.close();
    throw new Error("IMAGE_DIMENSIONS");
  }
  return image;
}

export function drawWatermark(canvas, image, logo, options, maxSide = 1200) {
  const { width, height } = image;
  const scale = Math.min(1, maxSide / Math.max(width, height));
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("CANVAS_ERROR");
  ctx.scale(canvas.width / width, canvas.height / height);
  if (options.mime === "image/jpeg") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(image, 0, 0, width, height);
  if (
    (options.kind === "logo" && !logo) ||
    (options.kind === "text" && !options.text.trim())
  )
    return;

  let markWidth, markHeight;
  const minSide = Math.min(width, height);
  if (options.kind === "logo") {
    const ratio = Math.min(
      (width * options.size) / 100 / logo.width,
      (height * 0.6) / logo.height,
    );
    markWidth = logo.width * ratio;
    markHeight = logo.height * ratio;
  } else {
    let fontSize = Math.max(1, (minSide * options.size) / 100);
    ctx.font = `600 ${fontSize}px sans-serif`;
    const measured = ctx.measureText(options.text).width;
    if (measured > width * 0.85) fontSize *= (width * 0.85) / measured;
    ctx.font = `600 ${fontSize}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = options.color;
    markWidth = ctx.measureText(options.text).width;
    markHeight = fontSize * 1.4;
  }
  const angle = (options.rotation * Math.PI) / 180;
  const boundWidth =
    Math.abs(markWidth * Math.cos(angle)) +
    Math.abs(markHeight * Math.sin(angle));
  const boundHeight =
    Math.abs(markWidth * Math.sin(angle)) +
    Math.abs(markHeight * Math.cos(angle));
  const margin = minSide * 0.035;
  const tiled = options.tile && options.kind === "text";
  const fit = tiled
    ? 1
    : Math.min(
        1,
        (width - margin * 2) / boundWidth,
        (height - margin * 2) / boundHeight,
      );
  ctx.globalAlpha = options.opacity / 100;
  function stamp(x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(fit, fit);
    if (options.kind === "logo")
      ctx.drawImage(
        logo,
        -markWidth / 2,
        -markHeight / 2,
        markWidth,
        markHeight,
      );
    else ctx.fillText(options.text, 0, 0);
    ctx.restore();
  }
  if (tiled) {
    const gap = Math.max(16, minSide * 0.12);
    const stepX = Math.max(boundWidth + gap, width / 30);
    const stepY = Math.max(boundHeight + gap, height / 30);
    for (let row = 0, y = -stepY / 2; y < height + stepY; row++, y += stepY) {
      for (
        let x = -stepX / 2 + ((row % 2) * stepX) / 2;
        x < width + stepX;
        x += stepX
      )
        stamp(x, y);
    }
  } else {
    const [vertical, horizontal] = options.position.split("-");
    const x =
      horizontal === "left"
        ? margin + (boundWidth * fit) / 2
        : horizontal === "right"
          ? width - margin - (boundWidth * fit) / 2
          : width / 2;
    const y =
      vertical === "top"
        ? margin + (boundHeight * fit) / 2
        : vertical === "bottom"
          ? height - margin - (boundHeight * fit) / 2
          : height / 2;
    stamp(x, y);
  }
}

export function watermarkError(code, language) {
  const messages = {
    IMAGE_SIZE: ["每张图片最大 20 MiB。", "Each image must be at most 20 MiB."],
    IMAGE_FORMAT: [
      "请选择有效的 PNG、JPEG 或 WebP 图片。",
      "Choose a valid PNG, JPEG or WebP image.",
    ],
    IMAGE_ANIMATED: [
      "暂不支持动画图片，请选择静态 PNG、JPEG 或 WebP。",
      "Animated images are not supported. Choose a static PNG, JPEG or WebP.",
    ],
    IMAGE_DIMENSIONS: [
      "图片最多 2,400 万像素，单边不超过 8,192 像素。",
      "Limit: 24 megapixels, at most 8,192 pixels per side.",
    ],
    CANVAS_ERROR: [
      "浏览器无法创建画布，请使用较小的图片重试。",
      "Cannot create a canvas. Try a smaller image.",
    ],
    EXPORT_ERROR: [
      "图片导出失败，请减少图片尺寸后重试。",
      "Export failed. Try a smaller image.",
    ],
    WEBP_UNSUPPORTED: [
      "当前浏览器不支持 WebP 导出，请选择 PNG 或 JPEG。",
      "This browser cannot export WebP. Select PNG or JPEG.",
    ],
  };
  return messages[code]?.[language === "en" ? 1 : 0] || code;
}
