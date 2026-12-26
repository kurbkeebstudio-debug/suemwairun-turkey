import { NextRequest, NextResponse } from "next/server";
import { getAdminSupabase, getPublicSupabase } from "@/lib/supabase";
import { FALLBACK_BIRDS } from "@/lib/types";
import { isAdminRequest } from "@/lib/adminAuth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const showAll = req.nextUrl.searchParams.get("all") === "1";

  if (showAll) {
    if (!isAdminRequest(req)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const adminSb = getAdminSupabase();
    if (!adminSb) {
      return NextResponse.json({ birds: FALLBACK_BIRDS, mode: "fallback" });
    }
    const { data, error } = await adminSb
      .from("birds")
      .select("*")
      .order("sort", { ascending: true })
      .order("id", { ascending: false });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ birds: data || [], mode: "supabase" });
  }

  const sb = getPublicSupabase();
  if (!sb) {
    return NextResponse.json({ birds: FALLBACK_BIRDS, mode: "fallback" });
  }

  const { data, error } = await sb
    .from("birds")
    .select("*")
    .eq("is_active", true)
    .order("sort", { ascending: true })
    .order("id", { ascending: false });

  if (error || !data || data.length === 0) {
    return NextResponse.json({ birds: FALLBACK_BIRDS, mode: "fallback" });
  }

  return NextResponse.json({ birds: data, mode: "supabase" });
}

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
  const images: string[] = Array.isArray(body.images)
    ? body.images.filter((u: unknown) => typeof u === "string" && u.trim())
    : [];
  const cover = body.image || images[0] || "";

  const payload = {
    code: String(body.code || `TRK-${Date.now().toString().slice(-4)}`).trim().toUpperCase(),
    name: String(body.name || "").trim(),
    breed: String(body.breed || "").trim(),
    bloodline: String(body.bloodline || "").trim(),
    weight: String(body.weight || "").trim(),
    age: String(body.age || "").trim(),
    style: String(body.style || "").trim(),
    description: String(body.description || "").trim(),
    price: Number(body.price) || 0,
    status: body.status || "available",
    score_structure: Number(body.score_structure) || 90,
    score_skill: Number(body.score_skill) || 90,
    score_stamina: Number(body.score_stamina) || 90,
    score_bloodline: Number(body.score_bloodline) || 90,
    score_beauty: Number(body.score_beauty) || 90,
    image: cover,
    images,
    video_url: String(body.video_url || "").trim(),
    is_active: body.is_active !== false,
    sort: Number(body.sort) || 0,
  };

  if (!payload.name) {
    return NextResponse.json({ error: "กรุณากรอกชื่อสายพันธุ์" }, { status: 400 });
  }

  const { data, error } = await adminSb
    .from("birds")
    .insert(payload)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ bird: data }, { status: 201 });
}
