# SEO / GEO 实施与验收记录

日期：2026-09-30。实施来源：用户确认的第一批调整方案。本文记录源码实施与本地验收；提交、发布及线上验证按后续授权执行。

## 已实施

- 工具标题使用目录中的 metaTitle，不再填充通用长度后缀；description 与正文删除重复、空泛模板。普通工具保留基本步骤，内容深化需按实际需求继续分批推进。
- MongoDB、XML、User Agent、Pi、PlantUML 的中英文页共享可复现示例、操作步骤、限制和官方参考。重点内容标注本次真实核对日期；没有给全部 sitemap 刷 lastmod。
- 首页突出五个重点工具，保留全部 94 个工具的可访问链接，说明 UTool 与 U途工具的品牌关系。处理说明按实际行为区分本地与外部服务。
- 默认关闭 FAQPage，保留有用的可见问答。WebSite、WebPage 与 SoftwareApplication 用稳定 @id 关联，不编造运营机构、作者资历、评分或评论。
- 生成 1200 × 630 分享图，静态与运行时 head 统一 og:image、twitter:image、生产 canonical 与双语 alternate。静态内容只在 React 已挂载后清理。
- Pi 仍使用 Math.PI，新增 0–15 的整数精度验证与复制，不声称任意精度；修正 Edge UA 样例中的 Edg 标识。

## 统计方式与后台核验

已在 GA 与 GTM 管理界面核验并完成单资源合并（2026-11-30）：保留资源 472059059（utool 数据流 10124131804，衡量 ID G-B6SJ9R9D2J，关联 Search Console 域资源 utool.top 与关键事件 tool_success）；前端统一使用独立持久 Google 代码入口 GT-NFDH9P7J，在 GTM 容器 202191389 中暂停发往冗余资源 470435119（G-Q6WD33L36W）的标记并将冗余资源移入回收站。

增强型衡量已开启，“根据浏览器历史记录事件判断的页面更改”选项已勾选。继续使用自动首屏与 history 浏览；路由变化只更新 config，并指定 send_page_view:false，因此不新增手动路由浏览。仅重新接受统计时补发当前页一次。

新增业务事件明确 send_to 当前数据流，参数为枚举值：tool_id、language、action、result_type、error_code；不接受输入、结果、源码、文件名或原始错误消息。页面参数清理查询与 hash；初始外部 referrer 只保留来源 origin。该参数限制针对自定义接口，既有 GA 自动增强事件仍受 GA 配置约束。

撤回同意时禁用两个已知 ID、更新统计存储同意并清除分析 Cookie。首次拒绝不加载统计脚本。本地 localhost/127.0.0.1 只保存内存队列，不向生产 GA 发送测试访问。

| 工具       | 已接入操作                                                                                 |
| ---------- | ------------------------------------------------------------------------------------------ |
| MongoDB    | format/view、minify、validate 的 start/success/error，copy、download                       |
| XML        | format、minify、validate 的 start/success/error，copy、download                            |
| User Agent | generate 的 start/success，copy 与 copy_failed                                             |
| Pi         | round 的 start/success/invalid_input，copy 与 copy_failed                                  |
| PlantUML   | preview 的 start、preview_loaded、render_failed，source/preview_url 的 copy 与 copy_failed |

PlantUML 的图片加载也可能得到服务端错误图，因此用 preview_loaded 单独衡量图像加载，**不把它算作 tool_success 关键事件**。没有直接下载按钮的工具不编造 result_download；下载事件衡量下载操作发起，不能保证用户已保存到磁盘。

GA 已登记代码事件 tool_success 为关键事件，每次会话一次，不设置默认金额。本地验收时新增事件尚未发布，后台“未检测到任何数据流”是正常状态；没有为了验收伪造生产事件。正式接收与自动浏览次数需上线后通过 DebugView/实时报告复核，不能把本地队列检查描述为 GA 接收验证。

## 本地验证

- 复用 127.0.0.1:5173 开发服务，生产构建预览位于 127.0.0.1:4174。
- 浏览器验证 MongoDB 示例输出、Pi 六位舍入 3.141593 与复制、16 位输入错误、UA 生成与复制、中文 XML 两格缩进及不匹配标签错误、PlantUML 示例图像与预览链接。
- 同意界面的拒绝与重新接受正常；本地没有加载 googletagmanager 脚本。独立统计检查验证 StrictMode、不重复初始配置、路由 config 的 send_page_view:false、拒绝/撤回/重新同意和参数白名单。
- 390px 移动视口：首页与五个英文重点工具页 document.scrollWidth 均为 390px；首页有 94 个不同工具链接。站内跳转、后退、前进、中英切换后 canonical 与 title 正确，H1 单个，JSON-LD 不残留上一页。
- SEO 检查覆盖全部 196 个规范页、6 个已有别名重定向、sitemap 集合、标题唯一、canonical/alternate、内链、示例与分享图。别名仍 noindex,follow，规范页仍 index,follow。

