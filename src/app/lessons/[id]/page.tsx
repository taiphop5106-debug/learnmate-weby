"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { AITutorPanel, TutorMessage } from "@/components/AITutorPanel";
import { QuizData, QuizRunner } from "@/components/QuizRunner";
import { ErrorState, LoadingState } from "@/components/StateFeedback";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Dumbbell,
  FileQuestion,
  PlayCircle,
  Sparkles,
} from "lucide-react";

interface LessonDetailResponse {
  lesson: {
    id: string;
    title: string;
    summary: string;
    difficulty: string;
    contentMarkdown: string;
    imageUrl?: string | null;
    videoUrl?: string | null;
    estimatedMinutes: number;
    isRemedial: boolean;
    everydayExample?: string | null;
    objective: { id: string; code: string; title: string };
    unit: {
      id: string;
      title: string;
      course: { id: string; title: string; subject: string; gradeLevel: string };
    };
    quizzes: QuizData[];
  };
  progress: {
    status: string;
    completionPercent: number;
    timeSpentSeconds: number;
    preTestScore: number | null;
    postTestScore: number | null;
    masteryScore: number;
  } | null;
  recommendedDifficulty: string;
  conversation: {
    messages: TutorMessage[];
    detectedMisconceptions: string[];
  } | null;
}

