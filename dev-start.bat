@echo off
echo Starting OyemeBien development environment...

echo Checking for running processes on port 8080...
netstat -ano | findstr :8080 >nul
if %errorlevel%==0 (
    echo Port 8080 is occupied. Attempting to free it...
    for /f "tokens=5" %%a in ('netstat -ano ^| findstr :8080') do (
        echo Killing process %%a
        powershell -Command "Stop-Process -Id %%a -Force" 2>nul
    )
)

echo Starting development servers concurrently...
start "Frontend Dev Server" cmd /k "npm run dev:renderer"

timeout /t 3 /nobreak >nul

echo Starting Electron main process...
start "Electron App" cmd /k "npx electron dist/main/main.js"

echo.
echo Development environment started!
echo - Frontend: http://localhost:8080
echo - Electron app should be running
echo.
pause