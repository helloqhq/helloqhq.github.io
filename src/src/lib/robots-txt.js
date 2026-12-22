// Robots.txt 可视化生成、反向解析、语法诊断与 RFC 9309 URL 匹配引擎（纯 JS，无 DOM 依赖）

export const COMMON_CRAWLERS = [
  { id: "*", zh: "所有爬虫 (*)", en: "All Crawlers (*)" },
  { id: "Googlebot", zh: "Google 搜索 (Googlebot)", en: "Googlebot" },
  { id: "Baiduspider", zh: "百度搜索 (Baiduspider)", en: "Baiduspider" },
  { id: "Bingbot", zh: "必应搜索 (Bingbot)", en: "Bingbot" },
  { id: "YandexBot", zh: "Yandex 搜索 (YandexBot)", en: "YandexBot" },
  { id: "Sogou web spider", zh: "搜狗搜索 (Sogou web spider)", en: "Sogou web spider" },
  { id: "360Spider", zh: "360 搜索 (360Spider)", en: "360Spider" },
  { id: "Bytespider", zh: "字节跳动爬虫 (Bytespider)", en: "Bytespider" },
  { id: "GPTBot", zh: "OpenAI GPTBot", en: "OpenAI GPTBot" },
  { id: "ClaudeBot", zh: "Anthropic ClaudeBot", en: "Anthropic ClaudeBot" },
  { id: "CCBot", zh: "Common Crawl (CCBot)", en: "Common Crawl (CCBot)" },
  { id: "Google-Extended", zh: "Google AI 训练 (Google-Extended)", en: "Google-Extended" },
];

export const ROBOTS_PRESETS = [
  {
    id: "allow-all",
    zh: "允许全站收录（默认推荐）",
    en: "Allow All (Recommended)",
    config: {
      groups: [{ userAgents: ["*"], allow: ["/"], disallow: [], crawlDelay: "" }],
      sitemaps: ["https://example.com/sitemap.xml"],
    },
  },
  {
    id: "standard-web",
    zh: "标准网站（屏蔽后台与接口）",
    en: "Standard Web App (Block Admin/API)",
    config: {
      groups: [
        {
          userAgents: ["*"],
          allow: ["/"],
          disallow: ["/admin/", "/api/", "/private/", "/search?", "/*.json$"],
          crawlDelay: "",
        },
      ],
      sitemaps: ["https://example.com/sitemap.xml"],
    },
  },
  {
    id: "block-ai",
    zh: "允许搜索引擎，屏蔽 AI 训练爬虫",
    en: "Allow Search, Block AI Scrapers",
    config: {
      groups: [
        {
          userAgents: ["GPTBot", "ClaudeBot", "CCBot", "Google-Extended", "Bytespider"],
          allow: [],
          disallow: ["/"],
          crawlDelay: "",
        },
        {
          userAgents: ["*"],
          allow: ["/"],
          disallow: ["/admin/", "/api/"],
          crawlDelay: "",
        },
      ],
      sitemaps: ["https://example.com/sitemap.xml"],
    },
  },
  {
    id: "disallow-all",
    zh: "禁止所有爬虫（测试/预发环境）",
    en: "Disallow All (Staging / Private)",
    config: {
      groups: [{ userAgents: ["*"], allow: [], disallow: ["/"], crawlDelay: "" }],
      sitemaps: [],
    },
  },
  {
    id: "ecommerce",
    zh: "电商 / 内容站（防参数页重复收录）",
    en: "E-Commerce (Block Facets & Cart)",
    config: {
      groups: [
        {
          userAgents: ["*"],
          allow: ["/products/", "/categories/"],
          disallow: ["/cart/", "/checkout/", "/account/", "/*?sort=", "/*?filter=", "/*&page="],
          crawlDelay: "2",
        },
      ],
      sitemaps: ["https://example.com/sitemap-index.xml"],
    },
  },
];

function cleanLineList(items) {
  return (items || [])
    .map((x) => String(x ?? "").trim())
    .filter(Boolean);
}

/**
 * 将结构化规则序列化为标准 robots.txt 文本。
 */
