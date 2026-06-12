const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ASAR_PATH = `C:\\Users\\48343\\AppData\\Local\\Programs\\Antigravity\\resources\\app.asar`;
const APP_EXE = `C:\\Users\\48343\\AppData\\Local\\Programs\\Antigravity\\Antigravity.exe`;
const TEMP_DIR = path.join(__dirname, 'temp_extracted');
const BACKUP_DIR = path.join(__dirname, 'asar_backup');

const FAILED = [];
let totalPatches = 0;
let okPatches = 0;

function log(tag, msg) {
  const ts = new Date().toLocaleTimeString('zh-CN', { hour12: false });
  console.log(`[${ts}] [${tag}] ${msg}`);
}

function patchFile(relPath, replacements) {
  const filePath = path.join(TEMP_DIR, ...relPath.split('/'));
  if (!fs.existsSync(filePath)) {
    FAILED.push({ file: relPath, reason: '文件不存在' });
    return;
  }
  let content = fs.readFileSync(filePath, 'utf8');
  let changed = false;
  let applied = 0;

  for (const { pattern, replacement, desc } of replacements) {
    totalPatches++;
    const before = content;
    content = content.replace(pattern, replacement);
    if (content !== before) {
      applied++;
      changed = true;
    } else {
      FAILED.push({ file: relPath, reason: `未匹配: ${desc}` });
    }
  }

  if (changed) {
    fs.writeFileSync(filePath, content, 'utf8');
  }
  okPatches += applied;
  log('PATCH', `${relPath}: ${applied}/${replacements.length} 项替换成功`);
}

// ==========================================
console.log('==========================================');
console.log('  Antigravity v2.1.4 中文汉化补丁');
console.log('==========================================');

// 1. Kill running processes
log('STEP', '1/7 关闭正在运行的 Antigravity...');
try {
  execSync('taskkill /F /IM Antigravity.exe', { stdio: 'ignore' });
  log('OK', '已关闭 Antigravity 进程');
} catch (e) {
  log('INFO', '未检测到运行中的实例');
}
execSync('powershell Start-Sleep -Seconds 1');

// 2. Backup current asar
log('STEP', '2/7 备份当前 app.asar...');
if (!fs.existsSync(BACKUP_DIR)) fs.mkdirSync(BACKUP_DIR, { recursive: true });
const backupName = `app.asar.backup.${Date.now()}`;
fs.copyFileSync(ASAR_PATH, path.join(BACKUP_DIR, backupName));
log('OK', `已备份为 ${backupName}`);

// Clean old backups (keep last 3)
try {
  const backups = fs.readdirSync(BACKUP_DIR)
    .filter(f => f.startsWith('app.asar.backup.'))
    .sort()
    .reverse();
  for (const f of backups.slice(3)) {
    fs.unlinkSync(path.join(BACKUP_DIR, f));
  }
} catch (_) {}

// 3. Extract ASAR
log('STEP', '3/7 解压 app.asar...');
if (fs.existsSync(TEMP_DIR)) {
  fs.rmSync(TEMP_DIR, { recursive: true, force: true });
}
try {
  execSync(`npx asar extract "${ASAR_PATH}" "${TEMP_DIR}"`, { stdio: 'pipe' });
  log('OK', '解压成功');
} catch (err) {
  log('ERROR', '解压失败: ' + err.message);
  process.exit(1);
}

// 4. Patch backend files
log('STEP', '4/7 修改后端文件...');

// --- menu.js ---
patchFile('dist/menu.js', [
  {
    pattern: /(?<=label: ')New Window(?=')/g,
    replacement: '新建窗口',
    desc: 'New Window → 新建窗口',
  },
  {
    pattern: /(?<=label: ')Docs(?=')/g,
    replacement: '官方文档',
    desc: 'Docs → 官方文档',
  },
]);

