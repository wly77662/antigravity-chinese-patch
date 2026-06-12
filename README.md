# Antigravity 中文汉化补丁

将 Google Antigravity (v2.1.4) 桌面应用的界面全面汉化为中文。

## 汉化范围

### 后端组件（直接修改源码，46 项替换）

| 组件 | 文件 | 汉化内容 |
|------|------|----------|
| 菜单栏 | `menu.js` | 文件菜单、帮助菜单 |
| 系统托盘 | `tray.js` | 右键菜单智能体计数 |
| 主进程 | `main.js` | 退出确认弹窗、错误提示、Dock/托盘菜单、LS 状态日志 |
| 自动更新 | `updater.js` | 菜单状态枚举、更新对话框 |
| 文件对话框 | `ipcHandlers.js` | 工作区打开对话框 |
| 加载界面 | `loadingOverlay.js` | "正在加载 Antigravity" |
| 安装向导 | `wizardHtml.js` | 首次启动欢迎界面 |
| 语言服务器 | `languageServer.js` | 崩溃/重启/OAuth 授权/SIGKILL 日志 |
| IDE 安装 | `service.js`、`constants.js` | 下载错误提示 |

### 前端界面（运行时 DOM 翻译）

通过注入 `preload.js` 的 MutationObserver 翻译器，自动翻译前端 Web UI：

- Account 页：套餐计划、模型配额、积分超额
- 设置页面：通用、外观、模型、浏览器、应用
- Customizations：Token 用量明细、MCP 服务端
- 会话界面、快捷键、权限管理、定时任务
- 共 200+ 翻译条目

## 使用方法

### 前置条件

- 已安装 [Antigravity](https://antigravity.google) v2.0+
- 已安装 [Node.js](https://nodejs.org/)（用于 asar 工具）

### 运行汉化

**方式一：双击运行**

双击 `apply-chinese-patch.bat`

**方式二：命令行**

```bash
node patch.js
```

脚本自动：关闭 Antigravity → 备份 app.asar → 解包 → 打补丁 → 打包 → 重启

## 兼容性

- **Antigravity**: v2.0.x / v2.1.x
- **操作系统**: Windows
- **Node.js**: v16+

## 测试

```bash
node _test_patch.js
```

需要在同一目录下放置解包后的 `temp_extracted_new/` 目录。

## 许可证

MIT License
