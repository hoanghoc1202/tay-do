@echo off
rem Dung game tu ma nguon roi mo len choi
cd /d "%~dp0"
if not exist node_modules\esbuild (
  echo Chua cai. Bam dup 1-Cai-dat.bat truoc.
  pause
  exit /b 1
)
node build.mjs
if errorlevel 1 (
  echo Ma dang co loi, doc dong bao loi o tren.
  pause
  exit /b 1
)
set "GAME=%~dp0build\game.html"
set "B="
for %%P in (
  "%ProgramFiles%\Google\Chrome\Application\chrome.exe"
  "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
  "%LocalAppData%\Google\Chrome\Application\chrome.exe"
  "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
  "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
) do if not defined B if exist %%P set "B=%%~P"
if not defined B (
  start "" "%GAME%"
  exit /b 0
)
start "" "%B%" --force_high_performance_gpu --user-data-dir="%~dp0du-lieu-choi" --no-first-run --no-default-browser-check --start-maximized --app="file:///%GAME:\=/%"
