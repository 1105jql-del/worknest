@echo off
cd /d "%~dp0"
echo Starting worknest dev mode...
echo Close this window to stop dev mode.
echo.
call npm run dev
echo.
echo Dev mode exited. Press any key to close.
pause >nul
