# 在线工具箱

基于 React 18 和 Vite 5 的多页面静态站点。项目面向浏览器本地运行的在线工具场景，生产构建后输出为可直接部署的静态文件。

## 技术栈

- React 18
- Vite 5
- 多页面静态构建

## 环境要求

- Node.js 18 及以上
- npm 9 及以上

## 安装依赖

```bash
npm ci
```

如果只是本地临时开发，也可以使用：

```bash
npm install
```

## 本地开发

启动开发环境：

```bash
npm run dev
```

说明：

- `npm run dev` 会先执行 `scripts/generate-route-pages.mjs`
- 该脚本会自动生成首页、工具详情页、说明页对应的 `index.html`
- 同时会刷新 `public/robots.txt`、`public/sitemap.xml` 和 `public/favicon.svg`

默认情况下，Vite 会输出本地访问地址，按终端提示打开即可。

## 首页语言选择

- 初次加载默认首页 `/` 时，优先使用已保存的手动语言选择；否则按浏览器首选语言决定：简体或繁体中文显示现有简体中文版，其他语言或读取失败显示英文版。
- 直接打开 `/en/`、工具页和说明页时遵从 URL。站内导航与前进后退不会重新触发自动选择。
- 手动切换立即生效，只有允许偏好存储后才长期保存。访问页面和自动选语不会覆盖手动选择；旧版仅记录页面语言的值不作为手动偏好使用。
- 自动进入英文首页时保留查询参数与片段。JavaScript 不可用时仍展示 URL 对应的静态页面。

完整规则和场景见 [首页语言选择设计](docs/language-selection-design.md)。选语回归检查：`node --test tests/language-selection.test.mjs`。

## 本地 SQL、Cron 与文件哈希工具

- SQL 格式化：`/tools/sql-formatter/`，支持 MySQL、PostgreSQL、SQLite、高亮与行号、查找替换、按方言语法检测及错误定位、应用结果与撤销、空格/Tab 缩进、关键字大小写、复制和下载。Shift + Alt + F 格式化，Ctrl/Cmd + Enter 检测，Ctrl/Cmd + F 查找替换。检测不验证表、字段或执行结果。
- Cron 表达式：`/tools/cron-expression/`，区分 Unix 五字段与 Quartz 六/七字段，可编辑字段、选择模板和时区、预览未来执行时间。
- 文件哈希校验：`/tools/file-hash/`，对文件原始字节分块计算 MD5、SHA-1、SHA-256、SHA-512，支持进度、取消和摘要比对。

以上页面均有 `/en/` 英文版本，核心计算在浏览器 Worker 中完成。范围与验收记录见 [工具补齐记录](docs/bejson-tool-selection-2026-10-17.md) 与 [SQL 编辑器升级记录](docs/sql-editor-upgrade-2026-10-17.md)。核心逻辑测试命令为 `node --test tests/local-tools.test.mjs tests/sql-syntax.test.mjs`。

## 生产构建

直接构建：

```bash
npm run build
```

如果部署域名不是 `https://utool.top`，构建时必须显式传入 `SITE_URL`，否则生成的 `canonical`、`robots.txt` 和 `sitemap.xml` 会继续使用默认域名：

```bash
SITE_URL=https://your-domain.com npm run build
```

构建产物位于：

```bash
dist/
```

构建完成后，`dist/` 中会包含：

- 首页 `dist/index.html`
- 各静态页面，例如 `dist/privacy-policy/index.html`
- 各工具页面，例如 `dist/tools/json-formatter/index.html`
- OAuth 本地回调桥接页 `dist/oauth/callback/index.html`
- 静态资源 `dist/assets/*`
- SEO 文件 `dist/robots.txt`、`dist/sitemap.xml`
- IndexNow 验证文件 `dist/9ab3844e7aa243b78de7820e7c9762bb.txt`

## OAuth 本地回调桥接路由

部分平台要求 OAuth callback URL 必须是 HTTPS 地址。项目提供了一个静态桥接页，用线上 HTTPS 域名接收平台回调，再把浏览器重定向到本机服务：

```text
https://utool.top/oauth/callback/?platform=x&code=...&state=...
```