可复用命令：

```sh
node scripts/check-analytics.mjs
npm run generate:routes
node scripts/check-seo.mjs .
npm run build
node scripts/check-seo.mjs dist
git diff --check
```

## 索引诊断与发布后动作

GSC 2026-09-21 快照为 83 已索引、30 已抓取未索引、2 重定向。GSC sitemap 显示旧的 188 页发现数，上次读取 2026-05-08；当前线上和本地规范 sitemap 都为 196。不能直接用 sitemap 数减已索引数计算错误页。

以下是审计中实际读取的未收录样例；均存在于当前规范清单，本地检查为可索引、独立 canonical、可达内链。此表不是全部 30 页的导出，也不是 Google 选择 canonical 的验证结果。

| GSC 未收录样例                   | 本轮处理                               |
| -------------------------------- | -------------------------------------- |
| /en/tools/octal-calculator/      | 通用标题与文案清理；内容深化列入第二批 |
| /tools/ascii-converter/          | 同上                                   |
| /en/tools/pdf-to-image/          | 同上；后续核验文件处理能力与页面价值   |
| /en/tools/prime-generator/       | 通用标题与文案清理；内容深化列入第二批 |
| /en/tools/base32/                | 同上                                   |
| /tools/qr-code-generator/        | 同上                                   |
| /en/tools/invisible-chars/       | 同上                                   |
| /en/tools/rgb-hsv-converter/     | 同上                                   |
| /en/tools/bitwise-operations/    | 同上                                   |
| /en/tools/complement-calculator/ | 同上                                   |

发布后：

1. 按 AGENTS.md 的构建、复制、发布仓库提交与推送流程，且须有发布授权。
2. 检查线上重点 URL 的 200、最终 head 和工具功能，再重新提交当前 sitemap。没有对未发布的内容执行索引提交。
3. 用 DebugView/实时报告验证首次接受、站内跳转、后退、tool_success 与目标数据流；保持 history 自动浏览开启，不再叠加手动路由 page_view。
4. 从 GSC 导出完整未收录 URL，逐项查看 Google 选择 canonical、抓取及渲染结果，再确定第二批内容，不批量 noindex 或改到首页 canonical。
5. 比较等长 28 天的重点页/查询点击、曝光与 CTR，以及成功会话率；Google AI 曝光以 278 / 15 页为审计基线，不能等同 ChatGPT 或 Perplexity 引用。

## 性能与限制

保持工具懒加载，没有新增重型依赖。构建中的 PHP 格式化依赖仍提示 fs/path 浏览器兼容警告，构建成功。GSC Core Web Vitals 没有实地数据；本地移动实验不能替代线上用户指标，正式上线后继续核验。

Chrome 无痕窗口、生产构建、Lighthouse 13.4.1、Moto G Power 模拟、低速 4G 的单次首页实验：

| 状态                    | 性能 |    LCP |    TBT |  CLS | SEO 基础检查 |
| ----------------------- | ---: | -----: | -----: | ---: | -----------: |
| 静态清理使用 useEffect  |   75 | 1.7 秒 | 0 毫秒 | 1.01 |          100 |
| 改为 useLayoutEffect 后 |   99 | 1.7 秒 | 0 毫秒 | 0.01 |          100 |

修正使静态内容在 React 提交后、浏览器绘制前清理，避免两份内容短暂同屏。脚本未加载成功时仍保留静态信息。修复后的无障碍为 96、最佳做法为 100；这些是自动化实验分数，不表示排名或实地 Core Web Vitals 已通过。

同一干净环境的英文 MongoDB 页单次实验：性能 91、无障碍 95、最佳做法 100、SEO 基础检查 100；FCP / Speed Index 2.3 秒、LCP 3.1 秒、TBT 0 毫秒、CLS 0.01。LCP 仍有优化空间，报告提示渲染阻塞请求预计可缩短 150 毫秒、未使用 JavaScript 133 KiB；没有据此提前加载所有工具依赖或扩大本轮重构。需要上线后的网络与真实用户数据再确定下一步。

未收录页面的完整导出、线上 GA 接收以及实际 SEO / GEO 增长尚未验证；这些是发布后的诊断与评估事项，本地自动化通过不能代替它们。

普通 Chrome 窗口最初测得性能 79、TBT 820 毫秒，但报告含沉浸式翻译、迅雷、Phantom 等扩展脚本，约 3.4 MiB 未使用脚本大多来自扩展，因此不作为站点本身的干净基线。没有为清理环境更改或卸载用户扩展。