// --- tray.js (v2.1.4 结构已变，精确匹配整段赋值) ---
patchFile('dist/tray.js', [
  {
    pattern: /countItem\.label\s*=\s*\(count > 0 \? `\$\{count\}` : 'No'\)\s*\+\s*' agent'\s*\+\s*\(count === 1 \? '' : 's'\)\s*\+\s*' running';/,
    replacement: "countItem.label = (count > 0 ? `${count} 个智能体正在运行` : '暂无智能体运行');",
    desc: 'tray agent count 汉化',
  },
]);

// --- main.js ---
patchFile('dist/main.js', [
  {
    pattern: /(?<=label: ')No agents running(?=')/g,
    replacement: '暂无智能体运行',
    desc: 'No agents running → 暂无智能体运行',
  },
  {
    pattern: /label: `Open \$\{electron_1\.app\.getName\(\)\}`/g,
    replacement: 'label: `打开 ${electron_1.app.getName()}`',
    desc: 'Open → 打开 (托盘菜单)',
  },
  {
    pattern: /(?<=label: ')Quit(?=')/g,
    replacement: '彻底退出',
    desc: 'Quit → 彻底退出',
  },
  {
    pattern: /(?<=label: ')New Window(?=')/g,
    replacement: '新建窗口',
    desc: 'New Window → 新建窗口',
  },
  {
    pattern: /(?<=showErrorBox\()'Startup failed'/g,
    replacement: "'启动失败'",
    desc: 'Startup failed → 启动失败',
  },
  {
    pattern: /(?<=showErrorBox\()'Binary not found'/g,
    replacement: "'找不到核心组件'",
    desc: 'Binary not found → 找不到核心组件',
  },
  {
    pattern: /`language_server binary not found at:\\n\$\{languageServer_1\.LS_BINARY\}\\n\\nPlease build set a valid location\.`/g,
    replacement: '`未找到语言服务器二进制文件：\\n${languageServer_1.LS_BINARY}\\n\\n请构建或设置有效路径。`',
    desc: 'LS binary not found 错误',
  },
  {
    pattern: /buttons: \['Cancel', 'Quit'\]/g,
    replacement: "buttons: ['取消', '退出']",
    desc: '退出确认按钮',
  },
  {
    pattern: /title: 'Confirm Quit'/g,
    replacement: "title: '确认退出'",
    desc: '退出确认标题',
  },
  {
    pattern: /message: 'Are you sure you want to quit\?'/g,
    replacement: "message: '您确定要退出吗？'",
    desc: '退出确认消息',
  },
  {
    pattern: /detail: 'There may be agents or background tasks running\.'/g,
    replacement: "detail: '可能还有智能体或后台任务正在运行。'",
    desc: '退出确认详情',
  },
  {
    pattern: /console\.log\('Language Server process is not running\.'\);/g,
    replacement: "console.log('语言服务器进程未在运行。');",
    desc: 'LS 未运行状态日志',
  },
]);

// --- updater.js ---
patchFile('dist/updater.js', [
  {
    pattern: /MenuUpdateStep\["CheckForUpdates"\] = "Check for Updates"/g,
    replacement: 'MenuUpdateStep["CheckForUpdates"] = "检查更新"',
    desc: 'Check for Updates → 检查更新',
  },
  {
    pattern: /MenuUpdateStep\["CheckingForUpdates"\] = "Checking for Updates\.\.\."/g,
    replacement: 'MenuUpdateStep["CheckingForUpdates"] = "正在检查更新..."',
    desc: 'Checking for Updates → 正在检查更新',
  },
  {
    pattern: /MenuUpdateStep\["DownloadingUpdate"\] = "Downloading Update\.\.\."/g,
    replacement: 'MenuUpdateStep["DownloadingUpdate"] = "正在下载更新..."',
    desc: 'Downloading Update → 正在下载更新',
  },
  {
    pattern: /MenuUpdateStep\["RestartToUpdate"\] = "Restart to Update"/g,
    replacement: 'MenuUpdateStep["RestartToUpdate"] = "重启以更新"',
    desc: 'Restart to Update → 重启以更新',
  },
  {
    pattern: /title: 'Check for Updates'/g,
    replacement: "title: '检查更新'",
    desc: '检查更新弹窗标题',
  },
  {
    pattern: /message: 'No updates available'/g,
    replacement: "message: '当前已是最新版本'",
    desc: 'No updates available → 当前已是最新版本',
  },
  {
    pattern: /buttons: \['OK'\]/g,
    replacement: "buttons: ['确定']",
    desc: 'OK → 确定',
  },
]);

// --- ipcHandlers.js ---
patchFile('dist/ipcHandlers.js', [
  {
    pattern: /title: 'Open workspace'/g,
    replacement: "title: '打开工作区'",
    desc: 'Open workspace → 打开工作区',
  },
  {
    pattern: /`Failed to read logs: \$\{String\(err\)\}`/g,
    replacement: '`读取日志失败: ${String(err)}`',
    desc: 'Failed to read logs → 读取日志失败',
  },
]);

// --- loadingOverlay.js ---
patchFile('dist/loadingOverlay.js', [
  {
    pattern: />Loading Antigravity</g,
    replacement: '>正在加载 Antigravity<',
    desc: 'Loading Antigravity → 正在加载 Antigravity',
  },
]);

// --- wizardHtml.js ---
patchFile('dist/ideInstall/wizardHtml.js', [
  {
    pattern: />Welcome to Antigravity</g,
    replacement: '>欢迎使用 Antigravity<',
    desc: 'Welcome to Antigravity → 欢迎使用',
  },
  {
    pattern: />Setting up…</g,
    replacement: '>正在设置...<',
    desc: 'Setting up… → 正在设置',
  },
  {
    pattern: />Welcome to the new Antigravity!</g,
    replacement: '>欢迎使用新版 Antigravity！<',
    desc: 'Welcome to the new Antigravity → 欢迎使用新版',
  },
  {
    pattern: /Antigravity has been redesigned to put agents first with new capabilities\. If you'd still like a code editor, you can download it as a separate app named <b>Antigravity IDE<\/b>\./g,
    replacement: 'Antigravity 已重新设计，以智能体为核心，带来全新能力。如果您仍需要代码编辑器，可以下载名为 <b>Antigravity IDE</b> 的独立应用。',
    desc: 'wizard 介绍文案',
  },
  {
    pattern: />Download the Antigravity IDE</g,
    replacement: '>下载 Antigravity IDE<',
    desc: 'Download the Antigravity IDE → 下载 Antigravity IDE',
  },
  {
    pattern: />Explore the new Antigravity</g,
    replacement: '>探索新版 Antigravity<',
    desc: 'Explore the new Antigravity → 探索新版',
  },
]);

// --- languageServer.js ---
patchFile('dist/languageServer.js', [
  {
    pattern: /`\\nLanguage server crashed: \$\{summary\}`/g,
    replacement: '`\\n语言服务器崩溃: ${summary}`',
    desc: 'Language server crashed → 语言服务器崩溃',
  },
  {
    pattern: /`Language server crashed \$\{MAX_RESTARTS\} times in a row\. Giving up\.`/g,
    replacement: '`语言服务器连续崩溃 ${MAX_RESTARTS} 次，放弃重启。`',
    desc: 'LS crash max retries',
  },
  {
    pattern: /'Shutting down language server…'/g,
    replacement: "'正在关闭语言服务器...'",
    desc: 'Shutting down language server → 正在关闭语言服务器',
  },
  {
    pattern: /`Failed to restart language server: \$\{err\.message\}`/g,
    replacement: '`重启语言服务器失败: ${err.message}`',
    desc: 'Failed to restart LS → 重启语言服务器失败',
  },
  {
    pattern: /'  Please visit the following URL to authorize\.'/g,
    replacement: "'  请访问以下链接进行授权。'",
    desc: 'OAuth URL 授权提示',
  },
  {
    pattern: /'  After authorizing, paste the authorization code below\.'/g,
    replacement: "'  授权完成后，请在下方粘贴授权码。'",
    desc: 'OAuth 粘贴授权码提示',
  },
  {
    pattern: /`Attempting restart \$\{_restartCount\}\/\$\{MAX_RESTARTS\} in \$\{RESTART_COOLDOWN_MS \/ 1000\}s\.\.\.`/g,
    replacement: '`正在尝试重启 (${_restartCount}/${MAX_RESTARTS})，等待 ${RESTART_COOLDOWN_MS / 1000} 秒...`',
    desc: 'LS 重启尝试日志',
  },
  {
    pattern: /'--- Crash Stack Trace ---'/g,
    replacement: "'--- 崩溃堆栈跟踪 ---'",
    desc: '崩溃堆栈标题',
  },
  {
    pattern: /'--- End Crash Stack trace ---'/g,
    replacement: "'--- 崩溃堆栈跟踪结束 ---'",
    desc: '崩溃堆栈结束标记',
  },
  {
    pattern: /`Language server \(PID \$\{pid\}\) did not exit gracefully within 5s\. Sending SIGKILL\.`/g,
    replacement: '`语言服务器 (PID ${pid}) 未能在 5 秒内正常退出，正在发送 SIGKILL。`',
    desc: 'LS SIGKILL 警告',
  },
]);

// --- ideInstall/service.js ---
patchFile('dist/ideInstall/service.js', [
  {
    pattern: /'Too many redirects'/g,
    replacement: "'重定向次数过多'",
    desc: 'Too many redirects → 重定向次数过多',
  },
  {
    pattern: /'No \.app bundle found in the downloaded archive'/g,
    replacement: "'下载的归档中未找到 .app 应用包'",
    desc: 'No .app bundle → 未找到应用包',
  },
  {
    pattern: /`Unsupported platform: \$\{process\.platform\}`/g,
    replacement: '`不支持的平台: ${process.platform}`',
    desc: 'Unsupported platform → 不支持的平台',
  },
]);

// --- ideInstall/constants.js ---
patchFile('dist/ideInstall/constants.js', [
  {
    pattern: /`Failed to fetch IDE download URL: \$\{response\.status\} \$\{response\.statusText\}`/g,
    replacement: '`获取 IDE 下载链接失败: ${response.status} ${response.statusText}`',
    desc: 'Failed to fetch IDE URL → 获取 IDE 下载链接失败',
  },
  {
    pattern: /`No download URL found in the auto-updater response for platform: \$\{platformKey\}`/g,
    replacement: '`自动更新响应中未找到平台 ${platformKey} 的下载链接`',
    desc: 'No download URL → 未找到下载链接',
  },
]);

// 5. Inject preload.js translator
log('STEP', '5/7 植入前端 DOM 翻译器 (preload.js)...');

const preloadPath = path.join(TEMP_DIR, 'dist', 'preload.js');
if (!fs.existsSync(preloadPath)) {
  log('ERROR', '找不到 preload.js！');
  process.exit(1);
}

let preloadContent = fs.readFileSync(preloadPath, 'utf8');

const MARKER = '// ==========================================';
const MARKER_CN = 'Chinese Translation Patch (Global UI)';

// Remove any old patch first
const markerIdx = preloadContent.indexOf(MARKER);
if (markerIdx !== -1) {
  preloadContent = preloadContent.substring(0, markerIdx);
}

const translationScript = `
// ==========================================
// Chinese Translation Patch (Global UI) v2.1.4
// ==========================================
(function() {
  const translationMap = {
    // Common UI
    "Cancel": "取消", "Save": "保存", "Close": "关闭", "Open": "打开", "Edit": "编辑", "Delete": "删除",
    "Search": "搜索", "Refresh": "刷新", "Copy": "复制", "Share": "分享", "Confirm": "确认", "Yes": "是", "No": "否",
    "Clear": "清除", "Done": "完成", "Continue": "继续", "Submit": "提交",
    // Sidebar Tabs
    "General": "通用", "Account": "账户", "Permissions": "权限", "Appearance": "外观",
    "Models": "模型", "Customizations": "自定义", "Browser": "浏览器", "App": "应用",
    "Conversations": "会话", "Shortcuts": "快捷键", "Provide Feedback": "提供反馈",
    "Not in Project": "非项目内", "Settings": "设置",
    // Sidebar Top
    "New Conversation": "新会话", "Conversation History": "历史会话",
    "Scheduled Tasks": "定时任务", "Projects": "项目", "See all": "查看全部",
    "Search Conversations": "搜索会话", "Clear History": "清除历史记录",
    // Chat & Inputs
    "Add Context": "添加上下文", "Media": "媒体", "Mentions": "提及 (@)", "Actions": "操作",
    "Ask anything, @ to mention, / for actions": "向我提问，输入 @ 提及，/ 执行操作",
    "Stop generating": "停止生成", "Regenerate": "重新生成",
    "Selected Model": "已选模型", "No model selected": "未选择模型",
    // Customizations
    "Configure default behaviors, skills, and MCP servers.": "配置默认行为、技能和 MCP 服务端。",
    "Token Usage": "Token 使用量",
    "If the budget is exceeded, large customizations will be truncated automatically.": "如果超出额度，大型自定义项将被自动截断。",
    "The breakdown below shows token usage from customizations like skills, rules, and MCP servers.": "以下明细展示来自技能、规则和 MCP 服务端等自定义项的 Token 使用量。",
    "There are no customizations enabled.": "未启用任何自定义项。",
    "You currently don't have any MCP Servers installed. Add one using the button above or through a conversation.": "您当前未安装任何 MCP 服务端。请使用上方按钮或通过会话添加。",
    "Learn more": "了解更多", "Learn more.": "了解更多。",
    "Installed MCP Servers": "已安装的 MCP 服务端",
    "Add MCP +": "添加 MCP +",
    "No MCP Servers": "无 MCP 服务端",
    "Build With Google Plugins": "使用 Google 插件构建",
    "Customize": "自定义",
    // Conversations Settings
    "Agent Settings": "智能体设置",
    "Security Preset": "安全预设",
    "Learn more about Turbo mode": "了解更多关于极速模式的信息",
    "Turbo Mode": "极速模式", "Strict Mode": "严格模式", "Balanced Mode": "均衡模式",
    "Agent Behavior": "智能体行为",
    "Artifact Review Policy": "制品审查策略",
    "Always Proceed": "总是继续", "Always Ask": "总是询问",
    "Local Permissions": "本地权限",
    "global settings": "全局设置",
    "Learn more.": "了解更多。",
    "File Access Rules": "文件访问规则",
    "Network Access Rules": "网络访问规则",
    "Terminal Commands": "终端命令",
    "Commands Outside Sandbox": "沙箱外的命令",
    "MCP Tools": "MCP 工具",
    // Other Settings
    "Run in background when closing window": "关闭窗口时在后台运行",
    "Check for updates on startup": "启动时检查更新",
    "Language": "语言", "System Default": "系统默认", "English": "英文", "Chinese": "中文",
    "Auto Update": "自动更新", "Launch on Startup": "开机自启",
    "Sign In": "登录", "Sign Out": "退出登录", "User Profile": "用户资料",
    "Username": "用户名", "Email": "电子邮箱", "Status": "状态",
    "Signed In": "已登录", "Not Signed In": "未登录",
    "Theme": "主题", "Theme Mode": "主题模式", "System theme": "系统主题",
    "Light Mode": "浅色模式", "Dark Mode": "深色模式", "Font Size": "字体大小",
    "Zoom Level": "缩放级别", "Custom CSS": "自定义 CSS", "System": "系统",
    "Light": "浅色", "Dark": "深色", "Default": "默认", "Normal": "正常",
    "Large": "大", "Small": "小",
    "Select Model": "选择模型", "API Key": "API 密钥", "Temperature": "温度",
    "Max Tokens": "最大 Token 数", "Model Provider": "模型提供商",
    "Custom Models": "自定义模型", "Add Model": "添加模型",
    "Model Name": "模型名称", "Endpoint": "接口地址",
    "System Prompt": "系统提示词", "Custom Skills": "自定义技能",
    "Add Custom Skill": "添加自定义技能",
    "Browser Path": "浏览器路径", "Headless Mode": "无头模式",
    "Chromium path": "Chromium 浏览器路径",
    "Keyboard Shortcuts": "键盘快捷键", "Command Palette": "命令面板",
    "New Window": "新建窗口", "Toggle DevTools": "切换开发者工具",
    "Zoom In": "放大", "Zoom Out": "缩小", "Reset Zoom": "重置缩放",
    // Account
    "Manage your plan, credentials, and general preferences.": "管理您的计划、凭证和常规偏好设置。",
    "Enable Telemetry": "启用遥测",
    "Marketing Emails": "营销电子邮件",
    "Your Plan: Google AI Pro": "您的计划：Google AI Pro",
    "Upgrade": "升级",
    "Terms of Service": "服务条款",
    "You can upgrade to a Google AI Ultra plan to receive higher rate limits.": "您可以升级到 Google AI Ultra 计划以获得更高的速率限制。",
    "Enable AI Credit Overages": "启用 AI 积分超额",
    "When toggled on, Antigravity will use your AI credits to fulfill model requests once you're out of model quota. If you run out of both quota and credits, requests to non-free models will fail.": "开启后，Antigravity 将在模型配额用完后使用您的 AI 积分处理模型请求。如果您同时用完配额和积分，对非免费模型的请求将失败。",
    "Model Quota": "模型配额",
    "Within each group, models share a weekly limit. Five Hour Limit models have a separate 5-hour rolling window that limits requests within any given 5-hour period.": "在每个分组内，模型共享每周限额。五小时限额模型有独立的 5 小时滚动窗口，限制任意 5 小时内的请求数。",
    "Gemini Models": "Gemini 模型",
    "Weekly Limit": "每周限额",
    "Five Hour Limit": "五小时限额",
    "You can toggle AI credit overages per model.": "您可以按模型切换 AI 积分超额。",
    "Not in Project": "非项目内",
    // Browser
    "Browser URL": "浏览器地址",
    "Browser Settings": "浏览器设置",
    "Browser Javascript Execution Policy": "浏览器 Javascript 执行策略",
    "Request Review": "请求审查",
    "Actuation Permissions": "操作权限",
    "Browser Actuation Rules": "浏览器操作规则",
    // App
    "App Settings": "应用设置",
    "Manage application settings.": "管理应用设置。",
    "Prevent Sleep": "防止睡眠",
    "Keep In Menu Bar": "保持在菜单栏",
    "Notifications": "通知",
    "Notification Settings": "通知设置",
    "Open System Preferences": "打开系统偏好设置",
    // Actions
    "Delete": "删除", "Remove": "移除", "Retry": "重试", "Apply": "应用",
    "Back": "返回", "Next": "下一步", "Finish": "完成", "Create": "创建",
    "Update": "更新", "Download": "下载", "Install": "安装", "Restart": "重启",
    "Skip": "跳过", "Enable": "启用", "Disable": "禁用", "Manage": "管理",
    "Details": "详情", "More": "更多", "Less": "更少",
    "Show": "显示", "Hide": "隐藏", "Select": "选择", "Browse": "浏览",
    "Reset": "重置", "Upload": "上传", "Export": "导出", "Import": "导入",
    "All": "全部", "None": "无", "Unknown": "未知",
    "Error": "错误", "Warning": "警告", "Success": "成功", "Failed": "失败",
    "Loading": "加载中", "Connecting": "正在连接",
    "Connected": "已连接", "Disconnected": "已断开",
    "Pending": "等待中", "Running": "运行中", "Stopped": "已停止",
    "Paused": "已暂停", "Enabled": "已启用", "Disabled": "已禁用",
    "Required": "必填", "Optional": "可选",
    // Navigation
    "Home": "主页", "History": "历史记录", "Help": "帮助",
    "Docs": "官方文档", "Documentation": "文档",
    "Feedback": "反馈", "About": "关于",
    "Preferences": "偏好设置", "Profile": "个人资料",
    "Workspace": "工作区", "Workspaces": "工作区",
    "Project": "项目", "New Project": "新建项目", "Open Project": "打开项目",
    "Recent Projects": "最近项目", "No projects": "暂无项目",
    "No conversations": "暂无会话", "No results": "无结果",
    "No results found": "未找到结果", "Search results": "搜索结果",
    // App-specific
    "Open App": "打开应用", "Open Antigravity": "打开 Antigravity",
    "No agents running": "暂无智能体运行",
    "Check for Updates": "检查更新",
    "Checking for Updates...": "正在检查更新...",
    "Downloading Update...": "正在下载更新...",
    "Restart to Update": "重启以更新",
    "No updates available": "当前已是最新版本",
    "Update available": "发现可用更新",
    "Update downloaded": "更新已下载",
    "Open workspace": "打开工作区", "Choose workspace": "选择工作区",
    "Startup failed": "启动失败", "Binary not found": "找不到核心组件",
    "Loading Antigravity": "正在加载 Antigravity",
    "Welcome to Antigravity": "欢迎使用 Antigravity",
    "Welcome to the new Antigravity!": "欢迎使用新版 Antigravity！",
    "Settings": "设置",
    // Status
    "Thinking": "思考中", "Thinking...": "思考中...",
    "Generating": "生成中", "Generating...": "生成中...",
    "Working": "工作中", "Working...": "工作中...",
    "Analyzing": "分析中", "Analyzing...": "分析中...",
    "Searching": "搜索中", "Reading": "读取中", "Writing": "写入中",
    "Running command": "正在运行命令",
    // Permissions
    "Approve": "批准", "Reject": "拒绝",
    "Allow": "允许", "Deny": "拒绝",
    "Always allow": "总是允许", "Ask every time": "每次询问",
    "Auto-approve": "自动批准", "Review": "审查",
    "Review changes": "审查更改", "Accept": "接受",
    "Accept all": "全部接受", "Discard": "丢弃",
    "Discard changes": "丢弃更改",
    // Tasks
    "New Task": "新建任务", "Create Task": "创建任务",
    "Task Name": "任务名称", "Schedule": "计划",
    "Run Now": "立即运行", "Last run": "上次运行",
    "Next run": "下次运行", "No scheduled tasks": "暂无定时任务",
    // IDE
    "Files": "文件", "File": "文件", "View": "视图",
    "Window": "窗口", "Explorer": "资源管理器", "Extensions": "扩展",
    "Source Control": "源代码管理", "Run and Debug": "运行和调试",
    "Output": "输出", "Terminal": "终端", "Problems": "问题",
    "Welcome": "欢迎", "Getting Started": "入门指南",
    "Recent": "最近使用", "Open Folder": "打开文件夹",
    "Clone Repository": "克隆代码库"
  };

  function translate(node) {
    if (!node) return;
    if (node.nodeType === 3) { // TEXT_NODE
      const text = node.nodeValue;
      if (!text) return;
      const trimmed = text.trim().replace(/\\s+/g, ' ');
      if (trimmed === '') return;

      let translated = translationMap[trimmed];

      if (!translated) {
        if (/^Version\\s+[\\d\\.]+/.test(trimmed)) {
          translated = trimmed.replace(/^Version\\s+/, '版本 ');
        } else if (/^App Version\\s+[\\d\\.]+/.test(trimmed)) {
          translated = trimmed.replace(/^App Version\\s+/, '应用版本 ');
        } else if (/^\\d+\\s+agents?\\s+running$/i.test(trimmed)) {
          translated = trimmed.match(/^\\d+/)[0] + ' 个智能体正在运行';
        } else if (/^No\\s+agents?\\s+running$/i.test(trimmed)) {
          translated = '暂无智能体运行';
        } else if (/^Open\\s/.test(trimmed)) {
          translated = trimmed.replace(/^Open\\s/, '打开 ');
        } else if (/^Learn more about\\s/.test(trimmed)) {
          const subject = trimmed.replace(/^Learn more about\\s/, '');
          translated = '了解更多关于 ' + subject + ' 的信息';
        }
      }

      if (translated) {
        const leading = text.match(/^\\s*/)[0];
        const trailing = text.match(/\\s*$/)[0];
        node.nodeValue = leading + translated + trailing;
      }
    } else if (node.nodeType === 1) { // ELEMENT_NODE
      const tagName = node.tagName;
      if (tagName === 'SCRIPT' || tagName === 'STYLE' || tagName === 'CODE' || tagName === 'PRE') return;

      ['placeholder', 'title', 'aria-label', 'alt'].forEach((attr) => {
        const value = node.getAttribute && node.getAttribute(attr);
        if (!value) return;
        const key = value.trim().replace(/\\s+/g, ' ');
        if (translationMap[key]) node.setAttribute(attr, translationMap[key]);
      });
      if ((tagName === 'INPUT' || tagName === 'BUTTON') && typeof node.value === 'string') {
        const key = node.value.trim().replace(/\\s+/g, ' ');
        if (translationMap[key]) node.value = translationMap[key];
      }
      for (let child = node.firstChild; child; child = child.nextSibling) {
        translate(child);
      }
    }
  }

  function startTranslation() {
    const target = document.documentElement;
    if (!target) return;
    const observer = new MutationObserver((mutations) => {
      observer.disconnect();
      for (const mutation of mutations) {
        if (mutation.type === 'childList') {
          for (const addedNode of mutation.addedNodes) translate(addedNode);
        } else if (mutation.type === 'characterData') {
          translate(mutation.target);
        }
      }
      observer.observe(target, { childList: true, subtree: true, characterData: true });
    });
    translate(target);
    observer.observe(target, { childList: true, subtree: true, characterData: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startTranslation);
  } else {
    startTranslation();
  }
})();
`;

fs.writeFileSync(preloadPath, preloadContent + '\n' + translationScript, 'utf8');
log('OK', 'preload.js 中文翻译器植入成功');

// 6. Repack ASAR
log('STEP', '6/7 重新打包 app.asar...');
try {
  execSync(`npx asar pack "${TEMP_DIR}" "${ASAR_PATH}"`, { stdio: 'pipe' });
  log('OK', '重新打包成功');
} catch (err) {
  log('ERROR', '重新打包失败: ' + err.message);
  log('INFO', '正在从备份恢复...');
  fs.copyFileSync(path.join(BACKUP_DIR, backupName), ASAR_PATH);
  process.exit(1);
}

// 7. Cleanup & restart
log('STEP', '7/7 清理临时文件并重启...');
try { fs.rmSync(TEMP_DIR, { recursive: true, force: true }); } catch (_) {}

try {
  const { spawn } = require('child_process');
  const child = spawn(APP_EXE, [], { detached: true, stdio: 'ignore' });
  child.unref();
} catch (err) {
  log('WARN', '自动重启失败，请手动打开 Antigravity');
}

// Summary
console.log('\n==========================================');
console.log('  补丁应用完成');
console.log('==========================================');
console.log(`  匹配成功: ${okPatches}/${totalPatches}`);
if (FAILED.length > 0) {
  console.log(`  未匹配项: ${FAILED.length}`);
  for (const f of FAILED) {
    console.log(`    - ${f.file}: ${f.reason}`);
  }
} else {
  console.log('  所有替换项均已成功匹配！');
}
console.log('==========================================\n');
