// 常用端口对照表：纯数据 + 纯函数，不依赖 React / DOM / 第三方库，可被 Node 直接 import。
// 端口以 IANA 常见默认分配与各服务的默认配置为准，实际部署可以自定义端口。

const GROUPS = [
  {
    id: "web",
    zh: "网页与 HTTP",
    en: "Web & HTTP",
  },
  {
    id: "mail",
    zh: "邮件",
    en: "Email",
  },
  {
    id: "file",
    zh: "文件传输与共享",
    en: "File transfer & sharing",
  },
  {
    id: "remote",
    zh: "远程登录与桌面",
    en: "Remote access & desktop",
  },
  {
    id: "network",
    zh: "网络基础服务",
    en: "Core network services",
  },
  {
    id: "directory",
    zh: "目录与身份认证",
    en: "Directory & authentication",
  },
  {
    id: "vpn",
    zh: "隧道与 VPN",
    en: "Tunnels & VPN",
  },
  {
    id: "database",
    zh: "数据库与缓存",
    en: "Databases & caches",
  },
  {
    id: "messaging",
    zh: "消息与通信",
    en: "Messaging & communication",
  },
  {
    id: "container",
    zh: "容器与集群",
    en: "Containers & clusters",
  },
  {
    id: "dev",
    zh: "开发与调试",
    en: "Development & debugging",
  },
];

