# 本机 Beyond Compare 文本比较行为证据

目标：`/Applications/Beyond Compare 3.app`，包内版本 `4.4.7.28397`。
主程序 SHA-256：`9c86e156bf61983188f160ad4362a6a427f0b7b695347cc0ecc211908f7ed05b`。

本次使用应用自带 `bcomp` 打开同目录下自行构造的 `native-left.txt` 和 `native-right.txt`。仅操作测试会话，未使用用户文档作为输入。原生菜单可通过辅助功能树操作；应用自绘区域的坐标点击存在 AXError.notImplemented 等限制。

| 证据 | 实际观察 |
| --- | --- |
| `01-native-all.png` | 首尾相同行不着差异底色；行首／行尾空白差异为蓝色；value 变化与单侧行是红色；另一侧显示斜线占位。 |
| `02-native-differences.png` | 差异筛选隐藏相同行，边界显示可展开的“过滤行”标记。蓝色和红色差异在未忽略次要差异时均显示。 |
| `03-native-ignore-minor.png` | 忽略次要差异后，空白差异随相同行隐藏，重要变化仍显示。 |
| `04-native-copy-section.png` | 当前重要区段复制到右侧，包含修改行与单侧行；目标标题显示修改标志，刚协调的内容保持可见。 |
| `05-native-undo.png` | 撤销恢复复制前内容，测试会话的修改标志消失。 |
| `06-native-next-character-difference.png` | 通过搜索菜单调用下一差异，定位到行内变化。 |

这些是运行观察与截图，并非反编译证据。对原版其他菜单的认识另来自包内随附 Help；未将所有帮助描述都声明为逐项运行观测。比较引擎为本站独立实现，复杂重复文本可产生不同的合法对齐。
