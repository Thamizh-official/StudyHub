@echo off
taskkill /f /im node.exe >nul 2>&1
net start MongoDB >nul 2>&1
title StudyHub - Setup and Run
cd /d "%~dp0"

echo ===================================================
echo   StudyHub - Setup and Run Launcher
echo ===================================================
echo.

:: 1. Check Node.js installation
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed or not added to PATH.
    echo Please install Node.js using the installer on your pendrive:
    echo Installers\node-v20.12.2-x64.msi
    echo.
    pause
    exit /b
)

:: 2. Verify local dependencies are installed and working (Express & Vite)
set RUN_SETUP=0
if not exist backend\node_modules (
    set RUN_SETUP=1
)
if not exist frontend\node_modules (
    set RUN_SETUP=1
)

if %RUN_SETUP%==0 (
    echo [INFO] Verifying local dependencies...
    cd backend
    node -e "require('express')" >nul 2>&1
    if %errorlevel% neq 0 set RUN_SETUP=1
    cd ..
    
    cd frontend
    node -e "require('vite')" >nul 2>&1
    if %errorlevel% neq 0 set RUN_SETUP=1
    cd ..
)

if %RUN_SETUP%==1 (
    echo [INFO] Installing or repairing dependencies for backend and frontend...
    echo (Make sure you are connected to the Internet. This will take a moment...)
    if exist backend\node_modules rmdir /s /q backend\node_modules
    if exist frontend\node_modules rmdir /s /q frontend\node_modules
    cd backend && call npm install && cd ../frontend && call npm install && cd ..
    if %errorlevel% neq 0 (
        echo [ERROR] Installation failed. Check your internet connection and try running setup again.
        pause
        exit /b
    )
) else (
    echo [1/3] Dependencies verified and ready (Instant start enabled).
)

:: 3. Create Desktop Shortcut if it doesn't exist
echo [2/3] Configuring easy desktop shortcut...
powershell -Command "$DesktopPath = [System.Environment]::GetFolderPath('Desktop'); if (-not (Test-Path \"$DesktopPath\StudyHub.lnk\")) { $WshShell = New-Object -ComObject WScript.Shell; $Shortcut = $WshShell.CreateShortcut(\"$DesktopPath\StudyHub.lnk\"); $Shortcut.TargetPath = \"%~dp0setup_and_run.bat\"; $Shortcut.WorkingDirectory = \"%~dp0\"; $Shortcut.Description = \"Launch StudyHub Platform\"; $Shortcut.IconLocation = \"imageres.dll,145\"; $Shortcut.Save(); Write-Host 'Desktop shortcut created successfully!' } else { Write-Host 'Desktop shortcut already exists.' }"

:: 4. Start Server and open browser
echo [3/3] Starting backend and frontend servers in background...
start /min cmd /c "cd backend && npm run dev"
start /min cmd /c "cd frontend && npm run dev"

echo Waiting for servers to initialize...
timeout /t 5 /nobreak >nul

echo Launching web dashboard...
start chrome --app=http://localhost:5173
if %errorlevel% neq 0 (
    start msedge --app=http://localhost:5173
)

exit
