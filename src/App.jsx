import { useEffect, useMemo, useState } from "react";
import {
  Search,
  PanelLeftClose,
  PanelLeftOpen,
  Globe,
  Maximize2,
  Minimize2,
  ChevronDown,
  ChevronRight,
  FileJson,
  Code2,
  ArrowUpDown,
  FileCode,
  FileText,
  Binary,
  Link,
  Type,
  SquareCheck,
  GitCompare,
  Shield,
  Hash,
  Key,
  Fingerprint,
  QrCode,
  Sparkles,
  Shuffle,
  Minus,
  ArrowUpAZ,
  ArrowLeftRight,
  Clock,
  Calculator,
  HardDrive,
  Crop,
  Grid3x3,
  RotateCw,
  FlipHorizontal,
  AudioLines,
  Clapperboard,
  Pen,
  Pipette,
  Image as ImageIcon,
  Dices,
  TrendingUp,
  Sigma,
  Network,
  Palette,
  Mail,
  FileWarning,
  Lock,
  Cookie,
} from "lucide-react";
import { Logo } from "./components/Logo";
import {
  Modal,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ArticleSection,
  Input,
} from "./components/ui";
import { ToastProvider } from "./components/toast";
import { CATEGORIES, CATEGORY_BY_ID, ALL_TOOLS } from "./lib/catalog";
import { CONTACT_CONTENT, DISCLAIMER_CONTENT, PRIVACY_CONTENT } from "./lib/legal";
import {
  applyMeta,
  buildPathForPage,
  buildPathForRoute,
  buildPathForTool,
  resolveRoute,
} from "./lib/seo";
import { SITE_NAME, SITE_NAME_EN, STORAGE_KEYS } from "./lib/site";
import { JsonTools } from "./tools/JsonTools";
import { EncodingTools } from "./tools/EncodingTools";
import { TextTools } from "./tools/TextTools";
import { CryptoTools } from "./tools/CryptoTools";
import { GeneratorTools } from "./tools/GeneratorTools";
import { ConverterTools } from "./tools/ConverterTools";
import { CalculationTools } from "./tools/CalculationTools";
import { ImageTools } from "./tools/ImageTools";
import { MathTools } from "./tools/MathTools";
import { NetworkTools } from "./tools/NetworkTools";
import { ColorTools } from "./tools/ColorTools";
import { FibonacciTool } from "./tools/FibonacciTool";
import { MediaTools } from "./tools/MediaTools";

const HOME_TOOL_ID = "json";

const CATEGORY_ICONS = {
  "data-json": FileJson,
  encoding: Binary,
  security: Shield,
  "text-docs": Type,
  numeric: ArrowLeftRight,
  "math-random": Sigma,
  "image-canvas": ImageIcon,
  "media-audio": Clapperboard,
  "network-debug": Globe,
  "color-design": Palette,
};

const PAGE_ICONS = {
  privacy: Lock,
  disclaimer: FileWarning,
  contact: Mail,
};

