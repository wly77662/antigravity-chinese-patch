# Antigravity 中文汉化补丁

将 Google Antigravity (v2.0) 桌面应用的界面全面汉化为中文。

## 汉化范围

### 后端组件（直接修改源码）

| 组件 | 汉化内容 |
|------|----------|
| 菜单栏 | 文件菜单、帮助菜单 |
| 系统托盘 | 右键菜单（智能体状态、打开/退出） |
| 主进程 | 退出确认弹窗、错误提示、Dock 菜单 |
| 自动更新 | 检查更新状态、更新对话框 |
| 文件对话框 | 工作区打开对话框标题 |
| 加载界面 | "Loading Antigravity" 加载提示 |
| 安装向导 | 首次启动的欢迎界面 |

### 前端界面（运行时动态翻译）

通过注入 `preload.js` 的全局 DOM 翻译器，自动翻译前端 Web UI 中的英文文本：

- 设置页面（通用、外观、模型、浏览器、应用等）
- 会话界面（新会话、历史、搜索等）
- 账户设置（登录、遥测、升级等）
- 快捷键设置
- MCP 工具配置
- 斜杠命令描述

## 使用方法

### 前置条件

- 已安装 [Antigravity](https://antigravity.google) v2.0+
- 已安装 [Node.js](https://nodejs.org/)（用于 asar 工具）

### 运行汉化

**方式一：双击运行**

双击 `apply-chinese-patch.bat`，脚本会自动：
1. 关闭正在运行的 Antigravity
2. 解压 `app.asar`
3. 修改后端文件
4. 植入前端翻译器
5. 重新打包并启动

**方式二：命令行**

```bash
node patch.js
```

## 工作原理

1. 使用 `npx asar` 解压 Antigravity 的 `app.asar` 资源包
2. 对 10 个后端 JS 文件进行字符串替换（共 39 处）
3. 向 `preload.js` 注入 MutationObserver 翻译器（覆盖 100+ 常见 UI 词组）
4. 重新打包 `app.asar` 并启动应用

## 还原汉化

如果需要还原为英文原版，重新安装 Antigravity 即可：

```
设置 → 应用 → 卸载 Antigravity → 重新下载安装
```

## 兼容性

- **Antigravity 版本**: v2.0.x
- **操作系统**: Windows
- **Node.js**: v16+

> ⚠️ Antigravity 更新后需要重新运行汉化补丁。如果版本差异较大，部分正则可能需要调整。

## 许可证

MIT License
