@echo off
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
 python -m venv .venv || goto fail
)
if not exist ".venv\installed" (
 .venv\Scripts\python.exe -m pip install -r requirements.txt || goto fail
 echo Ready>.venv\installed
)
.venv\Scripts\python.exe launch.py
if errorlevel 1 goto fail
exit /b
:fail
echo Setup failed. Check Python 3.11 x64, internet access and the error above.
pause