function LessonWorkspaceContent() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<LessonDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<
    "CONTENT" | "PRE_TEST" | "PRACTICE" | "POST_TEST"
  >("CONTENT");
  const [activeQuestion, setActiveQuestion] = useState<{
    id: string;
    prompt: string;
    selectedAnswer?: string;
  } | null>(null);
  const [markingComplete, setMarkingComplete] = useState(false);

  async function fetchLesson(lessonId: string) {
    const res = await fetch(`/api/lessons/${lessonId}`);
    if (!res.ok) throw new Error("ไม่พบบทเรียนนี้");
    return (await res.json()) as LessonDetailResponse;
  }

  async function loadLesson() {
    setLoading(true);
    setError(null);
    try {
      setData(await fetchLesson(params.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "เกิดข้อผิดพลาด");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetchLesson(params.id)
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
  }, [params.id]);

  // Periodically track real study time spent in DB every 20 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      fetch(`/api/lessons/${params.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ addSeconds: 20, completionPercent: 45 }),
      }).catch(() => {});
    }, 20000);
    return () => clearInterval(interval);
  }, [params.id]);

  const quizzesByType = useMemo(() => {
    const list = data?.lesson.quizzes ?? [];
    return {
      PRE_TEST: list.find((q) => q.type === "PRE_TEST") ?? null,
      PRACTICE: list.find((q) => q.type === "PRACTICE") ?? null,
      POST_TEST: list.find((q) => q.type === "POST_TEST") ?? null,
    };
  }, [data]);

  async function handleMarkReadComplete() {
    setMarkingComplete(true);
    try {
      const res = await fetch(`/api/lessons/${params.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          addSeconds: 15,
          completionPercent: 100,
          markCompleted: true,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        setData((prev) =>
          prev ? { ...prev, progress: json.progress } : prev
        );
      }
    } finally {
      setMarkingComplete(false);
    }
  }

  const isPracticeGuardOn =
    activeTab === "PRACTICE" ||
    activeTab === "PRE_TEST" ||
    activeTab === "POST_TEST";

  return (
    <AppShell>
      {loading ? (
        <LoadingState message="กำลังเตรียมห้องเรียนและ AI Tutor..." />
      ) : error || !data ? (
        <ErrorState message={error ?? "ไม่พบบทเรียน"} onRetry={loadLesson} />
      ) : (
        <div className="space-y-5">
          {/* Breadcrumb & Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href={`/courses/${data.lesson.unit.course.id}`}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600"
            >
              <ArrowLeft className="h-4 w-4" />
              กลับไปรายวิชา: {data.lesson.unit.course.title}
            </Link>

            <div className="flex items-center gap-3 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 font-medium">
                <Clock className="h-3.5 w-3.5" />
                เวลาเรียนสะสม:{" "}
                {Math.max(
                  1,
                  Math.round((data.progress?.timeSpentSeconds ?? 0) / 60)
                )}{" "}
                นาที
              </span>
              <span
                className={`rounded-full px-3 py-1 font-bold ${
                  data.progress?.status === "COMPLETED"
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-indigo-100 text-indigo-700"
                }`}
              >
                ความคืบหน้า: {data.progress?.completionPercent ?? 0}%
              </span>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12 items-start">
            {/* Main Learning Pane */}
            <div className="lg:col-span-7 space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                    {data.lesson.objective.code}: {data.lesson.objective.title}
                  </span>
                  {data.lesson.isRemedial && (
                    <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                      บทเรียนซ่อมเสริม
                    </span>
                  )}
                </div>
                <h1 className="mt-2 text-xl sm:text-2xl font-bold text-slate-900">
                  {data.lesson.title}
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  {data.lesson.summary}
                </p>

                {/* Learning Flow Tabs */}
                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                  {[
                    {
                      id: "PRE_TEST" as const,
                      label: "1. ก่อนเรียน (Pre-Test)",
                      icon: FileQuestion,
                      available: Boolean(quizzesByType.PRE_TEST),
                    },
                    {
                      id: "CONTENT" as const,
                      label: "2. เนื้อหาบทเรียน",
                      icon: BookOpen,
                      available: true,
                    },
                    {
                      id: "PRACTICE" as const,
                      label: "3. แบบฝึกหัด",
                      icon: Dumbbell,
                      available: Boolean(quizzesByType.PRACTICE),
                    },
                    {
                      id: "POST_TEST" as const,
                      label: "4. หลังเรียน (Post-Test)",
                      icon: ClipboardCheck,
                      available: Boolean(quizzesByType.POST_TEST),
                    },
                  ]
                    .filter((t) => t.available)
                    .map((tab) => {
                      const Icon = tab.icon;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveTab(tab.id)}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                            activeTab === tab.id
                              ? "bg-indigo-600 text-white shadow-xs"
                              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          {tab.label}
                        </button>
                      );
                    })}
                </div>
              </div>

              {/* Tab Body */}
              {activeTab === "CONTENT" && (
                <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5">
                  {data.lesson.imageUrl && (
                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                      <img
                        src={data.lesson.imageUrl}
                        alt={`ภาพประกอบบทเรียน ${data.lesson.title}`}
                        className="w-full h-auto max-h-72 object-contain"
                      />
                    </div>
                  )}

                  {/* Formatted lesson text */}
                  <div className="space-y-3 text-sm sm:text-base leading-relaxed text-slate-800">
                    {data.lesson.contentMarkdown
                      .split("\n")
                      .map((line, idx) => {
                        const trimmed = line.trim();
                        if (!trimmed) return <div key={idx} className="h-1" />;
                        if (trimmed.startsWith("## ")) {
                          return (
                            <h2
                              key={idx}
                              className="pt-2 text-lg font-bold text-indigo-950"
                            >
                              {trimmed.replace("## ", "")}
                            </h2>
                          );
                        }
                        if (trimmed.startsWith("### ")) {
                          return (
                            <h3
                              key={idx}
                              className="pt-1 text-base font-bold text-slate-900"
                            >
                              {trimmed.replace("### ", "")}
                            </h3>
                          );
                        }
                        if (trimmed.startsWith("- ")) {
                          return (
                            <div
                              key={idx}
                              className="flex items-start gap-2 pl-2 text-slate-700"
                            >
                              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                              <span>{trimmed.replace("- ", "").replace(/\*\*/g, "")}</span>
                            </div>
                          );
                        }
                        return (
                          <p key={idx} className="text-slate-700">
                            {trimmed.replace(/\*\*/g, "")}
                          </p>
                        );
                      })}
                  </div>

                  {data.lesson.everydayExample && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                      <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                        <Sparkles className="h-4 w-4 text-emerald-600" />
                        ตัวอย่างในชีวิตประจำวัน
                      </div>
                      <p className="mt-1.5 text-sm text-emerald-950 leading-relaxed">
                        {data.lesson.everydayExample}
                      </p>
                    </div>
                  )}

                  {data.lesson.videoUrl && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                        <PlayCircle className="h-4 w-4 text-indigo-600" />
                        สื่อวิดีโอประกอบบทเรียน
                      </div>
                      <div className="aspect-video w-full overflow-hidden rounded-xl bg-slate-900">
                        <iframe
                          src={data.lesson.videoUrl}
                          title={`วิดีโอบทเรียน ${data.lesson.title}`}
                          className="h-full w-full"
                          allowFullScreen
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <button
                      type="button"
                      disabled={markingComplete}
                      onClick={handleMarkReadComplete}
                      className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 transition"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {markingComplete
                        ? "กำลังบันทึก..."
                        : "บันทึกว่าอ่านเนื้อหาครบแล้ว"}
                    </button>

                    {quizzesByType.PRACTICE ? (
                      <button
                        type="button"
                        onClick={() => setActiveTab("PRACTICE")}
                        className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-700"
                      >
                        ไปทำแบบฝึกหัด →
                      </button>
                    ) : quizzesByType.POST_TEST ? (
                      <button
                        type="button"
                        onClick={() => setActiveTab("POST_TEST")}
                        className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-700"
                      >
                        ไปทำแบบทดสอบหลังเรียน →
                      </button>
                    ) : null}
                  </div>
                </article>
              )}

              {activeTab === "PRE_TEST" && quizzesByType.PRE_TEST && (
                <QuizRunner
                  quiz={quizzesByType.PRE_TEST}
                  recommendedDifficulty={data.recommendedDifficulty}
                  onActiveQuestionChange={setActiveQuestion}
                  onCompleted={() => loadLesson()}
                />
              )}

              {activeTab === "PRACTICE" && quizzesByType.PRACTICE && (
                <QuizRunner
                  quiz={quizzesByType.PRACTICE}
                  recommendedDifficulty={data.recommendedDifficulty}
                  onActiveQuestionChange={setActiveQuestion}
                  onCompleted={() => loadLesson()}
                />
              )}

              {activeTab === "POST_TEST" && quizzesByType.POST_TEST && (
                <QuizRunner
                  quiz={quizzesByType.POST_TEST}
                  recommendedDifficulty={data.recommendedDifficulty}
                  onActiveQuestionChange={setActiveQuestion}
                  onCompleted={() => loadLesson()}
                />
              )}
            </div>

            {/* Right Column: Live Socratic AI Tutor */}
            <div className="lg:col-span-5 lg:sticky lg:top-20">
              <AITutorPanel
                lessonId={data.lesson.id}
                lessonTitle={data.lesson.title}
                initialMessages={data.conversation?.messages ?? []}
                initialMisconceptions={
                  data.conversation?.detectedMisconceptions ?? []
                }
                isPracticeActive={isPracticeGuardOn && Boolean(activeQuestion)}
                activeQuestionId={activeQuestion?.id}
                activeQuestionPrompt={activeQuestion?.prompt}
                selectedAnswer={activeQuestion?.selectedAnswer}
              />
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function LessonWorkspacePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl p-6">
          <LoadingState message="กำลังเตรียมห้องเรียนและ AI Tutor..." />
        </div>
      }
    >
      <LessonWorkspaceContent />
    </Suspense>
  );
}
