# Trace · 个人成长与产品实践系统

Trace 是一套本地优先的个人成长工作台，把今日行动、周计划、关系与长期档案放进同一套系统。它的核心不是“做更多”，而是帮助使用者看清当下最重要的一步，并用连续的小行动积累长期变化。

项目的设计观是**微积分式成长**：每个小目标是一次微小增量 `Δx`，持续行动与记录构成积累 `Σ`，回看时才会得到系统性的成长 `∫`。

## 功能

- **今日总览**：聚合今天要处理的事项、本周主线与近七天行动森林
- **本周计划**：以周视图管理计划、日程、完成记录和每日复盘
- **每周记录**：回看不同周次的事项完成率、每日安排、评分与周复盘
- **Connection**：用同心网络整理核心层、资源层、潜力层和边缘层关系，记录彼此需求与可提供的价值
- **个人档案**：维护长期方向、成长证据和成长原则
- **本地数据**：导出、导入 JSON；局域网内的手机和电脑可共享同一份数据
- **应用图标**：以“积分向星”为概念，用深空蓝、冰蓝光轨与北极星呈现 Δx、Σ、∫

## 技术栈

- 原生 HTML、CSS、JavaScript
- Python 标准库 HTTP 服务
- 浏览器 `localStorage` 与可选的本机 `data.json` 同步
- 无数据库、无构建步骤、无第三方运行时依赖

## 快速开始

### Windows 安装包

1. 打开 [Releases](https://github.com/coldplayyys/trace-growth-system/releases/latest)。
2. 下载最新的 `Trace-Setup-...-windows-x64.exe`。
3. 安装后从开始菜单或桌面打开 Trace。
4. 如需校验文件，可对照 Release 里的 `SHA256SUMS.txt`。

安装器内置 Python 3.12 运行时，不需要额外安装 Python。应用默认安装到当前用户的 `%LOCALAPPDATA%\Programs\Trace`，不需要管理员权限。

### 从源码运行

需要 Python 3.10 或更高版本。

### Windows

双击 `打开轨迹.bat`，或在 PowerShell 中运行：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\start-trace.ps1
```

停止服务可双击 `停止轨迹.bat`。

### macOS / Linux / Windows 终端

```bash
python server.py --open
```

也可以指定端口：

```bash
python server.py --host 127.0.0.1 --port 8792
```

默认访问地址：<http://127.0.0.1:8792/>

### 手机访问

1. 手机与电脑连接同一个 Wi-Fi。
2. 启动服务后，终端会显示局域网访问地址。
3. 在手机浏览器中打开该地址。

> Trace 的局域网服务没有账户与权限系统，仅用于可信的本机或家庭网络，请不要将它直接暴露到公网。

## 数据与隐私

- 仓库不包含任何真实个人数据。
- 首次打开时载入的是虚构演示资料，可在“个人档案”中编辑或通过“重置演示数据”恢复。
- 运行后的数据保存在本机浏览器和项目根目录的 `data.json`。
- `data.json`、`backups/`、日志与本地环境文件均已加入 `.gitignore`，不会被 Git 跟踪。
- 项目没有埋点、广告、分析 SDK 或远程账户系统。
- 个人主页和外部资料库均为可选链接字段，开源版本默认留空。

## 使用提示

- `Ctrl + K`：全局搜索
- `N`：打开快速记录
- `Esc`：关闭弹窗或面板
- 计划表单中的 `00:00` 表示全天事项
- 每周记录卡片可点击近几周完成率柱状图，直接进入对应周

## 项目结构

```text
.
├── index.html               # 页面结构
├── styles.css               # 全部界面样式
├── app.js                   # 状态、渲染与交互逻辑
├── server.py                # 本地静态服务与 JSON 状态接口
├── favicon.svg
├── manifest.json            # Web App Manifest
├── icon-192.png / icon-512.png
├── icon-maskable-512.png
├── apple-touch-icon.png
├── tools/generate_icons.py  # 从积分向星几何重新生成 PNG 图标
├── packaging/trace.iss      # Windows 安装器脚本
├── .github/workflows        # 标签触发的发布构建
├── start-trace.ps1          # Windows 启动脚本
├── stop-trace.ps1           # Windows 停止脚本
├── trace-watchdog.ps1       # 端口保活脚本
└── install-trace-task.ps1   # 可选：安装 Windows 登录保活任务
```

## 贡献

欢迎提交 Issue 或 Pull Request。建议在提交前：

1. 运行 `node --check app.js`。
2. 运行 `python -m py_compile server.py`。
3. 检查桌面与手机宽度下的布局。
4. 确认提交内容不包含个人数据、访问令牌或本地绝对路径。

## License

[MIT](LICENSE)
