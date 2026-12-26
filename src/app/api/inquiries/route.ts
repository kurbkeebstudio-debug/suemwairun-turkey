import { NextRequest, NextResponse } from "next/server";
import { getAdminSupabase, getPublicSupabase } from "@/lib/supabase";
import { isAdminRequest } from "@/lib/adminAuth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const adminSb = getAdminSupabase();
  if (!adminSb) return NextResponse.json({ inquiries: [], mode: "fallback" });

  const { data, error } = await adminSb
    .from("bird_inquiries")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ inquiries: data || [], mode: "supabase" });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const name = String(body.name || "").trim();
  const contact = String(body.contact || "").trim();
  if (!name || !contact) {
    return NextResponse.json(
      { error: "กรุณากรอกชื่อและช่องทางติดต่อ" },
      { status: 400 }
    );
  }

  const sb = getPublicSupabase();
  if (!sb) return NextResponse.json({ ok: true, mode: "fallback" }, { status: 201 });

  const { error } = await sb.from("bird_inquiries").insert({
    name: name.slice(0, 190),
    contact: contact.slice(0, 190),
    bird_id: body.bird_id ? Number(body.bird_id) : null,
    bird_code: body.bird_code ? String(body.bird_code).slice(0, 40) : null,
    bird_name: body.bird_name ? String(body.bird_name).slice(0, 190) : null,
    message: body.message ? String(body.message).slice(0, 1000) : "",
    status: "new",
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, mode: "supabase" }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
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
  const { error } = await adminSb
    .from("bird_inquiries")
    .update({ status: String(body.status || "contacted") })
    .eq("id", Number(body.id));

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
