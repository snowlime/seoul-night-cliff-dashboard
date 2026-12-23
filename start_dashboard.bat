@echo off
title Seoul Night Pulse Dashboard
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed. Please install Node.js from https://nodejs.org/
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo [1/3] Installing dependencies...
  call npm install
  if errorlevel 1 (
    echo [ERROR] npm install failed.
    pause
    exit /b 1
  )
)

if not exist "dist\index.html" (
  echo [2/3] Building production bundle...
  call npm run build
  if errorlevel 1 (
    echo [ERROR] Build failed.
    pause
    exit /b 1
  )
) else (
  if exist "public\data" (
    if not exist "dist\data" mkdir "dist\data"
    xcopy /Y /Q "public\data\*" "dist\data\" >nul
  )
)

echo.
echo ========================================================
echo   Seoul Night Pulse - Starting local dashboard...
echo   Browser will open automatically.
echo   Keep this window open while viewing. Close it to stop.
echo ========================================================
echo.

call npm run preview -- --port 4173 --open
pause
