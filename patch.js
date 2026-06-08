const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// ==========================================
// 路径自动检测（兼容不同用户目录）
// ==========================================
const LOCAL_APP_DATA = process.env.LOCALAPPDATA || path.join(process.env.USERPROFILE || process.env.HOME, 'AppData', 'Local');
const ASAR_PATH = path.join(LOCAL_APP_DATA, 'Programs', 'Antigravity', 'resources', 'app.asar');
const APP_EXE = path.join(LOCAL_APP_DATA, 'Programs', 'Antigravity', 'Antigravity.exe');
const TEMP_DIR = path.join(__dirname, 'temp_extracted');

console.log('==========================================');
console.log('   Antigravity 全局深度中文汉化补丁 v2.1   ');
console.log('==========================================');
console.log(`  安装路径: ${ASAR_PATH}`);
console.log('');

// 检查安装路径是否存在
if (!fs.existsSync(ASAR_PATH)) {
  console.error(`❌ 未找到 Antigravity 的 app.asar 文件！`);
  console.error(`   请确认 Antigravity 已安装在: ${ASAR_PATH}`);
  console.error(`   如果安装在其他位置，请修改脚本中的 ASAR_PATH 变量。`);
  process.exit(1);
}

// 1. 关闭正在运行的 Antigravity 进程
console.log('\n[1/6] 正在关闭正在运行的 Antigravity 实例...');
try {
  execSync('taskkill /F /IM Antigravity.exe', { stdio: 'ignore' });
  console.log('已强制关闭 Antigravity 进程。');
} catch (e) {
  console.log('未检测到正在运行的 Antigravity 实例。');
}

// 等待文件释放
execSync('powershell Start-Sleep -Seconds 1');

// 2. 解压 app.asar
console.log('\n[2/6] 正在解压 app.asar...');
if (fs.existsSync(TEMP_DIR)) {
  try {
    fs.rmSync(TEMP_DIR, { recursive: true, force: true });
  } catch (err) {
    console.error('清理旧的临时目录失败，请手动删除 temp_extracted 文件夹：', err.message);
  }
}
try {
  execSync(`npx asar extract "${ASAR_PATH}" "${TEMP_DIR}"`, { stdio: 'inherit' });
  console.log('app.asar 解压成功。');
} catch (err) {
  console.error('解压 app.asar 失败！请确保 Antigravity 已关闭。', err.message);
  process.exit(1);
}

// ==========================================
// 3. 修改后端文件（菜单、弹窗、托盘等）
// ==========================================
console.log('\n[3/6] 正在修改底层菜单、弹窗和托盘组件...');

// --- menu.js ---
let menuPath = path.join(TEMP_DIR, 'dist', 'menu.js');
if (fs.existsSync(menuPath)) {
  let content = fs.readFileSync(menuPath, 'utf8');
  content = content.replace(/label: 'New Window'/g, "label: '新建窗口'");
  content = content.replace(/label: 'Docs'/g, "label: '官方文档'");
  fs.writeFileSync(menuPath, content, 'utf8');
}

