import { validateIp } from "./ip-validation.js";

const MAX = 2 ** 32 - 1;
function parseAddress(value) {
  const address = value.trim();
  const validation = validateIp(address);
  if (validation.type !== "IPv4" || !validation.valid)
    throw new Error("INVALID_IPV4");
  return address
    .split(".")
    .reduce((number, octet) => number * 256 + Number(octet), 0);
}
function formatAddress(value) {
  return [24, 16, 8, 0]
    .map((shift) => Math.floor(value / 2 ** shift) % 256)
    .join(".");
}

export function calculateSubnet(address, prefixOrMask) {
  const ip = parseAddress(address);
  const value = prefixOrMask.trim().replace(/^\//, "");
  let prefix;
  if (/^(0|[1-9]\d?)$/.test(value) && Number(value) <= 32) {
    prefix = Number(value);
  } else if (value.includes(".")) {
    let mask;
    try {
      mask = parseAddress(value);
    } catch {
      throw new Error("INVALID_MASK");
    }
    const bits = mask.toString(2).padStart(32, "0");
    if (!/^1*0*$/.test(bits)) throw new Error("INVALID_MASK");
    prefix = bits.indexOf("0") === -1 ? 32 : bits.indexOf("0");
  } else {
    throw new Error("INVALID_PREFIX");
  }
  const total = 2 ** (32 - prefix);
  const network = Math.floor(ip / total) * total;
  const last = network + total - 1;
  const usable = prefix >= 31 ? total : total - 2;
  return {
    address: formatAddress(ip),
    prefix,
    cidr: `${formatAddress(network)}/${prefix}`,
    mask: formatAddress(MAX - total + 1),
    wildcard: formatAddress(total - 1),
    network: formatAddress(network),
    last: formatAddress(last),
    broadcast: prefix < 31 ? formatAddress(last) : null,
    firstHost: formatAddress(prefix >= 31 ? network : network + 1),
    lastHost: formatAddress(prefix >= 31 ? last : last - 1),
    total,
    usable,
  };
}

export function subnetError(code, language) {
  return (
    {
      INVALID_IPV4: [
        "请输入有效的 IPv4 地址，不带端口或前导零。",
        "Enter a valid IPv4 address without ports or leading zeros.",
      ],
      INVALID_PREFIX: [
        "CIDR 前缀必须是 0–32 的整数。",
        "The CIDR prefix must be an integer from 0 to 32.",
      ],
      INVALID_MASK: [
        "请输入连续的 IPv4 子网掩码，例如 255.255.255.0。",
        "Enter a contiguous IPv4 subnet mask, such as 255.255.255.0.",
      ],
    }[code]?.[language === "en" ? 1 : 0] || code
  );
}