会跳转到：

```text
http://127.0.0.1:8080/api/oauth/x/callback?platform=x&code=...&state=...
```

其中 `platform` 对应本地接口路径中的平台名。桥接页会原样保留查询参数，适合在平台后台配置为 OAuth callback URL。

如果静态托管或 CDN 已配置 fallback/rewrite，让 `/oauth/callback/x/` 也能命中 `oauth/callback/index.html`，也可以使用路径形式：

```text
https://utool.top/oauth/callback/x/?code=...&state=...
```

没有额外 rewrite 配置时，推荐使用 `?platform=x` 形式。

## IndexNow

项目已按 IndexNow 要求集成主动推送能力：

- API key: `9ab3844e7aa243b78de7820e7c9762bb`
- key 文件: `/9ab3844e7aa243b78de7820e7c9762bb.txt`
- URL 来源: 构建后的 `dist/sitemap.xml`，如果不存在则读取 `public/sitemap.xml`
- 变更判断: 基于页面 HTML 内容 hash，对比 `.indexnow-manifest.json`
- 提交接口: `https://api.indexnow.org/indexnow`

部署完成并确认 key 文件已可通过正式域名访问后，再提交 URL。首次运行没有 manifest 时会提交 sitemap 中的全部 URL；提交成功后会写入 `.indexnow-manifest.json`，后续只提交新增、内容变化或从 sitemap 中移除的 URL：

```bash
SITE_URL=https://utool.top npm run indexnow:submit
```

提交前可以先检查请求内容，不会真实调用 IndexNow：

```bash
SITE_URL=https://utool.top npm run indexnow:dry-run
```

如果 CI/CD 每次使用全新工作区，需要缓存或回传 `.indexnow-manifest.json`，否则脚本无法知道上次提交时的页面 hash，会按首次运行处理。也可以指定 manifest 路径：

```bash
SITE_URL=https://utool.top npm run indexnow:submit -- --manifest=/path/to/.indexnow-manifest.json
```

如果需要换 key，必须同时更新：

- `public/<key>.txt`
- `scripts/submit-indexnow.mjs` 中的默认 `INDEXNOW_KEY`

也可以临时通过环境变量覆盖：

```bash
INDEXNOW_KEY=your-key SITE_URL=https://utool.top npm run indexnow:submit
```

## 本地预览生产包

```bash
npm run preview
```

如果需要局域网访问，可使用：

```bash
npm run preview -- --host 0.0.0.0 --port 4173
```

## 部署方式

这是一个纯静态站点，部署时只需要发布 `dist/` 目录。

### 本项目编译与发布流程

源码仓库为 `/Users/Shared/figma/utool-src-codex`，发布仓库为 `/Users/Shared/figma/utool-build`。先执行 `npm run build`，编译成功后将 `dist/` 内容复制到发布仓库，再提交并推送到 `origin/master`：

```bash
cd /Users/Shared/figma/utool-src-codex && \
npm run build && \
cp -R /Users/Shared/figma/utool-src-codex/dist/* /Users/Shared/figma/utool-build/ && \
cd /Users/Shared/figma/utool-build/ && \
git add . && \
git commit -m "发布：简述本次改动" && \
git push origin master
```

将提交说明替换为本次实际发布内容。`git commit` 使用 `-m` 参数；复制步骤保留发布目录中已有的其他文件。此流程同时记录在项目记忆 `AGENTS.md` 中，用户要求发布时按此执行。

### 其他部署目标

适合的部署目标包括：

- Nginx
- OSS / COS / S3 + CDN
- Vercel
- Netlify
- 任意支持静态文件托管的平台

### 方案一：部署到 Nginx

将 `dist/` 内容上传到站点根目录，例如 `/var/www/online-toolbox`。

示例配置：

```nginx
server {
    listen 80;
    server_name your-domain.com;

    root /var/www/online-toolbox;
    index index.html;

    location / {
        try_files $uri $uri/ =404;
    }
}
```

更新流程：

```bash
npm ci
SITE_URL=https://your-domain.com npm run build
```

然后把 `dist/` 下文件同步到服务器站点目录即可。

