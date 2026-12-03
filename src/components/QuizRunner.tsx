"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  HelpCircle,
  Sparkles,
  XCircle,
} from "lucide-react";

export interface QuizQuestionItem {
  id: string;
  objectiveId: string;
  questionType: string;
  prompt: string;
  options: string[];
  hint: string;
  difficulty: string;
  orderIndex: number;
}

export interface QuizData {
  id: string;
  title: string;
  type: string;
  difficulty: string;
  passingScore: number;
  questions: QuizQuestionItem[];
}

export interface QuizResultData {
  scorePercent: number;
  correctCount: number;
  totalCount: number;
  passed: boolean;
  earnedXp: number;
  nextActionAdvice: string;
  topicBreakdown: {
    objectiveId: string;
    title: string;
    correct: number;
    total: number;
    percent: number;
  }[];
  detailedResults: {
    questionId: string;
    prompt: string;
    selectedAnswer: string;
    correctAnswer: string;
    isCorrect: boolean;
    explanation: string;
    objectiveTitle: string;
  }[];
}

export function QuizRunner(props: {
  quiz: QuizData;
  recommendedDifficulty?: string;
  onActiveQuestionChange?: (q: {
    id: string;
    prompt: string;
    selectedAnswer?: string;
  } | null) => void;
  onCompleted?: (result: QuizResultData) => void;
}) {
  return <QuizRunnerInner key={props.quiz.id} {...props} />;
}

