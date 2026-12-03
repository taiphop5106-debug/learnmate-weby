"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GraduationCap } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [gradeLevel, setGradeLevel] = useState("ม.2");
  const [roleName, setRoleName] = useState<"STUDENT" | "TEACHER">("STUDENT");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          password,
          gradeLevel,
          roleName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "สมัครสมาชิกไม่สำเร็จ");
        return;
      }

      if (roleName === "TEACHER") {
        router.push("/teacher");
      } else {
        router.push("/onboarding");
      }
      router.refresh();
    } catch {
      setError("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-slate-100 px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 font-bold text-slate-900"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <GraduationCap className="h-5 w-5" />
            </span>
            <span className="text-2xl">
              Learn<span className="text-indigo-600">Mate</span>
            </span>
          </Link>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">
            สร้างบัญชี LearnMate
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            เริ่มต้นวิเคราะห์จุดแข็ง-จุดอ่อนและสร้างเส้นทางการเรียนรู้เฉพาะคุณ
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
        >
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              ประเภทผู้ใช้งาน
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: "STUDENT", label: "ผู้เรียน (Student)" },
                  { id: "TEACHER", label: "ครูผู้สอน (Teacher)" },
                ] as const
              ).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRoleName(r.id)}
                  className={`rounded-xl border py-2.5 text-sm font-semibold transition ${
                    roleName === r.id
                      ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="fullName"
              className="block text-sm font-medium text-slate-700"
            >
              ชื่อ - นามสกุล
            </label>
            <input
              id="fullName"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="เช่น น้องภูมิใจ รักเรียน"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="gradeLevel"
              className="block text-sm font-medium text-slate-700"
            >
              ระดับชั้น
            </label>
            <select
              id="gradeLevel"
              value={gradeLevel}
              onChange={(e) => setGradeLevel(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none bg-white"
            >
              <option value="ม.1">มัธยมศึกษาปีที่ 1 (ม.1)</option>
              <option value="ม.2">มัธยมศึกษาปีที่ 2 (ม.2)</option>
              <option value="ม.3">มัธยมศึกษาปีที่ 3 (ม.3)</option>
              <option value="ม.ปลาย">มัธยมศึกษาตอนปลาย</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="regEmail"
              className="block text-sm font-medium text-slate-700"
            >
              อีเมล
            </label>
            <input
              id="regEmail"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@example.com"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="regPassword"
              className="block text-sm font-medium text-slate-700"
            >
              รหัสผ่าน (อย่างน้อย 6 ตัวอักษร)
            </label>
            <input
              id="regPassword"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50 transition"
          >
            {loading
              ? "กำลังสร้างบัญชี..."
              : roleName === "STUDENT"
              ? "สมัครสมาชิกและไปทำแบบทดสอบวัดพื้นฐาน"
              : "สมัครสมาชิกผู้สอน"}
          </button>

          <p className="text-center text-xs text-slate-600">
            มีบัญชีอยู่แล้ว?{" "}
            <Link
              href="/login"
              className="font-semibold text-indigo-600 hover:underline"
            >
              เข้าสู่ระบบ
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