const ENTRIES = [
  { port: 20, protocol: "TCP", service: "FTP-Data", zh: "FTP 数据连接", groupId: "file", zhDesc: "FTP 传输数据的通道，控制连接走 21 端口。", enDesc: "Data channel for FTP transfers; the control connection uses port 21." },
  { port: 21, protocol: "TCP", service: "FTP", zh: "FTP 控制连接", groupId: "file", zhDesc: "FTP 的控制通道，用于登录、列目录和下达传输指令，默认明文传输。", enDesc: "FTP control channel used for login, directory listing and transfer commands. Plaintext by default." },
  { port: 22, protocol: "TCP", service: "SSH", zh: "安全外壳协议", groupId: "remote", zhDesc: "加密的远程登录与命令执行通道，也是 SFTP、SCP 和 Git 仓库访问的默认端口。", enDesc: "Encrypted remote login and command channel; also the default port for SFTP, SCP and Git over SSH." },
  { port: 23, protocol: "TCP", service: "Telnet", zh: "远程登录（明文）", groupId: "remote", zhDesc: "早期的远程登录协议，口令与数据全部明文传输，现已基本被 SSH 取代。", enDesc: "Legacy remote login protocol that sends everything in cleartext; largely replaced by SSH." },
  { port: 25, protocol: "TCP", service: "SMTP", zh: "简单邮件传输协议", groupId: "mail", zhDesc: "邮件服务器之间投递邮件的默认端口；客户端发信通常改用 587 或 465。", enDesc: "Default port for mail transfer between servers; clients normally submit mail on 587 or 465." },
  { port: 43, protocol: "TCP", service: "WHOIS", zh: "注册信息查询", groupId: "network", zhDesc: "查询域名、IP 归属等注册信息的文本协议。", enDesc: "Text protocol for looking up domain and IP registration records." },
  { port: 53, protocol: "TCP+UDP", service: "DNS", zh: "域名解析", groupId: "network", zhDesc: "把域名解析为 IP 地址；常规查询走 UDP，区域传送和超大响应走 TCP。", enDesc: "Resolves domain names to IP addresses; ordinary queries use UDP, zone transfers and large responses use TCP." },
  { port: 67, protocol: "UDP", service: "DHCP Server", zh: "DHCP 服务端", groupId: "network", zhDesc: "DHCP 服务器监听端口（bootps），向客户端下发 IP、网关和 DNS 配置。", enDesc: "DHCP server port (bootps) that hands out IP, gateway and DNS settings to clients." },
  { port: 68, protocol: "UDP", service: "DHCP Client", zh: "DHCP 客户端", groupId: "network", zhDesc: "DHCP 客户端接收服务器响应的端口（bootpc）。", enDesc: "DHCP client port (bootpc) used to receive server responses." },
  { port: 69, protocol: "UDP", service: "TFTP", zh: "简单文件传输协议", groupId: "file", zhDesc: "无认证的极简文件传输协议，常见于 PXE 网络启动和设备固件升级。", enDesc: "Minimal file transfer protocol without authentication, common in PXE boot and firmware updates." },
  { port: 80, protocol: "TCP", service: "HTTP", zh: "超文本传输协议", groupId: "web", zhDesc: "明文 Web 服务的默认端口。", enDesc: "Default port for plaintext web traffic." },
  { port: 88, protocol: "TCP+UDP", service: "Kerberos", zh: "Kerberos 认证", groupId: "directory", zhDesc: "Kerberos 票据与认证服务，常见于域环境和 Hadoop 等大数据组件。", enDesc: "Kerberos ticket and authentication service, common in Active Directory and Hadoop deployments." },
  { port: 110, protocol: "TCP", service: "POP3", zh: "邮局协议第 3 版", groupId: "mail", zhDesc: "从邮件服务器下载邮件的协议，默认明文，加密版本见 995。", enDesc: "Downloads mail from a server; plaintext by default, see 995 for the encrypted variant." },
  { port: 111, protocol: "TCP+UDP", service: "RPCbind", zh: "RPC 端口映射", groupId: "network", zhDesc: "ONC RPC 的端口映射服务（portmapper），NFS 等服务启动时依赖它。", enDesc: "ONC RPC portmapper service that NFS and similar services depend on at startup." },
  { port: 119, protocol: "TCP", service: "NNTP", zh: "网络新闻传输协议", groupId: "network", zhDesc: "Usenet 新闻组的读写协议。", enDesc: "Protocol for reading and posting to Usenet newsgroups." },
  { port: 123, protocol: "UDP", service: "NTP", zh: "网络时间协议", groupId: "network", zhDesc: "同步系统时钟的时间服务。", enDesc: "Time service used to synchronise system clocks." },
  { port: 135, protocol: "TCP+UDP", service: "MSRPC / EPMAP", zh: "Microsoft RPC 端点映射", groupId: "network", zhDesc: "Windows RPC 端点映射服务，域控、WMI 与远程管理都依赖它。", enDesc: "Windows RPC endpoint mapper used by domain controllers, WMI and remote administration." },
  { port: 137, protocol: "TCP+UDP", service: "NetBIOS Name Service", zh: "NetBIOS 名称服务", groupId: "network", zhDesc: "局域网内的 NetBIOS 名称注册与解析。", enDesc: "NetBIOS name registration and resolution inside a LAN." },
  { port: 138, protocol: "UDP", service: "NetBIOS Datagram Service", zh: "NetBIOS 数据报服务", groupId: "network", zhDesc: "NetBIOS 的无连接数据报传输通道。", enDesc: "Connectionless datagram transport for NetBIOS." },
  { port: 139, protocol: "TCP", service: "NetBIOS Session Service", zh: "NetBIOS 会话服务", groupId: "file", zhDesc: "NetBIOS 的面向连接会话通道，旧版文件与打印共享使用。", enDesc: "Connection-oriented NetBIOS session service used by legacy file and printer sharing." },
  { port: 143, protocol: "TCP", service: "IMAP", zh: "互联网消息访问协议", groupId: "mail", zhDesc: "在服务器上管理邮件的协议，默认明文，加密版本见 993。", enDesc: "Manages mail on the server; plaintext by default, see 993 for the encrypted variant." },
  { port: 161, protocol: "UDP", service: "SNMP", zh: "简单网络管理协议", groupId: "network", zhDesc: "网络设备与主机的监控查询端口，常用 v2c 或 v3。", enDesc: "Monitoring and query port for network devices and hosts, typically SNMP v2c or v3." },
  { port: 162, protocol: "UDP", service: "SNMP Trap", zh: "SNMP 陷阱通知", groupId: "network", zhDesc: "设备主动向管理端上报告警事件的端口。", enDesc: "Port where devices push alert notifications to the manager." },
  { port: 179, protocol: "TCP", service: "BGP", zh: "边界网关协议", groupId: "network", zhDesc: "自治系统之间交换路由信息的协议。", enDesc: "Protocol that exchanges routing information between autonomous systems." },
  { port: 194, protocol: "TCP+UDP", service: "IRC", zh: "IRC 聊天", groupId: "messaging", zhDesc: "互联网中继聊天协议的标准端口之一。", enDesc: "One of the standard ports for Internet Relay Chat." },
  { port: 389, protocol: "TCP+UDP", service: "LDAP", zh: "轻量目录访问协议", groupId: "directory", zhDesc: "访问用户、组、通讯录等目录数据的标准端口，常见于 Active Directory。", enDesc: "Standard port for directory data such as users, groups and contacts, common with Active Directory." },
  { port: 443, protocol: "TCP", service: "HTTPS", zh: "加密 Web 服务", groupId: "web", zhDesc: "HTTP over TLS 的默认端口。", enDesc: "Default port for HTTP over TLS." },
  { port: 445, protocol: "TCP", service: "SMB", zh: "服务器消息块", groupId: "file", zhDesc: "Windows 文件与打印机共享（Microsoft-DS），也用于域认证。", enDesc: "Windows file and printer sharing (Microsoft-DS), also used for domain authentication." },
  { port: 465, protocol: "TCP", service: "submissions (SMTPS)", zh: "邮件提交（隐式 TLS）", groupId: "mail", zhDesc: "客户端发信的隐式 TLS 端口，连接建立即加密，IANA 名称为 submissions。", enDesc: "Implicit TLS port for mail submission; the connection is encrypted from the start and IANA names it submissions." },
  { port: 500, protocol: "UDP", service: "IKE / ISAKMP", zh: "IPsec 密钥交换", groupId: "vpn", zhDesc: "IPsec VPN 协商密钥与安全关联的端口。", enDesc: "Port used by IPsec VPNs to negotiate keys and security associations." },
  { port: 502, protocol: "TCP+UDP", service: "Modbus", zh: "Modbus 工业协议", groupId: "network", zhDesc: "工业自动化设备常用的通信协议端口。", enDesc: "Common port for Modbus communication in industrial automation." },
  { port: 514, protocol: "UDP", service: "Syslog", zh: "系统日志", groupId: "network", zhDesc: "设备与主机向日志服务器发送 syslog 消息的默认端口。", enDesc: "Default port for sending syslog messages to a log server." },
  { port: 520, protocol: "UDP", service: "RIP", zh: "路由信息协议", groupId: "network", zhDesc: "距离矢量路由协议，用于小型网络的动态路由。", enDesc: "Distance-vector routing protocol used for dynamic routing in small networks." },
  { port: 546, protocol: "UDP", service: "DHCPv6 Client", zh: "DHCPv6 客户端", groupId: "network", zhDesc: "IPv6 环境下客户端接收 DHCPv6 响应的端口。", enDesc: "Port where IPv6 clients receive DHCPv6 responses." },
  { port: 547, protocol: "UDP", service: "DHCPv6 Server", zh: "DHCPv6 服务端", groupId: "network", zhDesc: "IPv6 环境下 DHCPv6 服务器监听的端口。", enDesc: "Port that DHCPv6 servers listen on in IPv6 networks." },
  { port: 587, protocol: "TCP", service: "submission", zh: "邮件提交（STARTTLS）", groupId: "mail", zhDesc: "客户端向邮件服务器提交邮件的标准端口，通常配合 STARTTLS 加密。", enDesc: "Standard port for clients to submit mail, usually upgraded with STARTTLS." },
  { port: 636, protocol: "TCP", service: "LDAPS", zh: "加密目录服务", groupId: "directory", zhDesc: "LDAP over TLS 的默认端口。", enDesc: "Default port for LDAP over TLS." },
  { port: 853, protocol: "TCP+UDP", service: "DNS over TLS (DoT)", zh: "加密 DNS", groupId: "network", zhDesc: "DNS over TLS 的标准端口，避免 DNS 查询被窃听或篡改。", enDesc: "Standard port for DNS over TLS, which keeps DNS queries private and tamper-resistant." },
  { port: 989, protocol: "TCP", service: "FTPS-Data", zh: "FTPS 数据连接", groupId: "file", zhDesc: "隐式 TLS 模式下 FTP 的数据传输通道。", enDesc: "Data channel for FTP in implicit TLS mode." },
  { port: 990, protocol: "TCP", service: "FTPS", zh: "FTPS 控制连接", groupId: "file", zhDesc: "隐式 TLS 模式下 FTP 的控制通道，连接建立即加密。", enDesc: "Control channel for FTP in implicit TLS mode, encrypted from the start." },
  { port: 993, protocol: "TCP", service: "IMAPS", zh: "加密 IMAP", groupId: "mail", zhDesc: "IMAP over TLS 的默认端口。", enDesc: "Default port for IMAP over TLS." },
  { port: 995, protocol: "TCP", service: "POP3S", zh: "加密 POP3", groupId: "mail", zhDesc: "POP3 over TLS 的默认端口。", enDesc: "Default port for POP3 over TLS." },
  { port: 1080, protocol: "TCP", service: "SOCKS Proxy", zh: "SOCKS 代理", groupId: "remote", zhDesc: "SOCKS 4/5 代理的常用端口。", enDesc: "Common port for SOCKS 4/5 proxies." },
  { port: 1194, protocol: "TCP+UDP", service: "OpenVPN", zh: "OpenVPN", groupId: "vpn", zhDesc: "OpenVPN 的默认端口；UDP 模式延迟更低，TCP 模式更容易穿过防火墙。", enDesc: "Default OpenVPN port; UDP has lower latency while TCP traverses firewalls more easily." },
  { port: 1433, protocol: "TCP", service: "MS SQL Server", zh: "SQL Server 数据库", groupId: "database", zhDesc: "Microsoft SQL Server 默认实例的端口。", enDesc: "Default port for a Microsoft SQL Server instance." },
  { port: 1521, protocol: "TCP", service: "Oracle Database", zh: "Oracle 数据库", groupId: "database", zhDesc: "Oracle 数据库监听器的默认端口。", enDesc: "Default port for the Oracle database listener." },
  { port: 1701, protocol: "UDP", service: "L2TP", zh: "二层隧道协议", groupId: "vpn", zhDesc: "L2TP 隧道端口，常与 IPsec 配合使用。", enDesc: "L2TP tunnel port, often combined with IPsec." },
  { port: 1723, protocol: "TCP", service: "PPTP", zh: "点对点隧道协议", groupId: "vpn", zhDesc: "PPTP VPN 的默认端口，安全性较弱，建议改用 IPsec 或 WireGuard。", enDesc: "Default PPTP VPN port; its security is weak, so prefer IPsec or WireGuard." },
  { port: 1883, protocol: "TCP", service: "MQTT", zh: "MQTT 消息协议", groupId: "messaging", zhDesc: "物联网设备常用的发布/订阅协议，明文端口，加密版本见 8883。", enDesc: "Publish/subscribe protocol widely used by IoT devices; plaintext, see 8883 for the encrypted variant." },
  { port: 2049, protocol: "TCP+UDP", service: "NFS", zh: "网络文件系统", groupId: "file", zhDesc: "NFS 共享的默认端口，通常还需要 111 端口映射服务。", enDesc: "Default port for NFS shares, which usually also need the portmapper on 111." },
  { port: 2181, protocol: "TCP", service: "ZooKeeper Client", zh: "ZooKeeper 客户端", groupId: "messaging", zhDesc: "ZooKeeper 客户端连接的默认端口。", enDesc: "Default port for ZooKeeper client connections." },
  { port: 2375, protocol: "TCP", service: "Docker Daemon", zh: "Docker 守护进程（未加密）", groupId: "container", zhDesc: "Docker 守护进程的默认明文端口，暴露到公网风险极高。", enDesc: "Default unencrypted Docker daemon port; exposing it publicly is dangerous." },
  { port: 2376, protocol: "TCP", service: "Docker Daemon (TLS)", zh: "Docker 守护进程（TLS）", groupId: "container", zhDesc: "启用了 TLS 校验的 Docker 守护进程端口。", enDesc: "Docker daemon port when TLS verification is enabled." },
  { port: 2379, protocol: "TCP", service: "etcd Client", zh: "etcd 客户端", groupId: "messaging", zhDesc: "etcd 客户端读写键值数据的默认端口。", enDesc: "Default port for etcd clients reading and writing keys." },
  { port: 2380, protocol: "TCP", service: "etcd Peer", zh: "etcd 节点通信", groupId: "messaging", zhDesc: "etcd 集群节点之间同步数据的端口。", enDesc: "Port used by etcd cluster members to replicate data." },
  { port: 3000, protocol: "TCP", service: "Dev Web Server", zh: "开发服务器", groupId: "dev", zhDesc: "Node.js、Express、React 开发服务器等常用的默认端口。", enDesc: "Common default port for Node.js, Express and React development servers." },
  { port: 3128, protocol: "TCP", service: "Squid Proxy", zh: "Squid 代理", groupId: "web", zhDesc: "Squid 等 HTTP 正向代理的默认端口。", enDesc: "Default port for Squid and similar HTTP forward proxies." },
  { port: 3306, protocol: "TCP", service: "MySQL / MariaDB", zh: "MySQL 数据库", groupId: "database", zhDesc: "MySQL 与 MariaDB 的默认端口。", enDesc: "Default port for MySQL and MariaDB." },
  { port: 3389, protocol: "TCP+UDP", service: "RDP", zh: "远程桌面协议", groupId: "remote", zhDesc: "Windows 远程桌面的默认端口，也是最常见的爆破目标之一。", enDesc: "Default port for Windows Remote Desktop and a frequent brute-force target." },
  { port: 4369, protocol: "TCP", service: "Erlang EPMD", zh: "Erlang 端口映射", groupId: "messaging", zhDesc: "Erlang 运行时分发节点连接请求的服务，RabbitMQ 等依赖它。", enDesc: "Erlang runtime service that hands out node connections; RabbitMQ and others depend on it." },
  { port: 4500, protocol: "UDP", service: "IPsec NAT-T", zh: "IPsec NAT 穿越", groupId: "vpn", zhDesc: "IPsec 在 NAT 环境下使用的 UDP 封装端口。", enDesc: "UDP encapsulation port used by IPsec when NAT traversal is needed." },
  { port: 5000, protocol: "TCP+UDP", service: "UPnP", zh: "UPnP / 开发服务器", groupId: "dev", zhDesc: "IANA 分配给 UPnP 的端口，Flask、AirPlay 等服务也经常占用。", enDesc: "IANA assigns this port to UPnP, and Flask, AirPlay and similar services commonly use it too." },
  { port: 5353, protocol: "UDP", service: "mDNS", zh: "多播 DNS", groupId: "network", zhDesc: "局域网内的零配置名称解析，Bonjour、Avahi 使用。", enDesc: "Zero-configuration name resolution on the local network, used by Bonjour and Avahi." },
  { port: 5432, protocol: "TCP", service: "PostgreSQL", zh: "PostgreSQL 数据库", groupId: "database", zhDesc: "PostgreSQL 的默认端口。", enDesc: "Default port for PostgreSQL." },
  { port: 5672, protocol: "TCP", service: "AMQP", zh: "RabbitMQ 消息队列", groupId: "messaging", zhDesc: "RabbitMQ 的 AMQP 客户端连接端口。", enDesc: "AMQP client port used by RabbitMQ." },
  { port: 5900, protocol: "TCP", service: "VNC (RFB)", zh: "VNC 远程桌面", groupId: "remote", zhDesc: "VNC 远程桌面（远程帧缓冲协议）的默认端口。", enDesc: "Default port for VNC remote desktop (Remote Framebuffer protocol)." },
  { port: 5984, protocol: "TCP", service: "CouchDB", zh: "CouchDB 数据库", groupId: "database", zhDesc: "CouchDB HTTP 接口的默认端口。", enDesc: "Default port for the CouchDB HTTP API." },
  { port: 6000, protocol: "TCP", service: "X11", zh: "X11 图形转发", groupId: "remote", zhDesc: "X Window 系统的显示端口，通过 SSH 转发图形界面时会用到。", enDesc: "X Window System display port, used when forwarding GUI sessions over SSH." },
  { port: 6379, protocol: "TCP", service: "Redis", zh: "Redis 缓存", groupId: "database", zhDesc: "Redis 的默认端口，未授权访问风险较高。", enDesc: "Default Redis port; unauthenticated access is a common security risk." },
  { port: 6443, protocol: "TCP", service: "Kubernetes API Server", zh: "Kubernetes API", groupId: "container", zhDesc: "Kubernetes API Server 的默认安全端口。", enDesc: "Default secure port of the Kubernetes API server." },
  { port: 6667, protocol: "TCP+UDP", service: "IRC (ircd)", zh: "IRC 服务器", groupId: "messaging", zhDesc: "IRC 服务器最常用的监听端口。", enDesc: "The port most IRC servers listen on." },
  { port: 8000, protocol: "TCP+UDP", service: "http-alt", zh: "HTTP 备用端口", groupId: "web", zhDesc: "常见的 HTTP 备用端口，IANA 名称为 http-alt。", enDesc: "Common alternate HTTP port, registered with IANA as http-alt." },
  { port: 8080, protocol: "TCP+UDP", service: "http-alt", zh: "HTTP 代理 / 备用", groupId: "web", zhDesc: "最常见的 HTTP 备用端口，也经常被代理和网关占用。", enDesc: "The most common alternate HTTP port, often taken by proxies and gateways." },
  { port: 8443, protocol: "TCP+UDP", service: "https-alt", zh: "HTTPS 备用端口", groupId: "web", zhDesc: "常见的 HTTPS 备用端口，IANA 名称为 https-alt。", enDesc: "Common alternate HTTPS port, registered with IANA as https-alt." },
  { port: 8883, protocol: "TCP+UDP", service: "secure-mqtt", zh: "MQTT over TLS", groupId: "messaging", zhDesc: "启用 TLS 的 MQTT 端口。", enDesc: "MQTT port with TLS enabled." },
  { port: 9042, protocol: "TCP", service: "Cassandra CQL", zh: "Cassandra 数据库", groupId: "database", zhDesc: "Cassandra 原生传输协议（CQL）的默认端口。", enDesc: "Default port for the Cassandra native transport (CQL)." },
  { port: 9092, protocol: "TCP", service: "Kafka Broker", zh: "Kafka 消息队列", groupId: "messaging", zhDesc: "Kafka broker 对客户端提供服务的默认端口。", enDesc: "Default port where a Kafka broker serves clients." },
  { port: 9200, protocol: "TCP", service: "Elasticsearch HTTP", zh: "Elasticsearch 接口", groupId: "database", zhDesc: "Elasticsearch 与 OpenSearch 的 HTTP 接口默认端口。", enDesc: "Default HTTP port for Elasticsearch and OpenSearch." },
  { port: 9300, protocol: "TCP", service: "Elasticsearch Transport", zh: "Elasticsearch 节点通信", groupId: "database", zhDesc: "Elasticsearch 集群节点之间通信的端口。", enDesc: "Port used for communication between Elasticsearch cluster nodes." },
  { port: 11211, protocol: "TCP+UDP", service: "Memcached", zh: "Memcached 缓存", groupId: "database", zhDesc: "Memcached 的默认端口，未授权访问风险较高。", enDesc: "Default Memcached port; unauthenticated access is a common security risk." },
  { port: 15672, protocol: "TCP", service: "RabbitMQ Management", zh: "RabbitMQ 管理界面", groupId: "messaging", zhDesc: "RabbitMQ 管理后台与 HTTP API 的默认端口。", enDesc: "Default port for the RabbitMQ management UI and HTTP API." },
  { port: 27017, protocol: "TCP", service: "MongoDB", zh: "MongoDB 数据库", groupId: "database", zhDesc: "MongoDB 的默认端口，未授权访问风险较高。", enDesc: "Default MongoDB port; unauthenticated access is a common security risk." },
];

