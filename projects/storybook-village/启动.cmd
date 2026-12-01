@echo off
cd /d "%~dp0"
python run.py 8124
if errorlevel 1 (
  echo.
  echo 需要 Python 3：装了之后重开这个窗口再双击一次。
  pause
)
