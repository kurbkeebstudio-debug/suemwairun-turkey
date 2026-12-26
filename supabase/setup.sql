-- วางทั้งไฟล์ใน Supabase > SQL Editor แล้วกด Run
-- ฟาร์มเพาะพันธุ์ "ซุ้มวัยรุ่นตุรกี" (เน้นแคตตาล็อกพ่อพันธุ์/สายพันธุ์สวยงาม ไม่มีหมวดยา + รองรับแชร์ Facebook ปลอดภัย)

create table if not exists birds (
  id bigint generated always as identity primary key,
  code text not null unique,
  name text not null,
  breed text not null default '',
  bloodline text default '',
  weight text default '',
  age text default '',
  style text default '',
  description text default '',
  price int not null default 0,
  status text not null default 'available' check (status in ('available','reserved','sold')),
  score_structure int not null default 90,
  score_skill int not null default 90,
  score_stamina int not null default 90,
  score_bloodline int not null default 90,
  score_beauty int not null default 90,
  image text not null default '',
  images text[] not null default '{}',
  video_url text default '',
  is_active boolean not null default true,
  sort int default 0,
  created_at timestamptz default now()
);

create table if not exists bird_inquiries (
  id bigint generated always as identity primary key,
  name text not null,
  contact text not null,
  bird_id bigint references birds(id) on delete set null,
  bird_code text,
  bird_name text,
  message text default '',
  status text not null default 'new',
  created_at timestamptz default now()
);

alter table birds enable row level security;
alter table bird_inquiries enable row level security;

-- ให้สิทธิ์ role ของ Supabase (ป้องกัน permission denied)
grant usage on schema public to anon, authenticated, service_role;
grant select on table birds to anon, authenticated;
grant insert on table bird_inquiries to anon, authenticated;
grant all on table birds, bird_inquiries to service_role;
grant usage, select on all sequences in schema public to anon, authenticated, service_role;

drop policy if exists "public read birds" on birds;
create policy "public read birds" on birds for select using (is_active);

drop policy if exists "public insert bird_inquiries" on bird_inquiries;
create policy "public insert bird_inquiries" on bird_inquiries for insert
  with check (length(name) < 200 and length(contact) < 200);

-- สร้าง Storage Bucket สำหรับอัปโหลดรูปไก่ (บีบอัด WebP อัตโนมัติ)
insert into storage.buckets (id, name, public)
values ('bird-images', 'bird-images', true)
on conflict (id) do nothing;

drop policy if exists "public read bird-images" on storage.objects;
create policy "public read bird-images" on storage.objects
  for select using (bucket_id = 'bird-images');

-- ข้อมูลตัวอย่างเริ่มต้น 4 ตัว (ใช้คำปลอดภัยตามกฎแพลตฟอร์ม)
insert into birds (code, name, breed, bloodline, weight, age, style, description, price, status, score_structure, score_skill, score_stamina, score_bloodline, score_beauty, sort)
select * from (values
  ('TRK-001', 'เจ้าสาตุรกี', 'พม่า × ก๋อย', 'สายพัฒนาฟาร์มซุ้มวัยรุ่นตุรกี รุ่น 3', '2.65 กก.', '9 เดือน', 'ลีลาคล่องแคล่ว จังหวะไว',
   'โครงสร้างสมส่วน ขนเงาสวย สมบูรณ์แข็งแรง ดูแลตามมาตรฐานฟาร์ม', 4500, 'available', 92, 95, 90, 94, 91, 1),
  ('TRK-002', 'เจ้าเขียวพยัคฆ์', 'ง่อน × พม่า', 'สายพ่อพันธุ์หลักโครงสร้างใหญ่', '2.80 กก.', '10 เดือน', 'ทรงสง่า แม่นยำ สม่ำเสมอ',
   'กระดูกโครงสร้างดี กล้ามเนื้อแน่น สุขภาพสมบูรณ์ พร้อมเข้าชมตัวจริงที่ฟาร์ม', 5200, 'reserved', 94, 91, 93, 92, 90, 2),
  ('TRK-003', 'เจ้าประดู่เงินล้าน', 'ก๋อย × ตราด', 'สายเลือดเด่น คัดพิเศษประจำรุ่น', '2.75 กก.', '11 เดือน', 'จังหวะนิ่ง คล่องตัวสูง',
   'คัดเกรดพ่อพันธุ์ สีขนประดู่เงางาม ทรงสวย แข็งแรงมาก', 6000, 'available', 96, 94, 95, 97, 94, 3),
  ('TRK-004', 'เจ้าทองคำ', 'พม่าลูกนอก', 'สายพม่าพัฒนาโครงสร้างสวย', '2.55 กก.', '8 เดือน', 'ปราดเปรียว เคลื่อนไหวไว',
   'ทรงสวย สีขนทองสว่าง สุขภาพดี กินเก่ง ร่าเริง', 3900, 'sold', 89, 92, 88, 91, 93, 4)
) as v(code, name, breed, bloodline, weight, age, style, description, price, status, score_structure, score_skill, score_stamina, score_bloodline, score_beauty, sort)
where not exists (select 1 from birds limit 1);
