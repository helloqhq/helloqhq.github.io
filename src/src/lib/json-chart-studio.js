// Pure SVG data chart generator (Bar, Line/Area, Pie/Donut, Radar, Scatter) + CSV/JSON parser.

export const CHART_PALETTES = {
  vibrant: {
    label: { zh: "商务蓝彩", en: "Business Vibrant" },
    colors: ["#2563eb", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4", "#ec4899", "#84cc16"],
  },
  ocean: {
    label: { zh: "深海青蓝", en: "Ocean Breeze" },
    colors: ["#0284c7", "#0d9488", "#38bdf8", "#2dd4bf", "#6366f1", "#14b8a6", "#1d4ed8", "#0ea5e9"],
  },
  warm: {
    label: { zh: "暖阳琥珀", en: "Warm Sunset" },
    colors: ["#ea580c", "#f59e0b", "#e11d48", "#f97316", "#d97706", "#be123c", "#fb923c", "#fbbf24"],
  },
  mono: {
    label: { zh: "极简靛灰", en: "Indigo Slate" },
    colors: ["#1e293b", "#3b82f6", "#64748b", "#93c5fd", "#475569", "#1d4ed8", "#94a3b8", "#0f172a"],
  },
};

export const CHART_EXAMPLES = {
  bar: {
    title: { zh: "2026 年季度产品销量对比", en: "Quarterly Product Sales (2026)" },
    xLabel: { zh: "季度", en: "Quarter" },
    yLabel: { zh: "销量 (千件)", en: "Units (k)" },
    csv: `类别,线上渠道,线下渠道,企业直采
Q1,120,85,60
Q2,168,94,78
Q3,195,112,95
Q4,240,138,125`,
  },
  line: {
    title: { zh: "月度日活与留存趋势", en: "Monthly Active Users & Signups" },
    xLabel: { zh: "月份", en: "Month" },
    yLabel: { zh: "人数 (千)", en: "Users (k)" },
    csv: `月份,日活用户,新增注册
1月,42,14
2月,55,18
3月,61,21
4月,78,29
5月,92,34
6月,115,41`,
  },
  pie: {
    title: { zh: "研发时间分配比例", en: "Engineering Time Allocation" },
    xLabel: "",
    yLabel: "",
    csv: `模块,占比
核心功能开发,42
缺陷排查与测试,23
架构与重构,15
代码评审与沟通,12
文档编写,8`,
  },
  radar: {
    title: { zh: "前后端框架综合评估", en: "Framework Capability Comparison" },
    xLabel: "",
    yLabel: "",
    csv: `维度,方案 A,方案 B
性能,92,78
生态,85,95
上手难度,76,88
包体积,90,72
可维护性,88,84`,
  },
  scatter: {
    title: { zh: "广告投入与转化产出分布", en: "Ad Spend vs Conversions" },
    xLabel: { zh: "投入成本", en: "Spend" },
    yLabel: { zh: "转化量", en: "Conversions" },
    csv: `样本,组别A,组别B
12,24,18
20,38,31
28,45,42
35,62,53
44,71,64
58,89,77
66,94,85`,
  },
};

function parseCsvLine(line, delimiter) {
  const cells = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  cells.push(cur.trim());
  return cells;
}

export function parseChartInput(rawInput) {
  const trimmed = String(rawInput ?? "").trim();
  if (!trimmed) {
    throw new Error("EMPTY_DATA");
  }

  // Try JSON array of objects first
  if (trimmed.startsWith("[")) {
    let parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      throw new Error("INVALID_JSON");
    }
    if (!Array.isArray(parsed) || parsed.length === 0 || typeof parsed[0] !== "object" || parsed[0] === null) {
      throw new Error("INVALID_JSON_ARRAY");
    }
    const keys = Object.keys(parsed[0]);
    if (keys.length < 2) {
      throw new Error("NEED_TWO_COLUMNS");
    }
    const labelKey = keys[0];
    const seriesKeys = keys.slice(1);
    const categories = parsed.map((row, idx) => String(row[labelKey] ?? idx + 1));
    const series = seriesKeys.map((key) => ({
      name: key,
      values: parsed.map((row) => {
        const n = Number(row[key]);
        return Number.isFinite(n) ? n : 0;
      }),
    }));
    return { categories, series };
  }

  // CSV / TSV
  const lines = trimmed.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.length < 2) {
    throw new Error("NEED_HEADER_AND_ROW");
  }
  const delimiter = lines[0].includes("\t") ? "\t" : ",";
  const headers = parseCsvLine(lines[0], delimiter);
  if (headers.length < 2) {
    throw new Error("NEED_TWO_COLUMNS");
  }
  const categories = [];
  const series = headers.slice(1).map((name, idx) => ({
    name: name || `Series ${idx + 1}`,
    values: [],
  }));

  for (let r = 1; r < lines.length && r <= 200; r++) {
    const cells = parseCsvLine(lines[r], delimiter);
    categories.push(cells[0] || String(r));
    for (let c = 0; c < series.length; c++) {
      const n = Number(cells[c + 1]);
      if (!Number.isFinite(n)) {
        throw new Error("INVALID_NUMERIC_CELL");
      }
      series[c].values.push(n);
    }
  }

  return { categories, series };
}

