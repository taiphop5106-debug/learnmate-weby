"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { ErrorState, LoadingState } from "@/components/StateFeedback";
import { QuizData, QuizRunner } from "@/components/QuizRunner";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Compass,
  Layers,
} from "lucide-react";

interface CourseDetail {
  id: string;
  title: string;
  description: string;
  subject: string;
  gradeLevel: string;
  objectives: { id: string; code: string; title: string; description: string }[];
  units: {
    id: string;
    title: string;
    description?: string;
    lessons: {
      id: string;
      title: string;
      summary: string;
      difficulty: string;
      estimatedMinutes: number;
      isRemedial: boolean;
      objective: { title: string };
      progress: {
        status: string;
        completionPercent: number;
        preTestScore: number | null;
        postTestScore: number | null;
      } | null;
    }[];
  }[];
  quizzes: QuizData[];
}

function CourseDetailContent() {
  const params = useParams<{ id: string }>();
  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showDiagnostic, setShowDiagnostic] = useState(false);

  async function fetchCourse(courseId: string) {
    const res = await fetch(`/api/courses/${courseId}`);
    if (!res.ok) throw new Error("ไม่พบรายวิชานี้");
    const data = await res.json();
    return data.course as CourseDetail;
  }

  async function loadCourse() {
    setLoading(true);
    setError(null);
    try {
      setCourse(await fetchCourse(params.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "เกิดข้อผิดพลาด");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetchCourse(params.id)
      .then((c) => {
        if (active) setCourse(c);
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
  }, [params.id]);

  return (
    <AppShell>
      {loading ? (
        <LoadingState message="กำลังโหลดรายละเอียดรายวิชา..." />
      ) : error || !course ? (
        <ErrorState message={error ?? "ไม่พบรายวิชา"} onRetry={loadCourse} />
      ) : (
        <div className="space-y-6">
          <Link
            href="/courses"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600"
          >
            <ArrowLeft className="h-4 w-4" />
            กลับไปคลังรายวิชา
          </Link>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-2xl">
                <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
                  {course.subject} • {course.gradeLevel}
                </span>
                <h1 className="mt-3 text-2xl font-bold text-slate-900">
                  {course.title}
                </h1>
                <p className="mt-2 text-sm text-slate-600">
                  {course.description}
                </p>
              </div>
              {course.quizzes.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowDiagnostic((v) => !v)}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-amber-600 transition"
                >
                  <Compass className="h-4 w-4" />
                  {showDiagnostic
                    ? "ซ่อนแบบทดสอบวัดพื้นฐาน"
                    : "ทำแบบทดสอบวัดพื้นฐานประจำวิชา"}
                </button>
              )}
            </div>

            <div className="mt-5 border-t border-slate-100 pt-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                จุดประสงค์การเรียนรู้ในรายวิชา
              </h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {course.objectives.map((obj) => (
                  <span
                    key={obj.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700"
                  >
                    <strong>{obj.code}:</strong> {obj.title}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {showDiagnostic && course.quizzes[0] && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-5">
              <QuizRunner
                quiz={course.quizzes[0]}
                onCompleted={() => loadCourse()}
              />
            </div>
          )}

          <div className="space-y-5">
            {course.units.map((unit) => (
              <section
                key={unit.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
              >
                <div className="flex items-center gap-2 mb-4">
                  <Layers className="h-5 w-5 text-indigo-600" />
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {unit.title}
                    </h2>
                    {unit.description && (
                      <p className="text-xs text-slate-500">
                        {unit.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-3">
                  {unit.lessons.map((lesson) => {
                    const done = lesson.progress?.status === "COMPLETED";
                    return (
                      <div
                        key={lesson.id}
                        className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4 hover:border-indigo-300 transition"
                      >
                        <div className="space-y-1 flex-1 min-w-[240px]">
                          <div className="flex flex-wrap items-center gap-2">
                            {lesson.isRemedial && (
                              <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[10px] font-bold text-rose-700">
                                บทซ่อมเสริม
                              </span>
                            )}
                            {lesson.difficulty === "ADVANCED" && (
                              <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[10px] font-bold text-violet-700">
                                ระดับท้าทาย
                              </span>
                            )}
                            <span className="text-[11px] text-slate-500">
                              {lesson.objective.title}
                            </span>
                          </div>
                          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                            {done && (
                              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                            )}
                            {lesson.title}
                          </h3>
                          <p className="text-xs text-slate-600">
                            {lesson.summary}
                          </p>
                          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 pt-1">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {lesson.estimatedMinutes} นาที
                            </span>
                            {lesson.progress?.preTestScore !== null &&
                              lesson.progress?.preTestScore !== undefined && (
                                <span>
                                  ก่อนเรียน: {lesson.progress.preTestScore}%
                                </span>
                              )}
                            {lesson.progress?.postTestScore !== null &&
                              lesson.progress?.postTestScore !== undefined && (
                                <span className="font-semibold text-emerald-700">
                                  หลังเรียน: {lesson.progress.postTestScore}%
                                </span>
                              )}
                          </div>
                        </div>

                        <Link
                          href={`/lessons/${lesson.id}`}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 transition"
                        >
                          เข้าเรียน
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function CourseDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl p-6">
          <LoadingState message="กำลังโหลดรายละเอียดรายวิชา..." />
        </div>
      }
    >
      <CourseDetailContent />
    </Suspense>
  );
}
