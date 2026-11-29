import { CONTACT_CONTENT } from "./legal.js";
import { DEFAULT_SITE_URL, SITE_NAME, SITE_NAME_EN } from "./site.js";

export const FRIEND_LINKS = [
  {
    url: "https://go2-ai.com/",
    domain: "go2-ai.com",
    name: { zh: "AI 简报", en: "AI Brief" },
    description: {
      zh: "整理 AI 模型、编程 Agent 与 API 平台动态，提供中英文摘要和原始来源。",
      en: "Updates on AI models, coding agents and API platforms, with bilingual summaries and original sources.",
    },
  },
  {
    url: "https://toolshu.com/",
    domain: "toolshu.com",
    name: { zh: "土薯在线工具", en: "Toolshu" },
    description: {
      zh: "提供编程开发、办公学习、图片、音视频与生活计算等在线工具。",
      en: "Online tools for development, office tasks, images, audio, video and everyday calculations.",
    },
  },
  {
    url: "https://aitujian.cn/",
    domain: "aitujian.cn",
    name: { zh: "AI图鉴", en: "AI Tujian" },
    description: {
      zh: "按写作、编程、设计与办公等场景整理 AI 工具、开源项目和资讯。",
      en: "AI tools, open-source projects and news organized around writing, coding, design and office tasks.",
    },
  },
  {
    url: "https://www.onetts.com/",
    domain: "onetts.com",
    name: { zh: "通塔师AI导航", en: "Onetts AI Directory" },
    description: {
      zh: "收录 AI 绘画、写作、聊天、编程、视频与语音工具及相关资源。",
      en: "A directory of AI tools and resources for images, writing, chat, coding, video and speech.",
    },
  },
  {
    url: "https://ggeo.ai/",
    domain: "ggeo.ai",
    name: { zh: "ggeo.ai", en: "ggeo.ai" },
    description: {
      zh: "收录与对比 GEO 工具，涵盖 AI 搜索可见度、引用追踪、提示词监测、内容优化与 AI 流量。",
      en: "Discover and compare GEO tools for AI search visibility, citation tracking, prompt monitoring, content optimization and AI traffic.",
    },
  },
  {
    url: "https://viesearch.com/",
    domain: "viesearch.com",
    preserveReferrer: true,
    name: { zh: "Viesearch", en: "Viesearch" },
    description: {
      zh: "人工精选的社区驱动搜索引擎与网站目录，收录高质量网站、工具与在线资源。",
      en: "A human-curated, community-powered search engine and web directory indexing quality websites and resources.",
    },
  },
];

const CONTENT = {
  zh: {
    intro: "发现与开发、效率和 AI 相关的实用网站，也欢迎有原创内容的站点交流合作。",
    directoryTitle: "友好站点",
    applicationTitle: "申请友情链接",
    applicationIntro: "我们免费接受友链申请，优先考虑与本站用户相关的开发工具、效率工具和 AI 资讯网站。申请由人工审核。",
    criteria: [
      "网站可正常访问，使用 HTTPS，内容真实且持续维护。",
      "提供实用工具或原创内容，适合开发者与内容工作者。",
      "如希望互相链接，请在申请中附上已添加本站链接的页面地址。",
    ],
    detailsTitle: "本站链接资料",
    labels: { name: "网站名称", url: "网站地址", description: "网站简介" },
    siteName: SITE_NAME,
    siteDescription: "免费的在线工具箱，提供 JSON、编码、文本、图片、音视频与网络等实用工具。",
    contactText: "请发送网站名称、网址、简介和回链页面地址至：",
    contactLabel: "邮件申请友链",
  },
  en: {
    intro: "Explore useful websites for development, productivity and AI. We welcome collaboration with sites that publish original content.",
    directoryTitle: "Featured websites",
    applicationTitle: "Suggest your website",
    applicationIntro: "Link applications are free and reviewed manually. We prioritize developer tools, productivity resources and AI news relevant to our visitors.",
    criteria: [
      "Your website is accessible over HTTPS, has authentic content and is actively maintained.",
      "It offers useful tools or original content for developers and content creators.",
      "For a reciprocal link, include the address of the page linking to UTool in your application.",
    ],
    detailsTitle: "Our website details",
    labels: { name: "Website name", url: "Website URL", description: "Description" },
    siteName: SITE_NAME_EN,
    siteDescription: "Free online tools for JSON, encoding, text, images, audio, video and network tasks.",
    contactText: "Email your website name, URL, description and the page linking to us to:",
    contactLabel: "Apply by email",
  },
};

export function getFriendsContent(language) {
  const email = CONTACT_CONTENT[language].channels.find((channel) => channel.href.startsWith("mailto:"));
  return {
    ...CONTENT[language],
    siteUrl: `${DEFAULT_SITE_URL.replace(/\/+$/, "")}/`,
    email,
  };
}
