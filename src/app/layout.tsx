import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LearnMate — แพลตฟอร์มการเรียนรู้ด้วย AI เฉพาะบุคคล",
  description:
    "LearnMate วิเคราะห์ระดับความรู้ จุดแข็ง จุดอ่อน และสร้างเส้นทางการเรียนรู้เฉพาะบุคคลพร้อม AI Tutor ที่ช่วยคิดทีละขั้น",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