如果本次部署包含页面新增、更新或删除，线上文件同步完成后执行：

```bash
SITE_URL=https://your-domain.com npm run indexnow:submit
```

### 方案二：部署到静态托管平台

如果使用 Vercel、Netlify、Cloudflare Pages 一类平台，可以直接按下面配置：

- Install Command: `npm ci`
- Build Command: `SITE_URL=https://your-domain.com npm run build`
- Output Directory: `dist`

如果平台已固定生产域名，也可以把 `SITE_URL` 写到该平台的构建环境变量中。

## 部署注意事项

### 1. 当前默认按根路径部署

构建结果中的资源引用使用绝对路径，例如 `/assets/...`、`/favicon.svg`。这意味着当前配置默认要求站点部署在域名根路径：

- 正确：`https://your-domain.com/`
- 不建议直接部署：`https://your-domain.com/some-sub-path/`

如果后续要部署到子目录，需要同时调整：

- `vite.config.js` 中的 `base`
- `scripts/generate-route-pages.mjs` 中模板里引用的静态资源路径
- 相关 SEO 链接生成逻辑

### 2. SEO 域名在构建时确定

以下内容在构建阶段生成：

- 页面 `canonical`
- Open Graph URL
- `robots.txt`
- `sitemap.xml`

所以正式环境构建时，建议始终带上正确的 `SITE_URL`。

### 3. 构建前会自动重新生成页面

`build` 和 `dev` 都会先执行：

```bash
npm run generate:routes
```

一般不需要手动执行；只有在你想单独刷新静态页面骨架时，才需要单独运行这个命令。

## SEO 规则

后续修改页面 SEO、JSON-LD 或静态路由生成逻辑时，必须遵守下面这些规则，避免再次出现 `FAQPage` 重复和 Search Console 噪音问题。

### 1. FAQ 内容和 FAQ schema 分开管理

- 页面里可以保留对用户可见的 FAQ 文案。
- 不允许因为页面上有 FAQ 区块，就默认输出 `FAQPage` 结构化数据。
- 当前仓库的工具页默认 `faqSchema: false`，只有明确评估后才允许显式开启。

### 2. 同一页面的结构化数据只能有一份

- 静态生成的 JSON-LD 和运行时更新的 JSON-LD 不能重复叠加。
- `scripts/generate-route-pages.mjs` 生成的 `application/ld+json` 必须带 `data-seo-managed`。
- `src/lib/seo.js` 中运行时更新 head 时，必须先清理旧的受管节点，再插入新的节点。

### 3. 只在确实需要时输出 schema

- 工具页默认保留 `SoftwareApplication` 和 `BreadcrumbList`。
- `FAQPage` 只能用于明确批准的页面，不能全站批量套模板。
- 如果 FAQ 文案在多个工具页高度复用，不要给这些页面加 `FAQPage`。

### 4. 校验以最终渲染 DOM 为准

- 不能只检查生成后的静态 HTML。
- 每次改 SEO 逻辑后，都要检查浏览器渲染后的 `document.head`。
- 至少确认当前页和一次前端路由切换后，`script[type="application/ld+json"]` 的数量和类型都正确，没有重复残留。

### 5. 改动后的最低验证要求

- 运行 `npm run build`
- 抽查目标页面生成产物中的 JSON-LD
- 在浏览器里打开目标页面，确认最终 head 中没有重复 schema
- 如果涉及 FAQ，确认工具页默认不再输出 `FAQPage`

## 常用命令

```bash
npm ci
npm run dev
SITE_URL=https://your-domain.com npm run build
npm run preview
```

## 相关文件

- `package.json`: 构建和开发脚本
- `vite.config.js`: Vite 多页面构建入口配置
- `scripts/generate-route-pages.mjs`: 静态页面、站点地图、robots 文件生成逻辑
- `oauth/callback/index.html`: OAuth HTTPS 到本机 callback 的静态桥接页
- `src/lib/site.js`: 默认站点信息与默认域名
- `src/lib/seo.js`: 路由与 SEO 元数据生成逻辑
- `AGENTS.md`: 项目记忆与编译发布流程
