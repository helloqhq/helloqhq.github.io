# 项目记忆

## 编译与发布

用户要求编译并发布本项目时，按以下流程执行：

1. 在源码仓库 `/Users/Shared/figma/utool-src-codex` 执行 `npm run build`，确认编译成功。
2. 将编译产物复制到发布仓库 `/Users/Shared/figma/utool-build`。
3. 在发布仓库暂存全部改动，以实际发布内容作为提交说明，然后推送到 `origin/master`。

```sh
cd /Users/Shared/figma/utool-src-codex
npm run build
cp -R /Users/Shared/figma/utool-src-codex/dist/* /Users/Shared/figma/utool-build/
cd /Users/Shared/figma/utool-build/
git add .
git commit -m "发布：简述本次改动"
git push origin master
```

提交说明使用 `git commit -m` 参数。发布步骤使用上述复制方式，保留发布目录中已有的其他文件。此流程在用户要求发布时执行。
