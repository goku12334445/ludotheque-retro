@echo off
cd /d "%~dp0"
title Ludotheque retro
where py >nul 2>nul && (py -3 server.py & goto fin)
where python >nul 2>nul && (python server.py & goto fin)
echo.
echo Python n est pas installe.
echo Telecharge-le sur https://www.python.org/downloads/ et coche "Add Python to PATH".
:fin
pause
