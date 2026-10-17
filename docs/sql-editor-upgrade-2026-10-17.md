# SQL 编辑器与语法检测升级

用户确认后已完成实现、页面验证和生产构建。保留原有 `/tools/sql-formatter/` 与 `/en/tools/sql-formatter/` 路径和“SQL格式化”目录名称。

## 功能与边界

- 输入和只读结果均改用 CodeMirror，提供 SQL 方言高亮、行号、括号匹配、查找替换。桌面左右对照，窄屏上下排列。
- 保留三种方言、缩进、关键字大小写、复制和下载。结果可应用回输入区，应用操作单独进入撤销历史，一次撤销即可恢复原文。
- Shift + Alt + F 格式化；Ctrl/Cmd + Enter 检测；Ctrl/Cmd + F 查找替换。自定义检测按键优先于 CodeMirror 默认的插入空行行为。
- 检测以当前输入和方言为准，展示解析状态、语句数及首个问题的原始行列位置，支持下划线、行号标记与点击定位。没有语句的注释输入会单独说明。
- 修改输入或切换方言立即终止旧计算并清除旧结果；调整缩进、大小写仅清除格式化结果，保留当前文本的语法检测状态。
- 检测与格式化各有独立 Worker 和 15 秒超时，上限均为 200,000 字符。解析未通过不阻断格式化。结果不会上传，也不会连接或执行数据库。
- 解析通过只表示当前解析器识别了语句，不校验表、字段、权限或结果。解析未通过可能涉及语法问题或解析器未支持的扩展。例如当前 SQLite 解析器不能识别部分 UPSERT 写法，页面不会将此类情况断言为数据库语法错误。

## 实现范围

- `SqlFormatterTool.jsx`：页面交互、计算任务和状态。
- `SqlCodeEditor.jsx` 与 `sql-editor.css`：SQL 专用编辑器和样式，不修改其他工具的编辑器配置。
- `sql-syntax.js` 与 `sql-syntax.worker.js`：按需加载 node-sql-parser 5.4.0 的 MySQL、PostgreSQL、SQLite 独立模块（Apache-2.0）。SQL 高亮使用 @codemirror/lang-sql（MIT）。
- Worker 输出格式设置为 ES module，以支持检测器的方言动态加载；所有现有 Worker 调用已采用 module 类型。
- 更新 SQL 中英文说明及 SEO 元数据，沿用已有 canonical、语言互链和静态路由机制，不添加 FAQPage。

## 验证

- `node --test tests/*.test.mjs`：41 项通过，包括新增 7 项 SQL 语法测试。
- 覆盖三种方言的常见 DML、DDL、CTE、多语句、参数和引号；未闭合字符串、注释、括号及表达式；前导空白、CRLF、中文与表情后的原始错误位置；语法检测与格式化独立。
- 浏览器验证：原始示例的格式化、应用与一次撤销；错误行列跳转（选择正确分号并聚焦编辑器）、修改后的标记清除、方言切换清除旧结果、检测和格式化快捷键、查找替换面板。
- 英文手机页面以 390px 宽度验证，双编辑区上下排列，无横向溢出；PostgreSQL `$1::integer` 检测通过。桌面以 1440px 宽度验证。
- `npm run build`：成功，10.22 秒。保留原有 PHP 插件的 fs/path 浏览器兼容提示。
- 生产预览在 `http://127.0.0.1:4173/`：MySQL、PostgreSQL、SQLite 的独立检测模块均加载并解析通过，格式化 Worker 输出正常。检测入口约 1.45 kB，三种方言分别输出约 201–300 kB 的模块，按所选方言加载。
- 由于本次将 Worker 输出设为 ES module，额外实际回归了 Cron 与文件哈希：Cron 返回 10 个未来时刻，空文件 MD5 对应标准值，均通过。
- 中英文生产页面的静态源码及最终渲染 head 均已核对：一个 canonical、一个 H1、zh-CN/en/x-default 互链、无 FAQPage；网址与 sitemap 路径保持不变。
- 截图与验证结果保存在 `docs/evidence/sql-editor-2026-10-17/`。
