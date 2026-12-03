"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ErrorState, LoadingState } from "@/components/StateFeedback";
import { BookOpen, Bot, ShieldCheck, Users } from "lucide-react";

interface AdminUserRow {
  id: string;
  email: string;
  fullName: string;
  gradeLevel: string;
  role: "STUDENT" | "TEACHER" | "ADMIN";
  isActive: boolean;
  totalXp: number;
  onboardingCompleted: boolean;
}

interface AdminCourseRow {
  id: string;
  title: string;
  subject: string;
  gradeLevel: string;
  isPublished: boolean;
  creator: { fullName: string };
  _count: { units: number; quizzes: number };
}

interface AdminData {
  users: AdminUserRow[];
  courses: AdminCourseRow[];
  systemStats: {
    totalUsers: number;
    totalCourses: number;
    totalAttempts: number;
    totalAiChats: number;
    aiMode: string;
  };
}

export default function AdminPage() {
  const [data, setData] = useState<AdminData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  async function fetchAdminData() {
    const res = await fetch("/api/admin/overview");
    if (!res.ok) {
      throw new Error("ไม่สามารถโหลดหน้าผู้ดูแลระบบได้ (ต้องมีสิทธิ์ ADMIN)");
    }
    return (await res.json()) as AdminData;
  }

  async function loadAdmin() {
    setLoading(true);
    setError(null);
    try {
      setData(await fetchAdminData());
    } catch (e) {
      setError(e instanceof Error ? e.message : "เกิดข้อผิดพลาด");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetchAdminData()
      .then((json) => {
        if (active) setData(json);
      })
      .catch((e) => {
        if (active)
          setError(e instanceof Error ? e.message : "เกิดข้อผิดพลาด");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function updateUser(
    userId: string,
    payload: { roleName?: string; isActive?: boolean }
  ) {
    setStatusMessage(null);
    const res = await fetch(`/api/admin/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      setStatusMessage(json.error ?? "อัปเดตผู้ใช้ไม่สำเร็จ");
      return;
    }
    setStatusMessage("อัปเดตสิทธิ์/สถานะผู้ใช้งานเรียบร้อยแล้ว");
    await loadAdmin();
  }

  async function toggleCoursePublish(courseId: string, isPublished: boolean) {
    setStatusMessage(null);
    const res = await fetch(`/api/admin/courses/${courseId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublished }),
    });
    if (res.ok) {
      setStatusMessage("อัปเดตสถานะการเผยแพร่รายวิชาเรียบร้อยแล้ว");
      await loadAdmin();
    }
  }

  return (
    <AppShell
      title="ศูนย์ควบคุมผู้ดูแลระบบ (Admin Console)"
      subtitle="จัดการผู้ใช้งาน สิทธิ์ Role-Based Access Control รายวิชา และตรวจสอบสถานะระบบ"
    >
      {loading ? (
        <LoadingState message="กำลังโหลดข้อมูลระบบ..." />
      ) : error || !data ? (
        <ErrorState message={error ?? "ไม่พบข้อมูล"} onRetry={loadAdmin} />
      ) : (
        <div className="space-y-6">
          {/* System Stats */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>ผู้ใช้ทั้งหมด</span>
                <Users className="h-4 w-4 text-indigo-600" />
              </div>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {data.systemStats.totalUsers} บัญชี
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>รายวิชาทั้งหมด</span>
                <BookOpen className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {data.systemStats.totalCourses} วิชา
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>การทำแบบทดสอบรวม</span>
                <ShieldCheck className="h-4 w-4 text-amber-600" />
              </div>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {data.systemStats.totalAttempts} ครั้ง
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>AI Tutor Engine</span>
                <Bot className="h-4 w-4 text-violet-600" />
              </div>
              <p className="mt-1 text-sm font-bold text-slate-900">
                {data.systemStats.aiMode}
              </p>
              <p className="text-xs text-slate-500">
                บทสนทนา AI ทั้งหมด: {data.systemStats.totalAiChats}
              </p>
            </div>
          </div>

          {statusMessage && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm font-medium text-indigo-800">
              {statusMessage}
            </div>
          )}

          {/* Users Table */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 overflow-x-auto">
            <h2 className="text-base font-bold text-slate-900 mb-4">
              จัดการผู้ใช้งานและสิทธิ์ (RBAC)
            </h2>
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-bold text-slate-500">
                  <th className="pb-3">ชื่อ - อีเมล</th>
                  <th className="pb-3">ระดับชั้น</th>
                  <th className="pb-3">บทบาท (Role)</th>
                  <th className="pb-3">สถานะบัญชี</th>
                  <th className="pb-3 text-right">การจัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="py-3">
                      <p className="font-semibold text-slate-900">
                        {u.fullName}
                      </p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="py-3 text-xs text-slate-600">
                      {u.gradeLevel}
                    </td>
                    <td className="py-3">
                      <select
                        value={u.role}
                        aria-label={`เปลี่ยนสิทธิ์ของ ${u.fullName}`}
                        onChange={(e) =>
                          updateUser(u.id, { roleName: e.target.value })
                        }
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold"
                      >
                        <option value="STUDENT">STUDENT</option>
                        <option value="TEACHER">TEACHER</option>
                        <option value="ADMIN">ADMIN</option>
                      </select>
                    </td>
                    <td className="py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          u.isActive
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-rose-100 text-rose-700"
                        }`}
                      >
                        {u.isActive ? "ใช้งานปกติ" : "ถูกระงับ"}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          updateUser(u.id, { isActive: !u.isActive })
                        }
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                          u.isActive
                            ? "border border-rose-200 text-rose-700 hover:bg-rose-50"
                            : "border border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                        }`}
                      >
                        {u.isActive ? "ระงับบัญชี" : "เปิดใช้งาน"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* Courses Table */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 overflow-x-auto">
            <h2 className="text-base font-bold text-slate-900 mb-4">
              จัดการรายวิชาในระบบ
            </h2>
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-bold text-slate-500">
                  <th className="pb-3">รายวิชา</th>
                  <th className="pb-3">ผู้สร้าง</th>
                  <th className="pb-3">หน่วย / ข้อสอบ</th>
                  <th className="pb-3">สถานะ</th>
                  <th className="pb-3 text-right">เผยแพร่</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.courses.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="py-3">
                      <p className="font-semibold text-slate-900">{c.title}</p>
                      <p className="text-xs text-slate-500">
                        {c.subject} • {c.gradeLevel}
                      </p>
                    </td>
                    <td className="py-3 text-xs text-slate-600">
                      {c.creator.fullName}
                    </td>
                    <td className="py-3 text-xs text-slate-600">
                      {c._count.units} หน่วย • {c._count.quizzes} ชุดข้อสอบ
                    </td>
                    <td className="py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          c.isPublished
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {c.isPublished ? "เผยแพร่แล้ว" : "ซ่อนอยู่"}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          toggleCoursePublish(c.id, !c.isPublished)
                        }
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                      >
                        {c.isPublished ? "ซ่อนรายวิชา" : "เผยแพร่"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}
    </AppShell>
  );
}
