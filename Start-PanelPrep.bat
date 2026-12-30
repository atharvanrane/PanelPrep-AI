@echo off
title PanelPrep AI — Multi-Agent Interview Studio
echo Starting PanelPrep AI on http://127.0.0.1:8085 ...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server.ps1"
pause
