@echo off
chcp 65001 > nul
echo ==========================================
echo   Antigravity 中文汉化补丁
echo ==========================================
echo.
echo 正在检查 Node.js 环境...
node --version > nul 2>&1
if %errorlevel% neq 0 (
    echo [错误] 未检测到 Node.js，请先安装 Node.js
    echo 下载地址: https://nodejs.org/
    pause
    exit /b 1
)
echo Node.js 已就绪
echo.
echo 正在运行汉化补丁...
node patch.js
pause
