import { NextRequest, NextResponse } from "next/server";
import { getAdminSupabase, getPublicSupabase } from "@/lib/supabase";
import { FALLBACK_BIRDS } from "@/lib/types";
import { isAdminRequest } from "@/lib/adminAuth";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const idNum = Number(params.id);
  if (!idNum) return NextResponse.json({ error: "Invalid ID" }, { status: 400 });

  const sb = getPublicSupabase();
  if (sb) {
    const { data } = await sb.from("birds").select("*").eq("id", idNum).single();
    if (data) return NextResponse.json({ bird: data, mode: "supabase" });
  }

  const found = FALLBACK_BIRDS.find((b) => b.id === idNum);
  if (!found) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ bird: found, mode: "fallback" });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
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

  const idNum = Number(params.id);
  const body = await req.json();
  const updates: Record<string, unknown> = {};
  const strFields = [
    "code",
    "name",
    "breed",
    "bloodline",
    "weight",
    "age",
    "style",
    "description",
    "status",
    "image",
    "video_url",
    "is_active",
  ];
  for (const f of strFields) {
    if (body[f] !== undefined) updates[f] = body[f];
  }
  const numFields = [
    "price",
    "score_structure",
    "score_skill",
    "score_stamina",
    "score_bloodline",
    "score_beauty",
    "sort",
  ];
  for (const f of numFields) {
    if (body[f] !== undefined) updates[f] = Number(body[f]);
  }
  if (Array.isArray(body.images)) {
    const clean = body.images.filter(
      (u: unknown) => typeof u === "string" && u.trim()
    );
    updates.images = clean;
    if (clean.length > 0 && !body.image) updates.image = clean[0];
  }

  const { data, error } = await adminSb
    .from("birds")
    .update(updates)
    .eq("id", idNum)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ bird: data });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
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

  const idNum = Number(params.id);
  const { error } = await adminSb.from("birds").delete().eq("id", idNum);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
