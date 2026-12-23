@echo off
chcp 65001 >nul
cd /d %~dp0
where node >nul 2>nul || (echo ติดตั้ง Node.js 20 จาก nodejs.org ก่อน แล้วดับเบิลคลิกไฟล์นี้อีกครั้ง & pause & exit /b 1)
call npm install
call npm run dist
echo เสร็จแล้ว ไฟล์ติดตั้งอยู่ในโฟลเดอร์ release\CGNFlow-Auto-Gen-Setup.exe
pause
