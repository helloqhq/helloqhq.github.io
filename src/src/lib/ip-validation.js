const ERROR_MESSAGES = {
  empty: ["请输入 IP 地址。", "Enter an IP address."],
  extended: [
    "当前仅支持纯 IP 地址，请移除 URL、端口、方括号、CIDR 或接口标识。",
    "Only bare IP addresses are supported. Remove URLs, ports, brackets, CIDR prefixes, or zone identifiers.",
  ],
  ipv4Segments: [
    "IPv4 必须由 4 段十进制数字组成。",
    "IPv4 requires exactly four decimal octets.",
  ],
  ipv4Digits: [
    "IPv4 每段只能包含数字 0–9。",
    "IPv4 octets may only contain digits 0–9.",
  ],
  ipv4LeadingZero: [
    "IPv4 多位数字不能以 0 开头。",
    "IPv4 octets with multiple digits must not start with zero.",
  ],
  ipv4Range: [
    "IPv4 每段数值必须在 0–255 之间。",
    "Each IPv4 octet must be between 0 and 255.",
  ],
  ipv6Compression: [
    "IPv6 最多允许一个 ::，且不能出现 :::。",
    "IPv6 permits at most one :: and no :::.",
  ],
  ipv6Group: [
    "IPv6 每组必须包含 1–4 位十六进制字符（0–9、a–f）。",
    "Each IPv6 group needs 1–4 hexadecimal digits (0–9, a–f).",
  ],
  ipv6Count: [
    "IPv6 完整写法需要 8 组，IPv4 尾部占 2 组。",
    "Uncompressed IPv6 requires eight groups; an IPv4 tail counts as two.",
  ],
  ipv6EmptyCompression: [
    "IPv6 的 :: 必须代替至少一组零，显式组数不能达到 8 组。",
    "IPv6 :: must replace at least one zero group, leaving fewer than eight explicit groups.",
  ],
};

export function ipErrorMessage(error, language = "zh") {
  return ERROR_MESSAGES[error]?.[language === "en" ? 1 : 0] || "";
}

function ipv4Error(address) {
  const parts = address.split(".");
  if (parts.length !== 4) return "ipv4Segments";
  for (const part of parts) {
    if (!part || /[^0-9]/.test(part)) return "ipv4Digits";
    if (part.length > 1 && part.startsWith("0")) return "ipv4LeadingZero";
    if (part.length > 3 || Number(part) > 255) return "ipv4Range";
  }
  return null;
}

function ipv6Error(address) {
  let groupsAddress = address;
  // A dotted-decimal tail represents the final two 16-bit groups.
  if (address.includes(".")) {
    const lastColon = address.lastIndexOf(":");
    const error = ipv4Error(address.slice(lastColon + 1));
    if (error) return error;
    groupsAddress = `${address.slice(0, lastColon + 1)}0:0`;
  }

  const halves = groupsAddress.split("::");
  if (halves.length > 2 || groupsAddress.includes(":::"))
    return "ipv6Compression";
  const compressed = halves.length === 2;
  const groups = compressed
    ? halves.flatMap((half) => (half ? half.split(":") : []))
    : groupsAddress.split(":");
  if (
    groups.some(
      (group) => !group || group.length > 4 || /[^0-9a-f]/i.test(group),
    )
  ) {
    return "ipv6Group";
  }
  if (compressed) return groups.length < 8 ? null : "ipv6EmptyCompression";
  return groups.length === 8 ? null : "ipv6Count";
}

export function validateIp(input) {
  const address = input.trim();
  let error = null;
  const type = address.includes(":") ? "IPv6" : "IPv4";
  if (!address) {
    error = "empty";
  } else if (
    /[\/%\[\]?#]/.test(address) ||
    /^\d+\.\d+\.\d+\.\d+:/.test(address)
  ) {
    error = "extended";
  } else {
    error = type === "IPv4" ? ipv4Error(address) : ipv6Error(address);
  }
  return { address, valid: error === null, type: error ? null : type, error };
}

export function validateIpLines(input) {
  return input
    .split(/\r\n|\n|\r/)
    .flatMap((raw, index) =>
      raw.trim() ? [{ input: raw, line: index + 1, ...validateIp(raw) }] : [],
    );
}
