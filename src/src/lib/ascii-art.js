// FIGlet 字体解析与横向 smushing 的独立实现，运行时无第三方依赖。
// 术语与规则遵循 FIGlet 字体格式说明：hardblank、oldLayout / fullLayout、横向规则 1–6。

const FULL_WIDTH = 0;
const FITTING = 1;
const SMUSHING = 2;
const CONTROLLED_SMUSHING = 3;

export const ASCII_ART_MAX_LENGTH = 120;
export const ASCII_ART_MAX_LINES = 8;

const REQUIRED_CHAR_CODES = [
  ...Array.from({ length: 95 }, (_, index) => 32 + index),
  196,
  214,
  220,
  228,
  246,
  252,
  223,
];

const LAYOUT_CODES = [
  [16384, "vLayout", SMUSHING],
  [8192, "vLayout", FITTING],
  [4096, "vRule5", true],
  [2048, "vRule4", true],
  [1024, "vRule3", true],
  [512, "vRule2", true],
  [256, "vRule1", true],
  [128, "hLayout", SMUSHING],
  [64, "hLayout", FITTING],
  [32, "hRule6", true],
  [16, "hRule5", true],
  [8, "hRule4", true],
  [4, "hRule3", true],
  [2, "hRule2", true],
  [1, "hRule1", true],
];

const RULE2_CHARS = "|/\\[]{}()<>";
const RULE3_CLASSES = "| /\\ [] {} () <>";
const RULE4_CHARS = "[] {} ()";
const RULE5_PAIRS = { "/\\": "|", "\\/": "Y", "><": "X" };

