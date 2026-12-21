# 监工

一个运行在 Windows 桌面上的本地待办清单。它用一只黑白奶牛猫陪你完成每天的事项，支持静态表情和动态桌面精灵两种模式。

## 功能

- 每日事项、每周目标、积分和奖励
- 本地保存，自动备份到「文档/监工备份」
- 静态模式，保留原版五档进度表情
- 动态模式，支持走动、睡觉、洗脸、打哈欠、翻肚皮和摸头互动
- 可选系统提醒、桌面烟花和声音设置
- 支持 Windows 浅色和深色显示习惯

## 开发运行

需要 Node.js 20 或更高版本，以及 Windows。

```powershell
npm install
npm start
```

运行语法检查：

```powershell
npm run check
```

## Android / iOS 移动版

项目已加入 Capacitor 移动端基础工程。首次准备移动端源码：

```bash
npm install
npm run mobile:prepare
```

在 macOS 上添加 iOS 工程需要 Xcode：`npm run mobile:add:ios`。添加 Android 工程需要 Android Studio：`npm run mobile:add:android`。桌面版的悬浮猫功能在手机上会退化为 App 内的动态猫咪；Android 悬浮窗和 iOS 小组件需要后续单独适配。

生成 Windows 文件夹版：

```powershell
npm run pack
```

## 下载 Windows 版本

打开仓库的 [Releases](https://github.com/haifengl874-cpu/jiangong/releases) 页面，下载最新的 `jiangong-windows-x64.zip`，解压后运行 `JianGong.exe`。推送版本标签后，GitHub Actions 会自动生成新的 Windows ZIP。

macOS 用户可以下载 `jiangong-mac-arm64.zip`（Apple 芯片）或 `jiangong-mac-intel.zip`（Intel 芯片）。这是未签名测试版，首次打开时如果 macOS 拦截，请到“系统设置 → 隐私与安全性”中点击“仍要打开”。

更完整的说明见 [安装说明](docs/安装说明.md)。

## 动态猫咪素材

动态模式使用 `src/dami/black.png`、`walk.png`、`jump.png`、`daily3.png` 和 `roll3.png`。这些素材来自本项目的设计预览，后续可以替换为新的分帧素材。

猫叫录音没有放入公开仓库。若你拥有录音的公开使用权，可以把文件命名为 `src/dami/meow0.wav` 到 `meow6.wav` 后启用摸猫叫声功能。没有这些文件时，建议在设置中关闭该功能。

## 数据和隐私

事项、积分、设置和备份都保存在本机。项目不会把待办内容上传到服务器。发布版本时不要把用户数据、`AppData` 文件、备份文件或构建产物提交到仓库。

## 许可证

代码使用 MIT License。图片、声音和第三方依赖可能有单独的版权和许可证要求，替换素材时请确认你拥有相应的使用权。
