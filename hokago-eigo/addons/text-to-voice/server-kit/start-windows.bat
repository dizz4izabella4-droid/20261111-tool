@echo off
rem Text-to-voice (server version): double-click this file on Windows.
chcp 65001 >nul
cd /d "%~dp0"
for %%v in (3.13 3.12 3.11 3.10) do (
  py -%%v -c "1" >nul 2>&1 && ( py -%%v start.py & goto end )
)
python start.py
:end
pause
