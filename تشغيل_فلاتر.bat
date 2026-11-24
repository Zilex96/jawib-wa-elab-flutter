@echo off
title Jawib Wa Elab - Flutter Game
cd /d "%~dp0"

where node >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js not found. Please install Node.js from https://nodejs.org
    pause
    exit /b 1
)

where flutter >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Flutter not found in PATH.
    pause
    exit /b 1
)

node scripts/dev_flutter.js

if %errorlevel% neq 0 (
    echo.
    echo Press any key to exit...
    pause >nul
)
