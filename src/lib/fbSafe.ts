import { Bird, getBirdAverageScore } from "./types";

/**
 * ระบบกรองคำต้องห้ามสำหรับ Facebook / LINE / แพลตฟอร์มโซเชียล
 * ป้องกันการถูกปิดกั้นการมองเห็น (Shadowban) หรือผิดกฎ Community Standards / Commerce Policy
 * - ตัดคำเกี่ยวกับ: การต่อสู้/ความรุนแรง, การพนัน, การซื้อขายสัตว์มีชีวิตโดยตรง, ยา/สมุนไพร
 */
const BANNED_REPLACEMENTS: Array<[RegExp, string]> = [
  [/ไก่ชน/gi, "ไก่สายพันธุ์สวยงาม"],
  [/ลงสนาม|ออกชน|ชนจริง|สังเวียน|บ่อน/gi, "ชมความสมบูรณ์"],
  [/ตีแผลลึก|ตีแรง|ตีเจ็บ|แข้งโหด|เดือย/gi, "ลีลาและโครงสร้างเด่น"],
  [/พนัน|เดิมพัน|ต่อรอง|ราคาต่อ/gi, "รายละเอียดสายพันธุ์"],
  [/ขายไก่|เปิดขาย|ขายด่วน|ราคา\s*[\d,]+\s*บาท?/gi, "แบ่งปันสายพันธุ์ (สอบถามทางแชท)"],
  [/ขาย/gi, "แบ่งปัน"],
  [/ซื้อขาย|สั่งซื้อ/gi, "ติดต่อสอบถาม"],
  [/ยาบำรุง|ยาโด๊ป|ยาไก่|สมุนไพร|วิตามิน/gi, "การดูแลตามมาตรฐานฟาร์ม"],
  [/เลือดออก|บาดเจ็บ|แผล/gi, "สุขภาพ"],
  [/฿\s*[\d,]+/g, "สอบถามทางแชท"],
];

export function sanitizeForFacebook(text: string): string {
  let out = (text || "").trim();
  for (const [pattern, replacement] of BANNED_REPLACEMENTS) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

export function detectRiskyWords(text: string): string[] {
  const riskyList = [
    "ไก่ชน",
    "ขาย",
    "ตี",
    "ชน",
    "เดิมพัน",
    "พนัน",
    "บ่อน",
    "สังเวียน",
    "ยา",
    "โด๊ป",
    "บาท",
  ];
  const found: string[] = [];
  for (const w of riskyList) {
    if (text.includes(w)) found.push(w);
  }
  return found;
}

/**
 * สร้างแคปชั่นสำหรับโพสต์ Facebook แบบปลอดภัย 100% (ไม่มีราคา ไม่มีคำต้องห้าม)
 */
export function buildFacebookSafeCaption(bird: Bird, shareUrl: string): string {
  const avg = getBirdAverageScore(bird);
  const safeName = sanitizeForFacebook(bird.name);
  const safeBreed = sanitizeForFacebook(bird.breed);
  const safeStyle = sanitizeForFacebook(bird.style || "โครงสร้างสวย สุขภาพแข็งแรง");
  const safeDesc = sanitizeForFacebook(bird.description || "");
  const statusLabel =
    bird.status === "available"
      ? "✨ สถานะ: พร้อมแบ่งปันสายพันธุ์"
      : bird.status === "reserved"
      ? "📌 สถานะ: มีผู้สนใจนัดชมแล้ว"
      : "✅ สถานะ: ย้ายบ้านแล้ว";

  return [
    `🏆 แนะนำสายพันธุ์ประจำฟาร์ม | ซุ้มวัยรุ่นตุรกี`,
    `รหัส ${bird.code} — ${safeName}`,
    `• สายพันธุ์: ${safeBreed}`,
    bird.weight ? `• น้ำหนัก: ${bird.weight} | อายุ: ${bird.age || "-"}` : "",
    `• จุดเด่น: ${safeStyle}`,
    `• คะแนนความสมบูรณ์รวม: ${avg}/100`,
    statusLabel,
    safeDesc ? `\n${safeDesc}` : "",
    `\n📖 ดูรูปภาพและประวัติสายพันธุ์เพิ่มเติมได้ที่นี่:`,
    shareUrl,
    `\n#ซุ้มวัยรุ่นตุรกี #ฟาร์มเพาะพันธุ์ #ไก่สายพันธุ์สวยงาม #สายเลือดชัด`,
  ]
    .filter(Boolean)
    .join("\n");
}
