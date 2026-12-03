"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { ErrorState, LoadingState } from "@/components/StateFeedback";
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Sparkles,
  Target,
} from "lucide-react";

interface OnboardingCourse {
  id: string;
  title: string;
  subject: string;
  gradeLevel: string;
  objectives: { id: string; code: string; title: string }[];
  quizzes: {
    id: string;
    title: string;
    questions: {
      id: string;
      questionType: string;
      prompt: string;
      options: string[];
      objective: { id: string; title: string };
    }[];
  }[];
}

export default function OnboardingPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [courses, setCourses] = useState<OnboardingCourse[]>([]);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [gradeLevel, setGradeLevel] = useState("ม.2");
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([
    "คณิตศาสตร์",
  ]);
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [resultSummary, setResultSummary] = useState<{
    diagnosticResult: {
      scorePercent: number;
      correctCount: number;
      totalCount: number;
      topicBreakdown: { title: string; percent: number }[];
    } | null;
    adaptiveSummary: {
      strengthTopics: { title: string; score: number }[];
      weaknessTopics: { title: string; score: number }[];
      learningPace: string;
      recommendedDiff: string;
    };
  } | null>(null);

  useEffect(() => {
    fetch("/api/onboarding")
      .then(async (res) => {
        if (!res.ok) throw new Error("โหลดข้อมูล Onboarding ไม่สำเร็จ");
        return res.json();
      })
      .then((data) => {
        setCourses(data.courses ?? []);
        if (data.profile?.gradeLevel) setGradeLevel(data.profile.gradeLevel);
        if (
          Array.isArray(data.profile?.preferredSubjects) &&
          data.profile.preferredSubjects.length > 0
        ) {
          setSelectedSubjects(data.profile.preferredSubjects);
        }
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const availableSubjects = useMemo(
    () => Array.from(new Set(courses.map((c) => c.subject))),
    [courses]
  );

  const matchingObjectives = useMemo(
    () =>
      courses
        .filter((c) => selectedSubjects.includes(c.subject))
        .flatMap((c) => c.objectives),
    [courses, selectedSubjects]
  );

  const activeDiagnosticQuiz = useMemo(() => {
    const match = courses.find(
      (c) => selectedSubjects.includes(c.subject) && c.quizzes.length > 0
    );
    return match?.quizzes[0] ?? courses.find((c) => c.quizzes.length > 0)?.quizzes[0] ?? null;
  }, [courses, selectedSubjects]);

  async function handleFinishDiagnostic() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gradeLevel,
          preferredSubjects: selectedSubjects,
          targetTopics: selectedTopics,
          quizId: activeDiagnosticQuiz?.id,
          answers,
          timeSpentSeconds: 120,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "บันทึกผลไม่สำเร็จ");
        return;
      }
      setResultSummary(data);
      setStep(3);
    } catch {
      setError("ไม่สามารถบันทึกผลทดสอบได้");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell
      title="ตั้งค่าเป้าหมายและวัดระดับความรู้พื้นฐาน"
      subtitle="LearnMate จะวิเคราะห์จุดแข็ง-จุดอ่อนของคุณเพื่อจัดเส้นทางการเรียนรู้เฉพาะบุคคล"
    >
      {loading ? (
        <LoadingState message="กำลังเตรียมแบบทดสอบวัดพื้นฐาน..." />
      ) : error && step !== 2 ? (
        <ErrorState message={error} onRetry={() => window.location.reload()} />
      ) : (
        <div className="mx-auto max-w-3xl space-y-6">
          {/* Stepper */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { num: 1, title: "1. เลือกระดับชั้น & วิชา" },
              { num: 2, title: "2. ทำแบบทดสอบพื้นฐาน" },
              { num: 3, title: "3. สรุป Learning Profile" },
            ].map((s) => (
              <div
                key={s.num}
                className={`rounded-xl border px-3 py-2.5 text-center text-xs sm:text-sm font-semibold ${
                  step === s.num
                    ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                    : step > s.num
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-slate-200 bg-white text-slate-400"
                }`}
              >
                {s.title}
              </div>
            ))}
          </div>

          {step === 1 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
              <div>
                <label className="block text-sm font-bold text-slate-800 mb-2">
                  เลือกระดับชั้นของคุณ
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {["ม.1", "ม.2", "ม.3", "ม.ปลาย"].map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGradeLevel(g)}
                      className={`rounded-xl border py-2.5 text-sm font-semibold transition ${
                        gradeLevel === g
                          ? "border-indigo-600 bg-indigo-600 text-white"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-800 mb-2">
                  เลือกวิชาที่ต้องการเรียน (เลือกได้มากกว่า 1 วิชา)
                </label>
                <div className="flex flex-wrap gap-2">
                  {availableSubjects.map((sub) => {
                    const active = selectedSubjects.includes(sub);
                    return (
                      <button
                        key={sub}
                        type="button"
                        onClick={() =>
                          setSelectedSubjects((prev) =>
                            prev.includes(sub)
                              ? prev.length > 1
                                ? prev.filter((x) => x !== sub)
                                : prev
                              : [...prev, sub]
                          )
                        }
                        className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                          active
                            ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        {sub}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-800 mb-2">
                  หัวข้อที่อยากพัฒนาเป็นพิเศษ
                </label>
                <div className="flex flex-wrap gap-2">
                  {matchingObjectives.map((obj) => {
                    const active = selectedTopics.includes(obj.title);
                    return (
                      <button
                        key={obj.id}
                        type="button"
                        onClick={() =>
                          setSelectedTopics((prev) =>
                            prev.includes(obj.title)
                              ? prev.filter((x) => x !== obj.title)
                              : [...prev, obj.title]
                          )
                        }
                        className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                          active
                            ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                            : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        {obj.title}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white hover:bg-indigo-700 transition"
                >
                  ถัดไป: ทำแบบทดสอบวัดพื้นฐาน
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 flex items-center gap-3">
                <Compass className="h-6 w-6 text-indigo-600 shrink-0" />
                <div>
                  <h2 className="text-sm font-bold text-indigo-950">
                    {activeDiagnosticQuiz?.title ?? "แบบทดสอบวัดพื้นฐาน"}
                  </h2>
                  <p className="text-xs text-indigo-800">
                    ทำตามความเข้าใจจริงได้เลยครับ หากข้อไหนยังไม่แม่นระบบจะช่วยแนะนำบทปูพื้นฐานให้
                  </p>
                </div>
              </div>

              {activeDiagnosticQuiz ? (
                activeDiagnosticQuiz.questions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                        หัวข้อ: {q.objective.title}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900">
                      ข้อ {idx + 1}. {q.prompt}
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {q.options.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() =>
                            setAnswers((prev) => ({ ...prev, [q.id]: opt }))
                          }
                          className={`rounded-xl border px-4 py-2.5 text-left text-sm transition ${
                            answers[q.id] === opt
                              ? "border-indigo-600 bg-indigo-50 font-semibold text-indigo-800"
                              : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
                  รายวิชาที่เลือกยังไม่มีแบบทดสอบพื้นฐาน กดบันทึกเพื่อสร้างโปรไฟล์ได้เลย
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                  {error}
                </div>
              )}

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  ย้อนกลับ
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleFinishDiagnostic}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {submitting
                    ? "กำลังวิเคราะห์ Learning Profile..."
                    : "วิเคราะห์ผลและสร้างเส้นทางการเรียน"}
                  <Sparkles className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {step === 3 && resultSummary && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    สร้าง Learning Profile สำเร็จแล้ว!
                  </h2>
                  {resultSummary.diagnosticResult && (
                    <p className="text-sm text-slate-600">
                      คะแนนวัดพื้นฐาน:{" "}
                      <span className="font-bold text-indigo-600">
                        {resultSummary.diagnosticResult.scorePercent}%
                      </span>{" "}
                      ({resultSummary.diagnosticResult.correctCount}/
                      {resultSummary.diagnosticResult.totalCount} ข้อ)
                    </p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                  <h3 className="text-sm font-bold text-emerald-900">
                    จุดแข็งที่ตรวจพบ
                  </h3>
                  {resultSummary.adaptiveSummary.strengthTopics.length > 0 ? (
                    <ul className="mt-2 space-y-1 text-xs text-emerald-800">
                      {resultSummary.adaptiveSummary.strengthTopics.map((s) => (
                        <li key={s.title}>
                          • {s.title} ({s.score}%)
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs text-emerald-800">
                      กำลังเก็บข้อมูลเพิ่มเติมเมื่อเริ่มเรียนบทเรียนแรก
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
                  <h3 className="text-sm font-bold text-amber-900">
                    หัวข้อที่ระบบแนะนำซ่อมเสริมก่อน
                  </h3>
                  {resultSummary.adaptiveSummary.weaknessTopics.length > 0 ? (
                    <ul className="mt-2 space-y-1 text-xs text-amber-800">
                      {resultSummary.adaptiveSummary.weaknessTopics.map((w) => (
                        <li key={w.title}>
                          • {w.title} ({w.score}%)
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs text-amber-800">
                      พื้นฐานของคุณดีเยี่ยม! พร้อมเริ่มบทเรียนมาตรฐานและท้าทายทันที
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-4 flex items-center gap-3">
                <Target className="h-5 w-5 text-indigo-600 shrink-0" />
                <p className="text-xs sm:text-sm text-indigo-950">
                  ระดับจังหวะการเรียนรู้ที่แนะนำ:{" "}
                  <strong>
                    {resultSummary.adaptiveSummary.learningPace === "SUPPORT"
                      ? "โหมดปูพื้นฐานและเสริมความเข้าใจ"
                      : resultSummary.adaptiveSummary.learningPace ===
                        "ACCELERATED"
                      ? "โหมดเร่งรัดและโจทย์ท้าทาย"
                      : "โหมดมาตรฐานสมดุล"}
                  </strong>
                </p>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => router.push("/dashboard")}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white hover:bg-indigo-700"
                >
                  เข้าสู่ Personalized Dashboard
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
