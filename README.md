# 小睦的窗边 · DSH 皮肤

纸白底上铺开浅绿，带一点琴身粉，窗边的小睦在背景里轻轻动着。这是给 DeepSeek Harness（DSH）安装的小睦主题皮肤插件。

当前试用版为 **1.0.0-rc.2**，适配 **DSH 0.1.1-rc.2**。

[下载 RC2 试用包](https://github.com/lucifergzsz414/xiaomu-dsh-skin/releases/tag/v1.0.0-rc.2)

本机升级和片头验收已通过，欢迎帮忙补一轮其他 Windows 电脑的安装、启动和卸载。

## 界面与设置

- **视觉范围**：窗边小睦动态背景配 Q 版标识，首页、侧栏、聊天、设置、弹窗、终端和文件差异详情采用一致风格；工作区、模型、工具、原有按钮和会话仍由 DSH 原生处理。
- **五秒片头**：启用皮肤后，页面初始化会自动播放五秒静音片头，结尾为「小睦 × DSH」。可跳过或按 `Esc` 关闭，也能在小睦外观里随时重播。
- **外观选项**：支持背景动画开关、背景强度和正文大小（16 / 18 / 20px），可暂停皮肤并恢复；偏好保存在同一浏览器及地址下。

## 下载与安装

请先确认本机已安装 DSH、Node.js 20 或更新版本，以及 DSH 原生插件管理使用的 pnpm。

在 [v1.0.0-rc.2 发布页](https://github.com/lucifergzsz414/xiaomu-dsh-skin/releases/tag/v1.0.0-rc.2) 下载 `xiaomu-dsh-skin-1.0.0-rc.2-windows-trial.zip`（含原生插件 `dsh-xiaomu-skin-1.0.0-rc.2.tgz`、`先看这里.md`、`SHA256SUMS.txt`），也可直接单下 `dsh-xiaomu-skin-1.0.0-rc.2.tgz`。

解压 ZIP，在 `.tgz` 所在文件夹打开 PowerShell，原样运行：

```powershell
$skinPackagePath = (Resolve-Path -LiteralPath '.\dsh-xiaomu-skin-1.0.0-rc.2.tgz').Path
dsh plugin --profile web add ('"' + $skinPackagePath + '"')
```

装完后重开对应配置的 DSH 并刷新页面。命令中的 `web` 是配置名；使用其他配置或自定义 `DSH_HOME` 时，请在原来的 DSH 环境中运行并换成实际配置名。升级用同一安装命令即可。

## 暂停与卸载

- **暂停与恢复**：点击侧栏小睦，或在 **设置 → 小睦外观 → 小睦皮肤** 切换开关，即时生效。
- **完整卸载**：在原来的 DSH 环境中运行下面命令（按需替换 `web`），再重开对应配置的 DSH 并刷新页面，会话、工作区和模型设置都会保留：

```powershell
dsh plugin --profile web remove dsh-xiaomu-skin
```

## 试装验收与反馈

顺手核对这 4 项即可：

1. 初次启动是否自动播放五秒片头，首页与侧栏皮肤是否正常显示。
2. 切换外观开关、调整背景强度和字号后刷新页面确认偏好保留，并试一次暂停与恢复。
3. 工作区、模型菜单、设置等 DSH 原生操作是否正常。
4. 完整卸载并重启刷新后，是否恢复原生外观。

欢迎在 [Issues](https://github.com/lucifergzsz414/xiaomu-dsh-skin/issues) 反馈，提供 **Windows / DSH / 浏览器版本**、**首次安装或升级**、**失败步骤和截图** 即可。
