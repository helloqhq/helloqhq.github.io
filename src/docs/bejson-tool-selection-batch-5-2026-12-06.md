# BeJSON 工具补齐：第五批方案与验收记录

日期：2026-12-06。状态：已实施并完成页面、回归与生产构建验证；按用户要求仅提交本地，未推送、未发布。

## 本批要求

- 从 BeJSON 复刻 5 个本站没有的工具，纯前端实现，不影响既有工具。
- "使用率最高"的依据：BeJSON 不公开单工具使用量。本批以两类信号排序：
  1. BeJSON 自己的推荐位（顶部导航 9 个快捷入口、新 JSON 编辑器页内多次出现的工具链接，如 keycode）；
  2. 百度搜索联想词（`https://www.baidu.com/su?wd=` 实时接口）中明确的"找工具"需求，例如"公历农历转换器""websocket测试工具""keycode对应键""css3贝塞尔曲线""身份证号码校验在线"。robots.txt 生成、px转em、精灵图、文字竖排、IP转数字等候选因联想词与工具需求无关而落选。

## 名单与本站缺口核对

| 工具 | BeJSON 参考页 | 缺口证据 |
| --- | --- | --- |
| 公历农历互转 | `/othertools/calendar/` | 目录 144 项无农历功能；源码无 lunar/农历 |
| WebSocket 在线测试 | `/httputil/websocket/` | 源码无 WebSocket 客户端流程 |
| 键盘按键值查询 | `/othertools/keycodes/` | 源码无 keydown 捕获或 keyCode 表 |
| CSS 贝塞尔曲线 | `/ui/css3beziertool/` | 仅有 canvas 绘图 bezierCurveTo，无缓动编辑 |
| 身份证号码校验 | `/text/iccard_check/`、`/text/idcard2birthday/` | 源码无校验位或地址码解析 |

## 实现要点

- 工具总数 144 → 149，新增 `/tools/lunar-calendar/`、`/tools/websocket-tester/`、`/tools/keycode/`、`/tools/cubic-bezier/`、`/tools/id-card-validator/` 及对应 `/en/` 页面；目录、按需加载、SEO（`src/lib/bejson-five-seo.js`）、术语表与 sitemap 按既有机制接入。
- 农历：月份表（1900–2100）由 ICU 中国历逐日推导为静态数据（`lunar-calendar-data.js`），运行时无第三方依赖；含闰月、干支年、日柱、生肖、节日与除夕。
- 身份证：区划代码快照取自公开整理数据（modood/Administrative-divisions-of-China，WTFPL），34 省 / 342 市 / 2978 县；15 位旧号升级；页面明示"只查编码规则，不核验真实性"。
- WebSocket：浏览器直连，含子协议、15 秒连接超时、应用层心跳、异常断开自动重连（指数退避，最多 5 次）、二进制消息 UTF-8 解码与十六进制回退、日志筛选与导出；明示 HTTPS 混合内容限制与握手不可自定义请求头。
- 贝塞尔：29 个预设（含 5 个 CSS 关键字）、牛顿迭代 + 二分求解、SVG 拖拽与键盘微调、拖动期间冻结显示范围、y 坐标 -0.65–1.65、与 linear 的并排动画对比。
- KeyCode：真实事件捕获（key/code/keyCode/which/字符编码/位置/修饰键）、111 行参考表、按 code → keyCode → key 优先级匹配高亮、生成推荐判断示例并提示 keyCode 已废弃。

## 验收结果

- `node --test tests/*.test.mjs`：234 项，232 通过；新增 50 项全部通过（农历 11、keycode 6、贝塞尔 8、身份证 11、WebSocket 14）。既有 2 项 gzip 测试在改动前即失败，与本批无关。
- 农历测试用同一 ICU 来源逐日回验全部 2,486 个农历月的月初与月长，73,412 个日期双向往返一致；1970 年前的星期缺陷在浏览器实测中发现并修复。
- 生产构建两次成功（第二次 2m 2s），仅存既有 TableCompare 体积提示；`dist` 中五个工具页面与按需分包齐全，sitemap 含 10 条新路径。
- 浏览器实测（1440px 桌面 + 390px 手机，中英双语，浅色/深色）：五页无横向溢出；真实按键事件（Enter/F5/Shift+A/Ctrl+K/Tab/Esc）、贝塞尔拖拽与越界钳制、身份证批量/遮罩/CSV 导出、WebSocket 连接本地回显服务（心跳、二进制、4001 关闭码、自动重连、导出）均通过；深色模式截图核对；6 个既有工具与中英文首页抽查正常，中文首页已收录 5 个新工具。
- 本地提交 `925209f47`（59 个文件，8,444 行），未推送。

## 已知边界

- 英文页的行政区划名称保留中文原文（数据源即为中文区划名）。
- 贝塞尔 y 坐标限制在 -0.65–1.65（超出该范围的极端回弹不接受输入）。
- WebSocket 选项（心跳、自动重连）在下一次"连接"时生效。
