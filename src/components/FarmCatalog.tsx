"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Bird,
  BirdStatus,
  getBirdAverageScore,
  getBirdGallery,
  stripAngleHash,
} from "@/lib/types";
import { sanitizeForFacebook } from "@/lib/fbSafe";

interface Props {
  initialBirds: Bird[];
  lineUrl: string;
}

const STATUS_META: Record<BirdStatus, { label: string; cls: string }> = {
  available: {
    label: "พร้อมแบ่งปัน",
    cls: "bg-emerald-600 text-white",
  },
  reserved: {
    label: "ติดจองแล้ว",
    cls: "bg-amber-500 text-burgundy",
  },
  sold: {
    label: "ย้ายบ้านแล้ว",
    cls: "bg-neutral-600 text-white",
  },
};

export default function FarmCatalog({ initialBirds, lineUrl }: Props) {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"sort" | "score" | "price">("sort");

  // Inquiry form
  const [custName, setCustName] = useState("");
  const [custContact, setCustContact] = useState("");
  const [selectedBirdId, setSelectedBirdId] = useState<string>("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitState, setSubmitState] = useState<"idle" | "ok" | "err">("idle");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = initialBirds.filter((b) => {
      if (statusFilter !== "all" && b.status !== statusFilter) return false;
      if (q) {
        const hay = `${b.code} ${b.name} ${b.breed} ${
          b.bloodline || ""
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === "score") {
      return [...list].sort(
        (a, b) => getBirdAverageScore(b) - getBirdAverageScore(a)
      );
    }
    if (sortBy === "price") {
      return [...list].sort((a, b) => a.price - b.price);
    }
    return list;
  }, [initialBirds, statusFilter, search, sortBy]);

  const availableCount = initialBirds.filter(
    (b) => b.status === "available"
  ).length;

  const handleQuickAsk = (bird: Bird) => {
    setSelectedBirdId(String(bird.id));
    setSubmitState("idle");
    document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!custName.trim() || !custContact.trim()) return;
    setSubmitting(true);
    setSubmitState("idle");
    const chosen = initialBirds.find((b) => String(b.id) === selectedBirdId);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: custName.trim(),
          contact: custContact.trim(),
          bird_id: chosen ? chosen.id : null,
          bird_code: chosen ? chosen.code : null,
          bird_name: chosen ? chosen.name : null,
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
    <div className="min-h-screen flex flex-col bg-burgundy text-cream">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-burgundy/95 backdrop-blur border-b border-gold/25">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <a href="#" className="flex items-baseline gap-2">
            <span className="text-xl sm:text-2xl font-bold text-gold tracking-wide">
              ซุ้มวัยรุ่นตุรกี
            </span>
            <span className="text-xs text-cream/65 hidden sm:inline">
              ฟาร์มเพาะพันธุ์มาตรฐาน • สายเลือดชัด
            </span>
          </a>

          <nav className="flex items-center gap-4 text-sm">
            <a href="#catalog" className="hover:text-gold transition">
              แคตตาล็อก
            </a>
            <a href="#contact" className="hover:text-gold transition">
              ติดต่อฟาร์ม
            </a>
            <Link
              href="/admin"
              className="px-2.5 py-1 rounded border border-gold/35 text-gold text-xs hover:bg-gold/10 transition"
            >
              หลังบ้าน
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="border-b border-gold/20 bg-gradient-to-b from-crimson/35 to-burgundy">
        <div className="max-w-6xl mx-auto px-4 py-14 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <p className="text-xs uppercase tracking-[0.22em] text-gold mb-2">
              SUEMWAIRUN TURKEY FARM
            </p>
            <h1 className="text-3xl sm:text-5xl font-bold text-white leading-tight">
              แคตตาล็อกสายพันธุ์คัดพิเศษ
              <span className="block text-gold mt-1">
                ประวัติชัด ดูคะแนนก่อนนัดชม
              </span>
            </h1>
            <p className="mt-4 text-cream/80 max-w-xl">
              รวมสายพันธุ์พัฒนาจากฟาร์มซุ้มวัยรุ่นตุรกี คัดโครงสร้างและสายเลือดทุกตัว
              ดูคะแนนความสมบูรณ์ครบ 5 ด้าน พร้อมนัดชมตัวจริงหรือสอบถามทาง LINE OA
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href="#catalog"
                className="px-6 py-3 rounded-lg bg-gold text-burgundy font-bold hover:brightness-110 transition"
              >
                ดูแคตตาล็อกทั้งหมด ({initialBirds.length})
              </a>
              <a
                href={lineUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-3 rounded-lg bg-[#06C755] text-white font-bold hover:brightness-110 transition"
              >
                💬 แชท LINE OA
              </a>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-3 gap-3">
            <div className="bg-maroon p-4 rounded-xl border border-gold/25">
              <div className="text-2xl font-bold text-gold">
                {initialBirds.length}
              </div>
              <div className="text-xs text-cream/70 mt-1">สายพันธุ์ทั้งหมด</div>
            </div>
            <div className="bg-maroon p-4 rounded-xl border border-emerald-500/40">
              <div className="text-2xl font-bold text-emerald-400">
                {availableCount}
              </div>
              <div className="text-xs text-cream/70 mt-1">พร้อมแบ่งปัน</div>
            </div>
            <div className="bg-maroon p-4 rounded-xl border border-gold/25">
              <div className="text-2xl font-bold text-white">100%</div>
              <div className="text-xs text-cream/70 mt-1">สายเลือดตรงฟาร์ม</div>
            </div>
          </div>
        </div>
      </section>

      {/* Catalog */}
      <section id="catalog" className="max-w-6xl mx-auto w-full px-4 py-12">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["all", "ทั้งหมด"],
                ["available", "พร้อมแบ่งปัน"],
                ["reserved", "ติดจองแล้ว"],
                ["sold", "ย้ายบ้านแล้ว"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setStatusFilter(val)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                  statusFilter === val
                    ? "bg-gold text-burgundy border-gold"
                    : "border-gold/25 text-cream/80 hover:border-gold"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหารหัส ชื่อ หรือสายพันธุ์..."
              className="px-3.5 py-2 rounded-lg bg-maroon border border-gold/25 text-sm text-white placeholder:text-cream/40 focus:outline-none focus:border-gold"
            />
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as "sort" | "score" | "price")
              }
              className="px-3 py-2 rounded-lg bg-maroon border border-gold/25 text-sm text-cream focus:outline-none focus:border-gold"
            >
              <option value="sort">เรียงแนะนำ</option>
              <option value="score">คะแนนสูงสุด</option>
              <option value="price">ค่าแบ่งปันน้อยไปมาก</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((bird) => {
            const avg = getBirdAverageScore(bird);
            const gallery = getBirdGallery(bird);
            const st = STATUS_META[bird.status] || STATUS_META.available;

            return (
              <article
                key={bird.id}
                className="bg-maroon rounded-2xl overflow-hidden border border-gold/25 hover:border-gold/60 transition flex flex-col"
              >
                <Link
                  href={`/birds/${bird.id}`}
                  className="relative block aspect-[4/3] bg-burgundy overflow-hidden group"
                >
                  {gallery[0] ? (
                    <img
                      src={stripAngleHash(gallery[0])}
                      alt={bird.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-crimson/40 to-burgundy text-gold/80">
                      <span className="text-4xl font-bold tracking-widest opacity-40">
                        {bird.code}
                      </span>
                      <span className="text-xs text-cream/60 mt-1">
                        อัปโหลดรูปจริงได้ในหน้า /admin
                      </span>
                    </div>
                  )}
                  <div className="absolute top-3 left-3 flex gap-1.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${st.cls}`}
                    >
                      {st.label}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-burgundy/85 text-gold border border-gold/30">
                      {bird.code}
                    </span>
                  </div>
                  <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-burgundy/90 border border-gold/50 text-center">
                    <div className="text-sm font-bold text-gold leading-none">
                      {avg}
                    </div>
                    <div className="text-[10px] text-cream/70">คะแนน</div>
                  </div>
                  <div className="absolute bottom-3 right-3 flex gap-1.5">
                    {bird.video_url && (
                      <span className="px-2 py-0.5 rounded bg-crimson/90 text-xs text-white font-semibold">
                        🎬 คลิป
                      </span>
                    )}
                    {gallery.length > 1 && (
                      <span className="px-2 py-0.5 rounded bg-burgundy/85 text-xs text-cream">
                        📷 {gallery.length} มุม
                      </span>
                    )}
                  </div>
                </Link>

                <div className="p-5 flex-1 flex flex-col">
                  <Link
                    href={`/birds/${bird.id}`}
                    className="text-lg font-bold text-white hover:text-gold transition"
                  >
                    {sanitizeForFacebook(bird.name)}
                  </Link>
                  <p className="text-xs text-gold mt-0.5">
                    สายพันธุ์: {sanitizeForFacebook(bird.breed)}
                  </p>

                  <div className="mt-3 grid grid-cols-3 gap-2 text-xs bg-burgundy/70 p-2.5 rounded-lg border border-gold/15">
                    <div>
                      <span className="text-cream/55 block">น้ำหนัก</span>
                      <span className="font-semibold text-white">
                        {bird.weight || "-"}
                      </span>
                    </div>
                    <div>
                      <span className="text-cream/55 block">อายุ</span>
                      <span className="font-semibold text-white">
                        {bird.age || "-"}
                      </span>
                    </div>
                    <div>
                      <span className="text-cream/55 block">ค่าแบ่งปัน</span>
                      <span className="font-bold text-gold">
                        {bird.price > 0
                          ? `฿${bird.price.toLocaleString("en-US")}`
                          : "สอบถาม"}
                      </span>
                    </div>
                  </div>

                  {bird.style && (
                    <p className="mt-3 text-xs text-cream/80">
                      ✨ {sanitizeForFacebook(bird.style)}
                    </p>
                  )}

                  <div className="mt-auto pt-4 flex gap-2">
                    <Link
                      href={`/birds/${bird.id}`}
                      className="flex-1 text-center py-2 rounded-lg border border-gold/40 text-gold text-sm font-semibold hover:bg-gold/10 transition"
                    >
                      ดูรายละเอียด
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleQuickAsk(bird)}
                      className="flex-1 py-2 rounded-lg bg-gold text-burgundy text-sm font-bold hover:brightness-110 transition"
                    >
                      สอบถาม / นัดชม
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="bg-maroon border-t border-gold/20 py-14">
        <div className="max-w-5xl mx-auto px-4 grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <h2 className="text-2xl font-bold text-white">
              ติดต่อฟาร์มซุ้มวัยรุ่นตุรกี
            </h2>
            <p className="mt-2 text-sm text-cream/75">
              สอบถามข้อมูลสายเลือด ขอชมคลิปเพิ่มเติม หรือนัดเข้าชมตัวจริงที่ฟาร์มได้โดยตรง
            </p>
            <div className="mt-5">
              <a
                href={lineUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block px-6 py-3 rounded-lg bg-[#06C755] text-white font-bold hover:brightness-110 transition"
              >
                💬 แชทผ่าน LINE OA ทันที
              </a>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="bg-burgundy p-5 rounded-xl border border-gold/25 space-y-3"
          >
            <input
              required
              placeholder="ชื่อของคุณ *"
              value={custName}
              onChange={(e) => setCustName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-maroon border border-gold/25 text-sm text-white"
            />
            <input
              required
              placeholder="เบอร์โทร หรือ LINE ID *"
              value={custContact}
              onChange={(e) => setCustContact(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-maroon border border-gold/25 text-sm text-white"
            />
            <select
              value={selectedBirdId}
              onChange={(e) => setSelectedBirdId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-maroon border border-gold/25 text-sm text-white"
            >
              <option value="">-- เลือกรหัสที่สนใจ (ไม่บังคับ) --</option>
              {initialBirds.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} — {b.name}
                </option>
              ))}
            </select>
            <textarea
              rows={3}
              placeholder="ข้อความเพิ่มเติม (เช่น ขอชมคลิป / นัดวันเข้าชม)"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-maroon border border-gold/25 text-sm text-white"
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-lg bg-gold text-burgundy font-bold text-sm disabled:opacity-50"
            >
              {submitting ? "กำลังส่ง..." : "ส่งข้อความสอบถาม"}
            </button>
            {submitState === "ok" && (
              <p className="text-xs text-emerald-400">
                ✅ ส่งข้อมูลเรียบร้อยแล้ว ทีมงานฟาร์มจะรีบติดต่อกลับครับ
              </p>
            )}
            {submitState === "err" && (
              <p className="text-xs text-rose-400">
                ❌ ส่งไม่สำเร็จ กรุณาทักผ่าน LINE OA โดยตรงครับ
              </p>
            )}
          </form>
        </div>
      </section>

      <footer className="py-6 text-center text-xs text-cream/50 border-t border-gold/10">
        © {new Date().getFullYear()} ซุ้มวัยรุ่นตุรกี •{" "}
        <Link href="/admin" className="underline hover:text-gold">
          เข้าสู่ระบบหลังบ้าน
        </Link>
      </footer>
    </div>
  );
}
