@echo off
chcp 65001 >nul
cd /d "%~dp0"
where python >nul 2>nul
if errorlevel 1 (
  echo 没找到 python，请先装 Python 3；或手动用别的静态服务器打开这个目录（例如 npx serve .）。
  pause
  exit /b 1
)
echo 启动后：电脑浏览器会自动打开；手机连同一个 Wi-Fi，用下面打印的「手机 …」那条地址。
python run.py 8123 lan
pause
