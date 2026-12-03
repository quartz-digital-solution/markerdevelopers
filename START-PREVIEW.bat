@echo off
cd /d "%~dp0"
title MARKER Website Preview
echo Open http://127.0.0.1:8080/ for the website.
echo Open http://127.0.0.1:8080/admin/ for administration.
echo Keep this window open during preview.
where py >nul 2>&1
if not errorlevel 1 (
  start "" cmd /c "timeout /t 2 /nobreak >nul & start http://127.0.0.1:8080/"
  py -m http.server 8080 --bind 127.0.0.1
  goto :end
)
where python >nul 2>&1
if not errorlevel 1 (
  start "" cmd /c "timeout /t 2 /nobreak >nul & start http://127.0.0.1:8080/"
  python -m http.server 8080 --bind 127.0.0.1
  goto :end
)
echo Python is not installed. Use a local web server or your deployed website.
:end
pause
