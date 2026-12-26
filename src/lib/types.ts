export type BirdStatus = "available" | "reserved" | "sold";

export interface Bird {
  id: number;
  code: string;
  name: string;
  breed: string;
  bloodline?: string | null;
  weight?: string | null;
  age?: string | null;
  style?: string | null;
  description?: string | null;
  price: number;
  status: BirdStatus;
  score_structure: number;
  score_skill: number;
  score_stamina: number;
  score_bloodline: number;
  score_beauty: number;
  image?: string | null;
  images?: string[] | null;
  video_url?: string | null;
  is_active: boolean;
  sort?: number | null;
  created_at?: string;
}

export interface BirdInquiry {
  id: number;
  name: string;
  contact: string;
  bird_id?: number | null;
  bird_code?: string | null;
  bird_name?: string | null;
  message?: string | null;
  status?: string | null;
  created_at?: string;
}

export function getBirdAverageScore(b: Bird): number {
  const sum =
    (b.score_structure || 0) +
    (b.score_skill || 0) +
    (b.score_stamina || 0) +
    (b.score_bloodline || 0) +
    (b.score_beauty || 0);
  return Math.round(sum / 5);
}

export function getBirdGallery(b: Bird): string[] {
  const list: string[] = [];
  if (Array.isArray(b.images)) {
    for (const u of b.images) {
      if (typeof u === "string" && u.trim() && !list.includes(u.trim())) {
        list.push(u.trim());
      }
    }
  }
  if (b.image && b.image.trim() && !list.includes(b.image.trim())) {
    list.unshift(b.image.trim());
  }
  return list;
}

export interface BirdAnglePhotos {
  side: string;
  front: string;
  legs: string;
  extras: string[];
}

export function getBirdAnglePhotos(b: Bird): BirdAnglePhotos {
  const gallery = getBirdGallery(b);
  let side = "";
  let front = "";
  let legs = "";
  const untagged: string[] = [];

  for (const url of gallery) {
    if (url.endsWith("#side")) {
      side = url;
    } else if (url.endsWith("#front")) {
      front = url;
    } else if (url.endsWith("#legs")) {
      legs = url;
    } else {
      untagged.push(url);
    }
  }

  // Fallback สำหรับรูปเก่าที่ยังไม่ได้ติดแท็กมุม
  if (!side && untagged.length > 0) side = untagged.shift() || "";
  if (!front && untagged.length > 0) front = untagged.shift() || "";
  if (!legs && untagged.length > 0) legs = untagged.shift() || "";

  return { side, front, legs, extras: untagged };
}

export function stripAngleHash(url: string): string {
  return (url || "").replace(/#(side|front|legs)$/i, "");
}

export function buildImagesFromAngles(angles: BirdAnglePhotos): string[] {
  const out: string[] = [];
  if (angles.side.trim()) out.push(`${stripAngleHash(angles.side.trim())}#side`);
  if (angles.front.trim()) out.push(`${stripAngleHash(angles.front.trim())}#front`);
  if (angles.legs.trim()) out.push(`${stripAngleHash(angles.legs.trim())}#legs`);
  for (const u of angles.extras) {
    const clean = stripAngleHash(u.trim());
    if (clean) out.push(clean);
  }
  return out;
}

export const FALLBACK_BIRDS: Bird[] = [
  {
    id: 1,
    code: "TRK-001",
    name: "เจ้าสาตุรกี",
    breed: "พม่า × ก๋อย",
    bloodline: "สายพัฒนาฟาร์มซุ้มวัยรุ่นตุรกี รุ่น 3",
    weight: "2.65 กก.",
    age: "9 เดือน",
    style: "ลีลาคล่องแคล่ว จังหวะไว",
    description: "โครงสร้างสมส่วน ขนเงาสวย สมบูรณ์แข็งแรง ดูแลตามมาตรฐานฟาร์ม",
    price: 4500,
    status: "available",
    score_structure: 92,
    score_skill: 95,
    score_stamina: 90,
    score_bloodline: 94,
    score_beauty: 91,
    image: "",
    images: [],
    is_active: true,
    sort: 1,
  },
  {
    id: 2,
    code: "TRK-002",
    name: "เจ้าเขียวพยัคฆ์",
    breed: "ง่อน × พม่า",
    bloodline: "สายพ่อพันธุ์หลักโครงสร้างใหญ่",
    weight: "2.80 กก.",
    age: "10 เดือน",
    style: "ทรงสง่า แม่นยำ สม่ำเสมอ",
    description: "กระดูกโครงสร้างดี กล้ามเนื้อแน่น สุขภาพสมบูรณ์ พร้อมเข้าชมตัวจริงที่ฟาร์ม",
    price: 5200,
    status: "reserved",
    score_structure: 94,
    score_skill: 91,
    score_stamina: 93,
    score_bloodline: 92,
    score_beauty: 90,
    image: "",
    images: [],
    is_active: true,
    sort: 2,
  },
  {
    id: 3,
    code: "TRK-003",
    name: "เจ้าประดู่เงินล้าน",
    breed: "ก๋อย × ตราด",
    bloodline: "สายเลือดเด่น คัดพิเศษประจำรุ่น",
    weight: "2.75 กก.",
    age: "11 เดือน",
    style: "จังหวะนิ่ง คล่องตัวสูง",
    description: "คัดเกรดพ่อพันธุ์ สีขนประดู่เงางาม ทรงสวย แข็งแรงมาก",
    price: 6000,
    status: "available",
    score_structure: 96,
    score_skill: 94,
    score_stamina: 95,
    score_bloodline: 97,
    score_beauty: 94,
    image: "",
    images: [],
    is_active: true,
    sort: 3,
  },
  {
    id: 4,
    code: "TRK-004",
    name: "เจ้าทองคำ",
    breed: "พม่าลูกนอก",
    bloodline: "สายพม่าพัฒนาโครงสร้างสวย",
    weight: "2.55 กก.",
    age: "8 เดือน",
    style: "ปราดเปรียว เคลื่อนไหวไว",
    description: "ทรงสวย สีขนทองสว่าง สุขภาพดี กินเก่ง ร่าเริง",
    price: 3900,
    status: "sold",
    score_structure: 89,
    score_skill: 92,
    score_stamina: 88,
    score_bloodline: 91,
    score_beauty: 93,
    image: "",
    images: [],
    is_active: true,
    sort: 4,
  },
];
