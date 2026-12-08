const GROUPS = [
  {
    id: "1xx",
    zh: "1xx 信息响应",
    en: "1xx Informational",
    zhNote: "请求已收到，服务器正在处理，通常只是中间状态，客户端需要继续后续步骤。",
    enNote: "The request was received and is being processed. These are interim responses; the client normally continues.",
  },
  {
    id: "2xx",
    zh: "2xx 成功",
    en: "2xx Success",
    zhNote: "服务器已成功接收并处理请求，响应内容是否为空由具体状态码决定。",
    enNote: "The server received and processed the request successfully. Whether a body is returned depends on the code.",
  },
  {
    id: "3xx",
    zh: "3xx 重定向",
    en: "3xx Redirection",
    zhNote: "需要客户端进一步操作才能完成请求，多数情况下浏览器会自动跟随 Location 头。",
    enNote: "Further action is needed to complete the request. Browsers usually follow the Location header automatically.",
  },
  {
    id: "4xx",
    zh: "4xx 客户端错误",
    en: "4xx Client Error",
    zhNote: "请求本身存在问题，例如地址错误、缺少凭据、参数不合法或超出限制。",
    enNote: "The request itself is the problem: a wrong address, missing credentials, invalid parameters or exceeded limits.",
  },
  {
    id: "5xx",
    zh: "5xx 服务端错误",
    en: "5xx Server Error",
    zhNote: "服务器在处理请求时失败，问题通常出在服务端、上游服务或网关。",
    enNote: "The server failed while handling the request. The cause is usually the origin, an upstream service or a gateway.",
  },
];

