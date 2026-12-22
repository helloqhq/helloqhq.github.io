// SVG 在线编辑与实时预览纯逻辑模块（纯函数，可在 Node 中直接测试）

export const SVG_TEMPLATES = [
  {
    id: "logo-badge",
    zh: "几何徽章 Logo",
    en: "Geometric Badge Logo",
    code: `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240" fill="none">
  <defs>
    <linearGradient id="bgGrad" x1="20" y1="20" x2="220" y2="220" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#2563EB" />
      <stop offset="100%" stop-color="#0EA5E9" />
    </linearGradient>
  </defs>
  <rect x="20" y="20" width="200" height="200" rx="44" fill="url(#bgGrad)" />
  <path d="M74 156L120 68L166 156H140L120 116L100 156H74Z" fill="#FFFFFF" />
  <circle cx="120" cy="156" r="14" fill="#FDE047" />
</svg>`,
  },
  {
    id: "ui-icon",
    zh: "线性系统图标",
    en: "Outline UI Icon",
    code: `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 24 24" fill="none" stroke="#2563EB" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <rect x="3" y="4" width="18" height="14" rx="2.5" fill="#EFF6FF" />
  <path d="M8 21h8" />
  <path d="M12 18v3" />
  <path d="M8 11l2.5 2.5L16 8" stroke="#059669" />
</svg>`,
  },
  {
    id: "wave-banner",
    zh: "渐变波浪插画",
    en: "Gradient Wave Banner",
    code: `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="220" viewBox="0 0 480 220" fill="none">
  <rect width="480" height="220" rx="20" fill="#0F172A" />
  <circle cx="386" cy="64" r="34" fill="#F59E0B" />
  <path d="M0 150C85 110 160 190 255 150C345 112 410 140 480 124V220H0V150Z" fill="#1D4ED8" fill-opacity="0.85" />
  <path d="M0 176C110 144 210 212 325 170C395 144 445 160 480 152V220H0V176Z" fill="#38BDF8" fill-opacity="0.9" />
</svg>`,
  },
  {
    id: "status-pill",
    zh: "SVG 状态徽章",
    en: "Status Shield Badge",
    code: `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="40" viewBox="0 0 220 40" fill="none">
  <rect width="96" height="40" rx="8" fill="#1E293B" />
  <rect x="88" width="132" height="40" rx="8" fill="#10B981" />
  <rect x="88" width="12" height="40" fill="#10B981" />
  <text x="46" y="25" fill="#F8FAFC" font-family="system-ui, sans-serif" font-size="14" font-weight="600" text-anchor="middle">BUILD</text>
  <text x="154" y="25" fill="#FFFFFF" font-family="system-ui, sans-serif" font-size="14" font-weight="700" text-anchor="middle">PASSING 100%</text>
</svg>`,
  },
];

const DANGEROUS_TAGS_RE = /<(script|iframe|object|embed|foreignObject)\b[\s\S]*?<\/\1>|<(script|iframe|object|embed|foreignObject)\b[^>]*\/?>/gi;
const EVENT_ATTR_RE = /\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;
const JS_HREF_RE = /\s+(?:xlink:)?href\s*=\s*(?:"\s*javascript:[^"]*"|'\s*javascript:[^']*')/gi;

/**
 * 清洗 SVG 字符串中的潜在 XSS 载荷（移除 <script>/<iframe>/<foreignObject>、on* 事件与 javascript: 协议）。
 */
export function sanitizeSvgCode(rawSvg) {
  let code = String(rawSvg ?? "").trim();
  if (!code) return "";
  code = code.replace(DANGEROUS_TAGS_RE, "");
  code = code.replace(EVENT_ATTR_RE, "");
  code = code.replace(JS_HREF_RE, "");
  return code;
}

/**
 * 解析 SVG 基本元数据：合法性、宽高、viewBox、元素数量、字节数与颜色列表。
 */
