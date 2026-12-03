import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recalculatePersonalizedLearning } from "@/lib/adaptive-engine";

export async function GET() {
  const { error, user } = await requireAuth();
  if (error || !user) return error;

  const [profile, attempts, progressList, recommendations, achievements, adaptive] =
    await Promise.all([
      prisma.learningProfile.findUnique({ where: { userId: user.id } }),
      prisma.quizAttempt.findMany({
        where: { userId: user.id },
        orderBy: { completedAt: "asc" },
        include: {
          quiz: {
            select: { title: true, type: true },
          },
        },
      }),
      prisma.learningProgress.findMany({
        where: { userId: user.id },
        include: {
          lesson: {
            select: {
              id: true,
              title: true,
              estimatedMinutes: true,
              objective: { select: { title: true } },
            },
          },
        },
      }),
      prisma.recommendation.findMany({
        where: { userId: user.id, isDismissed: false },
        orderBy: { priority: "asc" },
      }),
      prisma.userAchievement.findMany({
        where: { userId: user.id },
        include: { achievement: true },
      }),
      recalculatePersonalizedLearning(user.id),
    ]);

  const totalStudySeconds = progressList.reduce(
    (sum, p) => sum + p.timeSpentSeconds,
    0
  );
  const completedLessons = progressList.filter(
    (p) => p.status === "COMPLETED"
  ).length;
  const totalLessons = await prisma.lesson.count();

  const preVsPost = progressList
    .filter((p) => p.preTestScore !== null || p.postTestScore !== null)
    .map((p) => ({
      lessonTitle:
        p.lesson.title.length > 22
          ? p.lesson.title.slice(0, 22) + "…"
          : p.lesson.title,
      fullTitle: p.lesson.title,
      preTest: p.preTestScore ?? 0,
      postTest: p.postTestScore ?? p.masteryScore,
      hasPostTest: p.postTestScore !== null,
    }));

  const attemptHistory = attempts.map((a, idx) => ({
    label: `#${idx + 1} ${a.quiz.type}`,
    quizTitle: a.quiz.title,
    score: Math.round(a.scorePercent),
    date: a.completedAt.toISOString(),
  }));

  const timeByTopicMap = new Map<string, number>();
  for (const p of progressList) {
    const topic = p.lesson.objective.title;
    timeByTopicMap.set(
      topic,
      (timeByTopicMap.get(topic) ?? 0) + Math.round(p.timeSpentSeconds / 60)
    );
  }
  const timeByTopic = Array.from(timeByTopicMap.entries()).map(
    ([topic, minutes]) => ({ topic, minutes: Math.max(minutes, 1) })
  );

  return Response.json({
    summary: {
      totalXp: profile?.totalXp ?? 0,
      streakDays: profile?.streakDays ?? 1,
      learningPace: profile?.learningPace ?? "STANDARD",
      recommendedDiff: profile?.recommendedDiff ?? "MEDIUM",
      totalStudyMinutes: Math.round(totalStudySeconds / 60),
      completedLessons,
      totalLessons,
      avgScore: adaptive.avgScore,
    },
    topicScores: adaptive.objectiveScores,
    strengthTopics: adaptive.strengthTopics,
    weaknessTopics: adaptive.weaknessTopics,
    preVsPost,
    attemptHistory,
    timeByTopic,
    recommendations,
    achievements: achievements.map((a) => ({
      ...a.achievement,
      earnedAt: a.earnedAt,
    })),
  });
}
