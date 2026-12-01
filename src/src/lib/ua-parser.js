/**
 * Pure-frontend User-Agent parser for browsers, engines, OS, devices, bots, and CLI clients.
 */

export const UA_PARSER_LIMITS = {
  maxLength: 4000,
  maxBatchLines: 200,
};

export class UaParserError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "UaParserError";
    this.code = code;
  }
}

const WINDOWS_NT_VERSIONS = {
  "10.0": "10 / 11",
  "6.3": "8.1",
  "6.2": "8",
  "6.1": "7",
  "6.0": "Vista",
  "5.1": "XP",
  "5.0": "2000",
};

const BOT_PATTERNS = [
  { name: "Googlebot", re: /Googlebot(?:\/([\d.]+))?/i },
  { name: "Bingbot", re: /bingbot(?:\/([\d.]+))?/i },
  { name: "Baiduspider", re: /Baiduspider(?:\/([\d.]+))?/i },
  { name: "Bytespider", re: /Bytespider/i },
  { name: "Sogou Spider", re: /Sogou\s+\w+\s+spider(?:\/([\d.]+))?/i },
  { name: "YandexBot", re: /YandexBot(?:\/([\d.]+))?/i },
  { name: "DuckDuckBot", re: /DuckDuckBot(?:\/([\d.]+))?/i },
  { name: "Applebot", re: /Applebot(?:\/([\d.]+))?/i },
  { name: "AhrefsBot", re: /AhrefsBot(?:\/([\d.]+))?/i },
  { name: "GPTBot", re: /GPTBot(?:\/([\d.]+))?/i },
  { name: "ClaudeBot", re: /ClaudeBot(?:\/([\d.]+))?/i },
  { name: "Generic Bot / Crawler", re: /(?:bot|crawler|spider|slurp|scraper)\b/i },
];

const BROWSER_RULES = [
  { name: "WeChat (MicroMessenger)", re: /MicroMessenger\/([\d.]+)/i },
  { name: "QQ Browser", re: /(?:MQQBrowser|QQBrowser)\/([\d.]+)/i },
  { name: "Alipay", re: /AlipayClient\/([\d.]+)/i },
  { name: "DingTalk", re: /DingTalk\/([\d.]+)/i },
  { name: "UC Browser", re: /UCBrowser\/([\d.]+)/i },
  { name: "Baidu Browser", re: /(?:baiduboxapp|BIDUBrowser)\/([\d.]+)/i },
  { name: "Quark", re: /Quark\/([\d.]+)/i },
  { name: "Samsung Internet", re: /SamsungBrowser\/([\d.]+)/i },
  { name: "Microsoft Edge", re: /(?:Edg|EdgA|EdgiOS|Edge)\/([\d.]+)/i },
  { name: "Opera", re: /(?:OPR|Opera)\/([\d.]+)/i },
  { name: "Vivaldi", re: /Vivaldi\/([\d.]+)/i },
  { name: "Brave", re: /Brave\/([\d.]+)/i },
  { name: "Huawei Browser", re: /HuaweiBrowser\/([\d.]+)/i },
  { name: "MiuiBrowser", re: /MiuiBrowser\/([\d.]+)/i },
  { name: "Chrome (iOS)", re: /CriOS\/([\d.]+)/i },
  { name: "Firefox (iOS)", re: /FxiOS\/([\d.]+)/i },
  { name: "Chrome", re: /(?:Chrome|Chromium)\/([\d.]+)/i },
  { name: "Firefox", re: /Firefox\/([\d.]+)/i },
  { name: "Internet Explorer", re: /(?:MSIE\s+|Trident\/.*rv:)([\d.]+)/i },
  { name: "Safari", re: /Version\/([\d.]+).*Safari\//i },
  { name: "curl", re: /^curl\/([\d.]+)/i },
  { name: "PostmanRuntime", re: /PostmanRuntime\/([\d.]+)/i },
  { name: "Python Requests", re: /python-requests\/([\d.]+)/i },
  { name: "Axios", re: /axios\/([\d.]+)/i },
  { name: "Go HTTP Client", re: /Go-http-client\/([\d.]+)/i },
];

function detectEngine(ua, browserName) {
  if (/EdgeHTML\/([\d.]+)/i.test(ua)) {
    return { name: "EdgeHTML", version: ua.match(/EdgeHTML\/([\d.]+)/i)[1] };
  }
  if (/Trident\/([\d.]+)/i.test(ua)) {
    return { name: "Trident", version: ua.match(/Trident\/([\d.]+)/i)[1] };
  }
  if (/Gecko\/[\d]+/i.test(ua) && /Firefox\//i.test(ua)) {
    const rv = ua.match(/rv:([\d.]+)/i);
    return { name: "Gecko", version: rv ? rv[1] : "" };
  }
  if (/AppleWebKit\/([\d.]+)/i.test(ua)) {
    const webkitVer = ua.match(/AppleWebKit\/([\d.]+)/i)[1];
    if (
      /Chrome|Chromium|Edg|OPR|SamsungBrowser|MicroMessenger|QQBrowser|UCBrowser/i.test(ua) &&
      !/CriOS|FxiOS/i.test(ua)
    ) {
      return { name: "Blink", version: webkitVer };
    }
    return { name: "WebKit", version: webkitVer };
  }
  if (["curl", "PostmanRuntime", "Python Requests", "Axios", "Go HTTP Client"].includes(browserName)) {
    return { name: "HTTP Client", version: "" };
  }
  return { name: "Unknown", version: "" };
}

function detectOs(ua) {
  const harmony = ua.match(/HarmonyOS(?:[\s/]+([\d.]+))?/i);
  if (harmony || /OpenHarmony/i.test(ua)) {
    const openH = ua.match(/OpenHarmony\s+([\d.]+)/i);
    return { name: "HarmonyOS", version: harmony?.[1] || openH?.[1] || "" };
  }
  const android = ua.match(/Android\s+([\d._]+)/i);
  if (android) {
    return { name: "Android", version: android[1].replaceAll("_", ".") };
  }
  const ios = ua.match(/(?:iPhone|iPad|iPod).*?OS\s+([\d_]+)/i);
  if (ios) {
    return { name: /iPad/i.test(ua) ? "iPadOS / iOS" : "iOS", version: ios[1].replaceAll("_", ".") };
  }
  const win = ua.match(/Windows NT\s+([\d.]+)/i);
  if (win) {
    return { name: "Windows", version: WINDOWS_NT_VERSIONS[win[1]] || `NT ${win[1]}` };
  }
  if (/Windows Phone\s+([\d.]+)/i.test(ua)) {
    return { name: "Windows Phone", version: ua.match(/Windows Phone\s+([\d.]+)/i)[1] };
  }
  const mac = ua.match(/Mac OS X\s+([\d_]+)/i);
  if (mac) {
    return { name: "macOS", version: mac[1].replaceAll("_", ".") };
  }
  if (/CrOS/i.test(ua)) {
    return { name: "ChromeOS", version: "" };
  }
  if (/Ubuntu/i.test(ua)) return { name: "Ubuntu Linux", version: "" };
  if (/Linux/i.test(ua)) return { name: "Linux", version: "" };
  return { name: "Unknown", version: "" };
}

function detectArchitecture(ua) {
  if (/arm64|aarch64/i.test(ua)) return "arm64";
  if (/armv7|arm\b/i.test(ua)) return "arm";
  if (/x86_64|win64|wow64|amd64|x64/i.test(ua)) return "x86_64";
  if (/i[36]86|x86\b/i.test(ua)) return "x86";
  return "Unknown";
}

function detectDevice(ua, botName, browserName) {
  if (botName) return { type: "Bot / Crawler", model: botName };
  if (["curl", "PostmanRuntime", "Python Requests", "Axios", "Go HTTP Client"].includes(browserName)) {
    return { type: "CLI / API Client", model: browserName };
  }
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) {
    const model = /iPad/i.test(ua) ? "iPad" : "Android Tablet";
    return { type: "Tablet", model };
  }
  if (/Mobile|iPhone|iPod|Android.*Mobile|Windows Phone|HarmonyOS/i.test(ua)) {
    let model = "Mobile Phone";
    if (/iPhone/i.test(ua)) model = "iPhone";
    else {
      const androidModel = ua.match(/Android\s+[\d.]+;\s*([^;)]+?)(?:\s+Build\/|\))/i);
      if (androidModel) model = androidModel[1].trim();
    }
    return { type: "Mobile", model };
  }
  if (/Macintosh|Windows NT|X11|Linux|CrOS/i.test(ua)) {
    return { type: "Desktop", model: /Macintosh/i.test(ua) ? "Mac" : "PC" };
  }
  return { type: "Unknown", model: "" };
}