export function inspectSvg(rawSvg) {
  const trimmed = String(rawSvg ?? "").trim();
  if (!trimmed) {
    return {
      valid: false,
      error: "EMPTY_SVG",
      width: 0,
      height: 0,
      viewBox: "",
      elementCount: 0,
      byteLength: 0,
      colors: [],
    };
  }

  const svgTagMatch = trimmed.match(/<svg\b([^>]*)>/i);
  if (!svgTagMatch || !/<\/svg\s*>/i.test(trimmed)) {
    return {
      valid: false,
      error: "INVALID_SVG_ROOT",
      width: 0,
      height: 0,
      viewBox: "",
      elementCount: 0,
      byteLength: new TextEncoder().encode(trimmed).length,
      colors: [],
    };
  }

  const attrs = svgTagMatch[1] || "";
  const viewBoxMatch = attrs.match(/\bviewBox\s*=\s*["']([^"']+)["']/i);
  const widthMatch = attrs.match(/\bwidth\s*=\s*["']([0-9.]+)(?:px)?["']/i);
  const heightMatch = attrs.match(/\bheight\s*=\s*["']([0-9.]+)(?:px)?["']/i);

  let viewBox = viewBoxMatch ? viewBoxMatch[1].trim() : "";
  let vbW = 0;
  let vbH = 0;
  if (viewBox) {
    const parts = viewBox.split(/[\s,]+/).map(Number);
    if (parts.length === 4 && parts.every((n) => Number.isFinite(n))) {
      vbW = Math.max(0, parts[2]);
      vbH = Math.max(0, parts[3]);
    }
  }

  const width = widthMatch ? Number(widthMatch[1]) : vbW || 300;
  const height = heightMatch ? Number(heightMatch[1]) : vbH || 150;

  const shapeTags = trimmed.match(/<(path|rect|circle|ellipse|line|polyline|polygon|text|g|use|image)\b/gi) || [];
  const colors = extractSvgColors(trimmed);

  return {
    valid: true,
    error: "",
    width: Math.round(width),
    height: Math.round(height),
    viewBox,
    elementCount: shapeTags.length,
    byteLength: new TextEncoder().encode(trimmed).length,
    colors,
  };
}

/**
 * 提取 SVG 中出现的所有 HEX 颜色值（按出现顺序去重并归一化为大写 #RRGGBB）。
 */
export function extractSvgColors(rawSvg) {
  const source = String(rawSvg ?? "");
  const matches = source.match(/#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g) || [];
  const seen = new Set();
  const list = [];
  for (const raw of matches) {
    let hex = raw.toUpperCase();
    if (hex.length === 4) {
      hex = `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`;
    }
    if (!seen.has(hex)) {
      seen.add(hex);
      list.push(hex);
    }
  }
  return list;
}

/**
 * 替换 SVG 中的某个 HEX 颜色（同时兼容 #RGB 简写与大小写）。
 */
export function replaceSvgColor(rawSvg, oldHex, newHex) {
  const source = String(rawSvg ?? "");
  const normOld = String(oldHex ?? "").trim().toUpperCase();
  const normNew = String(newHex ?? "").trim().toUpperCase();
  if (!/^#[0-9A-F]{6}$/.test(normOld) || !/^#[0-9A-F]{6}$/.test(normNew)) {
    return source;
  }

  const shortCandidate =
    normOld[1] === normOld[2] && normOld[3] === normOld[4] && normOld[5] === normOld[6]
      ? `#${normOld[1]}${normOld[3]}${normOld[5]}`
      : null;

  return source.replace(/#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g, (token) => {
    const upper = token.toUpperCase();
    if (upper === normOld || (shortCandidate && upper === shortCandidate)) {
      return normNew;
    }
    return token;
  });
}

/**
 * 更新 SVG 根节点的 width、height 与 viewBox 属性。
 */
export function updateSvgDimensions(rawSvg, { width, height, viewBox } = {}) {
  const source = String(rawSvg ?? "");
  return source.replace(/<svg\b([^>]*)>/i, (full, attrs) => {
    let next = attrs;
    const setAttr = (name, val) => {
      if (val === undefined || val === null || val === "") return;
      const re = new RegExp(`\\b${name}\\s*=\\s*(?:"[^"]*"|'[^']*')`, "i");
      if (re.test(next)) {
        next = next.replace(re, `${name}="${val}"`);
      } else {
        next = `${next} ${name}="${val}"`;
      }
    };
    if (width) setAttr("width", String(width));
    if (height) setAttr("height", String(height));
    if (viewBox !== undefined && viewBox !== "") setAttr("viewBox", String(viewBox));
    return `<svg${next}>`;
  });
}

/**
 * 简单可靠的 SVG XML 缩进格式化器。
 */
export function formatSvgCode(rawSvg, indentSize = 2) {
  const source = String(rawSvg ?? "").trim();
  if (!source) return "";
  const compact = source.replace(/>\s+</g, "><").replace(/\r\n?/g, "\n");
  const tokens = compact.replace(/(>)(<)/g, "$1\n$2").split("\n");
  const pad = " ".repeat(Math.max(1, Math.min(8, indentSize)));
  let depth = 0;
  const lines = [];

  for (const rawLine of tokens) {
    const line = rawLine.trim();
    if (!line) continue;
    const isClosing = /^<\/[^>]+>$/.test(line);
    const isSelfClosing = /\/>$/.test(line) || /^<\?|^<!/.test(line);
    const hasInlineClose = /^<([a-zA-Z0-9:_-]+)\b[^>]*>.*<\/\1>$/.test(line);

    if (isClosing) {
      depth = Math.max(0, depth - 1);
    }
    lines.push(`${pad.repeat(depth)}${line}`);
    if (!isClosing && !isSelfClosing && !hasInlineClose && /^<[^!?/]/.test(line)) {
      depth += 1;
    }
  }
  return lines.join("\n");
}

/**
 * 确保 SVG 包含标准 xmlns 以便作为独立图片 / Data URI 正常渲染。
 */
export function ensureSvgXmlns(rawSvg) {
  const clean = sanitizeSvgCode(rawSvg);
  if (!clean) return "";
  if (/<svg\b[^>]*\bxmlns=/i.test(clean)) {
    return clean;
  }
  return clean.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
}

/**
 * 生成 UTF-8 与 Base64 两种 CSS Data URI。
 */
export function buildSvgDataUris(rawSvg) {
  const ready = ensureSvgXmlns(rawSvg);
  if (!ready) {
    return { utf8: "", base64: "", cssBackground: "" };
  }
  const minified = ready.replace(/\s+/g, " ").replace(/>\s+</g, "><").trim();
  const encodedUtf8 = encodeURIComponent(minified)
    .replace(/'/g, "%27")
    .replace(/"/g, "%22");
  const utf8 = `data:image/svg+xml;charset=utf-8,${encodedUtf8}`;

  let b64 = "";
  const bytes = new TextEncoder().encode(ready);
  if (typeof Buffer !== "undefined") {
    b64 = Buffer.from(bytes).toString("base64");
  } else {
    let bin = "";
    for (let i = 0; i < bytes.length; i += 1) {
      bin += String.fromCharCode(bytes[i]);
    }
    b64 = btoa(bin);
  }
  const base64 = `data:image/svg+xml;base64,${b64}`;
  return {
    utf8,
    base64,
    cssBackground: `background-image: url("${utf8}");`,
  };
}

const SVG_ATTR_MAP = {
  class: "className",
  "stroke-width": "strokeWidth",
  "stroke-linecap": "strokeLinecap",
  "stroke-linejoin": "strokeLinejoin",
  "stroke-dasharray": "strokeDasharray",
  "stroke-dashoffset": "strokeDashoffset",
  "stroke-opacity": "strokeOpacity",
  "stroke-miterlimit": "strokeMiterlimit",
  "fill-opacity": "fillOpacity",
  "fill-rule": "fillRule",
  "clip-rule": "clipRule",
  "clip-path": "clipPath",
  "stop-color": "stopColor",
  "stop-opacity": "stopOpacity",
  "font-family": "fontFamily",
  "font-size": "fontSize",
  "font-weight": "fontWeight",
  "text-anchor": "textAnchor",
  "dominant-baseline": "dominantBaseline",
  "letter-spacing": "letterSpacing",
  "xmlns:xlink": "xmlnsXlink",
  "xlink:href": "xlinkHref",
};

/**
 * 将 SVG 源码转换为可直接粘贴的 React 函数组件 JSX 代码。
 */
export function convertSvgToReactJsx(rawSvg, componentName = "SvgIcon") {
  const clean = formatSvgCode(sanitizeSvgCode(rawSvg), 2);
  if (!clean) return "";
  const safeName = /^[A-Z][A-Za-z0-9_]*$/.test(componentName) ? componentName : "SvgIcon";

  let jsx = clean.replace(/<\?xml[\s\S]*?\?>\s*/gi, "").replace(/<!--[\s\S]*?-->/g, "");
  for (const [kebab, camel] of Object.entries(SVG_ATTR_MAP)) {
    const re = new RegExp(`\\b${kebab.replace(":", "\\:")}(?=\\s*=)`, "g");
    jsx = jsx.replace(re, camel);
  }
  // Attach {...props} to root <svg>
  jsx = jsx.replace(/<svg\b([^>]*)>/i, "<svg$1 {...props}>");
  const indented = jsx
    .split("\n")
    .map((line) => `    ${line}`)
    .join("\n");

  return `export function ${safeName}(props) {\n  return (\n${indented}\n  );\n}`;
}
