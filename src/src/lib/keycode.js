// 参考表列出 Chromium / Firefox 在 Windows、Linux 美式键盘布局下报告的 keyCode。
// macOS 的 Safari、非美式布局或部分笔记本的取值可能不同，以页面实时捕获结果为准。

function row(key, keyCode, code, name) {
  return { key, keyCode, code, name };
}

function letterRows() {
  return "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((letter, index) =>
    row(letter.toLowerCase(), 65 + index, `Key${letter}`, letter),
  );
}

function digitRows() {
  return "0123456789".split("").map((digit, index) => row(digit, 48 + index, `Digit${digit}`, digit));
}

function numpadDigitRows() {
  return "0123456789".split("").map((digit, index) =>
    row(digit, 96 + index, `Numpad${digit}`, `Num ${digit}`),
  );
}

function functionKeyRows() {
  return Array.from({ length: 12 }, (_, index) => {
    const number = index + 1;
    return row(`F${number}`, 111 + number, `F${number}`, `F${number}`);
  });
}

export const KEY_REFERENCE_GROUPS = [
  { id: "letters", zh: "字母键", en: "Letter keys", rows: letterRows() },
  { id: "digits", zh: "数字键", en: "Number keys", rows: digitRows() },
  { id: "numpad", zh: "小键盘", en: "Numeric keypad", rows: numpadDigitRows() },
  { id: "function", zh: "功能键", en: "Function keys", rows: functionKeyRows() },
  {
    id: "control",
    zh: "控制与编辑键",
    en: "Control & editing keys",
    rows: [
      row("Backspace", 8, "Backspace", "Backspace"),
      row("Tab", 9, "Tab", "Tab"),
      row("Enter", 13, "Enter", "Enter"),
      row("Escape", 27, "Escape", "Esc"),
      row(" ", 32, "Space", "Spacebar"),
      row("PageUp", 33, "PageUp", "Page Up"),
      row("PageDown", 34, "PageDown", "Page Down"),
      row("End", 35, "End", "End"),
      row("Home", 36, "Home", "Home"),
      row("ArrowLeft", 37, "ArrowLeft", "← Left"),
      row("ArrowUp", 38, "ArrowUp", "↑ Up"),
      row("ArrowRight", 39, "ArrowRight", "→ Right"),
      row("ArrowDown", 40, "ArrowDown", "↓ Down"),
      row("Insert", 45, "Insert", "Insert"),
      row("Delete", 46, "Delete", "Delete"),
    ],
  },
  {
    id: "punctuation",
    zh: "符号键",
    en: "Punctuation keys",
    rows: [
      row("`", 192, "Backquote", "` ~"),
      row("-", 189, "Minus", "- _"),
      row("=", 187, "Equal", "= +"),
      row("[", 219, "BracketLeft", "[ {"),
      row("]", 221, "BracketRight", "] }"),
      row("\\", 220, "Backslash", "\\ |"),
      row(";", 186, "Semicolon", "; :"),
      row("'", 222, "Quote", "' \""),
      row(",", 188, "Comma", ", <"),
      row(".", 190, "Period", ". >"),
      row("/", 191, "Slash", "/ ?"),
    ],
  },
  {
    id: "numpad-ops",
    zh: "小键盘运算键",
    en: "Keypad operators",
    rows: [
      row("*", 106, "NumpadMultiply", "Num *"),
      row("+", 107, "NumpadAdd", "Num +"),
      row("-", 109, "NumpadSubtract", "Num -"),
      row(".", 110, "NumpadDecimal", "Num ."),
      row("/", 111, "NumpadDivide", "Num /"),
      row("Enter", 13, "NumpadEnter", "Num Enter"),
    ],
  },
  {
    id: "modifiers",
    zh: "修饰键与锁定键",
    en: "Modifier & lock keys",
    rows: [
      row("Shift", 16, "ShiftLeft", "Shift (left)"),
      row("Shift", 16, "ShiftRight", "Shift (right)"),
      row("Control", 17, "ControlLeft", "Ctrl (left)"),
      row("Control", 17, "ControlRight", "Ctrl (right)"),
      row("Alt", 18, "AltLeft", "Alt (left)"),
      row("Alt", 18, "AltRight", "Alt (right)"),
      row("Meta", 91, "MetaLeft", "Meta / Win (left)"),
      row("Meta", 92, "MetaRight", "Meta / Win (right)"),
      row("ContextMenu", 93, "ContextMenu", "Menu"),
      row("CapsLock", 20, "CapsLock", "Caps Lock"),
      row("NumLock", 144, "NumLock", "Num Lock"),
      row("ScrollLock", 145, "ScrollLock", "Scroll Lock"),
      row("Pause", 19, "Pause", "Pause / Break"),
    ],
  },
  {
    // 浏览器与媒体键的取值仅在 Windows 的 Chromium 系浏览器中报告。
    id: "media",
    zh: "浏览器与媒体键（Windows）",
    en: "Browser & media keys (Windows)",
    rows: [
      row("AudioVolumeMute", 173, "AudioVolumeMute", "Volume mute"),
      row("AudioVolumeDown", 174, "AudioVolumeDown", "Volume down"),
      row("AudioVolumeUp", 175, "AudioVolumeUp", "Volume up"),
      row("MediaTrackNext", 176, "MediaTrackNext", "Next track"),
      row("MediaTrackPrevious", 177, "MediaTrackPrevious", "Previous track"),
      row("MediaStop", 178, "MediaStop", "Stop"),
      row("MediaPlayPause", 179, "MediaPlayPause", "Play / Pause"),
      row("LaunchMail", 180, "LaunchMail", "Mail"),
    ],
  },
];

