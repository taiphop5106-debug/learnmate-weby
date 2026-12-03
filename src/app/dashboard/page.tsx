"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateFeedback";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Flame,
  RefreshCw,
  Rocket,
  Sparkles,
  Target,
  Trophy,
  X,
} from "lucide-react";

interface PathItem {
  lessonId: string;
  title: string;
  summary: string;
  courseId: string;
  courseTitle: string;
  subject: string;
  unitTitle: string;
  objectiveTitle: string;
  difficulty: string;
  estimatedMinutes: number;
  isRemedial: boolean;
  status: string;
  completionPercent: number;
  masteryScore: number;
  pathReason: string;
  pathTag: "REMEDIAL" | "NEXT_STEP" | "CHALLENGE" | "REVIEW" | "COMPLETED";
  recommendedExerciseDifficulty: "EASY" | "MEDIUM" | "HARD";
}

interface RecommendationItem {
  id: string;
  lessonId: string | null;
  type: string;
  title: string;
  reason: string;
  lesson?: {
    id: string;
    title: string;
    estimatedMinutes: number;
  } | null;
}

interface LearningPathResponse {
  profile: {
    gradeLevel: string;
    preferredSubjects: string[];
    learningPace: string;
    recommendedDiff: string;
    totalXp: number;
    streakDays: number;
    onboardingCompleted: boolean;
  } | null;
  recommendations: RecommendationItem[];
  achievements: {
    id: string;
    title: string;
    description: string;
    xpReward: number;
  }[];
  adaptive: {
    avgScore: number;
    strengthTopics: { title: string; score: number }[];
    weaknessTopics: { title: string; score: number }[];
    pathItems: PathItem[];
  };
}

const TAG_META: Record<
  PathItem["pathTag"],
  { label: string; badgeClass: string }
> = {
  REMEDIAL: {
    label: "ซ่อมเสริมแนะนำ",
    badgeClass: "bg-rose-100 text-rose-700 border-rose-200",
  },
  REVIEW: {
    label: "ทบทวนความรู้เดิม",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
  },
  NEXT_STEP: {
    label: "บทเรียนถัดไป",
    badgeClass: "bg-indigo-100 text-indigo-700 border-indigo-200",
  },
  CHALLENGE: {
    label: "ท้าทายระดับสูง",
    badgeClass: "bg-violet-100 text-violet-700 border-violet-200",
  },
  COMPLETED: {
    label: "เรียนจบแล้ว",
    badgeClass: "bg-emerald-100 text-emerald-700 border-emerald-200",
  },
};