export function parseUserAgent(rawUa) {
  if (typeof rawUa !== "string" || !rawUa.trim()) {
    throw new UaParserError("EMPTY_INPUT", "Please enter a User-Agent string.");
  }
  const ua = rawUa.trim();
  if (ua.length > UA_PARSER_LIMITS.maxLength) {
    throw new UaParserError(
      "INPUT_TOO_LARGE",
      `User-Agent exceeds ${UA_PARSER_LIMITS.maxLength} characters.`,
    );
  }

  let botName = "";
  let botVersion = "";
  for (const bot of BOT_PATTERNS) {
    const m = ua.match(bot.re);
    if (m) {
      botName = bot.name;
      botVersion = m[1] || "";
      break;
    }
  }

  let browserName = botName || "Unknown";
  let browserVersion = botVersion;
  if (!botName) {
    for (const rule of BROWSER_RULES) {
      const m = ua.match(rule.re);
      if (m) {
        browserName = rule.name;
        browserVersion = m[1] || "";
        break;
      }
    }
  }

  const engine = detectEngine(ua, browserName);
  const os = detectOs(ua);
  const device = detectDevice(ua, botName, browserName);
  const arch = detectArchitecture(ua);

  const tokens = [];
  const tokenRegex = /([A-Za-z0-9._-]+)\/([A-Za-z0-9._+-]+)/g;
  let tokMatch;
  while ((tokMatch = tokenRegex.exec(ua)) !== null) {
    tokens.push({ product: tokMatch[1], version: tokMatch[2] });
  }

  return {
    raw: ua,
    browser: {
      name: browserName,
      version: browserVersion,
      major: browserVersion ? browserVersion.split(".")[0] : "",
    },
    engine,
    os,
    device,
    architecture: arch,
    isBot: Boolean(botName),
    isMobile: device.type === "Mobile" || device.type === "Tablet",
    tokens,
  };
}

export function parseUserAgentBatch(multilineInput) {
  if (typeof multilineInput !== "string" || !multilineInput.trim()) {
    throw new UaParserError("EMPTY_INPUT", "Please enter one or more User-Agent lines.");
  }
  const lines = multilineInput
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length > UA_PARSER_LIMITS.maxBatchLines) {
    throw new UaParserError(
      "TOO_MANY_LINES",
      `Batch mode supports up to ${UA_PARSER_LIMITS.maxBatchLines} User-Agent lines.`,
    );
  }

  return lines.map((line, index) => ({
    index: index + 1,
    ...parseUserAgent(line),
  }));
}
