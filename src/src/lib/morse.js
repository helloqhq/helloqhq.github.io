export const MORSE_MAP = {
  A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.",
  H: "....", I: "..", J: ".---", K: "-.-", L: ".-..", M: "--", N: "-.",
  O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-",
  V: "...-", W: ".--", X: "-..-", Y: "-.--", Z: "--..",
  0: "-----", 1: ".----", 2: "..---", 3: "...--", 4: "....-",
  5: ".....", 6: "-....", 7: "--...", 8: "---..", 9: "----.",
  ".": ".-.-.-", ",": "--..--", "?": "..--..", "'": ".----.", "!": "-.-.--",
  "/": "-..-.", "(": "-.--.", ")": "-.--.-", "&": ".-...", ":": "---...",
  ";": "-.-.-.", "=": "-...-", "+": ".-.-.", "-": "-....-", "_": "..--.-",
  '"': ".-..-.", "$": "...-..-", "@": ".--.-.",
};

const REVERSE_MAP = new Map(Object.entries(MORSE_MAP).map(([char, code]) => [code, char]));

export function normalizeMorseSymbols(input) {
  return input
    .replace(/[·•∙*．]/g, ".")
    .replace(/[—–−‐ー－]/g, "-")
    .replace(/／/g, "/");
}

export function encodeMorse(text, { wordSeparator = "/", onUnsupported = "error" } = {}) {
  const words = text.split(/\s+/).filter(Boolean);
  const encodedWords = [];
  for (const word of words) {
    const letters = [];
    for (const rawChar of Array.from(word)) {
      const char = rawChar.toUpperCase();
      const code = MORSE_MAP[char];
      if (code) {
        letters.push(code);
      } else if (onUnsupported === "error") {
        throw new Error(`不支持的字符 / Unsupported character: “${rawChar}”`);
      }
    }
    if (letters.length) encodedWords.push(letters.join(" "));
  }
  const separator = wordSeparator === "spaces" ? "   " : ` ${wordSeparator} `;
  return encodedWords.join(separator);
}

export function decodeMorse(input, { onUnknown = "error" } = {}) {
  const normalized = normalizeMorseSymbols(input).trim();
  if (!normalized) return "";
  const words = normalized.split(/\s*\/\s*|\s{3,}/).filter(Boolean);
  const decoded = [];
  for (const word of words) {
    let letters = "";
    for (const code of word.split(/\s+/).filter(Boolean)) {
      const char = REVERSE_MAP.get(code);
      if (char) {
        letters += char;
      } else if (onUnknown === "error") {
        throw new Error(`未知电码 / Unknown Morse code: “${code}”`);
      } else {
        letters += "?";
      }
    }
    if (letters) decoded.push(letters);
  }
  return decoded.join(" ");
}

export function buildMorseTimeline(morse, wpm = 18) {
  const unit = 1200 / Math.min(60, Math.max(3, wpm));
  const normalized = normalizeMorseSymbols(morse).trim();
  const events = [];
  const letters = [];
  let time = 0;
  let letterIndex = 0;
  const words = normalized.split(/\s*\/\s*|\s{3,}/).filter(Boolean);
  words.forEach((word, wordPosition) => {
    if (wordPosition > 0) time += unit * 7;
    const codes = word.split(/\s+/).filter(Boolean);
    codes.forEach((code, codePosition) => {
      if (codePosition > 0) time += unit * 3;
      const start = time;
      const symbols = Array.from(code).filter((symbol) => symbol === "." || symbol === "-");
      symbols.forEach((symbol, symbolPosition) => {
        if (symbolPosition > 0) time += unit;
        const duration = symbol === "." ? unit : unit * 3;
        events.push({ symbol, start: time, duration, letterIndex });
        time += duration;
      });
      letters.push({ code, start, end: time, letterIndex });
      letterIndex += 1;
    });
  });
  return { events, letters, duration: Math.max(0, time), unit };
}