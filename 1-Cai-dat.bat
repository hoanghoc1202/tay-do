@echo off
rem Lam mot lan sau khi tai ma nguon ve
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo May chua co Node.js. Vao https://nodejs.org tai ban LTS ve cai, roi bam dup tep nay lan nua.
  pause
  exit /b 1
)
call npm install
if errorlevel 1 (
  echo Cai chua xong. Kiem tra mang roi thu lai.
) else (
  echo Xong. Gio bam dup 2-Dung-va-choi.bat
)
pause