export default function StudentDashboardPage() {
  const [data, setData] = useState<LearningPathResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterTag, setFilterTag] = useState<string>("ALL");

  async function fetchDashboard() {
    const res = await fetch("/api/learning-path");
    if (!res.ok) throw new Error("ไม่สามารถโหลดเส้นทางการเรียนรู้ได้");
    return (await res.json()) as LearningPathResponse;
  }

  async function loadDashboard() {
    setLoading(true);
    setError(null);
    try {
      setData(await fetchDashboard());
    } catch (err) {
      setError(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetchDashboard()
      .then((json) => {
        if (active) setData(json);
      })
      .catch((err) => {
        if (active)
          setError(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function dismissRecommendation(id: string) {
    await fetch(`/api/recommendations/${id}/dismiss`, { method: "POST" });
    setData((prev) =>
      prev
        ? {
            ...prev,
            recommendations: prev.recommendations.filter((r) => r.id !== id),
          }
        : prev
    );
  }

  const filteredPath =
    data?.adaptive.pathItems.filter((item) =>
      filterTag === "ALL" ? true : item.pathTag === filterTag
    ) ?? [];

  return (
    <AppShell
      title="เส้นทางการเรียนรู้เฉพาะบุคคล (Personalized Learning Path)"
      subtitle="ระบบจัดลำดับบทเรียนและปรับระดับความยากตามผลคะแนนและความเข้าใจล่าสุดของคุณ"
    >
      {loading ? (
        <LoadingState message="กำลังวิเคราะห์เส้นทางการเรียนรู้ของคุณ..." />
      ) : error || !data ? (
        <ErrorState
          message={error ?? "ไม่พบข้อมูล"}
          onRetry={loadDashboard}
        />
      ) : (
        <div className="space-y-6">
          {/* Prompt onboarding if not completed */}
          {data.profile && !data.profile.onboardingCompleted && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-200 bg-indigo-50 p-5">
              <div>
                <h2 className="text-base font-bold text-indigo-950">
                  ยังไม่ได้ทำแบบทดสอบวัดพื้นฐาน (Diagnostic Test)
                </h2>
                <p className="text-xs sm:text-sm text-indigo-800">
                  ใช้เวลาเพียง 2 นาที เพื่อให้ระบบรู้จักจุดแข็งและจัดบทเรียนซ่อมเสริมที่เหมาะกับคุณที่สุด
                </p>
              </div>
              <Link
                href="/onboarding"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
              >
                เริ่มวัดระดับพื้นฐาน
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}

          {/* Top Stats */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  คะแนนความเข้าใจเฉลี่ย
                </span>
                <Target className="h-5 w-5 text-indigo-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {data.adaptive.avgScore}%
              </p>
              <p className="mt-1 text-xs text-slate-500">
                ความยากแบบฝึกหัดที่แนะนำ:{" "}
                <span className="font-semibold text-indigo-600">
                  {data.profile?.recommendedDiff === "EASY"
                    ? "พื้นฐาน"
                    : data.profile?.recommendedDiff === "HARD"
                    ? "ท้าทาย"
                    : "ปานกลาง"}
                </span>
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  คะแนนประสบการณ์สะสม
                </span>
                <Trophy className="h-5 w-5 text-amber-500" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {data.profile?.totalXp ?? 0} XP
              </p>
              <p className="mt-1 text-xs text-slate-500">
                ปลดล็อกแล้ว {data.achievements.length} ความสำเร็จ
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  ความต่อเนื่องการเรียน
                </span>
                <Flame className="h-5 w-5 text-orange-500" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {data.profile?.streakDays ?? 1} วัน
              </p>
              <p className="mt-1 text-xs text-slate-500">
                จังหวะการเรียน:{" "}
                {data.profile?.learningPace === "SUPPORT"
                  ? "เสริมพื้นฐาน"
                  : data.profile?.learningPace === "ACCELERATED"
                  ? "ก้าวหน้าเร็ว"
                  : "มาตรฐาน"}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  บทเรียนที่เรียนจบ
                </span>
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {
                  data.adaptive.pathItems.filter(
                    (i) => i.pathTag === "COMPLETED"
                  ).length
                }{" "}
                / {data.adaptive.pathItems.length}
              </p>
              <Link
                href="/analytics"
                className="mt-1 inline-block text-xs font-semibold text-indigo-600 hover:underline"
              >
                ดูกราฟวิเคราะห์ผลการเรียน →
              </Link>
            </div>
          </div>

          {/* Recommendations + Strengths/Weaknesses */}
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-indigo-600" />
                  <h2 className="text-base font-bold text-slate-900">
                    คำแนะนำการเรียนถัดไปสำหรับคุณ
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={loadDashboard}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-indigo-600"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  อัปเดตคำแนะนำ
                </button>
              </div>

              {data.recommendations.length === 0 ? (
                <EmptyState
                  title="ไม่มีคำแนะนำค้างอยู่"
                  description="คุณจัดการคำแนะนำทั้งหมดแล้ว สามารถเลือกเรียนต่อจากเส้นทางด้านล่างได้เลย"
                />
              ) : (
                <div className="space-y-3">
                  {data.recommendations.map((rec) => (
                    <div
                      key={rec.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-4"
                    >
                      <div className="flex-1 min-w-[220px]">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            rec.type === "REMEDIAL"
                              ? "bg-rose-100 text-rose-700"
                              : rec.type === "CHALLENGE"
                              ? "bg-violet-100 text-violet-700"
                              : rec.type === "REVIEW"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-indigo-100 text-indigo-700"
                          }`}
                        >
                          {rec.type === "REMEDIAL"
                            ? "ซ่อมเสริม"
                            : rec.type === "CHALLENGE"
                            ? "เพิ่มความท้าทาย"
                            : rec.type === "REVIEW"
                            ? "ทบทวนความรู้เดิม"
                            : "บทเรียนถัดไป"}
                        </span>
                        <h3 className="mt-1 text-sm font-bold text-slate-900">
                          {rec.title}
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {rec.reason}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {rec.lessonId && (
                          <Link
                            href={`/lessons/${rec.lessonId}`}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700 transition"
                          >
                            เริ่มเรียน
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => dismissRecommendation(rec.id)}
                          aria-label="ซ่อนคำแนะนำนี้"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Strengths / Weaknesses / Badges */}
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                <h2 className="text-sm font-bold text-slate-900">
                  สรุปจุดแข็งและหัวข้อที่ควรพัฒนา
                </h2>
                <div className="mt-3 space-y-3">
                  <div>
                    <p className="text-xs font-semibold text-emerald-700">
                      จุดแข็ง (≥ 75%)
                    </p>
                    {data.adaptive.strengthTopics.length > 0 ? (
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {data.adaptive.strengthTopics.map((s) => (
                          <span
                            key={s.title}
                            className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-medium text-emerald-800"
                          >
                            {s.title} ({s.score}%)
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-1 text-xs text-slate-400">
                        ยังไม่มีหัวข้อถึงเกณฑ์ 75%
                      </p>
                    )}
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-rose-700">
                      ต้องพัฒนาเพิ่มเติม (&lt; 60%)
                    </p>
                    {data.adaptive.weaknessTopics.length > 0 ? (
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {data.adaptive.weaknessTopics.map((w) => (
                          <span
                            key={w.title}
                            className="rounded-full bg-rose-50 border border-rose-200 px-2.5 py-1 text-[11px] font-medium text-rose-800"
                          >
                            {w.title} ({w.score}%)
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-1 text-xs text-slate-400">
                        ไม่มีหัวข้อต่ำกว่าเกณฑ์!
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                <div className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-amber-500" />
                  <h2 className="text-sm font-bold text-slate-900">
                    เหรียญความสำเร็จ ({data.achievements.length})
                  </h2>
                </div>
                {data.achievements.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-500">
                    ทำแบบทดสอบหรือคุยกับ AI Tutor เพื่อปลดล็อกเหรียญแรก!
                  </p>
                ) : (
                  <div className="mt-3 space-y-2">
                    {data.achievements.map((a) => (
                      <div
                        key={a.id}
                        className="flex items-center justify-between rounded-xl bg-amber-50/70 border border-amber-100 px-3 py-2"
                      >
                        <div>
                          <p className="text-xs font-bold text-amber-950">
                            {a.title}
                          </p>
                          <p className="text-[11px] text-amber-800">
                            {a.description}
                          </p>
                        </div>
                        <span className="text-[11px] font-bold text-amber-700">
                          +{a.xpReward} XP
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Ordered Personalized Learning Path */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Rocket className="h-5 w-5 text-indigo-600" />
                  ลำดับบทเรียนที่ระบบจัดให้คุณ
                </h2>
                <p className="text-xs text-slate-500">
                  เรียงลำดับตามความสำคัญ: ซ่อมเสริมจุดอ่อน → บทเรียนถัดไป → ทบทวน → ท้าทาย
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: "ALL", label: "ทั้งหมด" },
                  { id: "REMEDIAL", label: "ซ่อมเสริม" },
                  { id: "NEXT_STEP", label: "บทเรียนถัดไป" },
                  { id: "CHALLENGE", label: "ท้าทาย" },
                  { id: "COMPLETED", label: "เรียนจบแล้ว" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilterTag(tab.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      filterTag === tab.id
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredPath.length === 0 ? (
              <EmptyState
                title="ไม่พบบทเรียนในตัวกรองนี้"
                description="ลองเลือกตัวกรองทั้งหมด หรือสำรวจรายวิชาเพิ่มเติม"
              />
            ) : (
              <div className="space-y-3">
                {filteredPath.map((item, idx) => {
                  const meta = TAG_META[item.pathTag];
                  return (
                    <div
                      key={item.lessonId}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 p-4 hover:border-indigo-300 transition"
                    >
                      <div className="flex items-start gap-3.5 flex-1 min-w-[260px]">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-700">
                          {idx + 1}
                        </div>
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${meta.badgeClass}`}
                            >
                              {meta.label}
                            </span>
                            <span className="text-[11px] font-medium text-slate-500">
                              {item.subject} • {item.objectiveTitle}
                            </span>
                          </div>
                          <h3 className="text-sm font-bold text-slate-900">
                            {item.title}
                          </h3>
                          <p className="text-xs text-slate-600">
                            {item.pathReason}
                          </p>
                          <div className="flex items-center gap-3 text-[11px] text-slate-500 pt-0.5">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {item.estimatedMinutes} นาที
                            </span>
                            <span>
                              ความคืบหน้า: {item.completionPercent}%
                            </span>
                            {item.masteryScore > 0 && (
                              <span>ความเชี่ยวชาญ: {item.masteryScore}%</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <Link
                        href={`/lessons/${item.lessonId}`}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                          item.pathTag === "COMPLETED"
                            ? "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                            : "bg-indigo-600 text-white hover:bg-indigo-700"
                        }`}
                      >
                        {item.pathTag === "COMPLETED"
                          ? "ทบทวนอีกครั้ง"
                          : item.completionPercent > 0
                          ? "เรียนต่อ"
                          : "เริ่มเรียน"}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </AppShell>
  );
}
