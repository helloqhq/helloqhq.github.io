# BeJSON 工具补齐：第八批（15 款高频纯前端工具）选型与验收记录

日期：2026-12-22。状态：已本地开发并完成单测、构建、SEO 校验与页面实测（按项目约定未自动发布推送）。

## 选型依据

- 抓取 `https://www.bejson.com/` 全站导航目录（563 项），与本站既有 169 款工具逐一比对排除重叠项与需后端服务项。
- 结合百度搜索联想词（`https://www.baidu.com/su?wd=`）中的真实“在线工具”搜索需求，最终精选 15 款使用率最高、100% 纯前端可实现且零重叠的工具。

## 15 款工具清单与缺口核对

| # | 工具 ID | 中文名 | 分类 | BeJSON 对应路径 | 缺口核对 |
|---|---|---|---|---|---|
| 1 | `ip-int-converter` | IP与数字互转 | `network-debug` | `/convert/ip2int/` | 此前无 IPv4/IPv6 与整数/Hex/二进制双向换算 |
| 2 | `bandwidth-calculator` | 带宽与下载速度计算器 | `network-debug` | `/other/netband/` | 此前无网络带宽速率换算、下载耗时及并发流量估算 |
| 3 | `torrent-to-magnet` | 种子转磁力链 | `encoding` | `/encrypt/tomagnet/` | 此前无 Bencode 解码与本地 `.torrent` 提取磁力链 |
| 4 | `thunder-url` | 迅雷/快车/旋风链接转换 | `encoding` | `/encrypt/thunder/` | 此前无专用下载链接加解密与 ed2k 解析 |
| 5 | `htpasswd-generator` | htpasswd生成器与校验 | `security` | `/encrypt/htpasswd/` | 此前仅有原始 Bcrypt，无 Apache APR1-MD5 / `{SHA}` / `.htpasswd` 生成与服务器配置 |
| 6 | `json-php-array` | JSON与PHP数组互转 | `data-json` | `/jsontool/json2phparray/` | 此前仅有 PHP `serialize()`，无 PHP 源码数组字面量双向互转 |
| 7 | `csv-to-table` | CSV/TSV转HTML与Markdown表格 | `data-json` | `/transfor/csv2table/` | 此前无 CSV/TSV/Excel 转 HTML/Markdown/ASCII/LaTeX 表格 |
| 8 | `html-to-js` | HTML转JS与多语言字符串 | `text-docs` | `/convert/html_js/` & `/convert/html_string/` | 此前无 HTML ↔ JS 字符串及多语言/SQL IN 拼接 |
| 9 | `serial-number-generator` | 序列号与流水号生成器 | `text-docs` | `/text/liushuihao/` | 此前无带日期占位与 Luhn 校验的批量流水号/卡密生成 |
| 10 | `emoji-picker` | Emoji表情符号大全 | `text-docs` | `/document/emoji/` | `special-symbols` 不含 Emoji 表情与肤色/Unicode 详情 |
| 11 | `file-magic-bytes` | 文件真实格式识别与Magic Bytes | `encoding` | `/other/fileformat/` & `/document/magic_bytes/` | `mime-type-lookup` 仅按后缀匹配，无二进制魔数头检测 |
| 12 | `disk-partition-calculator` | 硬盘整数分区计算器 | `numeric` | `/other/diskp/` | `storage-converter` 无 NTFS/FAT32 整数分区 MB 计算与多分区规划 |
| 13 | `health-calculator` | 健康指数计算器(BMI/BMR) | `numeric` | `/othertools/health/` & `/other/bmcr/` | 此前无 BMI（中国/WHO标准）、BMR、TDEE 与营养素计算 |
| 14 | `image-rounded-corners` | 图片切圆角与圆形头像 | `image-canvas` | `/ui/imgrounded/` | `image-crop` 仅矩形裁切，无圆角/正圆/超椭圆透明裁切 |
| 15 | `signature-extractor` | 手写签名提取(透明底) | `image-canvas` | `/image/qianming/` | 此前无手写签名去白底、抗锯齿透明化与自动裁切 |

## 工具总数变化

- 工具总数：`169 → 184`（新增 30 个静态工具页：15 中文 + 15 英文）。
- 所有新增工具均按需懒加载，样式采用 `.b8-*` 命名空间隔离，不影响任何既有工具。