const ENTRIES = [
  // 1xx
  { code: 100, name: "Continue", zh: "继续", zhDesc: "服务器已收到请求的第一部分，正在等待其余部分，客户端应继续发送。", enDesc: "The server has received the first part of the request and is waiting for the rest." },
  { code: 101, name: "Switching Protocols", zh: "切换协议", zhDesc: "客户端请求切换协议，服务器已同意并准备切换，常见于 WebSocket 握手。", enDesc: "The server agrees to switch protocols as requested, as in a WebSocket handshake." },
  { code: 102, name: "Processing", zh: "处理中", zhDesc: "WebDAV 服务器已接受请求但尚未完成，客户端应继续等待。", enDesc: "A WebDAV server accepted the request but has not finished processing it.", standard: false, source: "WebDAV（RFC 2518，已被 RFC 4918 废弃）", sourceEn: "WebDAV (RFC 2518, obsoleted by RFC 4918)" },
  { code: 103, name: "Early Hints", zh: "早期提示", zhDesc: "服务器在正式响应前提前发送 Link 等头信息，让浏览器预加载资源。", enDesc: "The server sends Link headers before the final response so the browser can preload resources." },

  // 2xx
  { code: 200, name: "OK", zh: "成功", zhDesc: "请求成功，响应正文包含请求的资源或处理结果。", enDesc: "The request succeeded and the response body carries the requested resource or result." },
  { code: 201, name: "Created", zh: "已创建", zhDesc: "请求成功并创建了新资源，Location 头通常指向新资源地址。", enDesc: "The request succeeded and a new resource was created; Location usually points to it." },
  { code: 202, name: "Accepted", zh: "已接受", zhDesc: "请求已被接受但尚未处理完成，常见于异步任务。", enDesc: "The request was accepted but is not processed yet, typical for asynchronous jobs." },
  { code: 203, name: "Non-Authoritative Information", zh: "非权威信息", zhDesc: "处理成功，但返回内容经过中间代理或转换，并非源站原始数据。", enDesc: "The request succeeded, but the payload was modified by a transforming proxy." },
  { code: 204, name: "No Content", zh: "无内容", zhDesc: "处理成功但不返回正文，常见于删除或保存操作。", enDesc: "The request succeeded with no body, common after delete or save operations." },
  { code: 205, name: "Reset Content", zh: "重置内容", zhDesc: "处理成功且无正文，并要求客户端重置当前视图，例如清空表单。", enDesc: "The request succeeded with no body and the client should reset the current view." },
  { code: 206, name: "Partial Content", zh: "部分内容", zhDesc: "服务器只返回 Range 请求指定的部分内容，用于断点续传或分段加载。", enDesc: "The server returns only the range requested, used for resumable downloads and streaming." },
  { code: 207, name: "Multi-Status", zh: "多状态", zhDesc: "WebDAV 批量操作的响应，正文内包含多个子请求各自的状态。", enDesc: "A WebDAV response whose body carries the status of each sub-request." },
  { code: 208, name: "Already Reported", zh: "已报告", zhDesc: "WebDAV 响应中表示成员已在同一响应中报告过，避免重复列出。", enDesc: "WebDAV: the members were already listed earlier in the same response." },
  { code: 226, name: "IM Used", zh: "已使用 IM", zhDesc: "服务器对当前实例应用了实例操控，返回的是处理后的结果。", enDesc: "The server applied instance manipulations to the current instance and returns the result." },

  // 3xx
  { code: 300, name: "Multiple Choices", zh: "多种选择", zhDesc: "请求的资源有多个可选地址，客户端可自行选择。", enDesc: "The resource has several representations and the client may choose one." },
  { code: 301, name: "Moved Permanently", zh: "永久移动", zhDesc: "资源已永久迁移到新地址，搜索引擎与客户端应更新为新地址。", enDesc: "The resource moved permanently; clients and search engines should use the new URL." },
  { code: 302, name: "Found", zh: "临时移动", zhDesc: "资源暂时位于新地址，后续请求仍应使用原地址，不应更新书签与索引。", enDesc: "The resource is temporarily at another URL; keep using the original address." },
  { code: 303, name: "See Other", zh: "查看其他位置", zhDesc: "客户端应使用 GET 访问 Location 指定的地址，常见于提交后跳转。", enDesc: "The client should GET the Location URL, typically after a form submission." },
  { code: 304, name: "Not Modified", zh: "未修改", zhDesc: "资源自上次请求后未变化，客户端可直接使用本地缓存，不返回正文。", enDesc: "The resource is unchanged, so the client may reuse its cached copy. No body is returned." },
  { code: 305, name: "Use Proxy", zh: "使用代理", zhDesc: "资源只能通过 Location 指定的代理访问；该状态码已废弃。", enDesc: "The resource must be accessed through the proxy in Location. Deprecated.", },
  { code: 306, name: "(Unused)", zh: "（保留未使用）", zhDesc: "历史规范中保留的状态码，当前不再使用。", enDesc: "Reserved from an earlier specification and no longer used." },
  { code: 307, name: "Temporary Redirect", zh: "临时重定向", zhDesc: "资源暂时位于新地址，且请求方法与正文必须保持不变。", enDesc: "Temporary redirect that keeps the original method and body intact." },
  { code: 308, name: "Permanent Redirect", zh: "永久重定向", zhDesc: "资源已永久迁移，且请求方法与正文必须保持不变。", enDesc: "Permanent redirect that keeps the original method and body intact." },

  // 4xx
  { code: 400, name: "Bad Request", zh: "错误请求", zhDesc: "服务器无法理解请求，通常是参数格式错误或缺少必要字段。", enDesc: "The server cannot process the request, often because of malformed parameters." },
  { code: 401, name: "Unauthorized", zh: "未授权", zhDesc: "请求缺少有效身份凭据，需要登录或重新认证。", enDesc: "The request lacks valid credentials; authentication is required." },
  { code: 402, name: "Payment Required", zh: "需要付款", zhDesc: "为未来计费场景保留，少数支付接口会实际使用。", enDesc: "Reserved for future billing use; a few payment APIs use it in practice." },
  { code: 403, name: "Forbidden", zh: "禁止访问", zhDesc: "服务器理解请求但拒绝执行，通常是权限不足，与是否登录无关。", enDesc: "The server understood the request but refuses it, usually due to insufficient permission." },
  { code: 404, name: "Not Found", zh: "未找到", zhDesc: "服务器找不到请求的资源，可能是地址错误或资源已被删除。", enDesc: "The server cannot find the requested resource; the URL may be wrong or the resource removed." },
  { code: 405, name: "Method Not Allowed", zh: "方法不允许", zhDesc: "资源存在但不支持该请求方法，响应应包含 Allow 头。", enDesc: "The resource exists but does not allow this method; the response should include Allow." },
  { code: 406, name: "Not Acceptable", zh: "不可接受", zhDesc: "服务器无法生成符合客户端 Accept 要求的响应内容。", enDesc: "The server cannot produce a response matching the client's Accept headers." },
  { code: 407, name: "Proxy Authentication Required", zh: "需要代理授权", zhDesc: "客户端需要先向代理服务器完成身份认证。", enDesc: "The client must authenticate with the proxy first." },
  { code: 408, name: "Request Timeout", zh: "请求超时", zhDesc: "服务器等待完整请求的时间过长，主动关闭连接。", enDesc: "The server timed out waiting for the complete request and closed the connection." },
  { code: 409, name: "Conflict", zh: "冲突", zhDesc: "请求与资源当前状态冲突，常见于并发修改或唯一约束冲突。", enDesc: "The request conflicts with the current state, such as a concurrent edit." },
  { code: 410, name: "Gone", zh: "已删除", zhDesc: "资源已被永久删除且没有替代地址，比 404 更明确。", enDesc: "The resource was permanently removed and no forwarding address is known." },
  { code: 411, name: "Length Required", zh: "需要有效长度", zhDesc: "服务器要求请求包含有效的 Content-Length 头。", enDesc: "The server requires a valid Content-Length header." },
  { code: 412, name: "Precondition Failed", zh: "前置条件失败", zhDesc: "请求头中的前置条件不成立，例如 If-Match 校验失败。", enDesc: "A precondition in the request headers failed, such as If-Match." },
  { code: 413, name: "Content Too Large", zh: "请求实体过大", zhDesc: "请求正文超过服务器允许的大小限制，旧称 Payload Too Large。", enDesc: "The request body is larger than the server is willing to process." },
  { code: 414, name: "URI Too Long", zh: "URI 过长", zhDesc: "请求地址过长，服务器拒绝处理。", enDesc: "The request URI is longer than the server is willing to interpret." },
  { code: 415, name: "Unsupported Media Type", zh: "不支持的媒体类型", zhDesc: "服务器不支持请求正文的格式，例如上传了不允许的文件类型。", enDesc: "The server does not support the format of the request body." },
  { code: 416, name: "Range Not Satisfiable", zh: "范围不满足", zhDesc: "Range 请求指定的范围超出资源实际大小。", enDesc: "The requested range cannot be satisfied for the resource." },
  { code: 417, name: "Expectation Failed", zh: "期望值不满足", zhDesc: "Expect 头中声明的期望无法被服务器满足。", enDesc: "The expectation in the Expect header cannot be met by the server." },
  { code: 418, name: "I'm a teapot", zh: "我是茶壶", zhDesc: "1998 年愚人节 RFC 2324 定义的彩蛋状态码，不用于正式业务。", enDesc: "An April Fools' RFC 2324 joke code, not meant for real business logic.", standard: false, source: "RFC 2324（彩蛋）", sourceEn: "RFC 2324 (joke)" },
  { code: 421, name: "Misdirected Request", zh: "请求被误导", zhDesc: "请求被发送到无法处理该请求的服务器，常见于 HTTP/2 连接复用。", enDesc: "The request was sent to a server unable to handle it, common with HTTP/2 reuse." },
  { code: 422, name: "Unprocessable Content", zh: "无法处理的内容", zhDesc: "格式正确但语义不合法，常见于表单校验失败。", enDesc: "The format is valid but the semantics are not, typical for validation errors." },
  { code: 423, name: "Locked", zh: "已锁定", zhDesc: "WebDAV 资源当前被锁定，无法修改。", enDesc: "The WebDAV resource is locked and cannot be modified." },
  { code: 424, name: "Failed Dependency", zh: "依赖失败", zhDesc: "WebDAV 请求因依赖的其他操作失败而无法完成。", enDesc: "The WebDAV request failed because a dependent action failed." },
  { code: 425, name: "Too Early", zh: "过早", zhDesc: "服务器拒绝处理可能被重放的早期数据请求。", enDesc: "The server refuses to process a request that might be replayed." },
  { code: 426, name: "Upgrade Required", zh: "需要升级协议", zhDesc: "客户端必须升级协议后才能继续，响应应包含 Upgrade 头。", enDesc: "The client must upgrade the protocol; the response should include Upgrade." },
  { code: 428, name: "Precondition Required", zh: "需要前置条件", zhDesc: "服务器要求请求携带条件头，以避免并发覆盖。", enDesc: "The server requires conditional headers to avoid lost updates." },
  { code: 429, name: "Too Many Requests", zh: "请求过多", zhDesc: "客户端在短时间内请求过多，被限流；可关注 Retry-After 头。", enDesc: "The client sent too many requests and is rate limited; check Retry-After." },
  { code: 431, name: "Request Header Fields Too Large", zh: "请求头过大", zhDesc: "单个请求头或整体请求头超过服务器限制。", enDesc: "The header fields are too large for the server to process." },
  { code: 451, name: "Unavailable For Legal Reasons", zh: "因法律原因不可用", zhDesc: "资源因法律要求被限制访问。", enDesc: "The resource is blocked for legal reasons." },

  // 5xx
  { code: 500, name: "Internal Server Error", zh: "服务器内部错误", zhDesc: "服务器处理请求时发生未预期的错误，需要查看服务端日志。", enDesc: "The server hit an unexpected condition; check the server logs." },
  { code: 501, name: "Not Implemented", zh: "尚未实现", zhDesc: "服务器不支持该请求方法或功能。", enDesc: "The server does not support the requested method or functionality." },
  { code: 502, name: "Bad Gateway", zh: "错误网关", zhDesc: "网关或代理从上游服务器收到了无效响应。", enDesc: "The gateway or proxy received an invalid response from upstream." },
  { code: 503, name: "Service Unavailable", zh: "服务不可用", zhDesc: "服务暂时不可用，常见于过载或维护，可配合 Retry-After 头。", enDesc: "The service is temporarily unavailable due to overload or maintenance." },
  { code: 504, name: "Gateway Timeout", zh: "网关超时", zhDesc: "网关或代理等待上游响应超时。", enDesc: "The gateway or proxy timed out waiting for the upstream response." },
  { code: 505, name: "HTTP Version Not Supported", zh: "HTTP 版本不支持", zhDesc: "服务器不支持请求使用的 HTTP 协议版本。", enDesc: "The server does not support the HTTP version used in the request." },
  { code: 506, name: "Variant Also Negotiates", zh: "变体也在协商", zhDesc: "服务器内容协商配置有误，导致协商循环。", enDesc: "The server has a misconfigured negotiation that causes a loop." },
  { code: 507, name: "Insufficient Storage", zh: "存储空间不足", zhDesc: "WebDAV 服务器无法存储完成请求所需的表示。", enDesc: "The WebDAV server cannot store the representation needed to finish the request." },
  { code: 508, name: "Loop Detected", zh: "检测到循环", zhDesc: "WebDAV 处理请求时检测到无限循环，已终止操作。", enDesc: "The WebDAV server detected an infinite loop while processing the request." },
  { code: 510, name: "Not Extended", zh: "未扩展", zhDesc: "请求需要的扩展策略未被服务器满足。", enDesc: "The server does not meet the extension policy required by the request." },
  { code: 511, name: "Network Authentication Required", zh: "需要网络认证", zhDesc: "客户端需要先完成网络层认证，常见于公共 Wi-Fi 门户。", enDesc: "The client must authenticate to the network, as on captive portals." },

  // 常见非标准码
  { code: 419, name: "Page Expired", zh: "页面已过期", zhDesc: "Laravel 框架在 CSRF 令牌失效或会话过期时返回。", enDesc: "Laravel returns this when the CSRF token or session has expired.", standard: false, source: "Laravel" },
  { code: 420, name: "Enhance Your Calm", zh: "请冷静", zhDesc: "早期 Twitter 在客户端请求过快时返回，后被 429 取代。", enDesc: "Early Twitter used this for rate limiting; 429 replaced it.", standard: false, source: "Twitter" },
  { code: 430, name: "Request Header Fields Too Large", zh: "请求头过大（Shopify）", zhDesc: "Shopify 在请求头过大时返回，与标准 431 含义相同。", enDesc: "Shopify returns this for oversized headers, equivalent to 431.", standard: false, source: "Shopify" },
  { code: 444, name: "No Response", zh: "无响应", zhDesc: "Nginx 主动关闭连接而不返回任何响应，用于拦截恶意请求。", enDesc: "Nginx closes the connection without sending any response.", standard: false, source: "Nginx" },
  { code: 449, name: "Retry With", zh: "请重试", zhDesc: "IIS 在请求无法完成时返回，提示客户端重试。", enDesc: "IIS returns this when the request cannot be completed and should be retried.", standard: false, source: "IIS" },
  { code: 499, name: "Client Closed Request", zh: "客户端主动关闭", zhDesc: "Nginx 在客户端提前断开连接时记录，常见于超时或取消请求。", enDesc: "Nginx logs this when the client closes the connection before the response.", standard: false, source: "Nginx" },
  { code: 509, name: "Bandwidth Limit Exceeded", zh: "带宽超限", zhDesc: "Apache 扩展状态码，表示网站带宽配额已用尽。", enDesc: "An Apache extension code meaning the bandwidth quota is exhausted.", standard: false, source: "Apache" },
  { code: 520, name: "Unknown Error", zh: "未知错误", zhDesc: "Cloudflare 无法归类的源站异常响应。", enDesc: "Cloudflare received an unexpected response from the origin.", standard: false, source: "Cloudflare" },
  { code: 521, name: "Web Server Is Down", zh: "源站不可达", zhDesc: "Cloudflare 无法与源站建立连接，源站可能拒绝或宕机。", enDesc: "Cloudflare could not connect to the origin server.", standard: false, source: "Cloudflare" },
  { code: 522, name: "Connection Timed Out", zh: "连接超时", zhDesc: "Cloudflare 与源站建立连接或读取响应超时。", enDesc: "Cloudflare timed out connecting to or reading from the origin.", standard: false, source: "Cloudflare" },
  { code: 523, name: "Origin Is Unreachable", zh: "源站不可达（DNS）", zhDesc: "Cloudflare 无法解析源站地址或源站不可路由。", enDesc: "Cloudflare could not reach the origin, often a DNS or routing issue.", standard: false, source: "Cloudflare" },
  { code: 524, name: "A Timeout Occurred", zh: "源站响应超时", zhDesc: "Cloudflare 已连接源站，但在超时时间内未收到响应头。", enDesc: "Cloudflare connected to the origin but did not receive a response in time.", standard: false, source: "Cloudflare" },
  { code: 525, name: "SSL Handshake Failed", zh: "SSL 握手失败", zhDesc: "Cloudflare 与源站之间的 TLS 握手失败。", enDesc: "The TLS handshake between Cloudflare and the origin failed.", standard: false, source: "Cloudflare" },
  { code: 526, name: "Invalid SSL Certificate", zh: "SSL 证书无效", zhDesc: "源站证书无法通过校验，常见于自签名或过期证书。", enDesc: "The origin certificate could not be validated.", standard: false, source: "Cloudflare" },
  { code: 529, name: "Site Is Overloaded", zh: "站点过载", zhDesc: "Cloudflare 扩展状态码，表示源站负载过高。", enDesc: "A Cloudflare extension code meaning the origin is overloaded.", standard: false, source: "Cloudflare" },
  { code: 530, name: "Site Is Frozen", zh: "站点已冻结", zhDesc: "Cloudflare 账户被暂停或站点被冻结时返回。", enDesc: "Cloudflare returns this when the account or site is frozen.", standard: false, source: "Cloudflare" },
  { code: 598, name: "Network Read Timeout", zh: "网络读取超时", zhDesc: "部分代理在读取上游响应超时时使用的非标准码。", enDesc: "Used by some proxies when reading from upstream times out.", standard: false, source: "部分代理服务器", sourceEn: "Some proxy servers" },
  { code: 599, name: "Network Connect Timeout", zh: "网络连接超时", zhDesc: "部分代理在连接上游超时时使用的非标准码。", enDesc: "Used by some proxies when connecting upstream times out.", standard: false, source: "部分代理服务器", sourceEn: "Some proxy servers" },
];

