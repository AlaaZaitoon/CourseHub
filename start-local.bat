@echo off
setlocal
set "ROOT_DIR=%~dp0"

if not exist "%ROOT_DIR%backend\package.json" (
    echo [ERROR] Could not find backend\package.json in "%ROOT_DIR%".
    pause
    exit /b 1
)

if not exist "%ROOT_DIR%frontend\index.html" (
    echo [ERROR] Could not find frontend\index.html in "%ROOT_DIR%".
    pause
    exit /b 1
)

echo Starting CourseHub Backend (http://localhost:5000)...
start "CourseHub Backend" /D "%ROOT_DIR%backend" cmd /k "npm start"

echo Starting CourseHub Frontend (http://localhost:5500)...
start "CourseHub Frontend" /D "%ROOT_DIR%frontend" cmd /k "npx --yes serve -p 5500"

echo Waiting 3 seconds before opening http://localhost:5500/index.html ...
timeout /t 3 /nobreak >nul 2>&1 || ping -n 4 127.0.0.1 >nul
start "" "http://localhost:5500/index.html"

echo CourseHub local servers launched in separate windows.
endlocal
