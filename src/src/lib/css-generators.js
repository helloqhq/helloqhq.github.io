/**
 * Pure-frontend CSS Flex Layout & CSS Glassmorphism / Box-Shadow / Border-Radius generators.
 */

export const FLEX_CONTAINER_DEFAULTS = {
  flexDirection: "row",
  flexWrap: "nowrap",
  justifyContent: "flex-start",
  alignItems: "stretch",
  alignContent: "stretch",
  gap: 12,
  containerHeight: 280,
};

export function createFlexItem(id) {
  return {
    id,
    label: `Item ${id}`,
    flexGrow: 0,
    flexShrink: 1,
    flexBasis: "auto",
    alignSelf: "auto",
    order: 0,
  };
}

export function generateFlexCss(container, items, options = {}) {
  const selector = options.selector || ".flex-container";
  const lines = [
    `${selector} {`,
    "  display: flex;",
    `  flex-direction: ${container.flexDirection || "row"};`,
    `  flex-wrap: ${container.flexWrap || "nowrap"};`,
    `  justify-content: ${container.justifyContent || "flex-start"};`,
    `  align-items: ${container.alignItems || "stretch"};`,
  ];

  if (container.flexWrap && container.flexWrap !== "nowrap") {
    lines.push(`  align-content: ${container.alignContent || "stretch"};`);
  }
  if (Number(container.gap) > 0) {
    lines.push(`  gap: ${Number(container.gap)}px;`);
  }
  lines.push("}");

  const customItems = items.filter(
    (item) =>
      Number(item.flexGrow) !== 0 ||
      Number(item.flexShrink) !== 1 ||
      (item.flexBasis && item.flexBasis !== "auto") ||
      (item.alignSelf && item.alignSelf !== "auto") ||
      Number(item.order) !== 0,
  );

  for (const item of customItems) {
    lines.push("", `${selector} > .item-${item.id} {`);
    if (Number(item.flexGrow) !== 0 || Number(item.flexShrink) !== 1 || item.flexBasis !== "auto") {
      lines.push(`  flex: ${Number(item.flexGrow) || 0} ${Number(item.flexShrink) ?? 1} ${item.flexBasis || "auto"};`);
    }
    if (item.alignSelf && item.alignSelf !== "auto") {
      lines.push(`  align-self: ${item.alignSelf};`);
    }
    if (Number(item.order) !== 0) {
      lines.push(`  order: ${Number(item.order)};`);
    }
    lines.push("}");
  }

  return lines.join("\n");
}

export function generateFlexHtml(items) {
  const children = items
    .map((item) => `  <div class="flex-item item-${item.id}">${item.label}</div>`)
    .join("\n");
  return `<div class="flex-container">\n${children}\n</div>`;
}

// --- Glassmorphism / Box-Shadow / Border-Radius ---

export function hexToRgba(hex, alpha = 1) {
  const clean = String(hex || "#ffffff").replace(/^#/, "");
  let full = clean;
  if (clean.length === 3) {
    full = clean
      .split("")
      .map((c) => c + c)
      .join("");
  }
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return `rgba(255, 255, 255, ${alpha})`;
  }
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const clampedAlpha = Math.max(0, Math.min(1, Number(alpha) || 0));
  return `rgba(${r}, ${g}, ${b}, ${Number(clampedAlpha.toFixed(2))})`;
}

export function buildBorderRadiusValue(radius) {
  const unit = radius.unit === "%" ? "%" : "px";
  if (radius.linked) {
    return `${Number(radius.topLeft) || 0}${unit}`;
  }
  const tl = Number(radius.topLeft) || 0;
  const tr = Number(radius.topRight) || 0;
  const br = Number(radius.bottomRight) || 0;
  const bl = Number(radius.bottomLeft) || 0;
  if (tl === tr && tr === br && br === bl) {
    return `${tl}${unit}`;
  }
  return `${tl}${unit} ${tr}${unit} ${br}${unit} ${bl}${unit}`;
}

export function buildBoxShadowValue(shadows) {
  if (!Array.isArray(shadows) || shadows.length === 0) {
    return "none";
  }
  return shadows
    .map((s) => {
      const inset = s.inset ? "inset " : "";
      const x = Number(s.offsetX) || 0;
      const y = Number(s.offsetY) || 0;
      const blur = Math.max(0, Number(s.blur) || 0);
      const spread = Number(s.spread) || 0;
      const color = hexToRgba(s.color || "#0f172a", s.opacity ?? 0.16);
      return `${inset}${x}px ${y}px ${blur}px ${spread}px ${color}`;
    })
    .join(",\n    ");
}

export function generateGlassShadowCss({
  mode = "glass",
  glass = {},
  shadows = [],
  radius = {},
  selector = ".preview-card",
}) {
  const lines = [`${selector} {`];
  const radiusValue = buildBorderRadiusValue(radius);
  const shadowValue = buildBoxShadowValue(shadows);

  if (mode === "glass" || mode === "combined") {
    const bgRgba = hexToRgba(glass.tintColor || "#ffffff", glass.opacity ?? 0.24);
    const borderRgba = hexToRgba(glass.borderColor || "#ffffff", glass.borderOpacity ?? 0.36);
    const blur = Math.max(0, Number(glass.blur ?? 14));
    const saturate = Math.max(50, Number(glass.saturate ?? 160));
    lines.push(`  background: ${bgRgba};`);
    lines.push(`  backdrop-filter: blur(${blur}px) saturate(${saturate}%);`);
    lines.push(`  -webkit-backdrop-filter: blur(${blur}px) saturate(${saturate}%);`);
    lines.push(`  border: 1px solid ${borderRgba};`);
  }

  if (mode === "radius" || mode === "glass" || mode === "combined") {
    lines.push(`  border-radius: ${radiusValue};`);
  }

  if (mode === "shadow" || mode === "glass" || mode === "combined") {
    if (shadowValue !== "none") {
      lines.push(`  box-shadow: ${shadowValue};`);
    } else if (mode === "shadow") {
      lines.push("  box-shadow: none;");
    }
  }

  lines.push("}");
  return lines.join("\n");
}