export const HTTP_STATUS_GROUPS = GROUPS;

export const HTTP_STATUS_CODES = ENTRIES.map((entry) => ({
  ...entry,
  standard: entry.standard !== false,
  groupId: `${Math.floor(entry.code / 100)}xx`,
}));

const GROUP_BY_ID = Object.fromEntries(GROUPS.map((group) => [group.id, group]));

export function getStatusGroup(groupId) {
  return GROUP_BY_ID[groupId] || null;
}

export function normalizeStatusQuery(query) {
  return String(query ?? "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function parseStatusCode(input) {
  const text = String(input ?? "").trim();
  if (!/^\d{3}$/.test(text)) {
    return null;
  }
  const code = Number(text);
  return HTTP_STATUS_CODES.find((entry) => entry.code === code) || null;
}

export function statusSearchText(entry) {
  return [
    String(entry.code),
    entry.name,
    entry.zh,
    entry.zhDesc,
    entry.enDesc,
    entry.source || "",
  ]
    .join(" ")
    .toLowerCase();
}

export function filterStatusCodes({ query = "", groupId = "", includeNonStandard = true } = {}) {
  const normalized = normalizeStatusQuery(query);
  const tokens = normalized ? normalized.split(" ") : [];
  return HTTP_STATUS_CODES.filter((entry) => {
    if (groupId && entry.groupId !== groupId) {
      return false;
    }
    if (!includeNonStandard && !entry.standard) {
      return false;
    }
    if (!tokens.length) {
      return true;
    }
    const haystack = statusSearchText(entry);
    return tokens.every((token) => haystack.includes(token));
  });
}

export function groupStatusCodes(entries) {
  return GROUPS.map((group) => ({
    group,
    items: entries.filter((entry) => entry.groupId === group.id),
  })).filter((section) => section.items.length > 0);
}
