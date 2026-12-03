"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  Compass,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";

export interface NavUser {
  id: string;
  email: string;
  fullName: string;
  gradeLevel: string;
  avatarColor: string;
  role: "STUDENT" | "TEACHER" | "ADMIN";
  onboardingCompleted: boolean;
}

export function AppShell({
  children,
  title,
  subtitle,
}: {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<NavUser | null>(null);
  const [aiMode, setAiMode] = useState<string>("กำลังตรวจสอบ...");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then(async (res) => {
        if (!res.ok) return null;
        return res.json();
      })
      .then((data) => {
        if (!active || !data) return;
        setUser(data.user);
        setAiMode(data.aiEngineMode ?? "Built-in Thai Socratic Engine");
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const navLinks = [
    ...(user?.role === "STUDENT" || !user
      ? [
          {
            href: "/dashboard",
            label: "เส้นทางเรียนของฉัน",
            icon: LayoutDashboard,
          },
          { href: "/courses", label: "คลังรายวิชา", icon: BookOpen },
          { href: "/analytics", label: "วิเคราะห์ผลการเรียน", icon: BarChart3 },
          { href: "/onboarding", label: "วัดระดับพื้นฐาน", icon: Compass },
        ]
      : []),
    ...(user?.role === "TEACHER" || user?.role === "ADMIN"
      ? [
          { href: "/teacher", label: "แดชบอร์ดครู", icon: Users },
          { href: "/courses", label: "ดูรายวิชาทั้งหมด", icon: BookOpen },
        ]
      : []),
    ...(user?.role === "ADMIN"
      ? [{ href: "/admin", label: "ผู้ดูแลระบบ", icon: ShieldCheck }]
      : []),
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link
              href={
                user?.role === "ADMIN"
                  ? "/admin"
                  : user?.role === "TEACHER"
                  ? "/teacher"
                  : "/dashboard"
              }
              className="flex items-center gap-2.5 font-bold text-slate-900"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
                <GraduationCap className="h-5 w-5" />
              </span>
              <span className="text-lg tracking-tight">
                Learn<span className="text-indigo-600">Mate</span>
              </span>
            </Link>

            <nav
              aria-label="เมนูหลัก"
              className="hidden md:flex items-center gap-1"
            >
              {navLinks.map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname === item.href ||
                  (item.href !== "/dashboard" &&
                    pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                      isActive
                        ? "bg-indigo-50 text-indigo-700"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <span
              title="สถานะการทำงานของ AI Tutor"
              className="hidden lg:inline-flex items-center gap-1.5 rounded-full border border-indigo-100 bg-indigo-50/70 px-3 py-1 text-xs font-medium text-indigo-700"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {aiMode}
            </span>

            {user && (
              <div className="hidden sm:flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
                <span
                  className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white"
                  style={{ backgroundColor: user.avatarColor }}
                >
                  {user.fullName.slice(0, 1)}
                </span>
                <div className="leading-tight">
                  <p className="text-xs font-semibold text-slate-800">
                    {user.fullName}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {user.role === "STUDENT"
                      ? `ผู้เรียน • ${user.gradeLevel}`
                      : user.role === "TEACHER"
                      ? "ครูผู้สอน"
                      : "ผู้ดูแลระบบ"}
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleLogout}
              aria-label="ออกจากระบบ"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
            >
              <LogOut className="h-4 w-4" />
              ออกจากระบบ
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="เปิดเมนูนำทาง"
              className="md:hidden rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-100"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium ${
                    isActive
                      ? "bg-indigo-50 text-indigo-700"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50"
            >
              <LogOut className="h-4 w-4" />
              ออกจากระบบ
            </button>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {(title || subtitle) && (
          <div className="mb-6">
            {title && (
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {title}
              </h1>
            )}
            {subtitle && (
              <p className="mt-1 text-sm text-slate-600 sm:text-base">
                {subtitle}
              </p>
            )}
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