function QuizRunnerInner({
  quiz,
  recommendedDifficulty,
  onActiveQuestionChange,
  onCompleted,
}: {
  quiz: QuizData;
  recommendedDifficulty?: string;
  onActiveQuestionChange?: (q: {
    id: string;
    prompt: string;
    selectedAnswer?: string;
  } | null) => void;
  onCompleted?: (result: QuizResultData) => void;
}) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showHintFor, setShowHintFor] = useState<Record<string, boolean>>({});
  const [focusedQuestionId, setFocusedQuestionId] = useState<string | null>(
    quiz.questions[0]?.id ?? null
  );
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<QuizResultData | null>(null);

  useEffect(() => {
    const first = quiz.questions[0] ?? null;
    onActiveQuestionChange?.(
      first ? { id: first.id, prompt: first.prompt } : null
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quiz.id]);

  useEffect(() => {
    if (result) return;
    const timer = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [result]);

  function handleSelectAnswer(q: QuizQuestionItem, value: string) {
    const next = { ...answers, [q.id]: value };
    setAnswers(next);
    setFocusedQuestionId(q.id);
    onActiveQuestionChange?.({
      id: q.id,
      prompt: q.prompt,
      selectedAnswer: value,
    });
  }

  async function handleSubmit() {
    if (submitting) return;
    const unanswered = quiz.questions.filter((q) => !answers[q.id]?.trim());
    if (unanswered.length > 0) {
      setError(`กรุณาตอบคำถามให้ครบทุกข้อ (เหลือ ${unanswered.length} ข้อ)`);
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/quizzes/${quiz.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers,
          timeSpentSeconds: Math.max(elapsedSeconds, 5),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "ส่งคำตอบไม่สำเร็จ");
        return;
      }
      setResult(data);
      onActiveQuestionChange?.(null);
      onCompleted?.(data);
    } catch {
      setError("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
    } finally {
      setSubmitting(false);
    }
  }

  if (quiz.questions.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
        แบบทดสอบนี้ยังไม่มีคำถามในระบบ
      </div>
    );
  }

  if (result) {
    return (
      <div className="space-y-5">
        <div
          className={`rounded-2xl border p-6 ${
            result.passed
              ? "border-emerald-200 bg-emerald-50/70"
              : "border-amber-200 bg-amber-50/70"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                  result.passed
                    ? "bg-emerald-600 text-white"
                    : "bg-amber-600 text-white"
                }`}
              >
                {result.passed ? "ผ่านเกณฑ์" : "ควรทบทวนเพิ่มเติม"}
              </span>
              <h3 className="mt-2 text-2xl font-bold text-slate-900">
                คะแนนที่ได้: {result.scorePercent}% ({result.correctCount}/
                {result.totalCount} ข้อ)
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                {result.nextActionAdvice}
              </p>
            </div>
            <div className="rounded-2xl bg-white px-5 py-3 text-center shadow-2xs border border-slate-200">
              <p className="text-xs text-slate-500">XP ที่ได้รับ</p>
              <p className="text-xl font-bold text-indigo-600">
                +{result.earnedXp} XP
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="text-sm font-bold text-slate-800">
            เฉลยและคำอธิบายรายข้อ
          </h4>
          {result.detailedResults.map((item, idx) => (
            <div
              key={item.questionId}
              className={`rounded-2xl border p-4 ${
                item.isCorrect
                  ? "border-emerald-200 bg-white"
                  : "border-rose-200 bg-rose-50/40"
              }`}
            >
              <div className="flex items-start gap-2.5">
                {item.isCorrect ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
                ) : (
                  <XCircle className="h-5 w-5 shrink-0 text-rose-600 mt-0.5" />
                )}
                <div className="flex-1">
                  <p className="text-sm font-semibold text-slate-900">
                    ข้อ {idx + 1}. {item.prompt}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    คำตอบของคุณ:{" "}
                    <span className="font-semibold">{item.selectedAnswer}</span>{" "}
                    • เฉลย:{" "}
                    <span className="font-semibold text-emerald-700">
                      {item.correctAnswer}
                    </span>
                  </p>
                  <p className="mt-1.5 rounded-xl bg-slate-50 p-2.5 text-xs text-slate-700">
                    💡 {item.explanation}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setResult(null);
            setAnswers({});
            setElapsedSeconds(0);
          }}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
        >
          ทำแบบทดสอบอีกครั้ง
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">{quiz.title}</h3>
          <p className="text-xs text-slate-500">
            เกณฑ์ผ่าน {quiz.passingScore}% • {quiz.questions.length} ข้อ
            {recommendedDifficulty &&
              ` • ระดับที่ระบบแนะนำสำหรับคุณ: ${
                recommendedDifficulty === "EASY"
                  ? "พื้นฐาน"
                  : recommendedDifficulty === "HARD"
                  ? "ท้าทาย"
                  : "ปานกลาง"
              }`}
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700">
          <Clock className="h-3.5 w-3.5" />
          {Math.floor(elapsedSeconds / 60)}:
          {String(elapsedSeconds % 60).padStart(2, "0")}
        </div>
      </div>

      {quiz.questions.map((q, idx) => {
        const isFocused = focusedQuestionId === q.id;
        return (
          <div
            key={q.id}
            onClick={() => {
              setFocusedQuestionId(q.id);
              onActiveQuestionChange?.({
                id: q.id,
                prompt: q.prompt,
                selectedAnswer: answers[q.id],
              });
            }}
            className={`rounded-2xl border p-5 transition ${
              isFocused
                ? "border-indigo-300 bg-white ring-2 ring-indigo-100"
                : "border-slate-200 bg-white"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-semibold text-slate-900">
                ข้อ {idx + 1}. {q.prompt}
              </p>
              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                  q.difficulty === "EASY"
                    ? "bg-emerald-50 text-emerald-700"
                    : q.difficulty === "HARD"
                    ? "bg-violet-50 text-violet-700"
                    : "bg-amber-50 text-amber-700"
                }`}
              >
                {q.difficulty === "EASY"
                  ? "พื้นฐาน"
                  : q.difficulty === "HARD"
                  ? "ท้าทาย"
                  : "ปานกลาง"}
              </span>
            </div>

            {q.questionType === "FILL_BLANK" ? (
              <div className="mt-3 space-y-2">
                <input
                  type="text"
                  value={answers[q.id] ?? ""}
                  onChange={(e) => handleSelectAnswer(q, e.target.value)}
                  placeholder="พิมพ์คำตอบของคุณที่นี่..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                />
                {Array.isArray(q.options) && q.options.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <span className="text-xs text-slate-500 self-center">
                      หรือเลือกคำตอบด่วน:
                    </span>
                    {q.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleSelectAnswer(q, opt)}
                        className={`rounded-lg border px-3 py-1 text-xs font-medium ${
                          answers[q.id] === opt
                            ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                            : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {q.options.map((opt) => {
                  const selected = answers[q.id] === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleSelectAnswer(q, opt)}
                      className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-left text-sm transition ${
                        selected
                          ? "border-indigo-600 bg-indigo-50 font-semibold text-indigo-800"
                          : "border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300 hover:bg-slate-100"
                      }`}
                    >
                      <span
                        className={`h-4 w-4 shrink-0 rounded-full border ${
                          selected
                            ? "border-indigo-600 bg-indigo-600 ring-2 ring-indigo-200"
                            : "border-slate-400 bg-white"
                        }`}
                      />
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowHintFor((prev) => ({
                    ...prev,
                    [q.id]: !prev[q.id],
                  }));
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                {showHintFor[q.id] ? "ซ่อนคำใบ้" : "ดูคำใบ้"}
              </button>

              <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                <Sparkles className="h-3 w-3 text-indigo-500" />
                ถาม AI Tutor ด้านขวาได้ (ไม่เฉลยคำตอบทันที)
              </span>
            </div>

            {showHintFor[q.id] && (
              <div className="mt-2 rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
                💡 <strong>คำใบ้:</strong> {q.hint}
              </div>
            )}
          </div>
        );
      })}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          disabled={submitting}
          onClick={handleSubmit}
          className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50 transition"
        >
          {submitting ? "กำลังตรวจและวิเคราะห์ผล..." : "ส่งคำตอบและวิเคราะห์ผล"}
        </button>
      </div>
    </div>
  );
}
