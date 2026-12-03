import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const { error, user } = await requireAuth(["TEACHER", "ADMIN"]);
  if (error || !user) return error;

  const [students, courses, objectives, quizzes, lessons] = await Promise.all([
    prisma.user.findMany({
      where: { role: { name: "STUDENT" } },
      include: {
        learningProfile: true,
        learningProgress: {
          include: {
            lesson: { select: { id: true, title: true, objectiveId: true } },
          },
        },
        quizAttempts: {
          orderBy: { completedAt: "desc" },
          include: { quiz: { select: { title: true, type: true } } },
        },
        aiConversations: {
          select: { detectedMisconceptions: true },
        },
      },
    }),
    prisma.course.findMany({
      include: {
        objectives: true,
        units: {
          orderBy: { orderIndex: "asc" },
          include: {
            lessons: {
              orderBy: { orderIndex: "asc" },
              include: { objective: true },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.learningObjective.findMany({
      include: { course: { select: { title: true } } },
    }),
    prisma.quiz.findMany({
      include: {
        course: { select: { title: true } },
        lesson: { select: { title: true } },
        _count: { select: { questions: true, attempts: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.lesson.count(),
  ]);

  const studentSummaries = students.map((s) => {
    const scores = s.quizAttempts.map((a) => a.scorePercent);
    const avgScore =
      scores.length > 0
        ? Math.round(scores.reduce((acc, v) => acc + v, 0) / scores.length)
        : 0;
    const completedCount = s.learningProgress.filter(
      (p) => p.status === "COMPLETED"
    ).length;
    const needsReviewCount = s.learningProgress.filter(
      (p) => p.status === "NEEDS_REVIEW"
    ).length;
    const totalMinutes = Math.round(
      s.learningProgress.reduce((acc, p) => acc + p.timeSpentSeconds, 0) / 60
    );

    const weaknesses = Array.isArray(s.learningProfile?.weaknessTopics)
      ? (s.learningProfile.weaknessTopics as unknown as {
          title: string;
          score: number;
        }[])
      : [];

    const misconceptions = s.aiConversations.flatMap((c) =>
      Array.isArray(c.detectedMisconceptions)
        ? (c.detectedMisconceptions as unknown as string[])
        : []
    );

    const isAtRisk =
      (scores.length > 0 && avgScore < 60) ||
      needsReviewCount > 0 ||
      weaknesses.length >= 1;

    return {
      id: s.id,
      fullName: s.fullName,
      email: s.email,
      gradeLevel: s.gradeLevel,
      avatarColor: s.avatarColor,
      avgScore,
      completedCount,
      needsReviewCount,
      totalMinutes,
      totalXp: s.learningProfile?.totalXp ?? 0,
      learningPace: s.learningProfile?.learningPace ?? "STANDARD",
      weaknesses,
      misconceptions: Array.from(new Set(misconceptions)),
      isAtRisk,
      recentAttempts: s.quizAttempts.slice(0, 4).map((a) => ({
        quizTitle: a.quiz.title,
        type: a.quiz.type,
        scorePercent: Math.round(a.scorePercent),
        completedAt: a.completedAt,
      })),
    };
  });

  // Aggregate class objective mastery
  const objectiveAgg = new Map<
    string,
    { title: string; sum: number; count: number }
  >();
  for (const s of students) {
    for (const attempt of s.quizAttempts) {
      const breakdown = Array.isArray(attempt.topicBreakdown)
        ? (attempt.topicBreakdown as unknown as {
            objectiveId: string;
            title: string;
            percent: number;
          }[])
        : [];
      for (const b of breakdown) {
        const prev = objectiveAgg.get(b.objectiveId) ?? {
          title: b.title,
          sum: 0,
          count: 0,
        };
        prev.sum += b.percent;
        prev.count += 1;
        objectiveAgg.set(b.objectiveId, prev);
      }
    }
  }

  const classTopicStats = Array.from(objectiveAgg.values()).map((o) => ({
    topic: o.title,
    avgScore: Math.round(o.sum / Math.max(o.count, 1)),
    attemptsCount: o.count,
  }));

  const atRiskStudents = studentSummaries.filter((s) => s.isAtRisk);

  const remedialSuggestions = classTopicStats
    .filter((t) => t.avgScore < 70)
    .map((t) => ({
      topic: t.topic,
      avgScore: t.avgScore,
      action: `จัดกิจกรรมซ่อมเสริมกลุ่มย่อย (Guided Practice + สื่อภาพเปรียบเทียบ) ในหัวข้อ "${t.topic}" เนื่องจากค่าเฉลี่ยห้องอยู่ที่ ${t.avgScore}%`,
    }));

  if (remedialSuggestions.length === 0 && atRiskStudents.length > 0) {
    remedialSuggestions.push({
      topic: "ติดตามรายบุคคล",
      avgScore: atRiskStudents[0].avgScore,
      action: `มอบหมายบทเรียนปูพื้นฐาน (Remedial) และนัดทบทวน 15 นาทีให้กับผู้เรียน ${atRiskStudents.length} คนที่ยังมีความเข้าใจคลาดเคลื่อน`,
    });
  }

  return Response.json({
    overview: {
      totalStudents: studentSummaries.length,
      totalCourses: courses.length,
      totalLessons: lessons,
      totalQuizzes: quizzes.length,
      classAvgScore:
        studentSummaries.length > 0
          ? Math.round(
              studentSummaries.reduce((acc, s) => acc + s.avgScore, 0) /
                studentSummaries.length
            )
          : 0,
      atRiskCount: atRiskStudents.length,
    },
    students: studentSummaries,
    atRiskStudents,
    classTopicStats,
    remedialSuggestions,
    courses,
    objectives,
    quizzes,
  });
}
