// 纯函数图表渲染：解析文本数据并生成 SVG 字符串，运行时无第三方依赖。
// 所有用户输入的文本在写入 SVG 前都会转义，避免生成可执行的标记。

export const CHART_TYPES = [
  { id: "bar", zh: "柱状图", en: "Bar chart" },
  { id: "line", zh: "折线图", en: "Line chart" },
  { id: "pie", zh: "饼图", en: "Pie chart" },
  { id: "scatter", zh: "散点图", en: "Scatter chart" },
  { id: "radar", zh: "雷达图", en: "Radar chart" },
];

export const CHART_PALETTES = [
  {
    id: "default",
    zh: "默认",
    en: "Default",
    colors: ["#4c6ef5", "#f76707", "#12b886", "#fab005", "#ae3ec9", "#e03131", "#15aabf", "#74b816"],
  },
  {
    id: "warm",
    zh: "暖色",
    en: "Warm",
    colors: ["#e8590c", "#f08c00", "#c92a2a", "#d6336c", "#a61e4d", "#e67700", "#f03e3e", "#862e9c"],
  },
  {
    id: "cool",
    zh: "冷色",
    en: "Cool",
    colors: ["#1971c2", "#0c8599", "#364fc7", "#087f5b", "#5f3dc4", "#1098ad", "#2b8a3e", "#495057"],
  },
  {
    id: "mono",
    zh: "灰阶",
    en: "Grayscale",
    colors: ["#212529", "#495057", "#868e96", "#adb5bd", "#343a40", "#6c757d", "#ced4da", "#0b7285"],
  },
];

export const CHART_LIMITS = { maxRows: 200, maxSeries: 12 };

export const CHART_DEMO_DATA = {
  bar: "类别,销量,成本\n苹果,30,20\n香蕉,20,12\n橙子,50,35",
  line: "月份,访问量,转化\n1月,120,30\n2月,150,42\n3月,180,55\n4月,210,70",
  pie: "苹果 30\n香蕉 20\n橙子 50",
  scatter: "样本,x,y\nA,1,2\nB,3,5\nC,5,4\nD,7,9\nE,9,12",
  radar: "速度 80\n力量 60\n耐力 90\n敏捷 70\n技巧 85",
};

export function chartErrorMessage(error, language = "zh") {
  const english = language === "en";
  const line = error.line ? (english ? `Line ${error.line}: ` : `第 ${error.line} 行：`) : "";
  switch (error.code) {
    case "empty":
      return english ? "Enter data, one record per line." : "请输入数据，每行一条记录。";
    case "need-two-columns":
      return english
        ? `${line}at least two columns are required (label and value).`
        : `${line}至少需要两列（标签和数值）。`;
    case "value-not-number":
      return english ? `${line}a value could not be parsed as a number.` : `${line}数值无法解析为数字。`;
    case "column-mismatch":
      return english
        ? `${line}the number of columns differs from other rows.`
        : `${line}列数与其他行不一致。`;
    case "too-many-rows":
      return english
        ? `Up to ${CHART_LIMITS.maxRows} rows are supported.`
        : `最多支持 ${CHART_LIMITS.maxRows} 行数据。`;
    case "too-many-series":
      return english
        ? `Up to ${CHART_LIMITS.maxSeries} series are supported.`
        : `最多支持 ${CHART_LIMITS.maxSeries} 个系列。`;
    case "header-only":
      return english ? "Only a header row was found." : "只有表头，没有数据行。";
    case "pie-negative":
      return english ? "Pie charts do not support negative values." : "饼图不支持负数。";
    case "pie-zero-sum":
      return english
        ? "Pie charts need at least one value greater than 0."
        : "饼图需要至少一个大于 0 的数值。";
    case "scatter-needs-two-columns":
      return english
        ? "Scatter charts need two numeric columns (x and y)."
        : "散点图需要两列数值（x 和 y）。";
    case "radar-needs-three-rows":
      return english ? "Radar charts need at least 3 dimensions." : "雷达图至少需要 3 个维度。";
    default:
      return english ? "The data could not be rendered." : "数据无法生成图表。";
  }
}