export const ALL_KEY_ROWS = KEY_REFERENCE_GROUPS.flatMap((group) =>
  group.rows.map((item) => ({ ...item, groupId: group.id })),
);

export const KEY_LOCATION_NAMES = ["标准位置", "左侧", "右侧", "小键盘"];
export const KEY_LOCATION_NAMES_EN = ["Standard", "Left", "Right", "Numpad"];

/** 把键盘事件对象整理为统一的字段，便于展示、复制与测试。 */
export function normalizeKeyEvent(event) {
  const key = typeof event.key === "string" ? event.key : "";
  const printable = [...key].length === 1 && key.codePointAt(0) > 0x20 && key.codePointAt(0) !== 0x7f;
  return {
    key,
    code: typeof event.code === "string" ? event.code : "",
    keyCode: Number.isFinite(event.keyCode) ? event.keyCode : null,
    which: Number.isFinite(event.which) ? event.which : null,
    charCode: printable ? key.codePointAt(0) : null,
    modifiers: [
      event.metaKey ? "Meta" : "",
      event.ctrlKey ? "Ctrl" : "",
      event.altKey ? "Alt" : "",
      event.shiftKey ? "Shift" : "",
    ].filter(Boolean),
    shiftKey: Boolean(event.shiftKey),
    ctrlKey: Boolean(event.ctrlKey),
    altKey: Boolean(event.altKey),
    metaKey: Boolean(event.metaKey),
    altGraphKey: Boolean(event.altGraphKey),
    repeat: Boolean(event.repeat),
    isComposing: Boolean(event.isComposing),
    location: Number.isInteger(event.location) ? event.location : 0,
  };
}

/** 在参考表中查找与事件匹配的行：优先按 code 精确匹配，其次 keyCode，最后是单个字符的 key。 */
export function findReferenceMatches(normalized) {
  const hasKeyCode = normalized.keyCode !== null;
  if (normalized.code) {
    const byCode = ALL_KEY_ROWS.filter((item) => item.code === normalized.code);
    if (byCode.length) {
      return byCode;
    }
  }
  if (hasKeyCode) {
    const byKeyCode = ALL_KEY_ROWS.filter((item) => item.keyCode === normalized.keyCode);
    if (byKeyCode.length) {
      return byKeyCode;
    }
  }
  if (normalized.key.length === 1) {
    return ALL_KEY_ROWS.filter((item) => item.key === normalized.key);
  }
  return [];
}

export function buildKeyLabel(normalized) {
  const parts = [...normalized.modifiers];
  const keyName = normalized.key === " " ? "Space" : normalized.key === "Spacebar" ? "Space" : normalized.key;
  parts.push(keyName || normalized.code || `KeyCode ${normalized.keyCode}`);
  return parts.join(" + ");
}

/** 生成可直接粘贴到项目里的判断示例，优先推荐 key / code。 */
export function buildEventSnippet(normalized, language = "zh") {
  const english = language === "en";
  const conditions = [];
  if (normalized.code) {
    conditions.push(`event.code === ${JSON.stringify(normalized.code)}`);
  }
  if (normalized.key) {
    conditions.push(`event.key === ${JSON.stringify(normalized.key)}`);
  }
  for (const [flag, enabled] of [
    ["event.shiftKey", normalized.shiftKey],
    ["event.ctrlKey", normalized.ctrlKey],
    ["event.altKey", normalized.altKey],
    ["event.metaKey", normalized.metaKey],
  ]) {
    conditions.push(enabled ? flag : `!${flag}`);
  }
  const recommended = `if (${conditions.join(" && ")}) {\n  // ...\n}`;
  const legacy = normalized.keyCode === null
    ? ""
    : `// ${english ? "Legacy: keyCode is deprecated and varies by layout and browser." : "旧写法：keyCode 已废弃，不同键盘布局和浏览器的取值可能不同。"}\nif (event.keyCode === ${normalized.keyCode}) {\n  // ...\n}`;
  return [recommended, legacy].filter(Boolean).join("\n\n");
}

export function filterKeyRows({ query = "", groupId = "" } = {}) {
  const needle = query.trim().toLowerCase();
  return KEY_REFERENCE_GROUPS.filter((group) => !groupId || group.id === groupId)
    .map((group) => ({
      ...group,
      rows: group.rows.filter((item) => {
        if (!needle) {
          return true;
        }
        const haystack = [item.key, item.code, item.name, String(item.keyCode)].join(" ").toLowerCase();
        return haystack.includes(needle);
      }),
    }))
    .filter((group) => group.rows.length > 0);
}

export function getGroupName(group, language = "zh") {
  return language === "en" ? group.en : group.zh;
}
