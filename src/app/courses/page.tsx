"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateFeedback";
import { ArrowRight, BookOpen, CheckCircle2, Layers } from "lucide-react";

interface CourseCard {
  id: string;
  title: string;
  description: string;
  subject: string;
  gradeLevel: string;
  thumbnailUrl?: string;
  totalLessons: number;
  completedLessons: number;
  completionPercent: number;
  creator: { fullName: string };
}

export default function CoursesPage() {
  const [courses, setCourses] = useState<CourseCard[]>([]);
  const [subjectFilter, setSubjectFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function fetchCourses() {
    const res = await fetch("/api/courses");
    if (!res.ok) throw new Error("โหลดคลังรายวิชาไม่สำเร็จ");
    const json = await res.json();
    return (json.courses ?? []) as CourseCard[];
  }

  async function loadCourses() {
    setLoading(true);
    setError(null);
    try {
      setCourses(await fetchCourses());
    } catch (e) {
      setError(e instanceof Error ? e.message : "เกิดข้อผิดพลาด");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetchCourses()
      .then((list) => {
        if (active) setCourses(list);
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

  const subjects = ["ALL", ...Array.from(new Set(courses.map((c) => c.subject)))];
  const filtered = courses.filter((c) =>
    subjectFilter === "ALL" ? true : c.subject === subjectFilter
  );

  return (
    <AppShell
      title="คลังรายวิชาและหน่วยการเรียนรู้"
      subtitle="เลือกรายวิชาที่สนใจเพื่อเข้าเรียน ทำแบบทดสอบก่อน-หลังเรียน และฝึกคิดกับ AI Tutor"
    >
      {loading ? (
        <LoadingState message="กำลังโหลดรายวิชา..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadCourses} />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {subjects.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => setSubjectFilter(sub)}
                className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                  subjectFilter === sub
                    ? "bg-indigo-600 text-white"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                {sub === "ALL" ? "ทุกวิชา" : sub}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              title="ยังไม่มีรายวิชาในหมวดนี้"
              description="ครูผู้สอนสามารถสร้างรายวิชาใหม่ได้จาก Teacher Dashboard"
            />
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((course) => (
                <article
                  key={course.id}
                  className="flex flex-col rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs hover:shadow-md transition"
                >
                  {course.thumbnailUrl && (
                    <div className="h-44 w-full bg-slate-100 overflow-hidden border-b border-slate-100">
                      <img
                        src={course.thumbnailUrl}
                        alt={course.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                        {course.subject} • {course.gradeLevel}
                      </span>
                      <span className="text-xs text-slate-500">
                        โดย {course.creator.fullName}
                      </span>
                    </div>
                    <h2 className="mt-3 text-lg font-bold text-slate-900">
                      {course.title}
                    </h2>
                    <p className="mt-1.5 flex-1 text-xs sm:text-sm text-slate-600 line-clamp-3">
                      {course.description}
                    </p>

                    <div className="mt-4 space-y-2">
                      <div className="flex items-center justify-between text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <Layers className="h-3.5 w-3.5" />
                          {course.totalLessons} บทเรียน
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          จบแล้ว {course.completedLessons}/{course.totalLessons} ({course.completionPercent}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-indigo-600 transition-all"
                          style={{ width: `${course.completionPercent}%` }}
                        />
                      </div>
                    </div>

                    <Link
                      href={`/courses/${course.id}`}
                      className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 transition"
                    >
                      <BookOpen className="h-4 w-4" />
                      เข้าสู่รายวิชา
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
