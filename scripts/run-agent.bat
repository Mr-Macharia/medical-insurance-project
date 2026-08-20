@echo off
setlocal enabledelayedexpansion

REM Add common uv installation paths to PATH
if exist "%USERPROFILE%\.local\bin" (
    set "PATH=%USERPROFILE%\.local\bin;%PATH%"
)
if exist "%USERPROFILE%\.cargo\bin" (
    set "PATH=%USERPROFILE%\.cargo\bin;%PATH%"
)

REM Navigate to the agent directory
cd /d "%~dp0..\agent" || exit /b 1

REM Check if uv is available
where uv >nul 2>&1
if %ERRORLEVEL% equ 0 (
    uv run python main.py
    exit /b %ERRORLEVEL%
)

REM Fallback to existing virtual environment python if available
if exist ".venv\Scripts\python.exe" (
    ".venv\Scripts\python.exe" main.py
    exit /b %ERRORLEVEL%
)

REM Fallback to system python
python main.py
