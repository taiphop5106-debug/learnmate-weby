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
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface AnalyticsData {
  summary: {
    totalXp: number;
    streakDays: number;
    learningPace: string;
    recommendedDiff: string;
    totalStudyMinutes: number;
    completedLessons: number;
    totalLessons: number;
    avgScore: number;
  };
  topicScores: { objectiveId: string; title: string; score: number }[];
  strengthTopics: { title: string; score: number }[];
  weaknessTopics: { title: string; score: number }[];
  preVsPost: {
    lessonTitle: string;
    preTest: number;
    postTest: number;
  }[];
  attemptHistory: {
    label: string;
    quizTitle: string;
    score: number;
  }[];
  timeByTopic: { topic: string; minutes: number }[];
  recommendations: {
    id: string;
    lessonId: string | null;
    type: string;
    title: string;
    reason: string;
  }[];
  achievements: { id: string; title: string; description: string; xpReward: number }[];
}

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function fetchAnalytics() {
    const res = await fetch("/api/analytics");
    if (!res.ok) throw new Error("ไม่สามารถโหลดข้อมูลวิเคราะห์ผลการเรียนได้");
    return (await res.json()) as AnalyticsData;
  }

  async function loadAnalytics() {
    setLoading(true);
    setError(null);
    try {
      setData(await fetchAnalytics());
    } catch (e) {
      setError(e instanceof Error ? e.message : "เกิดข้อผิดพลาด");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetchAnalytics()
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

  return (
    <AppShell
      title="วิเคราะห์ผลการเรียน (Learning Analytics)"
      subtitle="ติดตามคะแนนรายหัวข้อ เปรียบเทียบก่อน-หลังเรียน เวลาที่ใช้เรียน และคำแนะนำถัดไป"
    >
      {loading ? (
        <LoadingState message="กำลังประมวลผลข้อมูลการเรียนของคุณ..." />
      ) : error || !data ? (
        <ErrorState message={error ?? "ไม่พบข้อมูล"} onRetry={loadAnalytics} />
      ) : (
        <div className="space-y-6">
          {/* KPIs */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>คะแนนความเข้าใจเฉลี่ย</span>
                <TrendingUp className="h-4 w-4 text-indigo-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {data.summary.avgScore}%
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>ความก้าวหน้าบทเรียน</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {data.summary.completedLessons} / {data.summary.totalLessons} บท
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>เวลาที่ใช้ในการเรียน</span>
                <Clock className="h-4 w-4 text-amber-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {data.summary.totalStudyMinutes} นาที
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>XP & เหรียญรางวัล</span>
                <Award className="h-4 w-4 text-violet-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {data.summary.totalXp} XP ({data.achievements.length})
              </p>
            </div>
          </div>

          {/* Charts Row 1 */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <h2 className="text-sm font-bold text-slate-900 mb-4">
                คะแนนความเข้าใจแต่ละหัวข้อ (%)
              </h2>
              {data.topicScores.length === 0 ? (
                <EmptyState
                  title="ยังไม่มีคะแนนรายหัวข้อ"
                  description="ทำแบบทดสอบวัดพื้นฐานหรือแบบทดสอบในบทเรียนเพื่อดูกราฟนี้"
                />
              ) : (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.topicScores}
                      margin={{ top: 10, right: 16, left: -10, bottom: 20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis
                        dataKey="title"
                        tick={{ fontSize: 11 }}
                        interval={0}
                        angle={-10}
                        textAnchor="end"
                        height={55}
                      />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar
                        dataKey="score"
                        name="คะแนน (%)"
                        fill="#4f46e5"
                        radius={[8, 8, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <h2 className="text-sm font-bold text-slate-900 mb-4">
                เปรียบเทียบคะแนนก่อนเรียน (Pre-Test) vs หลังเรียน (Post-Test)
              </h2>
              {data.preVsPost.length === 0 ? (
                <EmptyState
                  title="ยังไม่มีข้อมูลก่อนเรียน-หลังเรียน"
                  description="ลองทำแบบทดสอบก่อนเรียนและหลังเรียนในบทเรียนเพื่อเปรียบเทียบพัฒนาการ"
                />
              ) : (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.preVsPost}
                      margin={{ top: 10, right: 16, left: -10, bottom: 20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis
                        dataKey="lessonTitle"
                        tick={{ fontSize: 11 }}
                        interval={0}
                        height={50}
                      />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend />
                      <Bar
                        dataKey="preTest"
                        name="ก่อนเรียน (%)"
                        fill="#94a3b8"
                        radius={[6, 6, 0, 0]}
                      />
                      <Bar
                        dataKey="postTest"
                        name="หลังเรียน / ความเชี่ยวชาญ (%)"
                        fill="#10b981"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Charts Row 2 */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <h2 className="text-sm font-bold text-slate-900 mb-4">
                พัฒนาการคะแนนจากการทำแบบทดสอบล่าสุด
              </h2>
              {data.attemptHistory.length === 0 ? (
                <EmptyState title="ยังไม่มีประวัติการทำแบบทดสอบ" />
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.attemptHistory}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="score"
                        name="คะแนน (%)"
                        stroke="#4f46e5"
                        strokeWidth={3}
                        dot={{ r: 5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <h2 className="text-sm font-bold text-slate-900 mb-4">
                เวลาที่ใช้ในการเรียนแยกตามหัวข้อ (นาที)
              </h2>
              {data.timeByTopic.length === 0 ? (
                <EmptyState title="ยังไม่มีบันทึกเวลาเรียน" />
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.timeByTopic}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="topic" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar
                        dataKey="minutes"
                        name="เวลา (นาที)"
                        fill="#f59e0b"
                        radius={[8, 8, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Strengths, Weaknesses & Next Step Recommendations */}
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5">
              <h3 className="text-sm font-bold text-emerald-950">
                ทักษะที่ทำได้ดี
              </h3>
              {data.strengthTopics.length > 0 ? (
                <ul className="mt-3 space-y-2 text-xs text-emerald-900">
                  {data.strengthTopics.map((s) => (
                    <li
                      key={s.title}
                      className="flex justify-between rounded-xl bg-white px-3 py-2 border border-emerald-100"
                    >
                      <span className="font-medium">{s.title}</span>
                      <span className="font-bold text-emerald-700">
                        {s.score}%
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-emerald-800">
                  เมื่อทำคะแนนหัวข้อใดเกิน 75% จะแสดงที่นี่
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-5">
              <h3 className="text-sm font-bold text-rose-950">
                หัวข้อที่ยังต้องพัฒนา
              </h3>
              {data.weaknessTopics.length > 0 ? (
                <ul className="mt-3 space-y-2 text-xs text-rose-900">
                  {data.weaknessTopics.map((w) => (
                    <li
                      key={w.title}
                      className="flex justify-between rounded-xl bg-white px-3 py-2 border border-rose-100"
                    >
                      <span className="font-medium">{w.title}</span>
                      <span className="font-bold text-rose-700">
                        {w.score}%
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-rose-800">
                  เยี่ยมมาก! ยังไม่พบหัวข้อที่คะแนนต่ำกว่าเกณฑ์
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-5">
              <h3 className="text-sm font-bold text-indigo-950 flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-indigo-600" />
                คำแนะนำในการเรียนครั้งถัดไป
              </h3>
              {data.recommendations.length > 0 ? (
                <div className="mt-3 space-y-2">
                  {data.recommendations.slice(0, 3).map((r) => (
                    <div
                      key={r.id}
                      className="rounded-xl bg-white p-3 border border-indigo-100"
                    >
                      <p className="text-xs font-bold text-slate-900">
                        {r.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-600">
                        {r.reason}
                      </p>
                      {r.lessonId && (
                        <Link
                          href={`/lessons/${r.lessonId}`}
                          className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:underline"
                        >
                          ไปที่บทเรียน
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-xs text-indigo-800">
                  พร้อมสำรวจรายวิชาเพิ่มเติมในคลังบทเรียนแล้ว
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
