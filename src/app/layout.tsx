import type { Metadata } from "next";
import "./globals.css";

const siteUrl =
  process.env.NEXT_SITE_URL ||
  process.env.NEXT_PUBLIC_SITE_URL ||
  "https://suemwairun-turkey.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "ซุ้มวัยรุ่นตุรกี | แคตตาล็อกสายพันธุ์และฟาร์มเพาะพันธุ์มาตรฐาน",
  description:
    "แคตตาล็อกสายพันธุ์ประจำฟาร์มซุ้มวัยรุ่นตุรกี ดูประวัติสายเลือด คะแนนความสมบูรณ์ และนัดชมตัวจริงผ่าน LINE OA",
  openGraph: {
    title: "ซุ้มวัยรุ่นตุรกี | แคตตาล็อกสายพันธุ์ประจำฟาร์ม",
    description:
      "ชมสายพันธุ์คัดพิเศษ ประวัติสายเลือดชัด และคะแนนความสมบูรณ์ทุกตัว พร้อมให้คำปรึกษาผ่าน LINE OA",
    type: "website",
    locale: "th_TH",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="th">
      <body className="min-h-screen bg-burgundy text-cream antialiased">
        {children}
      </body>
    </html>
  );
}
