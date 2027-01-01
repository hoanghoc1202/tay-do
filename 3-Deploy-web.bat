@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
if errorlevel 1 exit /b 1
call npm run deploy
if errorlevel 1 (
  echo Deploy chua thanh cong. Xem loi o tren.
  pause
  exit /b 1
)
pause
