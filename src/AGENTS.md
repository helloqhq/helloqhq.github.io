# 项目记忆

## 单仓库开发与发布

源码位于发布仓库 `/Users/Shared/figma/utool-build` 的 `src/` 目录，构建产物发布到仓库根目录。后续开发、测试和构建均在 `src/` 中执行，不再使用独立源码仓库。

用户要求编译并发布本项目时，按以下流程执行：

1. 在 `/Users/Shared/figma/utool-build/src` 执行 `npm run build`，确认编译成功。
2. 将 `src/dist/*` 复制到发布仓库根目录，保留根目录已有的其他文件。
3. 在发布仓库暂存实际改动，以实际发布内容作为提交说明，然后推送到 `origin/master`。

```sh
cd /Users/Shared/figma/utool-build/src
npm run build
cd ..
cp -R src/dist/* .
git add .
git commit -m "发布：简述本次改动"
git push origin master
```

提交说明使用 `git commit -m` 参数。远端仓库为 `git@github.com:helloqhq/helloqhq.github.io.git`。发布步骤仅在用户要求发布时执行。
