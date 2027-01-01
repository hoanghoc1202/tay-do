@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
if errorlevel 1 exit /b 1
call npm run release
if errorlevel 1 (
  echo Dong bo chua thanh cong. Xem loi va thu muc ban thu o tren.
  pause
  exit /b 1
)
pause
