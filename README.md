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
- 静态资源 `dist/assets/*`
- SEO 文件 `dist/robots.txt`、`dist/sitemap.xml`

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
- `src/lib/site.js`: 默认站点信息与默认域名
- `src/lib/seo.js`: 路由与 SEO 元数据生成逻辑