export function generateRobotsTxt(config = {}) {
  const groups = Array.isArray(config.groups) ? config.groups : [];
  const sitemaps = cleanLineList(config.sitemaps);
  const blocks = [];

  for (const group of groups) {
    const agents = cleanLineList(group.userAgents);
    if (agents.length === 0) continue;
    const lines = [];
    for (const ua of agents) {
      lines.push(`User-agent: ${ua}`);
    }
    const disallows = cleanLineList(group.disallow);
    const allows = cleanLineList(group.allow);
    if (disallows.length === 0 && allows.length === 0) {
      lines.push("Disallow:");
    } else {
      for (const path of allows) {
        lines.push(`Allow: ${path}`);
      }
      for (const path of disallows) {
        lines.push(`Disallow: ${path}`);
      }
    }
    const delayStr = String(group.crawlDelay ?? "").trim();
    if (delayStr && Number.isFinite(Number(delayStr)) && Number(delayStr) > 0) {
      lines.push(`Crawl-delay: ${delayStr}`);
    }
    blocks.push(lines.join("\n"));
  }

  if (sitemaps.length > 0) {
    blocks.push(sitemaps.map((url) => `Sitemap: ${url}`).join("\n"));
  }

  return blocks.join("\n\n");
}

/**
 * 解析现有 robots.txt 内容为结构化规则，并输出语法警告与错误。
 */
export function parseRobotsTxt(text) {
  const lines = String(text ?? "").replace(/\r\n?/g, "\n").split("\n");
  const groups = [];
  const sitemaps = [];
  const warnings = [];
  let currentGroup = null;
  let seenRuleInGroup = false;

  lines.forEach((rawLine, index) => {
    const lineNumber = index + 1;
    const stripped = rawLine.replace(/#.*$/, "").trim();
    if (!stripped) return;

    const colonIdx = stripped.indexOf(":");
    if (colonIdx === -1) {
      warnings.push({
        line: lineNumber,
        code: "MISSING_COLON",
        raw: stripped,
      });
      return;
    }

    const key = stripped.slice(0, colonIdx).trim().toLowerCase();
    const value = stripped.slice(colonIdx + 1).trim();

    if (key === "user-agent") {
      if (!value) {
        warnings.push({ line: lineNumber, code: "EMPTY_USER_AGENT", raw: stripped });
        return;
      }
      if (!currentGroup || seenRuleInGroup) {
        currentGroup = { userAgents: [value], allow: [], disallow: [], crawlDelay: "" };
        groups.push(currentGroup);
        seenRuleInGroup = false;
      } else {
        currentGroup.userAgents.push(value);
      }
      return;
    }

    if (key === "sitemap") {
      if (!/^https?:\/\/.+/i.test(value)) {
        warnings.push({ line: lineNumber, code: "INVALID_SITEMAP_URL", raw: stripped });
      }
      if (value) sitemaps.push(value);
      return;
    }

    if (key === "allow" || key === "disallow" || key === "crawl-delay") {
      if (!currentGroup) {
        warnings.push({ line: lineNumber, code: "RULE_BEFORE_USER_AGENT", raw: stripped });
        return;
      }
      seenRuleInGroup = true;
      if (key === "allow") {
        if (value) {
          if (!value.startsWith("/") && !value.startsWith("*")) {
            warnings.push({ line: lineNumber, code: "PATH_SHOULD_START_WITH_SLASH", raw: stripped });
          }
          currentGroup.allow.push(value);
        }
      } else if (key === "disallow") {
        if (value) {
          if (!value.startsWith("/") && !value.startsWith("*")) {
            warnings.push({ line: lineNumber, code: "PATH_SHOULD_START_WITH_SLASH", raw: stripped });
          }
          currentGroup.disallow.push(value);
        }
      } else if (key === "crawl-delay") {
        if (!Number.isFinite(Number(value)) || Number(value) < 0) {
          warnings.push({ line: lineNumber, code: "INVALID_CRAWL_DELAY", raw: stripped });
        } else {
          currentGroup.crawlDelay = value;
        }
      }
      return;
    }

    if (key === "host") {
      return;
    }

    warnings.push({ line: lineNumber, code: "UNKNOWN_DIRECTIVE", directive: key, raw: stripped });
  });

  return { groups, sitemaps, warnings };
}

/**
 * 将 robots.txt 路径规则（支持 * 通配符与 $ 结尾锚点）转为匹配函数。
 */
export function matchRobotsPattern(pattern, targetPath) {
  if (!pattern) return false;
  const endsWithAnchor = pattern.endsWith("$");
  const core = endsWithAnchor ? pattern.slice(0, -1) : pattern;
  const escaped = core.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
  const regex = new RegExp(`^${escaped}${endsWithAnchor ? "$" : ""}`);
  return regex.test(targetPath);
}

/**
 * 提取测试输入的路径与查询串（支持传入完整 URL 或相对路径）。
 */
export function normalizeTestPath(rawInput) {
  const trimmed = String(rawInput ?? "").trim();
  if (!trimmed) return "/";
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      return `${parsed.pathname || "/"}${parsed.search || ""}`;
    } catch {
      return "/";
    }
  }
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

