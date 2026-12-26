"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Bird,
  getBirdAnglePhotos,
  getBirdAverageScore,
  stripAngleHash,
} from "@/lib/types";
import { sanitizeForFacebook } from "@/lib/fbSafe";

interface Props {
  bird: Bird;
  lineUrl: string;
}

function getYoutubeEmbedUrl(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) {
      const id = u.pathname.replace("/", "");
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (u.hostname.includes("youtube.com")) {
      if (u.pathname.startsWith("/shorts/")) {
        const id = u.pathname.split("/shorts/")[1]?.split("/")[0];
        return id ? `https://www.youtube.com/embed/${id}` : null;
      }
      const v = u.searchParams.get("v");
      return v ? `https://www.youtube.com/embed/${v}` : null;
    }
  } catch {
    return null;
  }
  return null;
}

function isDirectVideoUrl(url: string): boolean {
  const clean = url.split("?")[0].toLowerCase();
  return (
    clean.endsWith(".mp4") ||
    clean.endsWith(".webm") ||
    clean.endsWith(".mov") ||
    clean.endsWith(".m4v") ||
    url.includes("/storage/v1/object/public/bird-images/videos/")
  );
}

type ViewerTab = "side" | "front" | "legs" | "video" | `extra-${number}`;

export default function BirdDetailClient({ bird, lineUrl }: Props) {
  const angles = useMemo(() => getBirdAnglePhotos(bird), [bird]);
  const [activeTab, setActiveTab] = useState<ViewerTab>("side");
  const avg = getBirdAverageScore(bird);

  const [custName, setCustName] = useState("");
  const [custContact, setCustContact] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitState, setSubmitState] = useState<"idle" | "ok" | "err">("idle");

  const scores = [
    { label: "โครงสร้าง / กระดูก", val: bird.score_structure },
    { label: "ลีลา / ทักษะเด่น", val: bird.score_skill },
    { label: "ความสมบูรณ์แข็งแรง", val: bird.score_stamina },
    { label: "ประวัติสายเลือด", val: bird.score_bloodline },
    { label: "ความสวยงาม / สีขน", val: bird.score_beauty },
  ];

  const ytEmbed = bird.video_url ? getYoutubeEmbedUrl(bird.video_url) : null;
  const isDirectVid = bird.video_url ? isDirectVideoUrl(bird.video_url) : false;

  const tabs: Array<{ key: ViewerTab; label: string; hasMedia: boolean }> = [
    { key: "side", label: "📷 ด้านข้าง", hasMedia: Boolean(angles.side) },
    { key: "front", label: "👁️ หน้าตรง", hasMedia: Boolean(angles.front) },
    { key: "legs", label: "🦵 แข้ง / เท้า", hasMedia: Boolean(angles.legs) },
    { key: "video", label: "🎬 วิดีโอ", hasMedia: Boolean(bird.video_url) },
    ...angles.extras.map((_, idx) => ({
      key: `extra-${idx}` as ViewerTab,
      label: `🖼️ เพิ่มเติม ${idx + 1}`,
      hasMedia: true,
    })),
  ];

  const activePhotoUrl = useMemo(() => {
    if (activeTab === "side") return stripAngleHash(angles.side);
    if (activeTab === "front") return stripAngleHash(angles.front);
    if (activeTab === "legs") return stripAngleHash(angles.legs);
    if (activeTab.startsWith("extra-")) {
      const idx = Number(activeTab.replace("extra-", ""));
      return stripAngleHash(angles.extras[idx] || "");
    }
    return "";
  }, [activeTab, angles]);

  const activeLabel =
    tabs.find((t) => t.key === activeTab)?.label || "📷 ด้านข้าง";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!custName.trim() || !custContact.trim()) return;
    setSubmitting(true);
    setSubmitState("idle");
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: custName.trim(),
          contact: custContact.trim(),
          bird_id: bird.id,
          bird_code: bird.code,
          bird_name: bird.name,
          message: message.trim(),
        }),
      });
      if (!res.ok) throw new Error("fail");
      setSubmitState("ok");
      setCustName("");
      setCustContact("");
      setMessage("");
    } catch {
      setSubmitState("err");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-burgundy text-cream">
      <header className="sticky top-0 z-40 bg-burgundy/95 backdrop-blur border-b border-gold/25">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/" className="text-sm text-gold hover:underline">
            ← กลับหน้าแคตตาล็อก
          </Link>
          <span className="text-xs text-cream/70">ซุ้มวัยรุ่นตุรกี</span>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {/* Angle & Video Viewer (แสดงปุ่ม ข้าง / หน้า / แข้ง-เท้า / วิดีโอ เสมอ) */}
          <div className="rounded-2xl overflow-hidden bg-maroon border border-gold/25">
            <div className="aspect-[4/3] bg-black relative flex items-center justify-center">
              <span className="absolute top-3 left-3 z-10 px-3 py-1 rounded-full bg-burgundy/90 text-gold text-xs font-bold border border-gold/40">
                {activeLabel}
              </span>

              {activeTab === "video" ? (
                bird.video_url ? (
                  isDirectVid ? (
                    <video
                      src={bird.video_url}
                      controls
                      playsInline
                      preload="metadata"
                      className="w-full h-full object-contain bg-black"
                    />
                  ) : ytEmbed ? (
                    <iframe
                      src={ytEmbed}
                      title={`Video ${bird.code}`}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full"
                    />
                  ) : (
                    <a
                      href={bird.video_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-5 py-3 rounded-xl bg-gold text-burgundy font-bold text-sm"
                    >
                      ▶️ กดเปิดชมคลิปวิดีโอ ↗
                    </a>
                  )
                ) : (
                  <div className="text-center px-6">
                    <div className="text-3xl mb-2">🎬</div>
                    <div className="text-gold font-bold text-sm">
                      ยังไม่ได้แนบคลิปวิดีโอสำหรับ {bird.code}
                    </div>
                    <div className="text-xs text-cream/55 mt-1">
                      อัปโหลดคลิป MP4/MOV หรือวางลิงก์ YouTube ได้ในหน้า /admin
                    </div>
                  </div>
                )
              ) : activePhotoUrl ? (
                <img
                  src={activePhotoUrl}
                  alt={`${bird.name} - ${activeLabel}`}
                  className="w-full h-full object-contain bg-black"
                />
              ) : (
                <div className="text-center px-6">
                  <div className="text-3xl font-bold text-gold/70">
                    {bird.code}
                  </div>
                  <div className="text-xs text-cream/60 mt-2">
                    ยังไม่ได้อัปโหลดภาพมุม &ldquo;{activeLabel}&rdquo;
                  </div>
                  <div className="text-[11px] text-cream/45 mt-1">
                    เข้าไปอัปโหลดรูป 3 มุม (ข้าง / หน้า / แข้ง-เท้า) ได้ในหน้า /admin
                  </div>
                </div>
              )}
            </div>

            {/* แถบปุ่มสลับมุมมอง: ด้านข้าง | หน้าตรง | แข้ง / เท้า | วิดีโอ */}
            <div className="p-3 bg-maroon border-t border-gold/25">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {tabs.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setActiveTab(t.key)}
                    className={`px-3 py-2 rounded-lg text-xs font-bold border transition flex items-center justify-center gap-1.5 ${
                      activeTab === t.key
                        ? "bg-gold text-burgundy border-gold shadow"
                        : "bg-burgundy text-cream/85 border-gold/25 hover:border-gold"
                    }`}
                  >
                    <span>{t.label}</span>
                    {t.hasMedia && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          activeTab === t.key ? "bg-burgundy" : "bg-emerald-400"
                        }`}
                      />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Info & 5-axis scores */}
          <div className="bg-maroon rounded-2xl p-6 border border-gold/25 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-burgundy text-gold text-xs border border-gold/30 mb-2">
                  รหัส {bird.code}
                </span>
                <h1 className="text-2xl sm:text-3xl font-bold text-white">
                  {sanitizeForFacebook(bird.name)}
                </h1>
                <p className="text-sm text-gold mt-1">
                  สายพันธุ์: {sanitizeForFacebook(bird.breed)}
                </p>
              </div>
              <div className="text-center px-4 py-2 rounded-xl bg-burgundy border-2 border-gold">
                <div className="text-3xl font-bold text-gold leading-none">
                  {avg}
                </div>
                <div className="text-[11px] text-cream/70 mt-1">
                  คะแนนรวม / 100
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-sm bg-burgundy/70 p-3.5 rounded-xl border border-gold/15">
              <div>
                <span className="text-xs text-cream/55 block">น้ำหนัก</span>
                <span className="font-semibold text-white">
                  {bird.weight || "-"}
                </span>
              </div>
              <div>
                <span className="text-xs text-cream/55 block">อายุ</span>
                <span className="font-semibold text-white">
                  {bird.age || "-"}
                </span>
              </div>
              <div>
                <span className="text-xs text-cream/55 block">ค่าแบ่งปัน</span>
                <span className="font-bold text-gold">
                  {bird.price > 0
                    ? `฿${bird.price.toLocaleString("en-US")}`
                    : "สอบถามทางแชท"}
                </span>
              </div>
            </div>

            {/* Score Bars */}
            <div className="space-y-2.5">
              <h2 className="text-sm font-bold text-gold">
                คะแนนประเมินความสมบูรณ์ 5 ด้าน
              </h2>
              {scores.map((s) => (
                <div key={s.label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-cream/85">{s.label}</span>
                    <span className="font-bold text-gold">{s.val}/100</span>
                  </div>
                  <div className="h-2 rounded-full bg-burgundy overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-crimson to-gold"
                      style={{ width: `${Math.min(100, Math.max(0, s.val))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {bird.bloodline && (
              <div>
                <h2 className="text-xs font-bold text-gold mb-1">
                  ประวัติสายเลือด
                </h2>
                <p className="text-sm text-cream/85">
                  {sanitizeForFacebook(bird.bloodline)}
                </p>
              </div>
            )}

            {bird.description && (
              <div>
                <h2 className="text-xs font-bold text-gold mb-1">
                  รายละเอียดเพิ่มเติม
                </h2>
                <p className="text-sm text-cream/85 whitespace-pre-line">
                  {sanitizeForFacebook(bird.description)}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right: Contact & Inquiry */}
        <div>
          <div className="bg-maroon rounded-2xl p-5 border border-gold/25 space-y-4 sticky top-20">
            <h2 className="text-lg font-bold text-white">
              สอบถาม / นัดชม {bird.code}
            </h2>
            <a
              href={lineUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="block text-center py-2.5 rounded-lg bg-[#06C755] text-white font-bold text-sm hover:brightness-110 transition"
            >
              💬 แชทผ่าน LINE OA ทันที
            </a>

            <form
              onSubmit={handleSubmit}
              className="space-y-3 pt-2 border-t border-gold/15"
            >
              <input
                required
                placeholder="ชื่อของคุณ *"
                value={custName}
                onChange={(e) => setCustName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-burgundy border border-gold/25 text-sm text-white"
              />
              <input
                required
                placeholder="เบอร์โทร หรือ LINE ID *"
                value={custContact}
                onChange={(e) => setCustContact(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-burgundy border border-gold/25 text-sm text-white"
              />
              <textarea
                rows={3}
                placeholder="ข้อความเพิ่มเติม..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-burgundy border border-gold/25 text-sm text-white"
              />
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-lg bg-gold text-burgundy font-bold text-sm disabled:opacity-50"
              >
                {submitting ? "กำลังส่ง..." : "ส่งข้อมูลสอบถาม"}
              </button>
              {submitState === "ok" && (
                <p className="text-xs text-emerald-400">
                  ✅ ส่งข้อมูลเรียบร้อยแล้วครับ
                </p>
              )}
              {submitState === "err" && (
                <p className="text-xs text-rose-400">
                  ❌ ส่งไม่สำเร็จ กรุณาทัก LINE OA ครับ
                </p>
              )}
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
