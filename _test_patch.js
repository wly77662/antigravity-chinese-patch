const fs = require('fs');
const APP = 'temp_extracted_new';

let total = 0;
let ok = 0;
let fail = 0;

function test(file, replacements, label) {
  const fpath = `${APP}/dist/${file}`;
  if (!fs.existsSync(fpath)) {
    console.log(`  SKIP: ${file} (not found)`);
    fail++;
    return;
  }
  let content = fs.readFileSync(fpath, 'utf8');
  let matched = 0;
  for (const { pattern, desc } of replacements) {
    total++;
    if (pattern.test(content)) {
      matched++;
      ok++;
    } else {
      fail++;
      console.log(`  FAIL: ${file} - ${desc}`);
      console.log(`        Regex: ${pattern}`);
    }
  }
  console.log(`  ${label}: ${matched}/${replacements.length} OK`);
}

console.log('=== Testing patch patterns against Antigravity v2.1.4 ===\n');

// menu.js
test('menu.js', [
  { pattern: /(?<=label: ')New Window(?=')/g, desc: 'New Window' },
  { pattern: /(?<=label: ')Docs(?=')/g, desc: 'Docs' },
], 'menu.js');

// tray.js
test('tray.js', [
  { pattern: /countItem\.label\s*=\s*\(count > 0 \? `\$\{count\}` : 'No'\)\s*\+\s*' agent'\s*\+\s*\(count === 1 \? '' : 's'\)\s*\+\s*' running';/, desc: 'tray count' },
], 'tray.js');

// main.js
test('main.js', [
  { pattern: /(?<=label: ')No agents running(?=')/, desc: 'No agents running' },
  { pattern: /label: `Open \$\{electron_1\.app\.getName\(\)\}`/, desc: 'Open AppName' },
  { pattern: /(?<=label: ')Quit(?=')/, desc: 'Quit' },
  { pattern: /(?<=label: ')New Window(?=')/, desc: 'New Window' },
  { pattern: /(?<=showErrorBox\()'Startup failed'/, desc: 'Startup failed' },
  { pattern: /(?<=showErrorBox\()'Binary not found'/, desc: 'Binary not found' },
  { pattern: /`language_server binary not found at:\\n\$\{languageServer_1\.LS_BINARY\}\\n\\nPlease build set a valid location\.`/, desc: 'LS binary not found' },
  { pattern: /buttons: \['Cancel', 'Quit'\]/, desc: 'Cancel/Quit buttons' },
  { pattern: /title: 'Confirm Quit'/, desc: 'Confirm Quit' },
  { pattern: /message: 'Are you sure you want to quit\?'/, desc: 'Are you sure' },
  { pattern: /detail: 'There may be agents or background tasks running\.'/, desc: 'agents running detail' },
  { pattern: /console\.log\('Language Server process is not running\.'\)/, desc: 'LS not running log' },
], 'main.js');

// updater.js
test('updater.js', [
  { pattern: /MenuUpdateStep\["CheckForUpdates"\] = "Check for Updates"/, desc: 'CheckForUpdates' },
  { pattern: /MenuUpdateStep\["CheckingForUpdates"\] = "Checking for Updates\.\.\."/, desc: 'CheckingForUpdates' },
  { pattern: /MenuUpdateStep\["DownloadingUpdate"\] = "Downloading Update\.\.\."/, desc: 'DownloadingUpdate' },
  { pattern: /MenuUpdateStep\["RestartToUpdate"\] = "Restart to Update"/, desc: 'RestartToUpdate' },
  { pattern: /title: 'Check for Updates'/, desc: 'Check for Updates title' },
  { pattern: /message: 'No updates available'/, desc: 'No updates available' },
  { pattern: /buttons: \['OK'\]/, desc: 'OK button' },
], 'updater.js');

// ipcHandlers.js
test('ipcHandlers.js', [
  { pattern: /title: 'Open workspace'/, desc: 'Open workspace' },
  { pattern: /`Failed to read logs: \$\{String\(err\)\}`/, desc: 'Failed to read logs' },
], 'ipcHandlers.js');

// loadingOverlay.js
test('loadingOverlay.js', [
  { pattern: />Loading Antigravity</, desc: 'Loading Antigravity' },
], 'loadingOverlay.js');

// wizardHtml.js
test('ideInstall/wizardHtml.js', [
  { pattern: />Welcome to Antigravity</, desc: 'Welcome title' },
  { pattern: />Setting up…</, desc: 'Setting up' },
  { pattern: />Welcome to the new Antigravity!</, desc: 'Welcome H1' },
  { pattern: /Antigravity has been redesigned to put agents first/, desc: 'redesign text' },
  { pattern: />Download the Antigravity IDE</, desc: 'Download IDE' },
  { pattern: />Explore the new Antigravity</, desc: 'Explore btn' },
], 'wizardHtml.js');

// languageServer.js
test('languageServer.js', [
  { pattern: /`\\nLanguage server crashed: \$\{summary\}`/, desc: 'LS crashed' },
  { pattern: /`Language server crashed \$\{MAX_RESTARTS\} times in a row\. Giving up\.`/, desc: 'LS max restarts' },
  { pattern: /'Shutting down language server…'/, desc: 'Shutting down' },
  { pattern: /`Failed to restart language server: \$\{err\.message\}`/, desc: 'Failed restart' },
  { pattern: /'  Please visit the following URL to authorize\.'/, desc: 'OAuth URL prompt' },
  { pattern: /'  After authorizing, paste the authorization code below\.'/, desc: 'OAuth code prompt' },
  { pattern: /`Attempting restart \$\{_restartCount\}\/\$\{MAX_RESTARTS\} in \$\{RESTART_COOLDOWN_MS \/ 1000\}s\.\.\.`/, desc: 'Restart attempt' },
  { pattern: /'--- Crash Stack Trace ---'/, desc: 'Crash stack header' },
  { pattern: /'--- End Crash Stack trace ---'/, desc: 'Crash stack end' },
  { pattern: /`Language server \(PID \$\{pid\}\) did not exit gracefully within 5s\. Sending SIGKILL\.`/, desc: 'SIGKILL warning' },
], 'languageServer.js');

// ideInstall/service.js
test('ideInstall/service.js', [
  { pattern: /'Too many redirects'/, desc: 'Too many redirects' },
  { pattern: /'No \.app bundle found in the downloaded archive'/, desc: 'No .app bundle' },
  { pattern: /`Unsupported platform: \$\{process\.platform\}`/, desc: 'Unsupported platform' },
], 'service.js');

// ideInstall/constants.js
test('ideInstall/constants.js', [
  { pattern: /`Failed to fetch IDE download URL: \$\{response\.status\} \$\{response\.statusText\}`/, desc: 'IDE URL fetch fail' },
  { pattern: /`No download URL found in the auto-updater response for platform: \$\{platformKey\}`/, desc: 'No download URL' },
], 'constants.js');

console.log(`\n=== Result: ${ok}/${total} OK, ${fail} FAIL ===`);