const TOOL_ICONS = {
  json: FileJson,
  "json-editor": Pen,
  "json-sort": ArrowUpDown,
  "json-diff": GitCompare,
  "json-xml": FileCode,
  "json-csv": FileText,
  "json-yaml": FileCode,
  "json-java": Code2,
  "json-ts": Code2,
  "json-python": Code2,
  "json-go": Code2,
  jwt: Lock,
  base64: Binary,
  base32: Binary,
  url: Link,
  unicode: Type,
  "html-entity": Code2,
  "text-diff": GitCompare,
  "text-reverse": ArrowLeftRight,
  "text-shuffle": Shuffle,
  "text-lines": Minus,
  "text-dedup": SquareCheck,
  "text-sort": ArrowUpAZ,
  regex: Code2,
  "word-count": FileText,
  "case-convert": Type,
  markdown: FileText,
  "markdown-to-pdf": FileText,
  "markdown-to-word": FileText,
  "word-to-pdf": FileText,
  "invisible-chars": FileText,
  "ascii-converter": Type,
  hash: Hash,
  md5: Lock,
  "aes-des": Shield,
  password: Key,
  uuid: Fingerprint,
  qrcode: QrCode,
  color: Palette,
  "rgb-hex": Palette,
  timestamp: Clock,
  "unix-time": Clock,
  "base-convert": Binary,
  "image-base64": ImageIcon,
  "storage-converter": HardDrive,
  "binary-calc": Calculator,
  "hex-calc": Calculator,
  "octal-calc": Calculator,
  "complement-calc": Binary,
  "scientific-notation": Calculator,
  "gray-code": Binary,
  "basic-calculator": Calculator,
  "image-convert": ArrowLeftRight,
  "image-to-pdf": FileText,
  "pdf-to-image": ImageIcon,
  "image-crop": Crop,
  "nine-grid": Grid3x3,
  "text-to-image": Type,
  "image-resize": Maximize2,
  "image-rotate": RotateCw,
  "image-flip": FlipHorizontal,
  "video-mp3": AudioLines,
  "placeholder-image": ImageIcon,
  "drawing-board": Pen,
  "color-picker": Pipette,
  "pi-calculator": Calculator,
  "gcd-lcm": Hash,
  bitwise: Binary,
  "random-generator": Dices,
  "prime-generator": Hash,
  fibonacci: TrendingUp,
  variance: Calculator,
  "ip-generator": Network,
  "ua-generator": Globe,
  "mac-generator": Network,
  "url-parser": Link,
  "cookie-formatter": Cookie,
  "header-formatter": FileText,
  "ip-info": Globe,
  "hex-hsv": Palette,
  "rgb-hsv": Palette,
  "rgb-cmyk": Palette,
  "hex-cmyk": Palette,
  "hsv-cmyk": Palette,
  "invert-color": Palette,
  "gradient-generator": Palette,
};

function getStoredValue(key, fallback) {
  if (typeof window === "undefined") {
    return fallback;
  }
  const value = window.localStorage.getItem(key);
  if (value === null) {
    return fallback;
  }
  return value;
}

function isCompactViewport() {
  return typeof window !== "undefined" && window.innerWidth <= 760;
}

function getToolIcon(tool) {
  return TOOL_ICONS[tool.id] || CATEGORY_ICONS[tool.categoryId] || FileText;
}

function ToolRenderer({ tool, language }) {
  const props = { tool, language };
  if (tool.id === "fibonacci") {
    return <FibonacciTool {...props} />;
  }
  const rendererId = tool.rendererId || tool.categoryId;
  if (rendererId === "json") {
    return <JsonTools {...props} />;
  }
  if (rendererId === "encoding") {
    return <EncodingTools {...props} />;
  }
  if (rendererId === "text") {
    return <TextTools {...props} />;
  }
  if (rendererId === "crypto") {
    return <CryptoTools {...props} />;
  }
  if (rendererId === "generators") {
    return <GeneratorTools {...props} />;
  }
  if (rendererId === "converters") {
    return <ConverterTools {...props} />;
  }
  if (rendererId === "calculation") {
    return <CalculationTools {...props} />;
  }
  if (rendererId === "image") {
    return <ImageTools {...props} />;
  }
  if (rendererId === "media") {
    return <MediaTools {...props} />;
  }
  if (rendererId === "math") {
    return <MathTools {...props} />;
  }
  if (rendererId === "network") {
    return <NetworkTools {...props} />;
  }
  if (rendererId === "colors") {
    return <ColorTools {...props} />;
  }
  return null;
}

