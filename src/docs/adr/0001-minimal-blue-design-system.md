---
status: accepted
---

# 全站采用原生 CSS 语义化 Design Tokens 与系统字体栈（极简双栏·克制科技蓝）

为了在不改变现有主体布局结构、不增加外部资源请求（保护 LCP 与 268+ 静态页 SEO/GEO 基线）的前提下提升全站视觉统一性与可维护性，我们决定继续采用原生 CSS 语义化变量体系（`styles.css` + `styles/dark-mode.css`）和纯系统字体栈，不引入 Tailwind、外部 UI 组件库或 Web 字体。

## Considered Options

- 引入 Tailwind CSS 或第三方组件库重构全站样式
- 引入自定义 Web 字体提升排版表现
- 继续使用原生 CSS 变量体系 + 系统字体栈，通过语义化 Tokens 与轻重层级控制视觉秩序

## Consequences

- 零运行时依赖与额外网络请求，保持首屏 LCP 与极低 CLS，所有静态路由 HTML 与 SEO 结构保持原样。
- 桌面端工具工作区以 `calc(100svh - 120px)` 为最低高度铺满首屏并随内容自动向下伸展，将 SEO/GEO 说明文档自然置于首屏视口下方，兼顾交互专注度与爬虫/读者完整可见性。
- 浅色/深色模式切换通过 `data-color-mode` 驱动，持久化存储纳入 `STORAGE_KEYS.colorMode`（`preferences` 分类），严格遵守现有 Cookie 同意与清理策略。