function escapeRegExpChar(char) {
  return char.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function removeEndChar(line, lineNum, fontHeight) {
  const endChar = escapeRegExpChar(line.trim().slice(-1) || "@");
  const pattern =
    lineNum === fontHeight - 1 ? new RegExp(`${endChar}${endChar}?\\s*$`) : new RegExp(`${endChar}\\s*$`);
  return line.replace(pattern, "");
}

function getHorizontalRules(oldLayout, fullLayout) {
  const rules = {};
  let value = fullLayout === null ? oldLayout : fullLayout;
  for (const [code, rule, ruleValue] of LAYOUT_CODES) {
    if (value >= code) {
      value -= code;
      if (rules[rule] === undefined) {
        rules[rule] = ruleValue;
      }
    } else if (rule !== "vLayout" && rule !== "hLayout") {
      rules[rule] = false;
    }
  }

  if (rules.hLayout === undefined) {
    if (oldLayout === 0) {
      rules.hLayout = FITTING;
    } else if (oldLayout === -1) {
      rules.hLayout = FULL_WIDTH;
    } else if (hasSmushingRule(rules)) {
      rules.hLayout = CONTROLLED_SMUSHING;
    } else {
      rules.hLayout = SMUSHING;
    }
  } else if (rules.hLayout === SMUSHING && hasSmushingRule(rules)) {
    rules.hLayout = CONTROLLED_SMUSHING;
  }

  return {
    hLayout: rules.hLayout,
    hRule1: rules.hRule1 === true,
    hRule2: rules.hRule2 === true,
    hRule3: rules.hRule3 === true,
    hRule4: rules.hRule4 === true,
    hRule5: rules.hRule5 === true,
    hRule6: rules.hRule6 === true,
  };
}

function hasSmushingRule(rules) {
  return Boolean(rules.hRule1 || rules.hRule2 || rules.hRule3 || rules.hRule4 || rules.hRule5 || rules.hRule6);
}

function smushRule1(ch1, ch2, hardBlank) {
  if (ch1 === ch2 && ch1 !== hardBlank) {
    return ch1;
  }
  return false;
}

function smushRule2(ch1, ch2) {
  if (ch1 === "_" && RULE2_CHARS.includes(ch2)) {
    return ch2;
  }
  if (ch2 === "_" && RULE2_CHARS.includes(ch1)) {
    return ch1;
  }
  return false;
}

function smushRule3(ch1, ch2) {
  const pos1 = RULE3_CLASSES.indexOf(ch1);
  const pos2 = RULE3_CLASSES.indexOf(ch2);
  if (pos1 === -1 || pos2 === -1) {
    return false;
  }
  if (pos1 === pos2 || Math.abs(pos1 - pos2) === 1) {
    return false;
  }
  const start = Math.max(pos1, pos2);
  return RULE3_CLASSES.substring(start, start + 1);
}

function smushRule4(ch1, ch2) {
  const pos1 = RULE4_CHARS.indexOf(ch1);
  const pos2 = RULE4_CHARS.indexOf(ch2);
  if (pos1 === -1 || pos2 === -1) {
    return false;
  }
  return Math.abs(pos1 - pos2) <= 1 ? "|" : false;
}

function smushRule5(ch1, ch2) {
  return RULE5_PAIRS[ch1 + ch2] || false;
}

function smushRule6(ch1, ch2, hardBlank) {
  return ch1 === hardBlank && ch2 === hardBlank ? hardBlank : false;
}

function uniSmush(ch1, ch2, hardBlank) {
  if (ch2 === " " || ch2 === "") {
    return ch1;
  }
  if (ch2 === hardBlank && ch1 !== " ") {
    return ch1;
  }
  return ch2;
}

function smushPair(ch1, ch2, rules, hardBlank) {
  return (
    (rules.hRule1 && smushRule1(ch1, ch2, hardBlank)) ||
    (rules.hRule2 && smushRule2(ch1, ch2)) ||
    (rules.hRule3 && smushRule3(ch1, ch2)) ||
    (rules.hRule4 && smushRule4(ch1, ch2)) ||
    (rules.hRule5 && smushRule5(ch1, ch2)) ||
    (rules.hRule6 && smushRule6(ch1, ch2, hardBlank)) ||
    uniSmush(ch1, ch2, hardBlank)
  );
}

function getHorizontalSmushLength(left, right, font) {
  const { rules, hardBlank } = font;
  if (rules.hLayout === FULL_WIDTH || left.length === 0) {
    return 0;
  }

  let distance = 1;
  while (distance <= left.length) {
    const start = left.length - distance;
    const seg1 = left.slice(start, start + distance);
    const count = Math.min(distance, right.length);
    const seg2 = right.slice(0, count);
    let smushable = false;

    for (let index = 0; index < count; index += 1) {
      const ch1 = seg1.charAt(index);
      const ch2 = seg2.charAt(index);
      if (ch1 === " " || ch2 === " ") {
        continue;
      }
      if (rules.hLayout === FITTING) {
        return Math.max(0, distance - 1);
      }
      if (rules.hLayout === SMUSHING) {
        return ch1 === hardBlank || ch2 === hardBlank ? Math.max(0, distance - 1) : distance;
      }
      if (
        !(
          (rules.hRule1 && smushRule1(ch1, ch2, hardBlank)) ||
          (rules.hRule2 && smushRule2(ch1, ch2)) ||
          (rules.hRule3 && smushRule3(ch1, ch2)) ||
          (rules.hRule4 && smushRule4(ch1, ch2)) ||
          (rules.hRule5 && smushRule5(ch1, ch2)) ||
          (rules.hRule6 && smushRule6(ch1, ch2, hardBlank))
        )
      ) {
        return Math.max(0, distance - 1);
      }
      smushable = true;
    }

    if (smushable) {
      return distance;
    }
    distance += 1;
  }

  return left.length;
}

function horizontalSmush(block1, block2, overlap, font) {
  const { rules, hardBlank, height } = font;
  const output = [];

  for (let row = 0; row < height; row += 1) {
    const txt1 = block1[row] || "";
    const txt2 = block2[row] || "";
    const len1 = txt1.length;
    const len2 = txt2.length;
    const overlapStart = Math.max(0, len1 - overlap);
    const piece1 = txt1.slice(0, overlapStart);
    const seg1 = txt1.slice(overlapStart, overlapStart + overlap);
    const seg2 = txt2.slice(0, Math.min(overlap, len2));

    let piece2 = "";
    for (let index = 0; index < overlap; index += 1) {
      const ch1 = index < len1 ? seg1.charAt(index) : " ";
      const ch2 = index < len2 ? seg2.charAt(index) : " ";
      if (ch1 !== " " && ch2 !== " ") {
        if (rules.hLayout === FITTING || rules.hLayout === SMUSHING) {
          piece2 += uniSmush(ch1, ch2, hardBlank);
        } else {
          piece2 += smushPair(ch1, ch2, rules, hardBlank);
        }
      } else {
        piece2 += uniSmush(ch1, ch2, hardBlank);
      }
    }

    const piece3 = overlap >= len2 ? "" : txt2.slice(overlap);
    output.push(piece1 + piece2 + piece3);
  }

  return output;
}

function parseCharCode(token) {
  if (/^-?0[xX][0-9a-fA-F]+$/.test(token)) {
    return Number.parseInt(token, 16);
  }
  if (/^-?0[0-7]+$/.test(token)) {
    return Number.parseInt(token, 8);
  }
  if (/^-?[0-9]+$/.test(token)) {
    return Number.parseInt(token, 10);
  }
  throw new Error(`FIGlet 字体数据无效：${token}`);
}

export function parseFigFont(source) {
  const data = String(source).replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const lines = data.split("\n");
  const headerLine = lines.shift() || "";
  const header = headerLine.trim().split(/\s+/);

  if (!/^flf2a/.test(header[0] || "")) {
    throw new Error("FIGlet 字体头无效");
  }

  const hardBlank = header[0].substring(5, 6);
  const height = Number.parseInt(header[1], 10);
  const baseline = Number.parseInt(header[2], 10);
  const maxLength = Number.parseInt(header[3], 10);
  const oldLayout = Number.parseInt(header[4], 10);
  const commentLines = Number.parseInt(header[5], 10);
  const printDirection = header[6] === undefined ? 0 : Number.parseInt(header[6], 10);
  const fullLayout = header[7] === undefined ? null : Number.parseInt(header[7], 10);

  const invalidHeader =
    hardBlank.length !== 1 ||
    [height, baseline, maxLength, oldLayout, commentLines].some((value) => !Number.isInteger(value)) ||
    height < 1 ||
    baseline < 0 ||
    maxLength < 0 ||
    commentLines < 0;
  if (invalidHeader) {
    throw new Error("FIGlet 字体头包含无效数值");
  }

  const comment = lines.splice(0, commentLines).join("\n");
  const chars = new Map();
  const readChar = () => {
    const rows = lines.splice(0, height);
    if (rows.length < height) {
      throw new Error("FIGlet 字体数据不完整");
    }
    return rows.map((row, index) => removeEndChar(row, index, height));
  };

  for (const code of REQUIRED_CHAR_CODES) {
    chars.set(code, readChar());
  }

  while (lines.length > 0) {
    const codeLine = lines.shift();
    if (!codeLine || codeLine.trim() === "") {
      break;
    }
    const code = parseCharCode(codeLine.split(" ")[0]);
    if (code === -1 || code < -2147483648 || code > 2147483647) {
      throw new Error(`FIGlet 字符编码无效：${code}`);
    }
    chars.set(code, readChar());
  }

  return {
    hardBlank,
    height,
    baseline,
    maxLength,
    oldLayout,
    fullLayout,
    printDirection: printDirection === 1 ? 1 : 0,
    rules: getHorizontalRules(oldLayout, fullLayout),
    comment,
    chars,
  };
}

export function normalizeAsciiInput(input) {
  const raw = String(input ?? "").replace(/\r\n?/g, "\n").replace(/\t/g, " ");
  const rawLines = raw.split("\n");
  const lineCount = rawLines.length;
  const limitedLines = rawLines.slice(0, ASCII_ART_MAX_LINES);
  let text = limitedLines.join("\n");
  const charCount = Array.from(text).length;
  let truncated = lineCount > ASCII_ART_MAX_LINES;

  if (charCount > ASCII_ART_MAX_LENGTH) {
    text = Array.from(text).slice(0, ASCII_ART_MAX_LENGTH).join("");
    truncated = true;
  }

  return {
    text,
    truncated,
    lineCount: Math.min(lineCount, ASCII_ART_MAX_LINES),
    charCount: Math.min(charCount, ASCII_ART_MAX_LENGTH),
  };
}

export function findUnsupportedCharacters(text, font) {
  const seen = new Set();
  for (const char of String(text ?? "")) {
    if (char === "\n" || char === "\t") {
      continue;
    }
    if (!font.chars.has(char.codePointAt(0))) {
      seen.add(char);
    }
  }
  return Array.from(seen);
}

function renderLine(text, font) {
  let output = new Array(font.height).fill("");
  const chars = Array.from(text);
  if (font.printDirection === 1) {
    chars.reverse();
  }

  for (const char of chars) {
    const figChar = font.chars.get(char.codePointAt(0)) ?? font.chars.get(0);
    if (!figChar) {
      continue;
    }

    let overlap = 0;
    if (font.rules.hLayout !== FULL_WIDTH) {
      overlap = Number.POSITIVE_INFINITY;
      for (let row = 0; row < font.height; row += 1) {
        overlap = Math.min(overlap, getHorizontalSmushLength(output[row], figChar[row], font));
      }
      if (!Number.isFinite(overlap)) {
        overlap = 0;
      }
    }

    output = horizontalSmush(output, figChar, overlap, font);
  }

  return output;
}

export function renderAsciiArt(text, font) {
  const blocks = String(text ?? "")
    .split("\n")
    .map((line) => renderLine(line, font))
    .filter((block) => block.some((row) => row.trim().length > 0));

  if (blocks.length === 0) {
    return new Array(font.height).fill("").join("\n");
  }

  return blocks
    .flat()
    .map((row) => row.split(font.hardBlank).join(" ").replace(/\s+$/, ""))
    .join("\n");
}
