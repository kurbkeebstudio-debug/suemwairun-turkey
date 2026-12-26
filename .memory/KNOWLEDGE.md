# KNOWLEDGE — SuemWairun-Turkey

- **Tech Stack:** Next.js 14 (App Router), TypeScript, Tailwind CSS, Supabase (`@supabase/supabase-js`, Storage bucket `bird-images`)
- **ไฟล์สำคัญ:**
  - `supabase/setup.sql` — ตาราง `birds`, `bird_inquiries`, `GRANT`, RLS, Storage bucket `bird-images`
  - `src/lib/fbSafe.ts` — ตัวกรองคำต้องห้าม Facebook (`sanitizeForFacebook`, `detectRiskyWords`, `buildFacebookSafeCaption`)
  - `src/components/FarmCatalog.tsx` — หน้าแรกแคตตาล็อก (ไม่มีหมวดยา)
  - `src/app/birds/[id]/page.tsx` — หน้ารายละเอียด + Open Graph ปลอดภัย
  - `src/app/admin/page.tsx` — หลังบ้าน + บีบอัดรูป WebP + ปุ่มแชร์ Facebook โหมดปลอดภัย
