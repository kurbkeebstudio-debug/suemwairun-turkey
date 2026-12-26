# LOGS — SuemWairun-Turkey

## [บันทึกเข้าหมวด: LOGS -> เพิ่มระบบดูภาพแยกมุม (ด้านข้าง / หน้าตรง / แข้ง-เท้า) & อัปโหลด/เล่นวิดีโอตรงบนหน้าเว็บ]
- **เสร็จแล้ว:**
  1. เพิ่ม 3 ช่องอัปโหลดรูปแยกมุมใน `/admin` (`1. ด้านข้าง (ปก)`, `2. หน้าตรง`, `3. แข้ง / เท้า`) + `4. รูปเพิ่มเติม` บีบอัด WebP อัตโนมัติ พร้อมปุ่มสลับมุมมองบนหน้า `/birds/[id]` (ไม่ต้องแก้ SQL เพิ่ม ใช้ URL hash tag `#side`, `#front`, `#legs`)
  2. เพิ่ม `/api/upload-video` (Supabase Storage Signed Upload URL) ให้อัปโหลดไฟล์วิดีโอ MP4/MOV/WebM ได้สูงสุด 50 MB ตรงจากเบราว์เซอร์โดยไม่ติดลิมิต 4.5 MB ของ Vercel พร้อมตัวเล่น `<video controls>` และ YouTube Embed บนหน้า `/birds/[id]`
- **ค้างอยู่:** Build และ Push ขึ้น GitHub `main`

## [บันทึกเข้าหมวด: LOGS -> สร้างโปรเจกต์ SuemWairun-Turkey (เน้นขายไก่ ตัดยาออก + แชร์ Facebook โหมดปลอดภัย + Admin)]
- **เสร็จแล้ว:** สร้างโครงสร้าง Next.js + Supabase, ตัดหมวดยาออกทั้งหมด, เพิ่มระบบกรองคำต้องห้าม Facebook (`fbSafe.ts`), หน้า `/admin` พร้อมปุ่มแชร์ Facebook และบีบอัดรูป WebP อัตโนมัติ
- **ค้างอยู่:** รัน `npx next build` และ `git init`
