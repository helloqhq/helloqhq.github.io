import { checkGeneratorInput, checkGeneratorOutput } from "./generator-input.js";

function shellWords(input) {
  const words = [];
  let word = "", quote = "", started = false;
  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (quote === "'") {
      if (char === "'") quote = "";
      else word += char;
      continue;
    }
    if (quote === "ansi") {
      if (char === "'") quote = "";
      else if (char === "\\") {
        const next = input[++i];
        const escapes = { n: "\n", r: "\r", t: "\t", b: "\b", f: "\f", v: "\v", "\\": "\\", "'": "'", '"': '"' };
        if (Object.hasOwn(escapes, next)) word += escapes[next];
        else if (next === "x" || next === "u" || next === "U") {
          const max = next === "x" ? 2 : next === "u" ? 4 : 8;
          const digits = input.slice(i + 1).match(new RegExp(`^[0-9a-fA-F]{1,${max}}`))?.[0];
          const point = digits ? parseInt(digits, 16) : 0;
          if (!digits || !point || point > 0x10ffff || (point >= 0xd800 && point <= 0xdfff)) throw new Error("CURL_QUOTES");
          word += String.fromCodePoint(point);
          i += digits.length;
        } else throw new Error("CURL_QUOTES");
      } else word += char;
      continue;
    }
    if (char === "\\") {
      if (i + 1 >= input.length) throw new Error("CURL_QUOTES");
      const next = input[++i];
      if (next === "\n") continue;
      if (next === "\r" && input[i + 1] === "\n") { i++; continue; }
      if (quote === '"' && !['"', "\\", "$", "`"].includes(next)) word += "\\";
      word += next;
      started = true;
    } else if (char === quote && quote) {
      quote = "";
    } else if (!quote && char === "$" && input[i + 1] === "'") {
      quote = "ansi"; started = true; i++;
    } else if (char === "$" || char === "`" || (!quote && /[;|&<>()]/.test(char))) {
      throw new Error("CURL_SHELL");
    } else if (!quote && (char === "'" || char === '"')) {
      quote = char; started = true;
    } else if (!quote && /\s/.test(char)) {
      if (started) words.push(word);
      word = ""; started = false;
    } else {
      word += char; started = true;
    }
  }
  if (quote) throw new Error("CURL_QUOTES");
  if (started) words.push(word);
  if (words.some((value) => value.includes("\0"))) throw new Error("CURL_QUOTES");
  return words;
}

const VALUE_FLAGS = new Set(["-X", "--request", "-H", "--header", "-d", "--data", "--data-raw", "--data-binary", "--data-urlencode", "--json", "--url", "-b", "--cookie", "-u", "--user", "-A", "--user-agent", "-e", "--referer"]);
const FLAG_ALIASES = { "-X": "--request", "-H": "--header", "-d": "--data", "-b": "--cookie", "-u": "--user", "-A": "--user-agent", "-e": "--referer" };