const FONT_FAMILY = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
const TEXT_COLOR = "#1f2937";
const MUTED_COLOR = "#6b7280";
const GRID_COLOR = "#e5e7eb";
const AXIS_COLOR = "#9ca3af";
const BACKGROUND_COLOR = "#ffffff";

const XML_ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" };

function escapeXml(value) {
  return String(value).replace(/[&<>"']/g, (char) => XML_ENTITIES[char]);
}

function round(value, digits = 2) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export function formatChartNumber(value) {
  if (!Number.isFinite(value)) {
    return "";
  }
  const absolute = Math.abs(value);
  if (absolute !== 0 && (absolute >= 1e7 || absolute < 1e-4)) {
    return value.toExponential(2);
  }
  return String(round(value, 4));
}

function estimateTextWidth(text, fontSize) {
  let width = 0;
  for (const char of String(text)) {
    width += char.codePointAt(0) > 255 ? fontSize : fontSize * 0.56;
  }
  return width;
}

function niceScale(min, max, targetTicks = 5) {
  let lower = min;
  let upper = max;
  if (lower === upper) {
    if (lower === 0) {
      upper = 1;
    } else {
      lower = Math.min(0, lower);
      upper = Math.max(0, upper);
      if (lower === upper) {
        upper = lower + 1;
      }
    }
  }

  const rawStep = (upper - lower) / targetTicks;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const residual = rawStep / magnitude;
  const nice = residual <= 1 ? 1 : residual <= 2 ? 2 : residual <= 2.5 ? 2.5 : residual <= 5 ? 5 : 10;
  const step = nice * magnitude;
  const niceMin = Math.floor(lower / step) * step;
  const niceMax = Math.ceil(upper / step) * step;
  const ticks = [];
  for (let value = niceMin; value <= niceMax + step * 1e-9; value += step) {
    ticks.push(round(value, 10));
  }
  return { min: niceMin, max: niceMax, step, ticks };
}

function splitLine(line) {
  let parts;
  if (line.includes("\t")) {
    parts = line.split("\t");
  } else if (line.includes(",")) {
    parts = line.split(",");
  } else {
    parts = line.split(/\s+/);
  }
  const trimmed = parts.map((part) => part.trim());
  while (trimmed.length > 0 && trimmed[trimmed.length - 1] === "") {
    trimmed.pop();
  }
  return trimmed;
}

function parseValue(token) {
  if (token === "" || token === undefined) {
    return null;
  }
  const value = Number(token);
  return Number.isFinite(value) ? value : null;
}

export function parseChartData(input) {
  const errors = [];
  const lines = String(input ?? "").split(/\r\n|\r|\n/);
  const cells = [];

  lines.forEach((raw, index) => {
    const line = raw.trim();
    if (!line) {
      return;
    }
    const parts = splitLine(line);
    if (parts.length < 2) {
      errors.push({ code: "need-two-columns", line: index + 1 });
      return;
    }
    cells.push({ line: index + 1, parts });
  });

  if (cells.length === 0) {
    return { ok: false, errors: [{ code: "empty", line: 0 }], rows: [], seriesNames: [], seriesCount: 0, hasHeader: false };
  }

  const first = cells[0];
  const hasHeader = first.parts.slice(1).every((token) => parseValue(token) === null);
  const dataCells = hasHeader ? cells.slice(1) : cells;
  const seriesNames = hasHeader ? first.parts.slice(1) : [];

  if (dataCells.length === 0) {
    return { ok: false, errors: [{ code: "header-only", line: first.line }], rows: [], seriesNames, seriesCount: seriesNames.length, hasHeader };
  }

  const seriesCount = dataCells[0].parts.length - 1;
  if (seriesCount > CHART_LIMITS.maxSeries) {
    errors.push({ code: "too-many-series", line: dataCells[0].line });
  }
  if (dataCells.length > CHART_LIMITS.maxRows) {
    errors.push({ code: "too-many-rows", line: dataCells[CHART_LIMITS.maxRows].line });
  }

  const rows = [];
  for (const cell of dataCells) {
    const label = cell.parts[0];
    const tokens = cell.parts.slice(1);
    if (tokens.length !== seriesCount) {
      errors.push({ code: "column-mismatch", line: cell.line });
      continue;
    }
    const values = [];
    let valid = true;
    for (const token of tokens) {
      const value = parseValue(token);
      if (value === null) {
        errors.push({ code: "value-not-number", line: cell.line });
        valid = false;
        break;
      }
      values.push(value);
    }
    if (valid) {
      rows.push({ label, values });
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    rows: errors.length === 0 ? rows : [],
    seriesNames,
    seriesCount,
    hasHeader,
  };
}

export function validateChartModel(model, type) {
  const errors = [];
  if (!model || model.rows.length === 0) {
    return [{ code: "empty", line: 0 }];
  }

  if (type === "pie") {
    const values = model.rows.map((row) => row.values[0]);
    if (values.some((value) => value < 0)) {
      errors.push({ code: "pie-negative", line: 0 });
    } else if (values.reduce((sum, value) => sum + value, 0) <= 0) {
      errors.push({ code: "pie-zero-sum", line: 0 });
    }
  }

  if (type === "scatter" && model.seriesCount < 2) {
    errors.push({ code: "scatter-needs-two-columns", line: 0 });
  }

  if (type === "radar" && model.rows.length < 3) {
    errors.push({ code: "radar-needs-three-rows", line: 0 });
  }

  return errors;
}

export function getChartPalette(paletteId) {
  return CHART_PALETTES.find((palette) => palette.id === paletteId) || CHART_PALETTES[0];
}

function seriesLabel(model, index, language) {
  return model.seriesNames[index] || (language === "en" ? `Series ${index + 1}` : `系列 ${index + 1}`);
}

function buildLegendItems(model, type, palette, language) {
  if (type === "pie") {
    return model.rows.map((row, index) => ({
      name: row.label,
      color: palette.colors[index % palette.colors.length],
    }));
  }
  if (type === "scatter") {
    return [];
  }
  return Array.from({ length: model.seriesCount }, (_, index) => ({
    name: seriesLabel(model, index, language),
    color: palette.colors[index % palette.colors.length],
  }));
}

function layoutLegend(items, maxWidth) {
  const lines = [];
  let current = [];
  let width = 0;
  for (const item of items) {
    const itemWidth = 20 + estimateTextWidth(item.name, 12) + 16;
    if (current.length > 0 && width + itemWidth > maxWidth) {
      lines.push(current);
      current = [];
      width = 0;
    }
    current.push({ ...item, width: itemWidth });
    width += itemWidth;
  }
  if (current.length > 0) {
    lines.push(current);
  }
  return lines;
}

function renderLegend(lines, startX, startY) {
  const parts = [];
  lines.forEach((line, lineIndex) => {
    let x = startX;
    const y = startY + lineIndex * 20;
    for (const item of line) {
      parts.push(
        `<rect x="${round(x)}" y="${round(y - 9)}" width="10" height="10" rx="2" fill="${item.color}" />`,
        `<text x="${round(x + 16)}" y="${round(y)}" font-size="12" fill="${MUTED_COLOR}">${escapeXml(item.name)}</text>`,
      );
      x += item.width;
    }
  });
  return parts.join("");
}

function renderTitle(title, width) {
  if (!title) {
    return "";
  }
  return `<text x="${round(width / 2)}" y="26" text-anchor="middle" font-size="16" font-weight="600" fill="${TEXT_COLOR}">${escapeXml(title)}</text>`;
}

function renderYAxis(scale, left, top, plotHeight, plotWidth, yLabel) {
  const parts = [];
  const range = scale.max - scale.min || 1;
  for (const tick of scale.ticks) {
    const y = top + plotHeight * (1 - (tick - scale.min) / range);
    parts.push(
      `<line x1="${round(left)}" y1="${round(y)}" x2="${round(left + plotWidth)}" y2="${round(y)}" stroke="${GRID_COLOR}" stroke-width="1" />`,
      `<text x="${round(left - 8)}" y="${round(y + 4)}" text-anchor="end" font-size="11" fill="${MUTED_COLOR}">${escapeXml(formatChartNumber(tick))}</text>`,
    );
  }
  if (yLabel) {
    parts.push(
      `<text transform="translate(${round(left - 46)} ${round(top + plotHeight / 2)}) rotate(-90)" text-anchor="middle" font-size="12" fill="${MUTED_COLOR}">${escapeXml(yLabel)}</text>`,
    );
  }
  return parts.join("");
}

function renderXLabels(rows, positions, baselineY, rotate) {
  return rows
    .map((row, index) => {
      const x = positions[index];
      if (rotate) {
        return `<text transform="translate(${round(x)} ${round(baselineY + 14)}) rotate(-35)" text-anchor="end" font-size="11" fill="${MUTED_COLOR}">${escapeXml(row.label)}</text>`;
      }
      return `<text x="${round(x)}" y="${round(baselineY + 16)}" text-anchor="middle" font-size="11" fill="${MUTED_COLOR}">${escapeXml(row.label)}</text>`;
    })
    .join("");
}

function renderCartesianFrame(options, context) {
  const { left, top, plotWidth, plotHeight, scale } = context;
  const parts = [renderYAxis(scale, left, top, plotHeight, plotWidth, options.yLabel)];
  const baselineY = top + plotHeight;
  parts.push(
    `<line x1="${round(left)}" y1="${round(baselineY)}" x2="${round(left + plotWidth)}" y2="${round(baselineY)}" stroke="${AXIS_COLOR}" stroke-width="1" />`,
  );
  if (options.xLabel) {
    parts.push(
      `<text x="${round(left + plotWidth / 2)}" y="${round(context.height - 8)}" text-anchor="middle" font-size="12" fill="${MUTED_COLOR}">${escapeXml(options.xLabel)}</text>`,
    );
  }
  return parts.join("");
}

function renderBar(model, options, context) {
  const { left, top, plotWidth, plotHeight, scale, palette } = context;
  const range = scale.max - scale.min || 1;
  const toY = (value) => top + plotHeight * (1 - (value - scale.min) / range);
  const zeroY = toY(Math.max(scale.min, Math.min(scale.max, 0)));
  const band = plotWidth / model.rows.length;
  const groupWidth = band * 0.72;
  const barWidth = groupWidth / model.seriesCount;
  const positions = model.rows.map((_, index) => left + band * index + band / 2);

  const parts = [renderCartesianFrame(options, context)];
  model.rows.forEach((row, rowIndex) => {
    const groupStart = left + band * rowIndex + (band - groupWidth) / 2;
    row.values.forEach((value, seriesIndex) => {
      const x = groupStart + barWidth * seriesIndex;
      const y = toY(value);
      const barTop = Math.min(y, zeroY);
      const barHeight = Math.max(1, Math.abs(zeroY - y));
      parts.push(
        `<rect x="${round(x)}" y="${round(barTop)}" width="${round(Math.max(1, barWidth - 2))}" height="${round(barHeight)}" fill="${palette.colors[seriesIndex % palette.colors.length]}" rx="2" />`,
      );
      if (options.showValues) {
        parts.push(
          `<text x="${round(x + barWidth / 2)}" y="${round(barTop - 4)}" text-anchor="middle" font-size="10" fill="${TEXT_COLOR}">${escapeXml(formatChartNumber(value))}</text>`,
        );
      }
    });
  });
  parts.push(renderXLabels(model.rows, positions, top + plotHeight, context.rotateXLabels));
  return parts.join("");
}

function renderLine(model, options, context) {
  const { left, top, plotWidth, plotHeight, scale, palette } = context;
  const range = scale.max - scale.min || 1;
  const toY = (value) => top + plotHeight * (1 - (value - scale.min) / range);
  const band = plotWidth / model.rows.length;
  const positions = model.rows.map((_, index) => left + band * index + band / 2);

  const parts = [renderCartesianFrame(options, context)];
  for (let seriesIndex = 0; seriesIndex < model.seriesCount; seriesIndex += 1) {
    const color = palette.colors[seriesIndex % palette.colors.length];
    const points = model.rows.map((row, rowIndex) => `${round(positions[rowIndex])},${round(toY(row.values[seriesIndex]))}`);
    parts.push(
      `<polyline points="${points.join(" ")}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />`,
    );
    model.rows.forEach((row, rowIndex) => {
      const x = positions[rowIndex];
      const y = toY(row.values[seriesIndex]);
      parts.push(`<circle cx="${round(x)}" cy="${round(y)}" r="3" fill="${color}" />`);
      if (options.showValues) {
        parts.push(
          `<text x="${round(x)}" y="${round(y - 8)}" text-anchor="middle" font-size="10" fill="${TEXT_COLOR}">${escapeXml(formatChartNumber(row.values[seriesIndex]))}</text>`,
        );
      }
    });
  }
  parts.push(renderXLabels(model.rows, positions, top + plotHeight, context.rotateXLabels));
  return parts.join("");
}

function renderScatter(model, options, context) {
  const { left, top, plotWidth, plotHeight, xScale, yScale, palette } = context;
  const xRange = xScale.max - xScale.min || 1;
  const yRange = yScale.max - yScale.min || 1;
  const toX = (value) => left + plotWidth * ((value - xScale.min) / xRange);
  const toY = (value) => top + plotHeight * (1 - (value - yScale.min) / yRange);

  const parts = [];
  for (const tick of yScale.ticks) {
    const y = toY(tick);
    parts.push(
      `<line x1="${round(left)}" y1="${round(y)}" x2="${round(left + plotWidth)}" y2="${round(y)}" stroke="${GRID_COLOR}" stroke-width="1" />`,
      `<text x="${round(left - 8)}" y="${round(y + 4)}" text-anchor="end" font-size="11" fill="${MUTED_COLOR}">${escapeXml(formatChartNumber(tick))}</text>`,
    );
  }
  for (const tick of xScale.ticks) {
    const x = toX(tick);
    parts.push(
      `<line x1="${round(x)}" y1="${round(top)}" x2="${round(x)}" y2="${round(top + plotHeight)}" stroke="${GRID_COLOR}" stroke-width="1" />`,
      `<text x="${round(x)}" y="${round(top + plotHeight + 16)}" text-anchor="middle" font-size="11" fill="${MUTED_COLOR}">${escapeXml(formatChartNumber(tick))}</text>`,
    );
  }
  parts.push(
    `<line x1="${round(left)}" y1="${round(top + plotHeight)}" x2="${round(left + plotWidth)}" y2="${round(top + plotHeight)}" stroke="${AXIS_COLOR}" stroke-width="1" />`,
    `<line x1="${round(left)}" y1="${round(top)}" x2="${round(left)}" y2="${round(top + plotHeight)}" stroke="${AXIS_COLOR}" stroke-width="1" />`,
  );

  const xTitle = options.xLabel || model.seriesNames[0] || "";
  const yTitle = options.yLabel || model.seriesNames[1] || "";
  if (xTitle) {
    parts.push(
      `<text x="${round(left + plotWidth / 2)}" y="${round(context.height - 8)}" text-anchor="middle" font-size="12" fill="${MUTED_COLOR}">${escapeXml(xTitle)}</text>`,
    );
  }
  if (yTitle) {
    parts.push(
      `<text transform="translate(${round(left - 46)} ${round(top + plotHeight / 2)}) rotate(-90)" text-anchor="middle" font-size="12" fill="${MUTED_COLOR}">${escapeXml(yTitle)}</text>`,
    );
  }

  model.rows.forEach((row) => {
    const x = toX(row.values[0]);
    const y = toY(row.values[1]);
    parts.push(
      `<circle cx="${round(x)}" cy="${round(y)}" r="4" fill="${palette.colors[0]}" fill-opacity="0.85" />`,
    );
    if (options.showValues && row.label) {
      const nearRight = x > left + plotWidth - 60;
      const nearTop = y < top + 16;
      parts.push(
        `<text x="${round(nearRight ? x - 7 : x + 7)}" y="${round(nearTop ? y + 14 : y - 6)}" text-anchor="${nearRight ? "end" : "start"}" font-size="10" fill="${TEXT_COLOR}">${escapeXml(row.label)}</text>`,
      );
    }
  });

  return parts.join("");
}

function renderPie(model, options, context) {
  const { top, plotWidth, plotHeight, palette } = context;
  const centerX = context.width / 2;
  const centerY = top + plotHeight / 2;
  const radius = Math.max(20, (Math.min(plotWidth, plotHeight) / 2) * 0.78);
  const values = model.rows.map((row) => row.values[0]);
  const total = values.reduce((sum, value) => sum + value, 0) || 1;
  const parts = [];

  if (model.rows.length === 1) {
    parts.push(`<circle cx="${round(centerX)}" cy="${round(centerY)}" r="${round(radius)}" fill="${palette.colors[0]}" />`);
  } else {
    let angle = -Math.PI / 2;
    model.rows.forEach((row, index) => {
      const slice = (row.values[0] / total) * Math.PI * 2;
      const startAngle = angle;
      const endAngle = angle + slice;
      angle = endAngle;
      const x1 = centerX + radius * Math.cos(startAngle);
      const y1 = centerY + radius * Math.sin(startAngle);
      const x2 = centerX + radius * Math.cos(endAngle);
      const y2 = centerY + radius * Math.sin(endAngle);
      const largeArc = slice > Math.PI ? 1 : 0;
      parts.push(
        `<path d="M ${round(centerX)} ${round(centerY)} L ${round(x1)} ${round(y1)} A ${round(radius)} ${round(radius)} 0 ${largeArc} 1 ${round(x2)} ${round(y2)} Z" fill="${palette.colors[index % palette.colors.length]}" />`,
      );
    });
  }

  if (options.showValues) {
    let angle = -Math.PI / 2;
    model.rows.forEach((row) => {
      const slice = (row.values[0] / total) * Math.PI * 2;
      const middle = angle + slice / 2;
      angle += slice;
      if (slice < 0.2) {
        return;
      }
      const labelRadius = radius * 0.65;
      parts.push(
        `<text x="${round(centerX + labelRadius * Math.cos(middle))}" y="${round(centerY + labelRadius * Math.sin(middle) + 4)}" text-anchor="middle" font-size="11" fill="#ffffff">${escapeXml(`${round((row.values[0] / total) * 100, 1)}%`)}</text>`,
      );
    });
  }

  return parts.join("");
}

function renderRadar(model, options, context) {
  const { top, plotWidth, plotHeight, palette } = context;
  const centerX = context.width / 2;
  const centerY = top + plotHeight / 2;
  const maxLabelWidth = Math.max(...model.rows.map((row) => estimateTextWidth(row.label, 11)));
  const radius = Math.max(
    20,
    Math.min(plotWidth / 2 - maxLabelWidth - 24, plotHeight / 2 - 30),
  );
  const count = model.rows.length;
  const maxValue = Math.max(...model.rows.flatMap((row) => row.values), 0);
  const scale = niceScale(0, maxValue || 1, 4);
  const range = scale.max - scale.min || 1;
  const angleAt = (index) => -Math.PI / 2 + (index * Math.PI * 2) / count;
  const pointAt = (index, value) => {
    const ratio = (value - scale.min) / range;
    return [centerX + radius * ratio * Math.cos(angleAt(index)), centerY + radius * ratio * Math.sin(angleAt(index))];
  };

  const parts = [];
  scale.ticks.forEach((tick) => {
    const ring = model.rows
      .map((_, index) => {
        const [x, y] = pointAt(index, tick);
        return `${round(x)},${round(y)}`;
      })
      .join(" ");
    parts.push(`<polygon points="${ring}" fill="none" stroke="${GRID_COLOR}" stroke-width="1" />`);
    if (tick !== scale.min) {
      const [, ringY] = pointAt(0, tick);
      parts.push(
        `<text x="${round(centerX + 4)}" y="${round(ringY - 2)}" font-size="9" fill="${MUTED_COLOR}">${escapeXml(formatChartNumber(tick))}</text>`,
      );
    }
  });

  model.rows.forEach((row, index) => {
    const [x, y] = pointAt(index, scale.max);
    parts.push(
      `<line x1="${round(centerX)}" y1="${round(centerY)}" x2="${round(x)}" y2="${round(y)}" stroke="${GRID_COLOR}" stroke-width="1" />`,
    );
    const labelRadius = radius + 16;
    const labelX = centerX + labelRadius * Math.cos(angleAt(index));
    const labelY = centerY + labelRadius * Math.sin(angleAt(index)) + 4;
    const anchor = Math.abs(Math.cos(angleAt(index))) < 0.2 ? "middle" : Math.cos(angleAt(index)) > 0 ? "start" : "end";
    parts.push(
      `<text x="${round(labelX)}" y="${round(labelY)}" text-anchor="${anchor}" font-size="11" fill="${MUTED_COLOR}">${escapeXml(row.label)}</text>`,
    );
  });

  for (let seriesIndex = 0; seriesIndex < model.seriesCount; seriesIndex += 1) {
    const color = palette.colors[seriesIndex % palette.colors.length];
    const points = model.rows
      .map((row, index) => {
        const [x, y] = pointAt(index, row.values[seriesIndex]);
        return `${round(x)},${round(y)}`;
      })
      .join(" ");
    parts.push(
      `<polygon points="${points}" fill="${color}" fill-opacity="0.18" stroke="${color}" stroke-width="2" />`,
    );
    if (options.showValues) {
      model.rows.forEach((row, index) => {
        const [x, y] = pointAt(index, row.values[seriesIndex]);
        parts.push(`<circle cx="${round(x)}" cy="${round(y)}" r="3" fill="${color}" />`);
      });
    }
  }

  return parts.join("");
}

export function renderChartSvg(model, options = {}) {
  if (!model || !Array.isArray(model.rows) || model.rows.length === 0) {
    return "";
  }

  const type = CHART_TYPES.some((item) => item.id === options.type) ? options.type : "bar";
  const width = Number.isFinite(options.width) ? options.width : 720;
  const height = Number.isFinite(options.height) ? options.height : 420;
  const language = options.language === "en" ? "en" : "zh";
  const palette = getChartPalette(options.paletteId);
  const legendItems = options.showLegend ? buildLegendItems(model, type, palette, language) : [];
  const legendLines = layoutLegend(legendItems, width - 48);
  const titleHeight = options.title ? 26 : 0;
  const legendHeight = legendLines.length > 0 ? legendLines.length * 20 + 6 : 0;
  const top = 16 + titleHeight + legendHeight;

  const context = {
    width,
    height,
    top,
    palette,
    language,
    rotateXLabels: false,
  };

  let body = "";
  if (type === "pie") {
    context.plotWidth = width - 48;
    context.plotHeight = height - top - 24;
    body = renderPie(model, options, context);
  } else if (type === "radar") {
    context.plotWidth = width - 48;
    context.plotHeight = height - top - 24;
    body = renderRadar(model, options, context);
  } else {
    const isScatter = type === "scatter";

    if (isScatter) {
      const xValues = model.rows.map((row) => row.values[0]);
      const yValues = model.rows.map((row) => row.values[1]);
      context.xScale = niceScale(Math.min(...xValues), Math.max(...xValues), 5);
      context.yScale = niceScale(Math.min(...yValues), Math.max(...yValues), 5);
    } else {
      const values = model.rows.flatMap((row) => row.values);
      context.scale = niceScale(Math.min(0, ...values), Math.max(0, ...values), 5);
    }

    const yTicks = isScatter ? context.yScale.ticks : context.scale.ticks;
    const maxTickWidth = Math.max(...yTicks.map((tick) => estimateTextWidth(formatChartNumber(tick), 11)));
    const left = 58 + maxTickWidth;
    const longestLabel = Math.max(...model.rows.map((row) => estimateTextWidth(row.label, 11)));
    const bandWidth = (width - left - 24) / model.rows.length;
    const rotateXLabels = !isScatter && (model.rows.length > 8 || longestLabel > bandWidth - 6);
    const bottom =
      26 + (options.xLabel ? 18 : 0) + (rotateXLabels ? Math.min(90, Math.round(14 + longestLabel * 0.58)) : 8);

    context.left = left;
    context.plotWidth = width - left - 24;
    context.plotHeight = Math.max(40, height - top - bottom);
    context.rotateXLabels = rotateXLabels;

    if (type === "bar") {
      body = renderBar(model, options, context);
    } else if (type === "line") {
      body = renderLine(model, options, context);
    } else {
      body = renderScatter(model, options, context);
    }
  }

  const legend = legendLines.length > 0 ? renderLegend(legendLines, 24, 16 + titleHeight + 14) : "";
  const title = renderTitle(options.title, width);

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" font-family="${FONT_FAMILY}" role="img">`,
    `<rect x="0" y="0" width="${width}" height="${height}" fill="${BACKGROUND_COLOR}" />`,
    title,
    legend,
    body,
    "</svg>",
  ].join("");
}
