# CGNFlow Auto Gen — Windows

โปรแกรมตัวเดียวกับต้นฉบับล่าสุดในแชท UI Dashboard และระบบเดิมครบ ไม่ต้องใส่รหัสเปิดใช้งาน

## ได้ไฟล์ติดตั้ง .exe
แพ็กเกจนี้เป็นซอร์ส Electron + electron-builder NSIS พร้อมสร้างไฟล์ `CGNFlow-Auto-Gen-Setup.exe` อัตโนมัติ

วิธีที่ง่ายที่สุด ไม่ต้องลงโปรแกรมสร้างในเครื่อง:
1. อัปโฟลเดอร์นี้ขึ้น GitHub repo
2. เปิดแท็บ Actions > Build Windows Setup > Run workflow
3. รอเสร็จแล้วดาวน์โหลด Artifact ชื่อ CGNFlow-Auto-Gen-Setup จะได้ไฟล์ติดตั้ง .exe
4. ดับเบิลคลิกไฟล์ .exe ติดตั้ง สร้างไอคอน Desktop และ Start Menu ให้อัตโนมัติ

หรือบน Windows ที่มี Node.js 20 แล้ว ดับเบิลคลิก `BUILD-EXE.bat` ไฟล์ติดตั้งจะอยู่ใน `release/CGNFlow-Auto-Gen-Setup.exe`

## ใส่ API Key
เปิดโปรแกรม > Settings > เลือกผู้ให้บริการ > วาง API Key > บันทึกผู้ให้บริการ
คีย์เก็บเข้ารหัสในเครื่องของผู้ใช้ ไม่แสดงคีย์เต็มในหน้าจอ

## ข้อมูล
ข้อมูลเก็บในเครื่องและอยู่หลังปิดเปิดใหม่ Export / Import JSON ได้ที่ Settings
