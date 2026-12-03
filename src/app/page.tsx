import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Bot,
  Compass,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
} from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50/70 via-white to-slate-50">
      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur-md sticky top-0 z-30">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5 font-bold text-slate-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <GraduationCap className="h-5 w-5" />
            </span>
            <span className="text-xl tracking-tight">
              Learn<span className="text-indigo-600">Mate</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
            >
              เข้าสู่ระบบ
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 transition"
            >
              เริ่มต้นใช้งานฟรี
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-22">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700">
              <Sparkles className="h-3.5 w-3.5" />
              Adaptive AI EdTech Platform สำหรับผู้เรียนและครูไทย
            </span>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl leading-tight">
              เรียนรู้ตรงจุดตามความเข้าใจจริงด้วย{" "}
              <span className="text-indigo-600">Personalized Learning Path</span>
            </h1>
            <p className="mt-5 text-base text-slate-600 sm:text-lg leading-relaxed">
              LearnMate วิเคราะห์พื้นฐาน จุดแข็ง จุดอ่อน และความเข้าใจผิดของผู้เรียนแบบรายหัวข้อ
              พร้อมจัดลำดับบทเรียน ซ่อมเสริมอัตโนมัติ และมี AI Tutor ช่วยคิดทีละขั้นโดยไม่เฉลยลัด
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3.5 text-base font-bold text-white shadow-md shadow-indigo-200 hover:bg-indigo-700 transition"
              >
                สมัครเรียนและวัดระดับพื้นฐาน
                <ArrowRight className="h-5 w-5" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-300 bg-white px-6 py-3.5 text-base font-semibold text-slate-800 hover:bg-slate-50 transition"
              >
                ทดลองเข้าสู่ระบบด้วยบัญชีตัวอย่าง
              </Link>
            </div>
          </div>

          {/* Core pillars */}
          <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: Compass,
                color: "bg-indigo-50 text-indigo-600",
                title: "Diagnostic & Learning Profile",
                desc: "ประเมินความรู้พื้นฐานรายหัวข้อตั้งแต่วันแรก เพื่อสร้างโปรไฟล์จุดแข็ง-จุดอ่อนที่แม่นยำ",
              },
              {
                icon: Target,
                color: "bg-emerald-50 text-emerald-600",
                title: "Adaptive Learning Engine",
                desc: "จัดลำดับเนื้อหา แนะนำบทซ่อมเสริมเมื่อยังไม่เข้าใจ และปลดล็อกโจทย์ท้าทายเมื่อพร้อม",
              },
              {
                icon: Bot,
                color: "bg-violet-50 text-violet-600",
                title: "AI Tutor สอนคิดแบบ Socratic",
                desc: "อธิบายได้ 3 ระดับ ยกตัวอย่างชีวิตจริง ถามนำ และไม่เฉลยทันทีระหว่างทำแบบฝึกหัด",
              },
              {
                icon: BarChart3,
                color: "bg-amber-50 text-amber-600",
                title: "Learning Analytics ครบวงจร",
                desc: "เปรียบเทียบคะแนน Pre-Test vs Post-Test เวลาเรียน ทักษะเด่น และคำแนะนำครั้งถัดไป",
              },
              {
                icon: Users,
                color: "bg-sky-50 text-sky-600",
                title: "Teacher Dashboard & Insights",
                desc: "ครูสร้างบทเรียน/ข้อสอบ ดูภาพรวมห้อง ตรวจพบผู้เรียนกลุ่มเสี่ยง และรับคำแนะนำซ่อมเสริม",
              },
              {
                icon: ShieldCheck,
                color: "bg-rose-50 text-rose-600",
                title: "RBAC & Data Security",
                desc: "แยกสิทธิ์ Student / Teacher / Admin ฝั่งเซิร์ฟเวอร์ ปกป้องข้อมูลผู้เรียนและ API Keys",
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs hover:shadow-md transition"
                >
                  <div
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${card.color}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 text-lg font-bold text-slate-900">
                    {card.title}
                  </h2>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    {card.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
