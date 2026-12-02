@echo off
rem Runs the tests, then commits and pushes today's build. Run it in your own terminal.
cd /d "%~dp0"
node --test
if errorlevel 1 (
  echo Tests failed. Nothing was pushed.
  exit /b 1
)
git add -A
set /p MSG=Commit message (e.g. "002 Email cleaner"):
git commit -m "%MSG%"
git push
