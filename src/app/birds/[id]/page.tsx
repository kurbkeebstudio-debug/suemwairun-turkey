import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BirdDetailClient from "@/components/BirdDetailClient";
import { getPublicSupabase } from "@/lib/supabase";
import {
  Bird,
  FALLBACK_BIRDS,
  getBirdAverageScore,
  getBirdGallery,
  stripAngleHash,
} from "@/lib/types";
import { sanitizeForFacebook } from "@/lib/fbSafe";

export const dynamic = "force-dynamic";

async function loadBird(id: number): Promise<Bird | null> {
  const sb = getPublicSupabase();
  if (sb) {
    const { data } = await sb.from("birds").select("*").eq("id", id).single();
    if (data) return data as Bird;
  }
  return FALLBACK_BIRDS.find((b) => b.id === id) || null;
}

/**
 * Open Graph สำหรับแชร์ลง Facebook / LINE แบบปลอดภัย 100%
 * - ไม่แสดงราคา ไม่ใส่คำต้องห้าม (กรองผ่าน sanitizeForFacebook)
 */
export async function generateMetadata({
  params,
}: {
  params: { id: string };
}): Promise<Metadata> {
  const idNum = Number(params.id);
  const bird = idNum ? await loadBird(idNum) : null;
  if (!bird) return { title: "ซุ้มวัยรุ่นตุรกี | แคตตาล็อกสายพันธุ์" };

  const rawCover = getBirdGallery(bird)[0];
  const cover = rawCover ? stripAngleHash(rawCover) : "";
  const avg = getBirdAverageScore(bird);
  const safeName = sanitizeForFacebook(bird.name);
  const safeBreed = sanitizeForFacebook(bird.breed);
  const title = `${bird.code} ${safeName} (${safeBreed}) | ซุ้มวัยรุ่นตุรกี`;
  const description = sanitizeForFacebook(
    `คะแนนความสมบูรณ์ ${avg}/100 • น้ำหนัก ${bird.weight || "-"} • ${
      bird.style || "โครงสร้างสวย สายเลือดชัด"
    } ชมรูปและประวัติเพิ่มเติม`
  );

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: cover ? [{ url: cover }] : undefined,
      type: "website",
      locale: "th_TH",
    },
  };
}

export default async function BirdDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const idNum = Number(params.id);
  if (!idNum) notFound();
  const bird = await loadBird(idNum);
  if (!bird) notFound();

  const lineUrl =
    process.env.NEXT_PUBLIC_LINE_URL ||
    process.env.NEXT_LINE_URL ||
    "https://line.me/R/ti/p/@suemwairun-turkey";

  return <BirdDetailClient bird={bird} lineUrl={lineUrl} />;
}
