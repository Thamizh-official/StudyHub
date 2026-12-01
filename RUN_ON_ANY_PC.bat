@echo off
title StudyHub Education [Port 5173]
color 0B
cd /d "%~dp0"
set "PORT=5173"
set "PATH=%~dp0..\PortableTools;E:\PortableTools;D:\PortableTools;F:\PortableTools;%PATH%"
start "" cmd /c "ping 127.0.0.1 -n 4 >nul && start "" http://127.0.0.1:5173"
node.exe server.js
pause