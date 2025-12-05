@echo off
setlocal enabledelayedexpansion
echo Starting Investor Allocation Proration System...
echo.

:: Check if Node.js is installed
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo Error: Node.js is not installed or not in PATH
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

:: Check if npm is installed
where npm >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo Error: npm is not installed or not in PATH
    pause
    exit /b 1
)

echo Node.js and npm are installed.
echo.

:: Install backend dependencies if needed
echo Checking backend dependencies...
cd backend
if not exist "node_modules" (
    echo Installing backend dependencies...
    call npm install
    if %ERRORLEVEL% NEQ 0 (
        echo Error: Failed to install backend dependencies
        cd ..
        pause
        exit /b 1
    )
) else (
    echo Backend dependencies already installed.
)
cd ..

:: Install frontend dependencies if needed
echo Checking frontend dependencies...
cd frontend
if not exist "node_modules" (
    echo Installing frontend dependencies...
    call npm install
    if %ERRORLEVEL% NEQ 0 (
        echo Error: Failed to install frontend dependencies
        cd ..
        pause
        exit /b 1
    )
) else (
    echo Frontend dependencies already installed.
)
cd ..

echo.
echo ========================================
echo Starting Backend Server (Port 3001)...
echo ========================================
echo.

:: Start backend in a new window
start "Backend Server" cmd /k "cd /d "%~dp0backend" && npm start"

:: Wait for backend to be ready (8 seconds should be enough)
echo Waiting for backend server to start...
echo (This may take a few seconds on first run)
timeout /t 8 /nobreak >nul
echo Backend should be ready now!

echo.
echo ========================================
echo Starting Frontend (Port 3000)...
echo ========================================
echo.

:: Start frontend in a new window
start "Frontend Server" cmd /k "cd /d "%~dp0frontend" && npm start"

echo.
echo ========================================
echo Both servers are starting...
echo ========================================
echo.
echo Backend:  http://localhost:3001
echo Frontend: http://localhost:3000
echo.
echo The frontend will automatically open in your browser.
echo.
echo Press any key to exit this window (servers will keep running)...
pause >nul