// --- tray.js ---
let trayPath = path.join(TEMP_DIR, 'dist', 'tray.js');
if (fs.existsSync(trayPath)) {
  let content = fs.readFileSync(trayPath, 'utf8');
  content = content.replace(/countItem\.label\s*=\s*(?:[\s\S]*?)running';/g, "countItem.label = (count > 0 ? count + ' 个' : '暂无') + '智能体正在运行';");
  fs.writeFileSync(trayPath, content, 'utf8');
}

// --- main.js ---
let mainPath = path.join(TEMP_DIR, 'dist', 'main.js');
if (fs.existsSync(mainPath)) {
  let content = fs.readFileSync(mainPath, 'utf8');
  // 托盘菜单
  content = content.replace(/label: 'No agents running'/g, "label: '暂无智能体运行'");
  content = content.replace(/label: `Open \$\{electron_1\.app\.getName\(\)\}`/g, "label: `打开 ${electron_1.app.getName()}`");
  content = content.replace(/label: 'Quit'/g, "label: '彻底退出'");
  content = content.replace(/label: 'New Window'/g, "label: '新建窗口'");
  // 错误弹窗
  content = content.replace(/'Startup failed'/g, "'启动失败'");
  content = content.replace(/'Binary not found'/g, "'找不到核心组件'");
  content = content.replace(/`language_server binary not found at:\\n\$\{languageServer_1\.LS_BINARY\}\\n\\nPlease build set a valid location\.`/g, "`未找到语言服务器二进制文件：\\n${languageServer_1.LS_BINARY}\\n\\n请构建或设置有效路径。`");
  // 退出确认弹窗
  content = content.replace(/buttons: \['Cancel', 'Quit'\]/g, "buttons: ['取消', '退出']");
  content = content.replace(/title: 'Confirm Quit'/g, "title: '确认退出'");
  content = content.replace(/message: 'Are you sure you want to quit\?'/g, "message: '您确定要退出吗？'");
  content = content.replace(/detail: 'There may be agents or background tasks running\.'/g, "detail: '可能还有智能体或后台任务正在运行。'");
  fs.writeFileSync(mainPath, content, 'utf8');
}

// --- updater.js ---
let updaterPath = path.join(TEMP_DIR, 'dist', 'updater.js');
if (fs.existsSync(updaterPath)) {
  let content = fs.readFileSync(updaterPath, 'utf8');
  content = content.replace(/MenuUpdateStep\["CheckForUpdates"\] = "Check for Updates"/g, 'MenuUpdateStep["CheckForUpdates"] = "检查更新"');
  content = content.replace(/MenuUpdateStep\["CheckingForUpdates"\] = "Checking for Updates\.\.\."/g, 'MenuUpdateStep["CheckingForUpdates"] = "正在检查更新..."');
  content = content.replace(/MenuUpdateStep\["DownloadingUpdate"\] = "Downloading Update\.\.\."/g, 'MenuUpdateStep["DownloadingUpdate"] = "正在下载更新..."');
  content = content.replace(/MenuUpdateStep\["RestartToUpdate"\] = "Restart to Update"/g, 'MenuUpdateStep["RestartToUpdate"] = "重启以更新"');
  content = content.replace(/title: 'Check for Updates'/g, "title: '检查更新'");
  content = content.replace(/message: 'No updates available'/g, "message: '当前已是最新版本'");
  content = content.replace(/buttons: \['OK'\]/g, "buttons: ['确定']");
  fs.writeFileSync(updaterPath, content, 'utf8');
}

// --- ipcHandlers.js ---
let ipcPath = path.join(TEMP_DIR, 'dist', 'ipcHandlers.js');
if (fs.existsSync(ipcPath)) {
  let content = fs.readFileSync(ipcPath, 'utf8');
  content = content.replace(/title: 'Open workspace'/g, "title: '打开工作区'");
  content = content.replace(/`Failed to read logs: \$\{String\(err\)\}`/g, "`读取日志失败: ${String(err)}`");
  fs.writeFileSync(ipcPath, content, 'utf8');
}

// --- loadingOverlay.js ---
let loadingPath = path.join(TEMP_DIR, 'dist', 'loadingOverlay.js');
if (fs.existsSync(loadingPath)) {
  let content = fs.readFileSync(loadingPath, 'utf8');
  content = content.replace(/Loading Antigravity/g, '正在加载 Antigravity');
  fs.writeFileSync(loadingPath, content, 'utf8');
}

// --- ideInstall/wizardHtml.js ---
let wizardPath = path.join(TEMP_DIR, 'dist', 'ideInstall', 'wizardHtml.js');
if (fs.existsSync(wizardPath)) {
  let content = fs.readFileSync(wizardPath, 'utf8');
  content = content.replace(/<title>Welcome to Antigravity<\/title>/g, '<title>欢迎使用 Antigravity</title>');
  content = content.replace(/Setting up…/g, '正在设置...');
  content = content.replace(/<h1>Welcome to the new Antigravity!<\/h1>/g, '<h1>欢迎使用新版 Antigravity！</h1>');
  content = content.replace(/Antigravity has been redesigned to put agents first with new capabilities\. If you'd still like a code editor, you can download it as a separate app named <b>Antigravity IDE<\/b>\./g, 'Antigravity 已重新设计，以智能体为核心，带来全新能力。如果您仍需要代码编辑器，可以下载名为 <b>Antigravity IDE</b> 的独立应用。');
  content = content.replace(/<span>Download the Antigravity IDE<\/span>/g, '<span>下载 Antigravity IDE</span>');
  content = content.replace(/<button class="btn-primary" id="btn-skip">Explore the new Antigravity<\/button>/g, '<button class="btn-primary" id="btn-skip">探索新版 Antigravity</button>');
  fs.writeFileSync(wizardPath, content, 'utf8');
}

// --- languageServer.js ---
let lsPath = path.join(TEMP_DIR, 'dist', 'languageServer.js');
if (fs.existsSync(lsPath)) {
  let content = fs.readFileSync(lsPath, 'utf8');
  content = content.replace(/`\\nLanguage server crashed: \$\{summary\}`/g, '`\\n语言服务器崩溃: ${summary}`');
  content = content.replace(/`Language server crashed \$\{MAX_RESTARTS\} times in a row\. Giving up\.`/g, '`语言服务器连续崩溃 ${MAX_RESTARTS} 次，放弃重启。`');
  content = content.replace(/'Shutting down language server…'/g, "'正在关闭语言服务器...'");
  content = content.replace(/`Failed to restart language server: \$\{err\.message\}`/g, '`重启语言服务器失败: ${err.message}`');
  fs.writeFileSync(lsPath, content, 'utf8');
}

// --- ideInstall/service.js ---
let svcPath = path.join(TEMP_DIR, 'dist', 'ideInstall', 'service.js');
if (fs.existsSync(svcPath)) {
  let content = fs.readFileSync(svcPath, 'utf8');
  content = content.replace(/'Too many redirects'/g, "'重定向次数过多'");
  content = content.replace(/'No \.app bundle found in the downloaded archive'/g, "'下载的归档中未找到 .app 应用包'");
  content = content.replace(/`Unsupported platform: \$\{process\.platform\}`/g, '`不支持的平台: ${process.platform}`');
  fs.writeFileSync(svcPath, content, 'utf8');
}

// --- ideInstall/constants.js ---
let constPath = path.join(TEMP_DIR, 'dist', 'ideInstall', 'constants.js');
if (fs.existsSync(constPath)) {
  let content = fs.readFileSync(constPath, 'utf8');
  content = content.replace(/`Failed to fetch IDE download URL: \$\{response\.status\} \$\{response\.statusText\}`/g, '`获取 IDE 下载链接失败: ${response.status} ${response.statusText}`');
  content = content.replace(/`No download URL found in the auto-updater response for platform: \$\{platformKey\}`/g, '`自动更新响应中未找到平台 ${platformKey} 的下载链接`');
  fs.writeFileSync(constPath, content, 'utf8');
}

// ==========================================
// 4. 植入全局前端界面翻译器 (preload.js)
// ==========================================
console.log('\n[4/6] 正在植入全局前端界面翻译器 (preload.js)...');
const preloadPath = path.join(TEMP_DIR, 'dist', 'preload.js');
if (!fs.existsSync(preloadPath)) {
  console.error(`找不到 preload.js: ${preloadPath}`);
  process.exit(1);
}

let preloadContent = fs.readFileSync(preloadPath, 'utf8');

const translationScript = `
// ==========================================
// Chinese Translation Patch (Global UI)
// ==========================================
(function() {
  const translationMap = {
    // 通用 UI 元素
    "Cancel": "取消", "Save": "保存", "Close": "关闭", "Open": "打开", "Edit": "编辑", "Delete": "删除",
    "Search": "搜索", "Refresh": "刷新", "Copy": "复制", "Share": "分享", "Confirm": "确认", "Yes": "是", "No": "否",
    "Clear": "清除", "Done": "完成", "Continue": "继续", "Submit": "提交",

    // 左侧边栏标签页
    "General": "通用", "Account": "账户", "Permissions": "权限", "Appearance": "外观",
    "Models": "模型", "Customizations": "自定义", "Browser": "浏览器", "App": "应用",
    "Conversations": "会话", "Shortcuts": "快捷键", "Provide Feedback": "提供反馈",
    "Not in Project": "非项目内", "Settings": "设置",

    // 侧边栏顶部
    "New Conversation": "新会话",
    "Conversation History": "历史会话",
    "Scheduled Tasks": "定时任务",
    "Projects": "项目",
    "See all": "查看全部",
    "Search Conversations": "搜索会话",
    "Clear History": "清除历史记录",

    // 聊天与输入
    "Add Context": "添加上下文", "Media": "媒体", "Mentions": "提及 (@)", "Actions": "操作",
    "Ask anything, @ to mention, / for actions": "向我提问，输入 @ 提及，/ 执行操作",
    "Stop generating": "停止生成", "Regenerate": "重新生成",
    "Selected Model": "已选模型", "No model selected": "未选择模型",

    // 自定义选项卡
    "Configure default behaviors, skills, and MCP servers.": "配置默认行为、技能和 MCP 服务端。",
    "Token Usage": "Token 使用量",
    "The breakdown below shows token usage from customizations like skills, rules, and MCP.": "下方明细显示了来自技能、规则和 MCP 等自定义项的 Token 使用情况。",
    "If the budget is exceeded, large customizations will be truncated automatically.": "如果超出额度，大型自定义项将被自动截断。",
    "100.0% of the customization budget is available.": "100.0% 的自定义额度可用。",
    "No customizations found for this workspace.": "当前工作区未找到自定义项。",
    "Installed MCP Servers": "已安装的 MCP 服务端",
    "Add MCP +": "添加 MCP +",
    "No MCP Servers": "无 MCP 服务端",
    "You currently don't have any MCP Servers installed. Add an MCP server above": "您目前尚未安装任何 MCP 服务端。请在上方添加一个 MCP 服务端。",
    "Build With Google Plugins": "使用 Google 插件构建",
    "Customize": "自定义",

    // 会话设置
    "Agent settings and permissions for conversations outside of projects.": "项目外会话的智能体设置和权限。",
    "Agent Settings": "智能体设置",
    "Security Preset": "安全预设",
    "Choose a predefined security preset for the agent. This controls terminal auto-execution policy, and file access policy.": "为智能体选择预定义的安全预设。这控制了终端自动执行策略和文件访问策略。",
    "Learn more about Turbo mode": "了解更多关于极速模式的信息",
    "Turbo Mode": "极速模式",
    "Strict Mode": "严格模式",
    "Balanced Mode": "均衡模式",
    "Agent Behavior": "智能体行为",
    "Artifact Review Policy": "制品审查策略",
    "Specifies Agent's behavior when asking for review on artifacts, which are documents it creates to enable a richer conversation experience.": "指定智能体在请求审查制品（制品是它创建的文档，用于提供更丰富的对话体验）时的行为。",
    "Always Proceed": "总是继续",
    "Always Ask": "总是询问",
    "Local Permissions": "本地权限",
    "Inherits from ": "继承自 ",
    "global settings": "全局设置",
    ". Local permissions have higher priority. ": "。本地权限具有更高的优先级。",
    "Learn more.": "了解更多。",
    "File Access Rules": "文件访问规则",
    "Configure allowed and denied paths for file reads and writes.": "配置允许和拒绝的文件读写路径。",
    "Network Access Rules": "网络访问规则",
    "Configure allowed and denied URLs for reading.": "配置允许和拒绝读取的 URL。",
    "Terminal Commands": "终端命令",
    "Configure allowed terminal commands.": "配置允许的终端命令。",
    "Commands Outside Sandbox": "沙箱外的命令",
    "Configure allowed commands outside the sandbox.": "配置允许在沙箱外运行的命令。",
    "MCP Tools": "MCP 工具",
    "Configure allowed MCP tools.": "配置允许的 MCP 工具。",

    // 其他设置标签页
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
    "Add Custom Skill": "添加自定义技能", "System instructions for the AI.": "AI 的系统级指令。",
    "Browser Path": "浏览器路径", "Headless Mode": "无头模式 (Headless)",
    "Run browser in background (headless)": "在后台运行浏览器 (无头模式)",
    "Chromium path": "Chromium 浏览器路径",
    "Keyboard Shortcuts": "键盘快捷键", "Command Palette": "命令面板",
    "New Window": "新建窗口", "Toggle DevTools": "切换开发者工具",
    "Zoom In": "放大", "Zoom Out": "缩小", "Reset Zoom": "重置缩放",

    // 账户设置
    "Manage your plan, credentials, and general preferences.": "管理您的计划、凭证和常规偏好设置。",
    "Enable Telemetry": "启用遥测",
    "When toggled on, Antigravity collects usage data to help Google enhance performance and features.": "开启后，Antigravity 将收集使用数据，以帮助 Google 提升性能和功能。",
    "Marketing Emails": "营销电子邮件",
    "Receive product updates, tips, and promotions from Google Antigravity via email.": "通过电子邮件接收来自 Google Antigravity 的产品更新、提示和促销信息。",
    "Your Plan: Google AI Pro": "您的计划：Google AI Pro",
    "You can upgrade to a Google AI Ultra plan to receive the highest rate limits.": "您可以升级至 Google AI Ultra 计划以获得最高速率限制。",
    "Upgrade": "升级",
    "By using this app, you agree to its Terms of Service": "使用此应用即表示您同意其服务条款",
    "Terms of Service": "服务条款",

    // 浏览器设置
    "Browser Settings": "浏览器设置",
    "Configure the browser subagent. It requires Google Chrome to be installed. The browser subagent can be invoked by typing /browser in the conversation input box.": "配置浏览器子智能体。需要安装 Google Chrome。可以在对话输入框中输入 /browser 来调用浏览器子智能体。",
    "Browser Javascript Execution Policy": "浏览器 Javascript 执行策略",
    "Controls whether the agent can run custom JavaScript to automate complex browser actions.": "控制智能体是否可以运行自定义 JavaScript 来自动化复杂的浏览器操作。",
    "Request Review": "请求审查",
    "Actuation Permissions": "操作权限",
    "Browser Actuation Rules": "浏览器操作规则",
    "Configure allowed and denied URLs for browser actuation.": "配置允许和拒绝进行浏览器操作的 URL。",

    // 应用设置
    "App Settings": "应用设置",
    "Manage application settings.": "管理应用设置。",
    "Prevent Sleep": "防止睡眠",
    "Prevent the computer from sleeping while the app is running.": "在应用运行时防止计算机进入睡眠状态。",
    "Keep In Menu Bar": "保持在菜单栏",
    "The app will be accessible from the menu bar and will keep running in the background when all windows are closed.": "可以在菜单栏中访问此应用，并且在所有窗口关闭后它将继续在后台运行。",
    "Notifications": "通知",
    "Notification Settings": "通知设置",
    "To modify notification settings, open your operating system's system preferences.": "要修改通知设置，请打开您操作系统的系统偏好设置。",
    "Open System Preferences": "打开系统偏好设置",

    // 斜杠命令
    "Run until the specified goal is completely finished": "持续运行直到指定目标完全达成",
    "Run an instruction on a recurring schedule or as a one-time timer": "按重复计划或作为一次性计时器运行指令",
    "Invoke a browser agent for web tasks": "调用浏览器智能体执行网页任务",
    "Interview me to align on a plan": "通过访谈与我确认计划",
    "Invoke a team of agents to autonomously tackle large projects": "调用智能体团队自主处理大型项目",

    // 其他 IDE 元素
    "Files": "文件", "File": "文件", "View": "视图", "Window": "窗口",
    "Explorer": "资源管理器", "Extensions": "扩展",
    "Source Control": "源代码管理", "Run and Debug": "运行和调试",
    "Output": "输出", "Terminal": "终端", "Problems": "问题",
    "Welcome": "欢迎", "Getting Started": "入门指南",
    "Recent": "最近使用", "Open Folder": "打开文件夹", "Clone Repository": "克隆代码库"
  };

  function translate(node) {
    if (!node) return;
    if (node.nodeType === 3) { // TEXT_NODE
      const text = node.nodeValue;
      if (text) {
        const trimmed = text.trim().replace(/\\s+/g, ' ');
        if (trimmed === '') return;

        let translated = translationMap[trimmed];

        // 动态匹配
        if (!translated) {
          if (/^Version\\s+[\\d\\.]+/.test(trimmed)) {
            translated = trimmed.replace(/^Version\\s+/, '版本 ');
          } else if (/^App Version\\s+[\\d\\.]+/.test(trimmed)) {
            translated = trimmed.replace(/^App Version\\s+/, '应用版本 ');
          } else if (trimmed.startsWith('Learn more about ')) {
            translated = trimmed.replace('Learn more about ', '了解更多关于') + ' 的信息';
          }
        }

        if (translated) {
          const leading = text.match(/^\\s*/)[0];
          const trailing = text.match(/\\s*$/)[0];
          node.nodeValue = leading + translated + trailing;
        }
      }
    } else if (node.nodeType === 1) { // ELEMENT_NODE
      const tagName = node.tagName;
      if (tagName === 'SCRIPT' || tagName === 'STYLE' || tagName === 'CODE' || tagName === 'PRE') return;

      // 翻译常用属性
      if (node.placeholder && translationMap[node.placeholder.trim()]) {
        node.placeholder = translationMap[node.placeholder.trim()];
      }
      if (node.title && translationMap[node.title.trim()]) {
        node.title = translationMap[node.title.trim()];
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
          for (const addedNode of mutation.addedNodes) {
            translate(addedNode);
          }
        } else if (mutation.type === 'characterData') {
          translate(mutation.target);
        }
      }
      observer.observe(target, {
        childList: true,
        subtree: true,
        characterData: true
      });
    });

    translate(target);
    observer.observe(target, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startTranslation);
  } else {
    startTranslation();
  }
})();
`;

// 追加翻译脚本到 preload.js
if (!preloadContent.includes('Chinese Translation Patch (Global UI)')) {
  const patchStart = preloadContent.indexOf('// ==========================================');
  if (patchStart !== -1) {
    preloadContent = preloadContent.substring(0, patchStart);
  }
  fs.writeFileSync(preloadPath, preloadContent + '\n' + translationScript, 'utf8');
  console.log('preload.js 全局中文翻译器植入成功！');
} else {
  console.log('preload.js 已存在全局中文翻译器，自动覆盖更新...');
  const patchStart = preloadContent.indexOf('// ==========================================');
  if (patchStart !== -1) {
    preloadContent = preloadContent.substring(0, patchStart);
  }
  fs.writeFileSync(preloadPath, preloadContent + '\n' + translationScript, 'utf8');
}

// 5. 重新打包 app.asar
console.log('\n[5/6] 正在重新打包资源文件...');
try {
  execSync(`npx asar pack "${TEMP_DIR}" "${ASAR_PATH}"`, { stdio: 'inherit' });
  console.log('app.asar 重新打包成功。');
} catch (err) {
  console.error('重新打包 app.asar 失败！', err.message);
  process.exit(1);
}

// 6. 清理并启动
console.log('\n[6/6] 正在完成收尾并启动...');
try {
  fs.rmSync(TEMP_DIR, { recursive: true, force: true });
} catch (err) {}

try {
  const { spawn } = require('child_process');
  const child = spawn(APP_EXE, [], {
    detached: true,
    stdio: 'ignore'
  });
  child.unref();
} catch (err) {
  console.error('自动重启失败，请您手动双击桌面快捷方式打开。');
}

console.log('');
console.log('==========================================');
console.log('  太棒了！Antigravity 中文汉化补丁已成功应用！');
console.log('==========================================');
console.log('');
