@echo off
title Antigravity Chinese Patch
chcp 65001 > nul
echo.
echo   ========================================
echo     Antigravity Chinese Patch v2.1.4
echo   ========================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo   [Error] Node.js not found. Please install Node.js first.
    echo.
    pause
    exit /b 1
)

cd /d "%~dp0"
node patch.js

echo.
echo   Press any key to exit...
pause >nul
