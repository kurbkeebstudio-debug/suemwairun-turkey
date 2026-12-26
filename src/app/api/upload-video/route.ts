import { NextRequest, NextResponse } from "next/server";
import { getAdminSupabase } from "@/lib/supabase";
import { isAdminRequest } from "@/lib/adminAuth";

export const dynamic = "force-dynamic";

/**
 * สร้าง Signed Upload URL สำหรับอัปโหลดวิดีโอตรงจากเบราว์เซอร์ขึ้น Supabase Storage
 * ช่วยให้รองรับไฟล์วิดีโอขนาดใหญ่ได้ถึง 50MB โดยไม่ติดข้อจำกัด 4.5MB ของ Vercel Serverless
 */
export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const adminSb = getAdminSupabase();
  if (!adminSb) {
    return NextResponse.json(
      { error: "ยังไม่ได้ตั้งค่า SUPABASE_SERVICE_ROLE_KEY" },
      { status: 503 }
    );
  }

  const body = await req.json();
  const rawName = String(body.filename || "video.mp4");
  const ext = (rawName.split(".").pop() || "mp4")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  const safeExt = ["mp4", "mov", "webm", "m4v"].includes(ext) ? ext : "mp4";
  const filePath = `videos/${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}.${safeExt}`;

  const { data, error } = await adminSb.storage
    .from("bird-images")
    .createSignedUploadUrl(filePath);

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message || "สร้างลิงก์อัปโหลดวิดีโอไม่สำเร็จ" },
      { status: 500 }
    );
  }

  const { data: pub } = adminSb.storage
    .from("bird-images")
    .getPublicUrl(filePath);

  return NextResponse.json({
    signedUrl: data.signedUrl,
    token: data.token,
    path: filePath,
    publicUrl: pub.publicUrl,
  });
}
