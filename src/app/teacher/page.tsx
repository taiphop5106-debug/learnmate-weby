"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateFeedback";
import {
  AlertTriangle,
  BookPlus,
  CheckCircle2,
  ClipboardPlus,
  FilePlus2,
  Lightbulb,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface StudentSummary {
  id: string;
  fullName: string;
  email: string;
  gradeLevel: string;
  avatarColor: string;
  avgScore: number;
  completedCount: number;
  needsReviewCount: number;
  totalMinutes: number;
  totalXp: number;
  learningPace: string;
  weaknesses: { title: string; score: number }[];
  misconceptions: string[];
  isAtRisk: boolean;
  recentAttempts: {
    quizTitle: string;
    type: string;
    scorePercent: number;
  }[];
}

interface TeacherOverviewData {
  overview: {
    totalStudents: number;
    totalCourses: number;
    totalLessons: number;
    totalQuizzes: number;
    classAvgScore: number;
    atRiskCount: number;
  };
  students: StudentSummary[];
  atRiskStudents: StudentSummary[];
  classTopicStats: { topic: string; avgScore: number; attemptsCount: number }[];
  remedialSuggestions: { topic: string; avgScore: number; action: string }[];
  courses: {
    id: string;
    title: string;
    subject: string;
    gradeLevel: string;
    objectives: { id: string; code: string; title: string }[];
    units: {
      id: string;
      title: string;
      lessons: { id: string; title: string }[];
    }[];
  }[];
}

export default function TeacherDashboardPage() {
  const [data, setData] = useState<TeacherOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<StudentSummary | null>(
    null
  );
  const [activeTab, setActiveTab] = useState<
    "OVERVIEW" | "COURSE_BUILDER" | "LESSON_BUILDER" | "QUIZ_BUILDER"
  >("OVERVIEW");

  // Form states
  const [feedback, setFeedback] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Course form
  const [courseTitle, setCourseTitle] = useState("");
  const [courseDesc, setCourseDesc] = useState("");
  const [courseSubject, setCourseSubject] = useState("คณิตศาสตร์");
  const [courseGrade, setCourseGrade] = useState("ม.2");
  const [unitTitle, setUnitTitle] = useState("หน่วยการเรียนรู้ที่ 1");
  const [objTitle, setObjTitle] = useState("");

  // Lesson form
  const [lessonCourseId, setLessonCourseId] = useState("");
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonSummary, setLessonSummary] = useState("");
  const [lessonContent, setLessonContent] = useState("");
  const [lessonExample, setLessonExample] = useState("");
  const [lessonDifficulty, setLessonDifficulty] = useState<
    "BEGINNER" | "INTERMEDIATE" | "ADVANCED"
  >("INTERMEDIATE");
  const [lessonIsRemedial, setLessonIsRemedial] = useState(false);

  // Quiz form
  const [quizCourseId, setQuizCourseId] = useState("");
  const [quizLessonId, setQuizLessonId] = useState("");
  const [quizTitle, setQuizTitle] = useState("");
  const [quizType, setQuizType] = useState<
    "DIAGNOSTIC" | "PRE_TEST" | "POST_TEST" | "PRACTICE"
  >("PRACTICE");
  const [qPrompt, setQPrompt] = useState("");
  const [qOpt1, setQOpt1] = useState("");
  const [qOpt2, setQOpt2] = useState("");
  const [qOpt3, setQOpt3] = useState("");
  const [qOpt4, setQOpt4] = useState("");
  const [qCorrectIdx, setQCorrectIdx] = useState(0);
  const [qHint, setQHint] = useState("");
  const [qExplanation, setQExplanation] = useState("");

  async function fetchOverview() {
    const res = await fetch("/api/teacher/overview");
    if (!res.ok) throw new Error("ไม่สามารถโหลดแดชบอร์ดครูได้");
    return (await res.json()) as TeacherOverviewData;
  }

  function applyOverviewData(json: TeacherOverviewData) {
    setData(json);
    if (json.students.length > 0 && !selectedStudent) {
      setSelectedStudent(json.students[0]);
    }
    if (json.courses.length > 0) {
      if (!lessonCourseId) setLessonCourseId(json.courses[0].id);
      if (!quizCourseId) setQuizCourseId(json.courses[0].id);
    }
  }

  async function loadOverview() {
    setLoading(true);
    setError(null);
    try {
      applyOverviewData(await fetchOverview());
    } catch (e) {
      setError(e instanceof Error ? e.message : "เกิดข้อผิดพลาด");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetchOverview()
      .then((json) => {
        if (active) applyOverviewData(json);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCreateCourse(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/teacher/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: courseTitle,
          description: courseDesc,
          subject: courseSubject,
          gradeLevel: courseGrade,
          unitTitle,
          objectiveCode: "OBJ-1",
          objectiveTitle: objTitle,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFormError(json.error ?? "สร้างรายวิชาไม่สำเร็จ");
        return;
      }
      setFeedback(`สร้างรายวิชา "${json.course.title}" เรียบร้อยแล้ว`);
      setCourseTitle("");
      setCourseDesc("");
      setObjTitle("");
      await loadOverview();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCreateLesson(e: React.FormEvent) {
    e.preventDefault();
    const selectedCourse = data?.courses.find((c) => c.id === lessonCourseId);
    const unitId = selectedCourse?.units[0]?.id;
    const objectiveId = selectedCourse?.objectives[0]?.id;
    if (!unitId || !objectiveId) {
      setFormError("รายวิชานี้ยังไม่มีหน่วยการเรียนรู้หรือจุดประสงค์");
      return;
    }

    setSubmitting(true);
    setFormError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/teacher/lessons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          unitId,
          objectiveId,
          title: lessonTitle,
          summary: lessonSummary,
          difficulty: lessonDifficulty,
          contentMarkdown: lessonContent,
          everydayExample: lessonExample,
          isRemedial: lessonIsRemedial,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFormError(json.error ?? "สร้างบทเรียนไม่สำเร็จ");
        return;
      }
      setFeedback(`เพิ่มบทเรียน "${json.lesson.title}" ลงในระบบเรียบร้อยแล้ว`);
      setLessonTitle("");
      setLessonSummary("");
      setLessonContent("");
      setLessonExample("");
      await loadOverview();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCreateQuiz(e: React.FormEvent) {
    e.preventDefault();
    const selectedCourse = data?.courses.find((c) => c.id === quizCourseId);
    const objectiveId = selectedCourse?.objectives[0]?.id;
    if (!objectiveId) {
      setFormError("ไม่พบจุดประสงค์การเรียนรู้ในรายวิชาที่เลือก");
      return;
    }
    const options = [qOpt1, qOpt2, qOpt3, qOpt4]
      .map((x) => x.trim())
      .filter(Boolean);
    const correctAnswer = options[qCorrectIdx] ?? options[0];

    setSubmitting(true);
    setFormError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/teacher/quizzes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId: quizCourseId,
          lessonId: quizLessonId || undefined,
          objectiveId,
          title: quizTitle,
          type: quizType,
          questionPrompt: qPrompt,
          options,
          correctAnswer,
          hint: qHint || "ลองทบทวนหลักการจากบทเรียน",
          explanation: qExplanation || "ตรวจสอบขั้นตอนการคำนวณอีกครั้ง",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFormError(json.error ?? "สร้างแบบทดสอบไม่สำเร็จ");
        return;
      }
      setFeedback(`สร้างแบบทดสอบ "${json.quiz.title}" พร้อมคำถามเรียบร้อยแล้ว`);
      setQuizTitle("");
      setQPrompt("");
      setQOpt1("");
      setQOpt2("");
      setQOpt3("");
      setQOpt4("");
      setQHint("");
      setQExplanation("");
      await loadOverview();
    } finally {
      setSubmitting(false);
    }
  }

  const quizCourseObj = data?.courses.find((c) => c.id === quizCourseId);
  const quizCourseLessons =
    quizCourseObj?.units.flatMap((u) => u.lessons) ?? [];

  return (
    <AppShell
      title="แดชบอร์ดครูผู้สอน (Teacher Portal)"
      subtitle="ติดตามผลการเรียนทั้งห้อง ตรวจสอบผู้เรียนที่ต้องการความช่วยเหลือ และสร้างบทเรียน/แบบทดสอบได้ทันที"
    >
      {loading ? (
        <LoadingState message="กำลังโหลดข้อมูลห้องเรียนและผู้เรียน..." />
      ) : error || !data ? (
        <ErrorState message={error ?? "ไม่พบข้อมูล"} onRetry={loadOverview} />
      ) : (
        <div className="space-y-6">
          {/* Sub-navigation Tabs */}
          <div className="flex flex-wrap gap-2">
            {[
              { id: "OVERVIEW" as const, label: "ภาพรวมห้อง & รายบุคคล", icon: Users },
              { id: "COURSE_BUILDER" as const, label: "สร้างรายวิชาใหม่", icon: BookPlus },
              { id: "LESSON_BUILDER" as const, label: "สร้างบทเรียน", icon: FilePlus2 },
              { id: "QUIZ_BUILDER" as const, label: "สร้างแบบทดสอบ", icon: ClipboardPlus },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(t.id);
                    setFeedback(null);
                    setFormError(null);
                  }}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition ${
                    activeTab === t.id
                      ? "bg-indigo-600 text-white shadow-xs"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {feedback && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              {feedback}
            </div>
          )}

          {activeTab === "OVERVIEW" && (
            <div className="space-y-6">
              {/* KPIs */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-semibold text-slate-500">
                    จำนวนผู้เรียนในระบบ
                  </p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">
                    {data.overview.totalStudents} คน
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-semibold text-slate-500">
                    คะแนนเฉลี่ยทั้งห้อง
                  </p>
                  <p className="mt-1 text-2xl font-bold text-indigo-600">
                    {data.overview.classAvgScore}%
                  </p>
                </div>
                <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-5">
                  <p className="text-xs font-semibold text-rose-700">
                    ผู้เรียนที่ต้องการความช่วยเหลือ
                  </p>
                  <p className="mt-1 text-2xl font-bold text-rose-700">
                    {data.overview.atRiskCount} คน
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-semibold text-slate-500">
                    คลังบทเรียนและแบบทดสอบ
                  </p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">
                    {data.overview.totalLessons} บท / {data.overview.totalQuizzes} ชุด
                  </p>
                </div>
              </div>

              {/* Class Chart + Remedial Suggestions */}
              <div className="grid gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5">
                  <h2 className="text-sm font-bold text-slate-900 mb-4">
                    ภาพรวมคะแนนเฉลี่ยทั้งห้องแยกตามหัวข้อ (%)
                  </h2>
                  {data.classTopicStats.length === 0 ? (
                    <EmptyState title="ยังไม่มีข้อมูลคะแนนทั้งห้อง" />
                  ) : (
                    <div className="h-68 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={data.classTopicStats}
                          margin={{ top: 10, right: 16, left: -10, bottom: 20 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis
                            dataKey="topic"
                            tick={{ fontSize: 11 }}
                            interval={0}
                            height={55}
                          />
                          <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Bar
                            dataKey="avgScore"
                            name="ค่าเฉลี่ยห้อง (%)"
                            fill="#4f46e5"
                            radius={[8, 8, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-amber-950">
                    <Lightbulb className="h-4 w-4 text-amber-600" />
                    คำแนะนำกิจกรรมซ่อมเสริมสำหรับครู
                  </div>
                  {data.remedialSuggestions.length === 0 ? (
                    <p className="text-xs text-amber-900">
                      ผู้เรียนส่วนใหญ่ผ่านเกณฑ์มาตรฐานแล้ว
                    </p>
                  ) : (
                    data.remedialSuggestions.map((s, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-amber-200 bg-white p-3 text-xs"
                      >
                        <p className="font-bold text-slate-900">
                          {s.topic} (เฉลี่ย {s.avgScore}%)
                        </p>
                        <p className="mt-1 text-slate-600">{s.action}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Per-Student Table + Inspector */}
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5">
                  <h2 className="text-sm font-bold text-slate-900 mb-3">
                    รายชื่อผู้เรียนและสถานะความเข้าใจ (คลิกเพื่อดูรายบุคคล)
                  </h2>
                  <div className="space-y-2.5">
                    {data.students.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setSelectedStudent(st)}
                        className={`w-full flex items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition ${
                          selectedStudent?.id === st.id
                            ? "border-indigo-600 bg-indigo-50/70"
                            : "border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className="flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-white"
                            style={{ backgroundColor: st.avatarColor }}
                          >
                            {st.fullName.slice(0, 1)}
                          </span>
                          <div>
                            <p className="text-sm font-bold text-slate-900">
                              {st.fullName}
                            </p>
                            <p className="text-xs text-slate-500">
                              {st.gradeLevel} • จบ {st.completedCount} บท • เวลาเรียน {st.totalMinutes} นาที
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-slate-900">
                            {st.avgScore}%
                          </p>
                          {st.isAtRisk ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                              <AlertTriangle className="h-3 w-3" />
                              ต้องช่วยเหลือ
                            </span>
                          ) : (
                            <span className="inline-block rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                              ตามเกณฑ์
                            </span>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5">
                  {selectedStudent ? (
                    <div className="space-y-4">
                      <div>
                        <span className="text-xs font-semibold text-indigo-600">
                          ผลการเรียนรายบุคคล
                        </span>
                        <h3 className="text-lg font-bold text-slate-900">
                          {selectedStudent.fullName}
                        </h3>
                        <p className="text-xs text-slate-500">
                          {selectedStudent.email} • XP: {selectedStudent.totalXp}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs font-bold text-rose-700">
                          หัวข้อจุดอ่อนที่ระบบตรวจพบ
                        </p>
                        {selectedStudent.weaknesses.length > 0 ? (
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {selectedStudent.weaknesses.map((w) => (
                              <span
                                key={w.title}
                                className="rounded-full bg-rose-50 border border-rose-200 px-2.5 py-1 text-[11px] text-rose-800"
                              >
                                {w.title} ({w.score}%)
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-1 text-xs text-slate-500">
                            ไม่พบจุดอ่อนสำคัญ
                          </p>
                        )}
                      </div>

                      <div>
                        <p className="text-xs font-bold text-amber-800">
                          ความเข้าใจผิดที่ AI Tutor ตรวจพบ
                        </p>
                        {selectedStudent.misconceptions.length > 0 ? (
                          <ul className="mt-1 space-y-1 text-xs text-slate-700">
                            {selectedStudent.misconceptions.map((m, i) => (
                              <li
                                key={i}
                                className="rounded-lg bg-amber-50 p-2 border border-amber-100"
                              >
                                • {m}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="mt-1 text-xs text-slate-500">
                            ยังไม่มีบันทึกความเข้าใจผิดจากแชท AI
                          </p>
                        )}
                      </div>

                      <div>
                        <p className="text-xs font-bold text-slate-800">
                          ผลแบบทดสอบล่าสุด
                        </p>
                        <div className="mt-1.5 space-y-1.5">
                          {selectedStudent.recentAttempts.map((a, i) => (
                            <div
                              key={i}
                              className="flex justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs"
                            >
                              <span className="truncate pr-2">
                                {a.quizTitle}
                              </span>
                              <span className="font-bold text-indigo-700">
                                {a.scorePercent}%
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <EmptyState title="เลือกผู้เรียนเพื่อดูรายละเอียด" />
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === "COURSE_BUILDER" && (
            <form
              onSubmit={handleCreateCourse}
              className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
            >
              <h2 className="text-lg font-bold text-slate-900">
                สร้างรายวิชาใหม่
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    กลุ่มสาระ/วิชา
                  </label>
                  <input
                    required
                    value={courseSubject}
                    onChange={(e) => setCourseSubject(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    ระดับชั้น
                  </label>
                  <input
                    required
                    value={courseGrade}
                    onChange={(e) => setCourseGrade(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  ชื่อรายวิชา
                </label>
                <input
                  required
                  value={courseTitle}
                  onChange={(e) => setCourseTitle(e.target.value)}
                  placeholder="เช่น คณิตศาสตร์ ม.2: สถิติและความน่าจะเป็น"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  คำอธิบายรายวิชา
                </label>
                <textarea
                  required
                  rows={3}
                  value={courseDesc}
                  onChange={(e) => setCourseDesc(e.target.value)}
                  placeholder="อธิบายเป้าหมายและสิ่งที่จะได้เรียนรู้..."
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    ชื่อหน่วยการเรียนรู้แรก
                  </label>
                  <input
                    required
                    value={unitTitle}
                    onChange={(e) => setUnitTitle(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    จุดประสงค์การเรียนรู้หลัก
                  </label>
                  <input
                    required
                    value={objTitle}
                    onChange={(e) => setObjTitle(e.target.value)}
                    placeholder="เช่น การหาค่าเฉลี่ยเลขคณิต"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              {formError && (
                <p className="text-xs font-medium text-rose-600">{formError}</p>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {submitting ? "กำลังบันทึก..." : "บันทึกรายวิชาใหม่"}
              </button>
            </form>
          )}

          {activeTab === "LESSON_BUILDER" && (
            <form
              onSubmit={handleCreateLesson}
              className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
            >
              <h2 className="text-lg font-bold text-slate-900">
                สร้างบทเรียนใหม่ในรายวิชา
              </h2>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  เลือกรายวิชา
                </label>
                <select
                  value={lessonCourseId}
                  onChange={(e) => setLessonCourseId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  {data.courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  ชื่อบทเรียน
                </label>
                <input
                  required
                  value={lessonTitle}
                  onChange={(e) => setLessonTitle(e.target.value)}
                  placeholder="เช่น โจทย์ปัญหาสมการกับราคาสินค้า"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  สรุปบทเรียนสั้นๆ
                </label>
                <input
                  required
                  value={lessonSummary}
                  onChange={(e) => setLessonSummary(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    ระดับความยาก
                  </label>
                  <select
                    value={lessonDifficulty}
                    onChange={(e) =>
                      setLessonDifficulty(
                        e.target.value as "BEGINNER" | "INTERMEDIATE" | "ADVANCED"
                      )
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="BEGINNER">พื้นฐาน (Beginner)</option>
                    <option value="INTERMEDIATE">ปานกลาง (Intermediate)</option>
                    <option value="ADVANCED">ท้าทาย (Advanced)</option>
                  </select>
                </div>
                <label className="flex items-center gap-2 pt-6 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={lessonIsRemedial}
                    onChange={(e) => setLessonIsRemedial(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                  />
                  กำหนดเป็นบทเรียนซ่อมเสริม (Remedial)
                </label>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  เนื้อหาบทเรียน (AI Tutor จะอ้างอิงเนื้อหานี้ในการสอน)
                </label>
                <textarea
                  required
                  rows={5}
                  value={lessonContent}
                  onChange={(e) => setLessonContent(e.target.value)}
                  placeholder="## หัวข้อหลัก&#10;อธิบายหลักการสำคัญ..."
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  ตัวอย่างในชีวิตประจำวัน
                </label>
                <input
                  value={lessonExample}
                  onChange={(e) => setLessonExample(e.target.value)}
                  placeholder="เช่น การคำนวณส่วนลดในซูเปอร์มาร์เก็ต..."
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              {formError && (
                <p className="text-xs font-medium text-rose-600">{formError}</p>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {submitting ? "กำลังบันทึก..." : "เพิ่มบทเรียนเข้าสู่หลักสูตร"}
              </button>
            </form>
          )}

          {activeTab === "QUIZ_BUILDER" && (
            <form
              onSubmit={handleCreateQuiz}
              className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
            >
              <h2 className="text-lg font-bold text-slate-900">
                สร้างแบบทดสอบและคำถามใหม่
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    รายวิชา
                  </label>
                  <select
                    value={quizCourseId}
                    onChange={(e) => {
                      setQuizCourseId(e.target.value);
                      setQuizLessonId("");
                    }}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    {data.courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    ผูกกับบทเรียน (ถ้ามี)
                  </label>
                  <select
                    value={quizLessonId}
                    onChange={(e) => setQuizLessonId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="">-- ประจำรายวิชา --</option>
                    {quizCourseLessons.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    ชื่อชุดแบบทดสอบ
                  </label>
                  <input
                    required
                    value={quizTitle}
                    onChange={(e) => setQuizTitle(e.target.value)}
                    placeholder="เช่น แบบฝึกหัดทบทวนท้ายบท"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    ประเภทแบบทดสอบ
                  </label>
                  <select
                    value={quizType}
                    onChange={(e) =>
                      setQuizType(
                        e.target.value as
                          | "DIAGNOSTIC"
                          | "PRE_TEST"
                          | "POST_TEST"
                          | "PRACTICE"
                      )
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="PRACTICE">แบบฝึกหัด (Practice)</option>
                    <option value="PRE_TEST">ก่อนเรียน (Pre-Test)</option>
                    <option value="POST_TEST">หลังเรียน (Post-Test)</option>
                    <option value="DIAGNOSTIC">วัดพื้นฐาน (Diagnostic)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  คำถาม
                </label>
                <input
                  required
                  value={qPrompt}
                  onChange={(e) => setQPrompt(e.target.value)}
                  placeholder="พิมพ์โจทย์คำถาม..."
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  { label: "ตัวเลือก ก.", val: qOpt1, set: setQOpt1, idx: 0 },
                  { label: "ตัวเลือก ข.", val: qOpt2, set: setQOpt2, idx: 1 },
                  { label: "ตัวเลือก ค.", val: qOpt3, set: setQOpt3, idx: 2 },
                  { label: "ตัวเลือก ง.", val: qOpt4, set: setQOpt4, idx: 3 },
                ].map((opt) => (
                  <div key={opt.idx}>
                    <label className="flex items-center justify-between text-xs font-semibold text-slate-700">
                      <span>{opt.label}</span>
                      <span className="inline-flex items-center gap-1 font-normal">
                        <input
                          type="radio"
                          name="correctOpt"
                          checked={qCorrectIdx === opt.idx}
                          onChange={() => setQCorrectIdx(opt.idx)}
                        />
                        ข้อถูก
                      </span>
                    </label>
                    <input
                      required={opt.idx < 2}
                      value={opt.val}
                      onChange={(e) => opt.set(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                ))}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    คำใบ้ (สำหรับ AI Tutor)
                  </label>
                  <input
                    value={qHint}
                    onChange={(e) => setQHint(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    คำอธิบายเฉลย (แสดงหลังส่งคำตอบ)
                  </label>
                  <input
                    value={qExplanation}
                    onChange={(e) => setQExplanation(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              {formError && (
                <p className="text-xs font-medium text-rose-600">{formError}</p>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {submitting ? "กำลังบันทึก..." : "บันทึกแบบทดสอบ"}
              </button>
            </form>
          )}
        </div>
      )}
    </AppShell>
  );
}
