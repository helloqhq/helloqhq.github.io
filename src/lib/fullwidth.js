const SCOPE_SET = new Set(["letters", "digits", "punctuation", "space"]);

function scopeOfAscii(code) {
  if (code === 0x20) return "space";
  if ((code >= 0x41 && code <= 0x5a) || (code >= 0x61 && code <= 0x7a)) return "letters";
  if (code >= 0x30 && code <= 0x39) return "digits";
  return "punctuation";
}

function normalizeScopes(scopes) {
  if (!Array.isArray(scopes) || scopes.length === 0) {
    return new Set(SCOPE_SET);
  }
  return new Set(scopes.filter((scope) => SCOPE_SET.has(scope)));
}

export function toFullwidth(input, scopes) {
  const enabled = normalizeScopes(scopes);
  let output = "";
  for (const char of input) {
    const code = char.codePointAt(0);
    if (code === 0x20 || (code >= 0x21 && code <= 0x7e)) {
      output += enabled.has(scopeOfAscii(code)) ? String.fromCodePoint(code === 0x20 ? 0x3000 : code + 0xfee0) : char;
    } else {
      output += char;
    }
  }
  return output;
}

export function toHalfwidth(input, scopes) {
  const enabled = normalizeScopes(scopes);
  let output = "";
  for (const char of input) {
    const code = char.codePointAt(0);
    if (code === 0x3000) {
      output += enabled.has("space") ? " " : char;
    } else if (code >= 0xff01 && code <= 0xff5e) {
      const ascii = code - 0xfee0;
      output += enabled.has(scopeOfAscii(ascii)) ? String.fromCodePoint(ascii) : char;
    } else {
      output += char;
    }
  }
  return output;
}

export function convertWidth(input, direction, scopes) {
  return direction === "to-half" ? toHalfwidth(input, scopes) : toFullwidth(input, scopes);
}