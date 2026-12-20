# 霓虹裂隙 · 安卓壳层（Android WebView shell）

本目录是《霓虹裂隙》的安卓离线壳层：一个 WebView 全屏加载打包进 APK 的网页版游戏，外加触屏双摇杆与战斗按钮。

- 包名：`com.whitsats.neonrift`
- 应用名：霓虹裂隙
- 最低系统：Android 7.0（API 24），强制横屏
- 离线：不申请 INTERNET 权限，网页资源全部随 APK 打包

## 依赖

- JDK 17
- Android SDK（Platform 35 + Build-Tools）
- Node.js（只在重新生成 `site/` 时需要）

## 构建

网页产物的来源是仓库根目录的 `site/`（由 `node build.cjs` 生成，本分支已包含）。
`app/build.gradle` 在构建时会把 `../site` 同步到 `build/generated/site-assets`。

```bash
# 从仓库根目录开始
node build.cjs                     # 只有需要更新网页产物时才运行
cd android
export JAVA_HOME=/path/to/jdk17    # Windows 下注意使用正斜杠或转义
export ANDROID_HOME=/path/to/AndroidSdk
./gradlew assembleDebug            # 或使用本机 gradle 8.11.1
```

产物：`android/app/build/outputs/apk/debug/app-debug.apk`

本仓库没有提交 Gradle Wrapper，可直接用已安装的 Gradle 8.11.1：

```bash
gradle assembleDebug
```

## 说明

- Debug 签名，安装时系统可能提示「未知来源」。
- 发版 APK 见 Releases：`android-v1.0.0-r2`。
- 游戏本体源码与网页版仍在 `main` 分支。