function niceScale(minVal, maxVal, tickCount = 5) {
  let lo = Math.min(0, minVal);
  let hi = Math.max(0, maxVal);
  if (lo === hi) {
    hi = lo === 0 ? 10 : lo + Math.abs(lo) * 0.2;
  }
  const range = hi - lo;
  const roughStep = range / Math.max(1, tickCount);
  const mag = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const norm = roughStep / mag;
  const stepFactor = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10;
  const step = stepFactor * mag;
  const niceMin = Math.floor(lo / step) * step;
  const niceMax = Math.ceil(hi / step) * step;
  const ticks = [];
  for (let v = niceMin; v <= niceMax + step * 0.001; v += step) {
    ticks.push(Number(v.toFixed(10)));
  }
  return { min: niceMin, max: niceMax, ticks };
}

export function formatChartNumber(val) {
  if (!Number.isFinite(val)) return "0";
  if (Math.abs(val) >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
  if (Math.abs(val) >= 10_000) return `${(val / 1_000).toFixed(1)}k`;
  return Number.isInteger(val) ? String(val) : String(Number(val.toFixed(2)));
}

function escapeXml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/**
 * Compute chart geometry & SVG string for deterministic rendering and export.
 */
export function buildChartModel(data, config) {
  const width = 760;
  const height = 440;
  const type = config.type || "bar";
  const palette = CHART_PALETTES[config.palette]?.colors || CHART_PALETTES.vibrant.colors;
  const showLegend = config.showLegend !== false;
  const showGrid = config.showGrid !== false;
  const showValues = Boolean(config.showValues);
  const smooth = Boolean(config.smooth);
  const area = Boolean(config.area);
  const stacked = Boolean(config.stacked);
  const donut = type === "donut";
  const title = config.title || "";
  const xLabel = config.xLabel || "";
  const yLabel = config.yLabel || "";

  const pad = {
    top: title ? 56 : 28,
    right: 28,
    bottom: (xLabel ? 56 : 42) + (showLegend ? 32 : 0),
    left: yLabel ? 68 : 54,
  };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const { categories, series } = data;
  const elements = {
    width,
    height,
    pad,
    plotW,
    plotH,
    type,
    title,
    xLabel,
    yLabel,
    showLegend,
    showGrid,
    showValues,
    palette,
    legendItems: [],
    gridLines: [],
    xTicks: [],
    bars: [],
    lines: [],
    areas: [],
    points: [],
    slices: [],
    radar: null,
  };

  if (type === "pie" || type === "donut") {
    const first = series[0];
    const total = first.values.reduce((acc, v) => acc + Math.max(0, v), 0);
    const cx = width / 2;
    const cy = pad.top + plotH / 2;
    const outerR = Math.min(plotW, plotH) * 0.42;
    const innerR = donut ? outerR * 0.54 : 0;

    let angle = -Math.PI / 2;
    categories.forEach((cat, idx) => {
      const val = Math.max(0, first.values[idx] || 0);
      const ratio = total > 0 ? val / total : 1 / categories.length;
      const sweep = ratio * Math.PI * 2;
      const endAngle = angle + sweep;
      const midAngle = angle + sweep / 2;
      const color = palette[idx % palette.length];

      // Handle full 360 single slice slightly short of 2*PI so arc renders
      const safeSweep = sweep >= Math.PI * 2 - 1e-4 ? Math.PI * 1.9999 : sweep;
      const eA = angle + safeSweep;
      const largeArc = safeSweep > Math.PI ? 1 : 0;
      const x1 = cx + outerR * Math.cos(angle);
      const y1 = cy + outerR * Math.sin(angle);
      const x2 = cx + outerR * Math.cos(eA);
      const y2 = cy + outerR * Math.sin(eA);

      let d;
      if (innerR > 0) {
        const ix1 = cx + innerR * Math.cos(eA);
        const iy1 = cy + innerR * Math.sin(eA);
        const ix2 = cx + innerR * Math.cos(angle);
        const iy2 = cy + innerR * Math.sin(angle);
        d = `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${outerR} ${outerR} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} L ${ix1.toFixed(2)} ${iy1.toFixed(2)} A ${innerR} ${innerR} 0 ${largeArc} 0 ${ix2.toFixed(2)} ${iy2.toFixed(2)} Z`;
      } else {
        d = `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${outerR} ${outerR} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
      }

      const labelR = innerR > 0 ? (outerR + innerR) / 2 : outerR * 0.68;
      elements.slices.push({
        label: cat,
        value: val,
        percent: (ratio * 100).toFixed(1),
        color,
        d,
        lx: cx + labelR * Math.cos(midAngle),
        ly: cy + labelR * Math.sin(midAngle),
        showSliceText: ratio >= 0.05,
      });
      elements.legendItems.push({ label: `${cat} (${(ratio * 100).toFixed(1)}%)`, color });
      angle = endAngle;
    });
    elements.donutTotal = total;
    elements.cx = cx;
    elements.cy = cy;
    elements.innerR = innerR;
  } else if (type === "radar") {
    const cx = width / 2;
    const cy = pad.top + plotH / 2 + 4;
    const radius = Math.min(plotW, plotH) * 0.4;
    const n = categories.length;
    const allVals = series.flatMap((s) => s.values);
    const maxVal = Math.max(10, ...allVals);
    const rings = 4;

    const ringPolygons = [];
    for (let r = 1; r <= rings; r++) {
      const rr = (radius * r) / rings;
      const pts = [];
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / n;
        pts.push(`${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`);
      }
      ringPolygons.push({ points: pts.join(" "), value: formatChartNumber((maxVal * r) / rings) });
    }

    const axes = categories.map((cat, i) => {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / n;
      return {
        label: cat,
        x2: cx + radius * Math.cos(a),
        y2: cy + radius * Math.sin(a),
        lx: cx + (radius + 20) * Math.cos(a),
        ly: cy + (radius + 20) * Math.sin(a),
        anchor: Math.abs(Math.cos(a)) < 0.15 ? "middle" : Math.cos(a) > 0 ? "start" : "end",
      };
    });

    const polygons = series.map((s, sIdx) => {
      const color = palette[sIdx % palette.length];
      const pts = s.values.map((v, i) => {
        const ratio = Math.max(0, v) / maxVal;
        const a = -Math.PI / 2 + (i * Math.PI * 2) / n;
        return {
          x: cx + radius * ratio * Math.cos(a),
          y: cy + radius * ratio * Math.sin(a),
          value: v,
          category: categories[i],
          seriesName: s.name,
        };
      });
      elements.legendItems.push({ label: s.name, color });
      return {
        name: s.name,
        color,
        pointsAttr: pts.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(" "),
        pts,
      };
    });

    elements.radar = { cx, cy, radius, ringPolygons, axes, polygons };
  } else if (type === "scatter") {
    const xs = categories.map((c, idx) => {
      const n = Number(c);
      return Number.isFinite(n) ? n : idx + 1;
    });
    const xScale = niceScale(Math.min(0, ...xs), Math.max(...xs), 5);
    const allY = series.flatMap((s) => s.values);
    const yScale = niceScale(Math.min(0, ...allY), Math.max(...allY), 5);

    elements.gridLines = yScale.ticks.map((v) => ({
      value: formatChartNumber(v),
      y: pad.top + plotH - ((v - yScale.min) / (yScale.max - yScale.min || 1)) * plotH,
    }));
    elements.xTicks = xScale.ticks.map((v) => ({
      label: formatChartNumber(v),
      x: pad.left + ((v - xScale.min) / (xScale.max - xScale.min || 1)) * plotW,
    }));

    series.forEach((s, sIdx) => {
      const color = palette[sIdx % palette.length];
      elements.legendItems.push({ label: s.name, color });
      s.values.forEach((v, i) => {
        const px = pad.left + ((xs[i] - xScale.min) / (xScale.max - xScale.min || 1)) * plotW;
        const py = pad.top + plotH - ((v - yScale.min) / (yScale.max - yScale.min || 1)) * plotH;
        elements.points.push({
          x: px,
          y: py,
          color,
          value: v,
          xValue: xs[i],
          category: `${xs[i]}, ${v}`,
          seriesName: s.name,
        });
      });
    });
  } else {
    // Bar or Line
    const nCat = categories.length;
    const nSer = series.length;
    let minVal = 0;
    let maxVal = 0;
    if (type === "bar" && stacked) {
      for (let i = 0; i < nCat; i++) {
        let posSum = 0;
        let negSum = 0;
        for (let s = 0; s < nSer; s++) {
          const v = series[s].values[i] || 0;
          if (v >= 0) posSum += v;
          else negSum += v;
        }
        maxVal = Math.max(maxVal, posSum);
        minVal = Math.min(minVal, negSum);
      }
    } else {
      const all = series.flatMap((s) => s.values);
      minVal = Math.min(0, ...all);
      maxVal = Math.max(0, ...all);
    }

    const scale = niceScale(minVal, maxVal, 5);
    const ySpan = scale.max - scale.min || 1;
    const yAt = (v) => pad.top + plotH - ((v - scale.min) / ySpan) * plotH;
    const zeroY = yAt(0);

    elements.gridLines = scale.ticks.map((v) => ({
      value: formatChartNumber(v),
      y: yAt(v),
      isZero: v === 0,
    }));

    const slotW = plotW / Math.max(1, nCat);
    elements.xTicks = categories.map((cat, i) => ({
      label: cat,
      x: pad.left + slotW * (i + 0.5),
    }));

    if (type === "bar") {
      if (stacked) {
        const barW = Math.min(48, slotW * 0.58);
        const posBase = new Array(nCat).fill(0);
        const negBase = new Array(nCat).fill(0);
        series.forEach((s, sIdx) => {
          const color = palette[sIdx % palette.length];
          elements.legendItems.push({ label: s.name, color });
          s.values.forEach((v, i) => {
            const x = pad.left + slotW * (i + 0.5) - barW / 2;
            if (v >= 0) {
              const yBottom = yAt(posBase[i]);
              posBase[i] += v;
              const yTop = yAt(posBase[i]);
              elements.bars.push({
                x, y: yTop, w: barW, h: Math.max(1, yBottom - yTop),
                color, value: v, category: categories[i], seriesName: s.name,
              });
            } else {
              const yTop = yAt(negBase[i]);
              negBase[i] += v;
              const yBottom = yAt(negBase[i]);
              elements.bars.push({
                x, y: yTop, w: barW, h: Math.max(1, yBottom - yTop),
                color, value: v, category: categories[i], seriesName: s.name,
              });
            }
          });
        });
      } else {
        const groupW = slotW * 0.72;
        const barW = Math.max(6, Math.min(38, (groupW - (nSer - 1) * 4) / nSer));
        const totalGroupW = barW * nSer + (nSer - 1) * 4;
        series.forEach((s, sIdx) => {
          const color = palette[sIdx % palette.length];
          elements.legendItems.push({ label: s.name, color });
          s.values.forEach((v, i) => {
            const groupLeft = pad.left + slotW * (i + 0.5) - totalGroupW / 2;
            const x = groupLeft + sIdx * (barW + 4);
            const valY = yAt(v);
            const y = Math.min(valY, zeroY);
            const h = Math.max(1, Math.abs(valY - zeroY));
            elements.bars.push({
              x, y, w: barW, h, color, value: v, category: categories[i], seriesName: s.name,
            });
          });
        });
      }
    } else {
      // Line / Area
      series.forEach((s, sIdx) => {
        const color = palette[sIdx % palette.length];
        elements.legendItems.push({ label: s.name, color });
        const pts = s.values.map((v, i) => ({
          x: pad.left + slotW * (i + 0.5),
          y: yAt(v),
          value: v,
          category: categories[i],
          seriesName: s.name,
          color,
        }));
        let lineD = "";
        if (pts.length > 0) {
          lineD = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
          for (let i = 1; i < pts.length; i++) {
            if (smooth) {
              const p0 = pts[i - 1];
              const p1 = pts[i];
              const cx = (p0.x + p1.x) / 2;
              lineD += ` C ${cx.toFixed(2)} ${p0.y.toFixed(2)}, ${cx.toFixed(2)} ${p1.y.toFixed(2)}, ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`;
            } else {
              lineD += ` L ${pts[i].x.toFixed(2)} ${pts[i].y.toFixed(2)}`;
            }
          }
        }
        elements.lines.push({ d: lineD, color, name: s.name });
        if (area && pts.length > 1) {
          const last = pts[pts.length - 1];
          const first = pts[0];
          const areaD = `${lineD} L ${last.x.toFixed(2)} ${zeroY.toFixed(2)} L ${first.x.toFixed(2)} ${zeroY.toFixed(2)} Z`;
          elements.areas.push({ d: areaD, color });
        }
        elements.points.push(...pts);
      });
    }
  }

  return elements;
}

export function renderChartSvgString(model, theme = { bg: "#ffffff", text: "#0f172a", muted: "#64748b", grid: "#e2e8f0" }) {
  const { width, height, pad, plotW, plotH, type, title, xLabel, yLabel, showGrid, showLegend, showValues } = model;
  const parts = [];
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="system-ui,-apple-system,sans-serif">`);
  parts.push(`<rect width="${width}" height="${height}" fill="${theme.bg}" rx="12" />`);

  if (title) {
    parts.push(`<text x="${width / 2}" y="30" text-anchor="middle" font-size="16" font-weight="600" fill="${theme.text}">${escapeXml(title)}</text>`);
  }

  if (type === "pie" || type === "donut") {
    for (const s of model.slices) {
      parts.push(`<path d="${s.d}" fill="${s.color}" stroke="${theme.bg}" stroke-width="2" />`);
      if (s.showSliceText) {
        parts.push(`<text x="${s.lx.toFixed(1)}" y="${s.ly.toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-size="11" font-weight="600" fill="#ffffff">${s.percent}%</text>`);
      }
    }
    if (type === "donut") {
      parts.push(`<text x="${model.cx}" y="${model.cy}" text-anchor="middle" dominant-baseline="central" font-size="18" font-weight="700" fill="${theme.text}">${escapeXml(formatChartNumber(model.donutTotal))}</text>`);
    }
  } else if (type === "radar" && model.radar) {
    for (const ring of model.radar.ringPolygons) {
      parts.push(`<polygon points="${ring.points}" fill="none" stroke="${theme.grid}" stroke-width="1" />`);
    }
    for (const ax of model.radar.axes) {
      parts.push(`<line x1="${model.radar.cx}" y1="${model.radar.cy}" x2="${ax.x2.toFixed(1)}" y2="${ax.y2.toFixed(1)}" stroke="${theme.grid}" stroke-width="1" />`);
      parts.push(`<text x="${ax.lx.toFixed(1)}" y="${ax.ly.toFixed(1)}" text-anchor="${ax.anchor}" dominant-baseline="central" font-size="11" fill="${theme.muted}">${escapeXml(ax.label)}</text>`);
    }
    for (const poly of model.radar.polygons) {
      parts.push(`<polygon points="${poly.pointsAttr}" fill="${poly.color}" fill-opacity="0.22" stroke="${poly.color}" stroke-width="2" />`);
      for (const p of poly.pts) {
        parts.push(`<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.5" fill="${poly.color}" />`);
      }
    }
  } else {
    if (showGrid) {
      for (const g of model.gridLines) {
        parts.push(`<line x1="${pad.left}" y1="${g.y.toFixed(1)}" x2="${pad.left + plotW}" y2="${g.y.toFixed(1)}" stroke="${theme.grid}" stroke-width="1" stroke-dasharray="${g.isZero ? "none" : "4 4"}" />`);
      }
    }
    for (const g of model.gridLines) {
      parts.push(`<text x="${pad.left - 8}" y="${g.y.toFixed(1)}" text-anchor="end" dominant-baseline="central" font-size="11" fill="${theme.muted}">${escapeXml(g.value)}</text>`);
    }
    for (const x of model.xTicks) {
      parts.push(`<text x="${x.x.toFixed(1)}" y="${pad.top + plotH + 18}" text-anchor="middle" font-size="11" fill="${theme.muted}">${escapeXml(x.label)}</text>`);
    }
    if (xLabel) {
      parts.push(`<text x="${pad.left + plotW / 2}" y="${pad.top + plotH + 38}" text-anchor="middle" font-size="12" fill="${theme.muted}">${escapeXml(xLabel)}</text>`);
    }
    if (yLabel) {
      parts.push(`<text x="18" y="${pad.top + plotH / 2}" text-anchor="middle" font-size="12" fill="${theme.muted}" transform="rotate(-90 18 ${pad.top + plotH / 2})">${escapeXml(yLabel)}</text>`);
    }
    for (const b of model.bars) {
      parts.push(`<rect x="${b.x.toFixed(1)}" y="${b.y.toFixed(1)}" width="${b.w.toFixed(1)}" height="${b.h.toFixed(1)}" fill="${b.color}" rx="3" />`);
      if (showValues) {
        parts.push(`<text x="${(b.x + b.w / 2).toFixed(1)}" y="${(b.y - 5).toFixed(1)}" text-anchor="middle" font-size="10" fill="${theme.text}">${escapeXml(formatChartNumber(b.value))}</text>`);
      }
    }
    for (const a of model.areas) {
      parts.push(`<path d="${a.d}" fill="${a.color}" fill-opacity="0.16" />`);
    }
    for (const l of model.lines) {
      parts.push(`<path d="${l.d}" fill="none" stroke="${l.color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />`);
    }
    for (const p of model.points) {
      parts.push(`<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="${p.color}" stroke="${theme.bg}" stroke-width="1.5" />`);
      if (showValues && type !== "scatter") {
        parts.push(`<text x="${p.x.toFixed(1)}" y="${(p.y - 8).toFixed(1)}" text-anchor="middle" font-size="10" fill="${theme.text}">${escapeXml(formatChartNumber(p.value))}</text>`);
      }
    }
  }

  if (showLegend && model.legendItems.length > 0) {
    const itemW = Math.min(140, (width - 40) / model.legendItems.length);
    const totalW = itemW * model.legendItems.length;
    const startX = (width - totalW) / 2;
    const ly = height - 18;
    model.legendItems.forEach((item, idx) => {
      const ix = startX + idx * itemW;
      parts.push(`<rect x="${ix.toFixed(1)}" y="${ly - 9}" width="10" height="10" rx="2" fill="${item.color}" />`);
      parts.push(`<text x="${(ix + 15).toFixed(1)}" y="${ly}" font-size="11" fill="${theme.muted}">${escapeXml(item.label.slice(0, 16))}</text>`);
    });
  }

  parts.push("</svg>");
  return parts.join("");
}
