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

REM Install dependencies using uv if available
where uv >nul 2>&1
if %ERRORLEVEL% equ 0 (
    uv sync
    exit /b %ERRORLEVEL%
)

REM Fallback if uv is not in PATH
if exist "%USERPROFILE%\.local\bin\uv.exe" (
    "%USERPROFILE%\.local\bin\uv.exe" sync
    exit /b %ERRORLEVEL%
)

REM Fallback to pip in virtual environment
if exist ".venv\Scripts\pip.exe" (
    ".venv\Scripts\pip.exe" install -e .
    exit /b %ERRORLEVEL%
)

echo Warning: uv not found. Please install uv or configure Python environment.
exit /b 0