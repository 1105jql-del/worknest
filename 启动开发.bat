@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在准备工作间开发模式...
echo 关闭这个窗口 = 退出开发模式
echo.
call npm run dev
echo.
echo 开发模式已退出，按任意键关闭窗口。
pause >nul