function LegalPage({ title, description, sections }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="legal-content">
        {sections.map((section) => (
          <section key={section.title}>
            <h2>{section.title}</h2>
            {section.paragraphs?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            {section.bullets?.length ? (
              <ul>
                {section.bullets.map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}
      </CardContent>
    </Card>
  );
}

function ContactPage({ language }) {
  const content = CONTACT_CONTENT[language];
  return (
    <Card>
      <CardHeader>
        <CardTitle>{content.title}</CardTitle>
        <CardDescription>{content.description}</CardDescription>
      </CardHeader>
      <CardContent className="tool-seo">
        <div className="contact-grid">
          {content.channels.map((channel) => (
            <article className="contact-card" key={channel.title}>
              <h3>{channel.title}</h3>
              <p>{channel.text}</p>
              <p>
                <a href={channel.href} target={channel.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer">
                  {channel.label}
                </a>
              </p>
            </article>
          ))}
        </div>
        <ArticleSection title={language === "en" ? "FAQ" : "常见问题"}>
          <ul>
            {content.faq.map(([question, answer]) => (
              <li key={question}>
                <strong>{question}</strong>
                <div>{answer}</div>
              </li>
            ))}
          </ul>
        </ArticleSection>
      </CardContent>
    </Card>
  );
}

function MainContent({ route, language, onNavigate, immersiveMode }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const defaultHomeTool = ALL_TOOLS.find((tool) => tool.id === HOME_TOOL_ID) || ALL_TOOLS[0];

  if (route.type === "home") {
    return (
      <div className="tool-workspace">
        <ToolRenderer tool={defaultHomeTool} language={language} />
      </div>
    );
  }

  if (route.type === "page") {
    if (route.page.id === "privacy") {
      return (
        <LegalPage
          title={route.page.title[language]}
          description={route.page.description[language]}
          sections={PRIVACY_CONTENT[language]}
        />
      );
    }
    if (route.page.id === "disclaimer") {
      return (
        <LegalPage
          title={route.page.title[language]}
          description={route.page.description[language]}
          sections={DISCLAIMER_CONTENT[language]}
        />
      );
    }
    if (route.page.id === "contact") {
      return <ContactPage language={language} />;
    }
  }

  if (route.type === "tool") {
    return (
      <div className="tool-workspace">
        <ToolRenderer key={route.tool.id} tool={route.tool} language={language} />
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>404</CardTitle>
        <CardDescription>{t("页面不存在，请返回首页或搜索工具。", "The page could not be found. Return home or search for a tool.")}</CardDescription>
      </CardHeader>
      <CardContent>
        <Button onClick={() => onNavigate(buildPathForPage("home", language))}>
          {t("返回首页", "Back to home")}
        </Button>
      </CardContent>
    </Card>
  );
}

function AppInner() {
  const defaultHomeTool = ALL_TOOLS.find((tool) => tool.id === HOME_TOOL_ID) || ALL_TOOLS[0];
  const initialRoute = resolveRoute(window.location.pathname);
  const [route, setRoute] = useState(initialRoute);
  const [language, setLanguage] = useState(initialRoute.language);
  const [sidebarOpen, setSidebarOpen] = useState(() => !isCompactViewport());
  const [search, setSearch] = useState("");
  const [mobileSearch, setMobileSearch] = useState(false);
  const [immersiveMode, setImmersiveMode] = useState(() => getStoredValue(STORAGE_KEYS.immersive, "false") === "true");
  const [openCategory, setOpenCategory] = useState(route.type === "tool" ? route.tool.categoryId : defaultHomeTool.categoryId);

  useEffect(() => {
    function syncRoute(pathname) {
      const nextRoute = resolveRoute(pathname);
      setRoute(nextRoute);
      setLanguage(nextRoute.language);
    }

    function handlePopState() {
      syncRoute(window.location.pathname);
    }
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    let compact = isCompactViewport();

    function handleResize() {
      const nextCompact = isCompactViewport();
      if (nextCompact !== compact) {
        compact = nextCompact;
        setSidebarOpen(!nextCompact);
      }
    }

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (route.type === "tool") {
      setOpenCategory(route.tool.categoryId);
    } else if (route.type === "home") {
      setOpenCategory(defaultHomeTool.categoryId);
    }
    applyMeta(route, language);
  }, [defaultHomeTool.categoryId, route, language]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.language, language);
  }, [language]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.immersive, String(immersiveMode));
  }, [immersiveMode]);

  useEffect(() => {
    function handleKeyDown(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setMobileSearch(true);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const searchResults = useMemo(() => {
    if (!search.trim()) {
      return ALL_TOOLS.slice(0, 18);
    }
    const keyword = search.trim().toLowerCase();
    return ALL_TOOLS.filter((tool) => {
      const category = CATEGORY_BY_ID[tool.categoryId];
      return (
        tool.name.zh.toLowerCase().includes(keyword) ||
        tool.name.en.toLowerCase().includes(keyword) ||
        tool.slug.toLowerCase().includes(keyword) ||
        category?.name.zh.toLowerCase().includes(keyword) ||
        category?.name.en.toLowerCase().includes(keyword) ||
        tool.tags?.some((tag) => tag.toLowerCase().includes(keyword))
      );
    }).slice(0, 18);
  }, [search]);

  const activeWorkspaceTool = route.type === "tool" ? route.tool : route.type === "home" ? defaultHomeTool : null;

  function navigate(path) {
    const target = path.endsWith("/") || path === "/" ? path : `${path}/`;
    const nextRoute = resolveRoute(target);
    const currentPath = resolveRoute(window.location.pathname).pathname;
    if (currentPath === nextRoute.pathname) {
      return;
    }
    window.history.pushState({}, "", target);
    setRoute(nextRoute);
    setLanguage(nextRoute.language);
    window.scrollTo({ top: 0, behavior: "smooth" });
    setSearch("");
    setMobileSearch(false);
    if (isCompactViewport()) {
      setSidebarOpen(false);
    }
  }

  function toggleLanguage() {
    const nextLanguage = language === "en" ? "zh" : "en";
    navigate(buildPathForRoute(route, nextLanguage));
  }

  const currentTitle = activeWorkspaceTool
    ? activeWorkspaceTool.name[language]
    : route.type === "page"
      ? route.page.title[language]
      : "404";
  const isEnglish = language === "en";
  const immersiveToggleTitle = language === "en" ? "Exit immersive mode" : "退出沉浸模式";
  const CurrentIcon = activeWorkspaceTool
    ? getToolIcon(activeWorkspaceTool)
    : route.type === "page"
      ? PAGE_ICONS[route.page.id] || FileText
      : FileText;
  return (
    <div className="app-shell">
      {!immersiveMode ? (
        <header className="site-header">
          <div className="site-header__inner">
            <div className="site-brand">
              <Button
                variant="ghost"
                size="icon"
                className="header-icon-button"
                onClick={() => setSidebarOpen((value) => !value)}
                title={language === "en" ? (sidebarOpen ? "Hide sidebar" : "Show sidebar") : (sidebarOpen ? "隐藏侧边栏" : "显示侧边栏")}
              >
                {sidebarOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
              </Button>
              <button
                type="button"
                className="site-brand__home"
                onClick={() => navigate(buildPathForPage("home", language))}
                aria-label={language === "en" ? "Go to home page" : "返回首页"}
              >
                <Logo />
                <div className="site-brand__text">
                  <h1>{language === "en" ? SITE_NAME_EN : SITE_NAME}</h1>
                </div>
              </button>
            </div>
            <div className="header-search">
              <Button className="search-trigger" variant="outline" onClick={() => setMobileSearch(true)}>
                <Search size={16} />
                <span>{language === "en" ? "Search tools..." : "搜索工具..."}</span>
              </Button>
            </div>
            <div className="header-actions">
              <Button
                className="mobile-only header-icon-button"
                variant="ghost"
                size="icon"
                onClick={() => setMobileSearch(true)}
                title={language === "en" ? "Search tools" : "搜索工具"}
              >
                <Search size={16} />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="header-icon-button"
                onClick={() => setImmersiveMode(true)}
                title={language === "en" ? "Immersive mode" : "沉浸模式"}
              >
                <Maximize2 size={18} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="header-language-toggle"
                onClick={toggleLanguage}
                title={isEnglish ? "切换为简体中文" : "Switch to English"}
                aria-label={
                  isEnglish
                    ? "Current language: English. Switch to Simplified Chinese."
                    : "当前语言：简体中文。点击切换为英文。"
                }
              >
                <span
                  className={`header-language-toggle__option ${!isEnglish ? "header-language-toggle__option--active" : ""}`.trim()}
                >
                  中
                </span>
                <span
                  className={`header-language-toggle__option ${isEnglish ? "header-language-toggle__option--active" : ""}`.trim()}
                >
                  EN
                </span>
              </Button>
            </div>
          </div>
        </header>
      ) : null}

      <div className="content-frame">
        {!immersiveMode ? (
          <aside className={`sidebar ${sidebarOpen ? "" : "sidebar--collapsed"}`}>
            {CATEGORIES.map((category) => {
              const Icon = CATEGORY_ICONS[category.id] || FileText;
              const open = openCategory === category.id;
              return (
                <div className="sidebar__section" key={category.id}>
                  <button
                    type="button"
                    className="sidebar__category"
                    onClick={() => setOpenCategory(open ? "" : category.id)}
                  >
                    <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <Icon size={17} />
                      {category.name[language]}
                    </span>
                    {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                  </button>
                  {open ? (
                    <div className="sidebar__tool-list">
                      {category.tools.map((tool) => {
                        const ToolIcon = getToolIcon(tool);
                        return (
                          <button
                            key={tool.id}
                            type="button"
                            className={`tool-link ${
                              (route.type === "tool" && route.tool.id === tool.id) ||
                              (route.type === "home" && defaultHomeTool.id === tool.id)
                                ? "tool-link--active"
                                : ""
                            }`}
                            onClick={() => navigate(buildPathForTool(tool.id, language))}
                          >
                            <span className="tool-link__label">
                              <ToolIcon size={15} />
                              <span>{tool.name[language]}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </aside>
        ) : null}

        <main className="main-column">
          {route.type === "page" ? (
            immersiveMode ? (
              <div className="page-banner page-banner--immersive">
                <div className="page-banner__title">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setImmersiveMode(false)}
                    title={immersiveToggleTitle}
                  >
                    <Minimize2 size={16} />
                  </Button>
                  <CurrentIcon size={18} />
                  <div className="page-banner__text">
                    <h1>{currentTitle}</h1>
                  </div>
                </div>
              </div>
            ) : (
              <div className="page-banner">
                <div className="page-banner__title">
                  <CurrentIcon size={18} />
                  <div className="page-banner__text">
                    <h1>{currentTitle}</h1>
                  </div>
                </div>
              </div>
            )
          ) : activeWorkspaceTool ? (
            <div className={`page-banner ${immersiveMode ? "page-banner--immersive" : ""} page-banner--tool`.trim()}>
              <div className="page-banner__title">
                {immersiveMode ? (
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setImmersiveMode(false)}
                    title={immersiveToggleTitle}
                  >
                    <Minimize2 size={16} />
                  </Button>
                ) : null}
                <CurrentIcon size={18} />
                <div className="page-banner__text">
                  <h1>{currentTitle}</h1>
                </div>
              </div>
            </div>
          ) : null}
          <MainContent route={route} language={language} onNavigate={navigate} immersiveMode={immersiveMode} />
        </main>
      </div>

      {!immersiveMode ? (
        <footer className="site-footer">
          <div className="site-footer__inner">
            <div className="site-footer__links">
              <button type="button" onClick={() => navigate(buildPathForPage("privacy", language))}>
                {language === "en" ? "Privacy Policy" : "隐私协议"}
              </button>
              <span className="site-footer__separator">|</span>
              <button type="button" onClick={() => navigate(buildPathForPage("disclaimer", language))}>
                {language === "en" ? "Disclaimer" : "免责声明"}
              </button>
              <span className="site-footer__separator">|</span>
              <button type="button" onClick={() => navigate(buildPathForPage("contact", language))}>
                {language === "en" ? "Contact Us" : "联系我们"}
              </button>
            </div>
            <div>{language === "en" ? `© 2026 ${SITE_NAME_EN}` : `© 2026 ${SITE_NAME}`}</div>
          </div>
        </footer>
      ) : null}

      <Modal open={mobileSearch} onClose={() => setMobileSearch(false)} title={language === "en" ? "Search tools" : "搜索工具"}>
        <FieldSearch value={search} onChange={setSearch} language={language} />
        <div className="search-dialog__list">
          {searchResults.length ? (
            searchResults.map((tool) => (
              (() => {
                const ToolIcon = getToolIcon(tool);
                return (
                  <button
                    type="button"
                    key={tool.id}
                    className="search-result"
                    onClick={() => navigate(buildPathForTool(tool.id, language))}
                  >
                    <span className="search-result__title">
                      <ToolIcon size={15} />
                      <strong>{tool.name[language]}</strong>
                    </span>
                    <span className="search-result__meta">
                      {CATEGORY_BY_ID[tool.categoryId]?.name[language]}
                    </span>
                  </button>
                );
              })()
            ))
          ) : (
            <div className="empty-state">
              <h3>{language === "en" ? "No tools found" : "未找到相关工具"}</h3>
              <p>{language === "en" ? "Try another keyword." : "换个关键词试试。"}</p>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}

function FieldSearch({ value, onChange, language }) {
  return (
    <Input
      autoFocus
      spellCheck={false}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={language === "en" ? "Search tools..." : "搜索工具..."}
    />
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AppInner />
    </ToastProvider>
  );
}
