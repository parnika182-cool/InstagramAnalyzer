@echo off
echo Starting Instagram Reels Analyzer...
echo.
echo Installing dependencies...
cd backend
call npm install
cd ..\frontend
call npm install
cd ..
echo.
echo Starting backend on port 5000...
echo Starting frontend on port 3000...
echo.
echo Please open two terminals:
echo Terminal 1: cd backend && npm start
echo Terminal 2: cd frontend && npm start
echo.
pause