/**
 * 按 RFC 9309 规范测试某 User-agent 访问目标路径是否允许抓取：
 * 1. 先寻找与目标 userAgent 最长前缀匹配的特定规则组（忽略大小写）；若无，则回退到 `*` 组。
 * 2. 在命中的组内比较所有匹配的 Allow / Disallow 规则，按规则长度最长者胜出；长度相同时 Allow 优先。
 * 3. 若无任何规则匹配，默认允许抓取。
 */
export function evaluateRobotsUrl(robotsText, userAgent = "Googlebot", rawTarget = "/") {
  const { groups } = parseRobotsTxt(robotsText);
  const path = normalizeTestPath(rawTarget);
  const uaLower = String(userAgent || "*").trim().toLowerCase();

  // Select most specific matching User-agent groups
  let bestSpecificLength = 0;
  const specificMatches = [];
  const wildcardMatches = [];

  for (const group of groups) {
    let groupBestLen = 0;
    let isWildcard = false;
    for (const agent of group.userAgents) {
      const lower = agent.toLowerCase();
      if (lower === "*") {
        isWildcard = true;
      } else if (uaLower === lower || uaLower.startsWith(lower)) {
        groupBestLen = Math.max(groupBestLen, lower.length);
      }
    }
    if (groupBestLen > 0) {
      if (groupBestLen > bestSpecificLength) {
        bestSpecificLength = groupBestLen;
        specificMatches.length = 0;
        specificMatches.push(group);
      } else if (groupBestLen === bestSpecificLength) {
        specificMatches.push(group);
      }
    } else if (isWildcard) {
      wildcardMatches.push(group);
    }
  }

  const activeGroups = specificMatches.length > 0 ? specificMatches : wildcardMatches;
  if (activeGroups.length === 0) {
    return {
      allowed: true,
      path,
      matchedAgent: null,
      matchedRule: null,
      reason: "NO_MATCHING_GROUP",
    };
  }

  let winningRule = null;
  for (const group of activeGroups) {
    const candidates = [
      ...group.allow.map((pattern) => ({ type: "Allow", pattern, agents: group.userAgents })),
      ...group.disallow.map((pattern) => ({ type: "Disallow", pattern, agents: group.userAgents })),
    ];
    for (const candidate of candidates) {
      if (!matchRobotsPattern(candidate.pattern, path)) continue;
      if (!winningRule) {
        winningRule = candidate;
      } else if (candidate.pattern.length > winningRule.pattern.length) {
        winningRule = candidate;
      } else if (
        candidate.pattern.length === winningRule.pattern.length &&
        candidate.type === "Allow" &&
        winningRule.type === "Disallow"
      ) {
        winningRule = candidate;
      }
    }
  }

  if (!winningRule) {
    return {
      allowed: true,
      path,
      matchedAgent: activeGroups[0].userAgents.join(", "),
      matchedRule: null,
      reason: "NO_MATCHING_RULE",
    };
  }

  return {
    allowed: winningRule.type === "Allow",
    path,
    matchedAgent: winningRule.agents.join(", "),
    matchedRule: `${winningRule.type}: ${winningRule.pattern}`,
    reason: winningRule.type === "Allow" ? "MATCHED_ALLOW" : "MATCHED_DISALLOW",
  };
}