export function parseCurl(input) {
  checkGeneratorInput(input);
  const words = shellWords(input);
  if (words.shift() !== "curl") throw new Error("CURL_COMMAND");
  const headers = new Map();
  const data = [];
  let url = null, method = "", get = false, head = false, follow = false, json = false, otherData = false;
  function addHeader(name, value) {
    if (!/^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/.test(name) || !value || /[\u0000-\u001f\u007f]/.test(value) || headers.has(name.toLowerCase())) throw new Error("CURL_HEADER");
    headers.set(name.toLowerCase(), [name, value]);
  }
  function setUrl(value) {
    if (url !== null) throw new Error("CURL_URL");
    url = value;
  }
  for (let i = 0; i < words.length; i++) {
    let flag = words[i], inline;
    if (flag.startsWith("--") && flag.includes("=")) {
      const at = flag.indexOf("=");
      inline = flag.slice(at + 1); flag = flag.slice(0, at);
    } else if (/^-[XHdbuAe].+/.test(flag)) {
      inline = flag.slice(2); flag = flag.slice(0, 2);
    }
    if (VALUE_FLAGS.has(flag)) {
      const value = inline === undefined ? words[++i] : inline;
      if (value === undefined) throw new Error("CURL_VALUE");
      flag = FLAG_ALIASES[flag] || flag;
      if (flag === "--url") setUrl(value);
      else if (flag === "--request") {
        if (!/^[A-Za-z]+$/.test(value)) throw new Error("CURL_VALUE");
        method = value.toUpperCase();
      } else if (flag === "--header") {
        if (value.startsWith("@")) throw new Error("CURL_FILE");
        const split = value.indexOf(":");
        if (split <= 0) throw new Error("CURL_HEADER");
        addHeader(value.slice(0, split).trim(), value.slice(split + 1).trim());
      } else if (flag === "--cookie") {
        if (!value.includes("=")) throw new Error("CURL_FILE");
        addHeader("Cookie", value);
      } else if (flag === "--user") {
        if (!value.includes(":")) throw new Error("CURL_VALUE");
        const bytes = new TextEncoder().encode(value);
        addHeader("Authorization", `Basic ${btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""))}`);
      } else if (flag === "--user-agent" || flag === "--referer") {
        addHeader(flag === "--user-agent" ? "User-Agent" : "Referer", value);
      } else {
        if (flag !== "--data-raw" && value.startsWith("@")) throw new Error("CURL_FILE");
        if (flag === "--json") json = true;
        else otherData = true;
        if (flag === "--data-urlencode") {
          const split = value.indexOf("=");
          if (value.includes("@") && (split < 0 || value.indexOf("@") < split)) throw new Error("CURL_FILE");
          data.push(split < 0 ? encodeURIComponent(value) : (split === 0 ? "" : value.slice(0, split + 1)) + encodeURIComponent(value.slice(split + 1)));
        } else data.push(value);
      }
    } else if (inline !== undefined) throw new Error("CURL_OPTION");
    else if (["-G", "--get"].includes(flag)) get = true;
    else if (["-I", "--head"].includes(flag)) head = true;
    else if (["-L", "--location"].includes(flag)) follow = true;
    else if (["--compressed", "-s", "--silent", "-S", "--show-error", "-v", "--verbose", "-i", "--include"].includes(flag)) continue;
    else if (flag.startsWith("-")) throw new Error("CURL_OPTION");
    else setUrl(flag);
  }
  if (json && otherData) throw new Error("CURL_BODY");
  if (!url || /[{}\u0000-\u0020\u007f]/.test(url)) throw new Error("CURL_URL");
  let parsed;
  try { parsed = new URL(url.includes("://") ? url : `http://${url}`); }
  catch { throw new Error("CURL_URL"); }
  if (!["http:", "https:"].includes(parsed.protocol) || parsed.username || parsed.password || /[\[\]]/.test(parsed.pathname + parsed.search)) throw new Error("CURL_URL");
  let body = data.length ? data.join(json ? "" : "&") : null;
  if (get && body !== null) {
    parsed.search += (parsed.search ? "&" : "?") + body;
    body = null;
  }
  method ||= head ? "HEAD" : get ? "GET" : body !== null ? "POST" : "GET";
  if ((["GET", "HEAD"].includes(method) && body !== null) || (head && method !== "HEAD") || ["CONNECT", "TRACE", "TRACK"].includes(method)) throw new Error("CURL_BODY");
  if (json && !headers.has("accept")) addHeader("Accept", "application/json");
  if (body !== null && !headers.has("content-type")) addHeader("Content-Type", json ? "application/json" : "application/x-www-form-urlencoded");
  return { url: parsed.href, method, headers: [...headers.values()], body, follow };
}

export function convertCurl(input, { target = "fetch" } = {}) {
  const request = parseCurl(input);
  const text = JSON.stringify;
  let output;
  if (target === "python") {
    const headers = request.headers.map(([key, value]) => `    ${text(key)}: ${text(value)},\n`).join("");
    output = `import requests\n\nurl = ${text(request.url)}\nheaders = {${headers ? `\n${headers}` : ""}}\n`;
    if (request.body !== null) output += `data = ${text(request.body)}.encode("utf-8")\n`;
    output += `\nresponse = requests.request(\n    ${text(request.method)},\n    url,\n    headers=headers,\n${request.body !== null ? "    data=data,\n" : ""}    allow_redirects=${request.follow ? "True" : "False"},\n    timeout=30,\n)\nprint(response.status_code)\nprint(response.text)\n`;
  } else {
    const headers = request.headers.map(([key, value]) => `    [${text(key)}, ${text(value)}],\n`).join("");
    output = `const response = await fetch(${text(request.url)}, {\n  method: ${text(request.method)},\n${headers ? `  headers: [\n${headers}  ],\n` : ""}  redirect: ${text(request.follow ? "follow" : "manual")},\n${request.body !== null ? `  body: ${text(request.body)},\n` : ""}});\nconsole.log(response.status);\nconsole.log(await response.text());\n`;
    if (target === "node") output = "// Node.js 18+; save as request.mjs\n" + output;
  }
  return { output: checkGeneratorOutput(output), method: request.method, headerCount: request.headers.length };
}
