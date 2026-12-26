"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bird,
  BirdInquiry,
  BirdStatus,
  buildImagesFromAngles,
  getBirdAnglePhotos,
  getBirdAverageScore,
  getBirdGallery,
  stripAngleHash,
} from "@/lib/types";
import {
  buildFacebookSafeCaption,
  detectRiskyWords,
  sanitizeForFacebook,
} from "@/lib/fbSafe";

const EMPTY_FORM = {
  id: 0,
  code: "",
  name: "",
  breed: "",
  bloodline: "",
  weight: "",
  age: "",
  style: "",
  description: "",
  price: 0,
  status: "available" as BirdStatus,
  score_structure: 90,
  score_skill: 90,
  score_stamina: 90,
  score_bloodline: 90,
  score_beauty: 90,
  photo_side: "",
  photo_front: "",
  photo_legs: "",
  photo_extras: [] as string[],
  video_url: "",
  is_active: true,
  sort: 0,
};

async function compressImageFile(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  return new Promise((resolve) => {
    const img = new Image();
    const objUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objUrl);
      const maxDim = 1600;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return resolve(file);
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) return resolve(file);
          const base = file.name.replace(/\.[^.]+$/, "");
          resolve(new File([blob], `${base}.webp`, { type: "image/webp" }));
        },
        "image/webp",
        0.82
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      resolve(file);
    };
    img.src = objUrl;
  });
}