export const PORT_GROUPS = GROUPS;

export const PORT_PROTOCOLS = ["TCP", "UDP", "TCP+UDP"];

export const PORT_ENTRIES = ENTRIES;

const GROUP_BY_ID = Object.fromEntries(GROUPS.map((group) => [group.id, group]));

export function getPortGroup(groupId) {
  return GROUP_BY_ID[groupId] || null;
}

export function normalizePortQuery(query) {
  return String(query ?? "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function portSearchText(entry) {
  return [
    String(entry.port),
    entry.protocol,
    entry.service,
    entry.zh,
    entry.zhDesc,
    entry.enDesc,
    entry.groupId,
  ]
    .join(" ")
    .toLowerCase();
}

// TCP+UDP 的条目同时归属 TCP 与 UDP 两种筛选，避免按单一协议筛选时漏掉。
export function portSupportsProtocol(entry, protocol) {
  if (!protocol) {
    return true;
  }
  if (entry.protocol === protocol) {
    return true;
  }
  return entry.protocol === "TCP+UDP" && (protocol === "TCP" || protocol === "UDP");
}

export function filterPorts({ query = "", protocol = "", groupId = "" } = {}) {
  const normalized = normalizePortQuery(query);
  const tokens = normalized ? normalized.split(" ") : [];
  return ENTRIES.filter((entry) => {
    if (groupId && entry.groupId !== groupId) {
      return false;
    }
    if (!portSupportsProtocol(entry, protocol)) {
      return false;
    }
    if (!tokens.length) {
      return true;
    }
    const haystack = portSearchText(entry);
    return tokens.every((token) => haystack.includes(token));
  });
}

export function sortPorts(entries, { by = "port", order = "asc" } = {}) {
  const direction = order === "desc" ? -1 : 1;
  return [...entries].sort((left, right) => {
    if (by === "service") {
      const result = left.service.localeCompare(right.service, "en", { sensitivity: "base" });
      return result === 0 ? (left.port - right.port) * direction : result * direction;
    }
    if (by === "protocol") {
      const result = left.protocol.localeCompare(right.protocol, "en");
      return result === 0 ? (left.port - right.port) * direction : result * direction;
    }
    return (left.port - right.port) * direction;
  });
}

export function groupPorts(entries) {
  return GROUPS.map((group) => ({
    group,
    items: entries.filter((entry) => entry.groupId === group.id),
  })).filter((section) => section.items.length > 0);
}

export function findPort(port) {
  const value = Number(String(port ?? "").trim());
  if (!Number.isInteger(value) || value <= 0) {
    return null;
  }
  return ENTRIES.find((entry) => entry.port === value) || null;
}

export function portCopyText(entry) {
  return `${entry.port} ${entry.protocol} ${entry.service}`;
}
