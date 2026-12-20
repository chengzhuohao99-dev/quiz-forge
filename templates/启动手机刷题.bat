@echo off
chcp 936 >nul
cd /d "%~dp0"
title 电气设备题库 刷题 - 手机访问服务
echo ============================================
echo    电气设备题库 刷题  ·  手机访问服务
echo ============================================
echo.
echo  1. 手机和电脑连同一个 WiFi
echo  2. 手机浏览器打开下面任一地址：
echo.
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4"') do echo         http://%%a:8000/
echo.
echo  电脑上可以打开：http://127.0.0.1:8000/
echo.
echo  这个黑窗口不要关；关掉它就停止服务了。
echo --------------------------------------------
set PYEXE=
if exist "C:\Users\34681\AppData\Local\Programs\Python\Python313\python.exe" set PYEXE="C:\Users\34681\AppData\Local\Programs\Python\Python313\python.exe"
if not defined PYEXE (where py >nul 2>nul && set PYEXE=py)
if not defined PYEXE (where python >nul 2>nul && set PYEXE=python)
if not defined PYEXE set PYEXE="D:\caicaiyouxihe\dsh-022rc3-home\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe"
%PYEXE% -m http.server 8000 --bind 0.0.0.0
echo.
echo 服务已停止。如果提示端口被占用，把本文件里的 8000 改成 8080 再双击。
pause
