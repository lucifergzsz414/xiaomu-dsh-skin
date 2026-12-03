# 小睦的窗边 · DSH 皮肤

给 DeepSeek Harness（DSH）换一扇窗。白天是奶白和浅绿，夜里换成深绿。小睦坐在窗边，打开页面时有一段五秒的雨景片头，按 Esc 就能跳过。

**当前正式版 1.0.0**　[下载 Windows 安装包](https://github.com/lucifergzsz414/xiaomu-dsh-skin/releases/download/v1.0.0/xiaomu-dsh-skin-1.0.0-windows.zip) · [发布说明与校验文件](https://github.com/lucifergzsz414/xiaomu-dsh-skin/releases/tag/v1.0.0) · [旧版 RC2](https://github.com/lucifergzsz414/xiaomu-dsh-skin/releases/tag/v1.0.0-rc.2)

## 安装或升级

先准备好 Windows 上的 DSH、Node.js 20 或更高版本，以及 DSH 插件管理使用的 pnpm。解压 ZIP，保留解压目录。在有 `dsh-xiaomu-skin-1.0.0.tgz` 的文件夹打开 PowerShell，运行：

```powershell
$skinPackagePath = (Resolve-Path -LiteralPath '.\dsh-xiaomu-skin-1.0.0.tgz').Path
$quote = if ($PSVersionTable.PSVersion -lt [version]'7.3' -or $PSNativeCommandArgumentPassing -eq 'Legacy') { '\"' } else { '"' }
dsh plugin --profile web add ($quote + $skinPackagePath + $quote)
```

`web` 是配置名。若你使用其他配置或自定义 `DSH_HOME`，在平时运行 DSH 的环境中使用自己的配置名。从旧版升级也用这条命令。等手头工作结束，下次正常打开对应配置的 DSH 并刷新页面，即可看到新版。

## 日常使用

- 点击侧栏的小睦，或打开「设置 → 小睦外观」，可以切换背景动画、调整浓淡和正文字号，也能重播片头。外观偏好保存在当前浏览器和地址下。
- 打开右侧分栏后，窗景和首页输入区会随主区宽度调整。侧栏按钮较多时，小睦名片会收紧，给其他插件留出位置。
- 首页快捷入口使用 DSH 的草稿接口；会话、工作区、模型选择、终端和文件差异沿用 DSH 原来的操作。

## 暂停与卸载

想暂时换回原来的界面，在「小睦外观」关闭皮肤开关即可。完整卸载请在同一个配置里运行：

```powershell
dsh plugin --profile web remove dsh-xiaomu-skin
```

下次打开该配置并刷新页面后，DSH 恢复原生外观。可以用 `dsh plugin --profile web list` 查看其他已安装插件。

## 兼容与反馈

样式和接口测试覆盖 DSH `0.1.1-rc.2`、`0.1.5-rc.1`、`0.2.2-rc.5` 的组件样本，包括侧栏缩放、窄窗、右侧分栏以及与其他插件同时使用的布局。在其他版本遇到问题，欢迎附上 DSH 版本、配置名、复现步骤和截图。[提交问题](https://github.com/lucifergzsz414/xiaomu-dsh-skin/issues)
