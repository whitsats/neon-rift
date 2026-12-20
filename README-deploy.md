# 霓虹裂隙 · 部署说明（尚未发布）

> 安卓 WebView 壳层工程已移至 `android` 分支，main 不再保留 `android/` 目录，避免游戏源码与安卓壳层混在一起。分支内的 `android/README.md` 写明构建步骤（JDK 17 + Android SDK）。已发布的 APK 见 GitHub Releases。

## 目录

- `site/` 包含静态入口 `index.html`、`assets/` 下的 9 张 WebP 图片和 6 首 MP3 配乐，以及 `movies/` 下的 29 段 MP4。
- `worker.mjs` 只做一件事：把请求交给 `env.ASSETS`。
- `sites.json` 是部署清单，`assetsDirectory` 指向 `site`，因此 Worker 与清单不会被当成公开素材上传。

## 清单字段来源

字段名取自本会话里 Freebuff Sites 的说明与 `sites` 工具参数：`manifestPath` 要求
"a JSON manifest {entrypoint, compatibilityDate, modules:[{name,type,path}], assetsDirectory, spa}"。
未凭印象补字段。`compatibilityDate` 只是占位，按部署时的 Wrangler 支持日期调整。

## 重新构建

```bash
cd neon-rift-web
node build.cjs                 # 视频留在 site/movies/
node check-motion.cjs          # 角色、精英和首领动作
node check-sound.cjs           # 声音设置和素材
node check-tower.cjs 8 1 active # 超频难度，手动介入爬塔
node check.cjs 8 0 patch       # 标准难度，补给路线与临时补丁
```

`build.cjs` 会先 `new Function(js)` 校验语法，缺片子直接报错。

## 视频迁到 R2（总量放不下时）

静态资源有总量限制，49 MB 的 MP4 是第一个风险点。做法：

1. 建一个 R2 桶（这一步需要你在 Sites 面板或 Cloudflare 控制台手动操作）。
2. 把 `movies/*.mp4` 原样上传到桶里，保持文件名不变（`op.mp4`、`boss0.mp4`、`meet12.mp4` …）。
3. 给桶绑定自定义域名或开启 r2.dev 公开地址，确保支持 Range 请求（拖动进度条要用）。
4. 带环境变量重新构建，引用会整体切到远端：

   ```bash
   CLIP_BASE=https://clips.example.com node build.cjs
   ```

   此时 `site/movies/` 不再被写入，`index.html` 里 29 条视频地址变成
   `https://clips.example.com/op.mp4` 这样的绝对地址；图片仍走本地 `assets/`。

5. 玩法和存档不受影响，`localStorage` 仍按站点域名隔离。

如果只是体积上限、不是单文件上限，也可以只把最大的 `op.mp4`(10.9 MB) 和 `ed.mp4`(7.4 MB)
移到 R2，其余保留本地；但那需要改 `build.cjs` 让 `CLIP_BASE` 支持按文件名映射，目前是一个开关整段切换。

## 发布前还需要人工做的事

1. 在 Sites 创建站点（需要你的账号）。
2. 首次部署到预览环境，检查页面、选角、开一局、播一段 OP。
3. 确认静态资源总量是否通过；不通过就按上面的 R2 步骤迁移并重新构建。
4. 你确认无误后再发布生产环境。