export default function AdminPage() {
  const [authed, setAuthed] = useState(false);
  const [checking, setChecking] = useState(true);
  const [password, setPassword] = useState("");
  const [loginErr, setLoginErr] = useState("");

  const [tab, setTab] = useState<"birds" | "inquiries">("birds");
  const [birds, setBirds] = useState<Bird[]>([]);
  const [inquiries, setInquiries] = useState<BirdInquiry[]>([]);
  const [mode, setMode] = useState("");

  const [form, setForm] = useState(EMPTY_FORM);
  const [urlInput, setUrlInput] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  // Facebook Safe Share Modal
  const [shareBird, setShareBird] = useState<Bird | null>(null);
  const [copiedFb, setCopiedFb] = useState(false);

  const loadData = async () => {
    const [bRes, iRes] = await Promise.all([
      fetch("/api/birds?all=1"),
      fetch("/api/inquiries"),
    ]);
    if (bRes.ok) {
      const bj = await bRes.json();
      setBirds(bj.birds || []);
      setMode(bj.mode || "");
    }
    if (iRes.ok) {
      const ij = await iRes.json();
      setInquiries(ij.inquiries || []);
    }
  };

  useEffect(() => {
    fetch("/api/admin/login")
      .then((r) => r.json())
      .then((d) => {
        if (d.authenticated) {
          setAuthed(true);
          loadData();
        }
      })
      .finally(() => setChecking(false));
  }, []);

  const riskyFound = detectRiskyWords(
    `${form.name} ${form.breed} ${form.style} ${form.description}`
  );

  const handleAutoSanitize = () => {
    setForm((prev) => ({
      ...prev,
      name: sanitizeForFacebook(prev.name),
      breed: sanitizeForFacebook(prev.breed),
      style: sanitizeForFacebook(prev.style),
      description: sanitizeForFacebook(prev.description),
    }));
    setNotice("✨ ปรับข้อความให้ปลอดภัยตามกฎ Facebook เรียบร้อยแล้ว");
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginErr("");
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (!res.ok) {
      setLoginErr("รหัสผ่านไม่ถูกต้อง");
      return;
    }
    setAuthed(true);
    setPassword("");
    loadData();
  };

  const handleLogout = async () => {
    await fetch("/api/admin/login", { method: "DELETE" });
    setAuthed(false);
  };

  const uploadCompressedImages = async (fileList: FileList) => {
    const origList = Array.from(fileList);
    const origBytes = origList.reduce((s, f) => s + f.size, 0);
    const compressed = await Promise.all(
      origList.map((f) => compressImageFile(f))
    );
    const newBytes = compressed.reduce((s, f) => s + f.size, 0);

    const fd = new FormData();
    compressed.forEach((f) => fd.append("files", f));
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "อัปโหลดไม่สำเร็จ");
    return {
      urls: (data.urls || []) as string[],
      origMb: (origBytes / 1024 / 1024).toFixed(2),
      newMb: (newBytes / 1024 / 1024).toFixed(2),
    };
  };

  const handleUploadAngle = async (
    slot: "photo_side" | "photo_front" | "photo_legs" | "photo_extras",
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    setNotice("กำลังบีบอัดเป็น WebP และอัปโหลดรูป...");
    try {
      const { urls, origMb, newMb } = await uploadCompressedImages(files);
      if (slot === "photo_extras") {
        setForm((prev) => ({
          ...prev,
          photo_extras: [...prev.photo_extras, ...urls],
        }));
      } else if (urls[0]) {
        setForm((prev) => ({ ...prev, [slot]: urls[0] }));
      }
      setNotice(
        `อัปโหลดสำเร็จ ${urls.length} รูป (บีบอัดจาก ${origMb} MB เหลือ ${newMb} MB)`
      );
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "อัปโหลดไม่สำเร็จ");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleUploadVideo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) {
      setNotice("❌ ไฟล์วิดีโอใหญ่เกิน 50 MB (แนะนำคลิปสั้น 15–45 วินาที หรือใช้ลิงก์ YouTube)");
      e.target.value = "";
      return;
    }
    setUploadingVideo(true);
    setNotice(
      `กำลังอัปโหลดวิดีโอ (${(file.size / 1024 / 1024).toFixed(1)} MB) ขึ้น Supabase Storage...`
    );
    try {
      const signRes = await fetch("/api/upload-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: file.name,
          contentType: file.type || "video/mp4",
        }),
      });
      const signData = await signRes.json();
      if (!signRes.ok) throw new Error(signData.error || "สร้างลิงก์อัปโหลดไม่สำเร็จ");

      // อัปโหลดตรงจากเบราว์เซอร์ไปยัง Supabase Signed URL (ไม่ติดลิมิต 4.5 MB ของ Vercel)
      const putRes = await fetch(signData.signedUrl, {
        method: "PUT",
        headers: {
          "Content-Type": file.type || "video/mp4",
          "x-upsert": "false",
        },
        body: file,
      });
      if (!putRes.ok) {
        const txt = await putRes.text();
        throw new Error(`อัปโหลดวิดีโอไม่สำเร็จ: ${txt.slice(0, 120)}`);
      }

      setForm((prev) => ({ ...prev, video_url: signData.publicUrl }));
      setNotice("✅ อัปโหลดวิดีโอสำเร็จพร้อมเล่นบนหน้าเว็บแล้ว!");
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "อัปโหลดวิดีโอไม่สำเร็จ");
    } finally {
      setUploadingVideo(false);
      e.target.value = "";
    }
  };

  const handleSaveBird = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice("");
    try {
      const images = buildImagesFromAngles({
        side: form.photo_side,
        front: form.photo_front,
        legs: form.photo_legs,
        extras: form.photo_extras,
      });
      const cover = stripAngleHash(images[0] || "");
      const isEdit = form.id > 0;
      const res = await fetch(isEdit ? `/api/birds/${form.id}` : "/api/birds", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: form.code,
          name: form.name,
          breed: form.breed,
          bloodline: form.bloodline,
          weight: form.weight,
          age: form.age,
          style: form.style,
          description: form.description,
          price: form.price,
          status: form.status,
          score_structure: form.score_structure,
          score_skill: form.score_skill,
          score_stamina: form.score_stamina,
          score_bloodline: form.score_bloodline,
          score_beauty: form.score_beauty,
          image: cover,
          images,
          video_url: form.video_url,
          is_active: form.is_active,
          sort: form.sort,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "บันทึกไม่สำเร็จ");
      setNotice(isEdit ? "อัปเดตข้อมูลเรียบร้อย" : "เพิ่มสายพันธุ์ใหม่เรียบร้อย");
      setForm(EMPTY_FORM);
      await loadData();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
    } finally {
      setSaving(false);
    }
  };

  const handleEditBird = (b: Bird) => {
    const angles = getBirdAnglePhotos(b);
    setForm({
      id: b.id,
      code: b.code,
      name: b.name,
      breed: b.breed,
      bloodline: b.bloodline || "",
      weight: b.weight || "",
      age: b.age || "",
      style: b.style || "",
      description: b.description || "",
      price: b.price,
      status: b.status,
      score_structure: b.score_structure,
      score_skill: b.score_skill,
      score_stamina: b.score_stamina,
      score_bloodline: b.score_bloodline,
      score_beauty: b.score_beauty,
      photo_side: stripAngleHash(angles.side),
      photo_front: stripAngleHash(angles.front),
      photo_legs: stripAngleHash(angles.legs),
      photo_extras: angles.extras.map((u) => stripAngleHash(u)),
      video_url: b.video_url || "",
      is_active: b.is_active,
      sort: b.sort || 0,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDeleteBird = async (id: number) => {
    if (!confirm("ยืนยันการลบรายการนี้?")) return;
    const res = await fetch(`/api/birds/${id}`, { method: "DELETE" });
    if (res.ok) {
      setNotice("ลบรายการเรียบร้อยแล้ว");
      loadData();
    }
  };

  const handleInquiryStatus = async (id: number, status: string) => {
    const res = await fetch("/api/inquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) loadData();
  };

  const getShareUrl = (b: Bird) => {
    if (typeof window !== "undefined") {
      return `${window.location.origin}/birds/${b.id}`;
    }
    return `/birds/${b.id}`;
  };

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center text-cream/70">
        กำลังตรวจสอบสิทธิ์...
      </div>
    );
  }

  if (!authed) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-burgundy">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm bg-maroon p-6 rounded-xl border border-gold/30 space-y-4"
        >
          <h1 className="text-xl font-bold text-gold">
            หลังบ้าน ซุ้มวัยรุ่นตุรกี
          </h1>
          <input
            type="password"
            placeholder="รหัสผ่านแอดมิน (ADMIN_PASSWORD)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg bg-burgundy border border-gold/30 text-white text-sm"
          />
          {loginErr && <p className="text-xs text-rose-400">{loginErr}</p>}
          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-gold text-burgundy font-bold text-sm"
          >
            เข้าสู่ระบบ
          </button>
          <Link
            href="/"
            className="block text-center text-xs text-cream/60 hover:text-gold"
          >
            ← กลับหน้าแคตตาล็อก
          </Link>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-burgundy text-cream pb-16">
      <header className="bg-maroon border-b border-gold/25">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="text-lg font-bold text-gold">
              หลังบ้าน ซุ้มวัยรุ่นตุรกี
            </span>
            <Link href="/" className="text-xs text-cream/70 hover:text-gold">
              ดูหน้าเว็บ ↗
            </Link>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="text-xs px-3 py-1.5 rounded border border-gold/30 text-cream/80 hover:text-white"
          >
            ออกจากระบบ
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        {mode === "fallback" && (
          <div className="p-3 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-200 text-xs">
            ⚠️ โหมดข้อมูลตัวอย่าง (Fallback) — กรุณาตั้งค่า Supabase ใน Vercel (
            <code>NEXT_SUPABASE_URL</code>,{" "}
            <code>NEXT_SUPABASE_ANON_KEY</code>,{" "}
            <code>SUPABASE_SERVICE_ROLE_KEY</code>) เพื่อบันทึกข้อมูลและอัปโหลดรูปจริง
          </div>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("birds")}
            className={`px-4 py-2 rounded-lg text-sm font-bold ${
              tab === "birds"
                ? "bg-gold text-burgundy"
                : "bg-maroon text-cream/80 border border-gold/25"
            }`}
          >
            🐓 จัดการสายพันธุ์ ({birds.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("inquiries")}
            className={`px-4 py-2 rounded-lg text-sm font-bold ${
              tab === "inquiries"
                ? "bg-gold text-burgundy"
                : "bg-maroon text-cream/80 border border-gold/25"
            }`}
          >
            📩 ข้อความสอบถาม ({inquiries.length})
          </button>
        </div>

        {notice && (
          <div className="p-3 rounded-lg bg-gold/15 border border-gold/40 text-gold text-sm">
            {notice}
          </div>
        )}

        {tab === "birds" ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Form */}
            <form
              onSubmit={handleSaveBird}
              className="lg:col-span-1 bg-maroon p-5 rounded-xl border border-gold/25 space-y-3 h-fit"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-gold">
                  {form.id ? `แก้ไข ${form.code}` : "+ เพิ่มสายพันธุ์ใหม่"}
                </h2>
                {form.id > 0 && (
                  <button
                    type="button"
                    onClick={() => setForm(EMPTY_FORM)}
                    className="text-xs text-cream/60 hover:text-white"
                  >
                    ยกเลิก
                  </button>
                )}
              </div>

              {riskyFound.length > 0 && (
                <div className="p-2.5 rounded-lg bg-rose-500/20 border border-rose-500/40 text-xs text-rose-200 space-y-1.5">
                  <div>
                    ⚠️ พบคำที่อาจผิดกฎ Facebook:{" "}
                    <b>{riskyFound.join(", ")}</b>
                  </div>
                  <button
                    type="button"
                    onClick={handleAutoSanitize}
                    className="px-2.5 py-1 rounded bg-gold text-burgundy font-bold text-[11px]"
                  >
                    ✨ ปรับคำให้ปลอดภัยอัตโนมัติ
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  placeholder="รหัส (เช่น TRK-005)"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  className="px-3 py-2 rounded bg-burgundy border border-gold/25 text-sm text-white"
                />
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as BirdStatus })
                  }
                  className="px-3 py-2 rounded bg-burgundy border border-gold/25 text-sm text-white"
                >
                  <option value="available">พร้อมแบ่งปัน</option>
                  <option value="reserved">ติดจองแล้ว</option>
                  <option value="sold">ย้ายบ้านแล้ว</option>
                </select>
              </div>

              <input
                required
                placeholder="ชื่อเรียก (เช่น เจ้าสาตุรกี) *"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded bg-burgundy border border-gold/25 text-sm text-white"
              />
              <input
                placeholder="สายพันธุ์ (เช่น พม่า × ก๋อย)"
                value={form.breed}
                onChange={(e) => setForm({ ...form, breed: e.target.value })}
                className="w-full px-3 py-2 rounded bg-burgundy border border-gold/25 text-sm text-white"
              />
              <input
                placeholder="ประวัติสายเลือด"
                value={form.bloodline}
                onChange={(e) =>
                  setForm({ ...form, bloodline: e.target.value })
                }
                className="w-full px-3 py-2 rounded bg-burgundy border border-gold/25 text-xs text-white"
              />

              <div className="grid grid-cols-3 gap-2">
                <input
                  placeholder="น้ำหนัก (2.6 กก.)"
                  value={form.weight}
                  onChange={(e) => setForm({ ...form, weight: e.target.value })}
                  className="px-2.5 py-2 rounded bg-burgundy border border-gold/25 text-xs text-white"
                />
                <input
                  placeholder="อายุ (9 เดือน)"
                  value={form.age}
                  onChange={(e) => setForm({ ...form, age: e.target.value })}
                  className="px-2.5 py-2 rounded bg-burgundy border border-gold/25 text-xs text-white"
                />
                <input
                  type="number"
                  placeholder="ค่าแบ่งปัน"
                  value={form.price}
                  onChange={(e) =>
                    setForm({ ...form, price: Number(e.target.value) })
                  }
                  className="px-2.5 py-2 rounded bg-burgundy border border-gold/25 text-xs text-white"
                />
              </div>

              <input
                placeholder="จุดเด่น / ลีลา (ใช้คำสุภาพ)"
                value={form.style}
                onChange={(e) => setForm({ ...form, style: e.target.value })}
                className="w-full px-3 py-2 rounded bg-burgundy border border-gold/25 text-xs text-white"
              />
              <textarea
                rows={2}
                placeholder="รายละเอียดเพิ่มเติม"
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                className="w-full px-3 py-2 rounded bg-burgundy border border-gold/25 text-xs text-white"
              />

              {/* 5 Scores */}
              <div className="grid grid-cols-5 gap-1.5 pt-1">
                {(
                  [
                    ["score_structure", "โครง"],
                    ["score_skill", "ลีลา"],
                    ["score_stamina", "แข็ง"],
                    ["score_bloodline", "สาย"],
                    ["score_beauty", "สวย"],
                  ] as const
                ).map(([k, lbl]) => (
                  <div key={k}>
                    <label className="block text-[10px] text-cream/65 text-center">
                      {lbl}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={form[k]}
                      onChange={(e) =>
                        setForm({ ...form, [k]: Number(e.target.value) })
                      }
                      className="w-full px-1 py-1 rounded bg-burgundy border border-gold/25 text-xs text-center text-white"
                    />
                  </div>
                ))}
              </div>

              {/* 3 ช่องรูปแยกมุมชัดเจน: ข้าง / หน้า / แข้ง-เท้า + เพิ่มเติม */}
              <div className="space-y-2.5 pt-2 border-t border-gold/20">
                <p className="text-xs font-bold text-gold">
                  📷 รูปภาพแยกมุม (บีบอัด WebP อัตโนมัติ)
                </p>

                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ["photo_side", "1. ด้านข้าง (ปก)"],
                      ["photo_front", "2. หน้าตรง"],
                      ["photo_legs", "3. แข้ง / เท้า"],
                    ] as const
                  ).map(([slot, label]) => (
                    <div
                      key={slot}
                      className="bg-burgundy p-2 rounded-lg border border-gold/25 space-y-1.5"
                    >
                      <div className="text-[10px] font-bold text-gold text-center">
                        {label}
                      </div>
                      {form[slot] ? (
                        <div className="relative aspect-square rounded overflow-hidden bg-black">
                          <img
                            src={form[slot]}
                            alt={label}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => setForm({ ...form, [slot]: "" })}
                            className="absolute top-0.5 right-0.5 bg-black/80 text-white text-[10px] px-1 rounded"
                          >
                            ✕
                          </button>
                        </div>
                      ) : (
                        <label className="flex items-center justify-center aspect-square rounded border border-dashed border-gold/35 text-[10px] text-cream/60 cursor-pointer hover:border-gold text-center px-1">
                          + เลือกรูป
                          <input
                            type="file"
                            accept="image/*"
                            disabled={uploading}
                            onChange={(e) => handleUploadAngle(slot, e)}
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>
                  ))}
                </div>

                {/* Extra images */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] text-cream/75">
                    4. รูปเพิ่มเติม ({form.photo_extras.length} รูป)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => handleUploadAngle("photo_extras", e)}
                    disabled={uploading}
                    className="block w-full text-xs text-cream/75"
                  />
                  <div className="flex gap-1.5">
                    <input
                      placeholder="หรือวางลิงก์รูปเพิ่มเติม https://..."
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      className="flex-1 px-2.5 py-1.5 rounded bg-burgundy border border-gold/25 text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!urlInput.trim()) return;
                        setForm((prev) => ({
                          ...prev,
                          photo_extras: [...prev.photo_extras, urlInput.trim()],
                        }));
                        setUrlInput("");
                      }}
                      className="px-3 py-1.5 rounded bg-gold/20 text-gold text-xs font-bold"
                    >
                      + เพิ่ม
                    </button>
                  </div>
                  {form.photo_extras.length > 0 && (
                    <div className="grid grid-cols-4 gap-1.5">
                      {form.photo_extras.map((u, idx) => (
                        <div
                          key={`${u}-${idx}`}
                          className="relative rounded overflow-hidden border border-gold/30 aspect-square bg-burgundy"
                        >
                          <img
                            src={u}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                photo_extras: prev.photo_extras.filter(
                                  (_, i) => i !== idx
                                ),
                              }))
                            }
                            className="absolute top-0.5 right-0.5 bg-black/75 text-white text-[10px] px-1 rounded"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* อัปโหลดวิดีโอตรง หรือวางลิงก์ */}
              <div className="space-y-2 pt-2 border-t border-gold/20">
                <label className="block text-xs font-bold text-gold">
                  🎬 แนบวิดีโอตัวจริง (อัปโหลด MP4/MOV ได้สูงสุด 50 MB)
                </label>
                <input
                  type="file"
                  accept="video/mp4,video/quicktime,video/webm,video/*"
                  disabled={uploadingVideo}
                  onChange={handleUploadVideo}
                  className="block w-full text-xs text-cream/75"
                />
                <input
                  type="url"
                  placeholder="หรือวางลิงก์ YouTube / คลิปวิดีโอ"
                  value={form.video_url}
                  onChange={(e) =>
                    setForm({ ...form, video_url: e.target.value })
                  }
                  className="w-full px-3 py-1.5 rounded bg-burgundy border border-gold/25 text-xs text-white"
                />
                {form.video_url && (
                  <div className="flex items-center justify-between text-[11px] text-emerald-300 bg-burgundy/80 px-2.5 py-1.5 rounded border border-emerald-500/30">
                    <span className="truncate">✅ แนบวิดีโอแล้ว</span>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, video_url: "" })}
                      className="text-rose-300 ml-2 shrink-0"
                    >
                      ลบวิดีโอ
                    </button>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={saving || uploading || uploadingVideo}
                className="w-full py-2.5 rounded-lg bg-gold text-burgundy font-bold text-sm disabled:opacity-50"
              >
                {saving
                  ? "กำลังบันทึก..."
                  : uploading || uploadingVideo
                  ? "กำลังอัปโหลดไฟล์..."
                  : form.id
                  ? "บันทึกการแก้ไข"
                  : "เพิ่มสายพันธุ์"}
              </button>
            </form>

            {/* List */}
            <div className="lg:col-span-2 space-y-3">
              {birds.map((b) => {
                const gal = getBirdGallery(b);
                const avg = getBirdAverageScore(b);
                return (
                  <div
                    key={b.id}
                    className="bg-maroon p-4 rounded-xl border border-gold/25 flex flex-col sm:flex-row gap-4 items-start sm:items-center"
                  >
                    <div className="w-full sm:w-28 h-20 rounded-lg bg-burgundy overflow-hidden shrink-0 flex items-center justify-center text-gold/60 font-bold text-sm">
                      {gal[0] ? (
                        <img
                          src={stripAngleHash(gal[0])}
                          alt={b.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        b.code
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs px-2 py-0.5 rounded bg-burgundy text-gold border border-gold/30">
                          {b.code}
                        </span>
                        <h3 className="font-bold text-white truncate">
                          {b.name}
                        </h3>
                        <span className="text-xs text-gold">★ {avg}/100</span>
                        {b.video_url && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-crimson text-white">
                            🎬 มีคลิป
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-cream/70 mt-1">
                        {b.breed} • {b.weight || "-"} •{" "}
                        {b.price > 0
                          ? `฿${b.price.toLocaleString("en-US")}`
                          : "สอบถาม"}{" "}
                        • {gal.length} รูป
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setShareBird(b);
                          setCopiedFb(false);
                        }}
                        className="px-2.5 py-1.5 rounded bg-[#1877F2] text-white text-xs font-bold hover:brightness-110"
                      >
                        📘 แชร์ Facebook
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEditBird(b)}
                        className="px-2.5 py-1.5 rounded bg-gold/20 text-gold text-xs font-bold"
                      >
                        แก้ไข
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteBird(b.id)}
                        className="px-2.5 py-1.5 rounded bg-rose-500/20 text-rose-300 text-xs"
                      >
                        ลบ
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {inquiries.length === 0 ? (
              <div className="bg-maroon p-10 rounded-xl border border-gold/15 text-center text-cream/60">
                ยังไม่มีข้อความสอบถาม
              </div>
            ) : (
              inquiries.map((inq) => (
                <div
                  key={inq.id}
                  className="bg-maroon p-4 rounded-xl border border-gold/25 flex flex-col sm:flex-row justify-between gap-3"
                >
                  <div>
                    <div className="font-bold text-white">
                      {inq.name}{" "}
                      <span className="text-xs text-gold font-normal">
                        ({inq.contact})
                      </span>
                    </div>
                    <p className="text-xs text-cream/75 mt-1">
                      สนใจ:{" "}
                      {inq.bird_code ? `${inq.bird_code} ${inq.bird_name}` : "-"}
                    </p>
                    {inq.message && (
                      <p className="text-xs text-cream/65 mt-1">
                        ข้อความ: {inq.message}
                      </p>
                    )}
                  </div>
                  <select
                    value={inq.status || "new"}
                    onChange={(e) =>
                      handleInquiryStatus(inq.id, e.target.value)
                    }
                    className="px-2.5 py-1.5 rounded bg-burgundy border border-gold/30 text-xs text-white h-fit"
                  >
                    <option value="new">🆕 ใหม่</option>
                    <option value="contacted">📞 ติดต่อแล้ว</option>
                    <option value="done">✅ เสร็จสิ้น</option>
                  </select>
                </div>
              ))
            )}
          </div>
        )}
      </main>

      {/* Facebook Safe-Share Modal */}
      {shareBird && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-maroon rounded-2xl border border-gold/40 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-gold">
                📘 แชร์ลง Facebook (โหมดปลอดภัย ตัดคำต้องห้ามแล้ว)
              </h3>
              <button
                type="button"
                onClick={() => setShareBird(null)}
                className="text-cream/60 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-emerald-300">
              ✅ ตัดคำต้องห้าม (ไก่ชน/ขาย/ตี/ยา/ราคาบาท) ออกอัตโนมัติแล้ว
              ป้องกันการถูกปิดกั้นบน Facebook
            </p>

            <textarea
              readOnly
              rows={9}
              value={buildFacebookSafeCaption(shareBird, getShareUrl(shareBird))}
              className="w-full p-3 rounded-lg bg-burgundy border border-gold/25 text-xs text-cream leading-relaxed"
            />

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={async () => {
                  const text = buildFacebookSafeCaption(
                    shareBird,
                    getShareUrl(shareBird)
                  );
                  await navigator.clipboard.writeText(text);
                  setCopiedFb(true);
                }}
                className="flex-1 py-2.5 rounded-lg bg-gold text-burgundy font-bold text-xs"
              >
                {copiedFb ? "✅ คัดลอกแคปชั่นแล้ว!" : "📋 คัดลอกแคปชั่นปลอดภัย"}
              </button>
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
                  getShareUrl(shareBird)
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 text-center py-2.5 rounded-lg bg-[#1877F2] text-white font-bold text-xs"
              >
                📘 เปิดหน้าต่างแชร์ Facebook ↗
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
