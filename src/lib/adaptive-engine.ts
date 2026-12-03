import { prisma } from "@/lib/prisma";

export interface TopicScore {
  objectiveId: string;
  code?: string;
  title: string;
  correct: number;
  total: number;
  percent: number;
}

export interface LearningPathItem {
  lessonId: string;
  title: string;
  summary: string;
  courseId: string;
  courseTitle: string;
  subject: string;
  unitTitle: string;
  objectiveId: string;
  objectiveTitle: string;
  difficulty: string;
  estimatedMinutes: number;
  isRemedial: boolean;
  status: string;
  completionPercent: number;
  masteryScore: number;
  preTestScore: number | null;
  postTestScore: number | null;
  pathReason: string;
  pathTag: "REMEDIAL" | "NEXT_STEP" | "CHALLENGE" | "REVIEW" | "COMPLETED";
  priorityScore: number;
  recommendedExerciseDifficulty: "EASY" | "MEDIUM" | "HARD";
}

export async function awardAchievement(userId: string, code: string) {
  const achievement = await prisma.achievement.findUnique({ where: { code } });
  if (!achievement) return null;

  const existing = await prisma.userAchievement.findUnique({
    where: {
      userId_achievementId: {
        userId,
        achievementId: achievement.id,
      },
    },
  });

  if (existing) return null;

  const created = await prisma.userAchievement.create({
    data: { userId, achievementId: achievement.id },
    include: { achievement: true },
  });

  await prisma.learningProfile.updateMany({
    where: { userId },
    data: { totalXp: { increment: achievement.xpReward } },
  });

  return created;
}

/**
 * Recomputes the student's LearningProfile strengths/weaknesses, adaptive difficulty,
 * and database Recommendations based on all QuizAttempts & LearningProgress.
 */
export async function recalculatePersonalizedLearning(userId: string) {
  const [profile, attempts, progressList, allCourses] = await Promise.all([
    prisma.learningProfile.findUnique({ where: { userId } }),
    prisma.quizAttempt.findMany({
      where: { userId },
      orderBy: { completedAt: "desc" },
      include: { quiz: true },
    }),
    prisma.learningProgress.findMany({
      where: { userId },
      include: { lesson: { include: { objective: true } } },
    }),
    prisma.course.findMany({
      where: { isPublished: true },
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
    }),
  ]);

  // Aggregate objective scores across attempts (recent attempts weighted more heavily)
  const objectiveStats = new Map<
    string,
    { objectiveId: string; title: string; totalWeighted: number; weightSum: number }
  >();

  attempts.forEach((attempt, idx) => {
    const recencyWeight = idx === 0 ? 1.5 : idx < 3 ? 1.2 : 1.0;
    const breakdown = Array.isArray(attempt.topicBreakdown)
      ? (attempt.topicBreakdown as unknown as TopicScore[])
      : [];
    for (const item of breakdown) {
      if (!item?.objectiveId) continue;
      const prev = objectiveStats.get(item.objectiveId) ?? {
        objectiveId: item.objectiveId,
        title: item.title,
        totalWeighted: 0,
        weightSum: 0,
      };
      prev.totalWeighted += item.percent * recencyWeight;
      prev.weightSum += recencyWeight;
      objectiveStats.set(item.objectiveId, prev);
    }
  });

  // Also factor in postTestScore from LearningProgress
  for (const prog of progressList) {
    if (prog.postTestScore !== null && prog.lesson?.objective) {
      const obj = prog.lesson.objective;
      const prev = objectiveStats.get(obj.id) ?? {
        objectiveId: obj.id,
        title: obj.title,
        totalWeighted: 0,
        weightSum: 0,
      };
      prev.totalWeighted += prog.postTestScore * 1.4;
      prev.weightSum += 1.4;
      objectiveStats.set(obj.id, prev);
    }
  }

  const objectiveScores = Array.from(objectiveStats.values()).map((s) => ({
    objectiveId: s.objectiveId,
    title: s.title,
    score: Math.round(s.totalWeighted / Math.max(s.weightSum, 1)),
  }));

  const strengthTopics = objectiveScores
    .filter((o) => o.score >= 75)
    .sort((a, b) => b.score - a.score);

  const weaknessTopics = objectiveScores
    .filter((o) => o.score < 60)
    .sort((a, b) => a.score - b.score);

  const avgScore =
    objectiveScores.length > 0
      ? Math.round(
          objectiveScores.reduce((acc, o) => acc + o.score, 0) /
            objectiveScores.length
        )
      : 65;

  const learningPace =
    avgScore < 60 ? "SUPPORT" : avgScore >= 82 ? "ACCELERATED" : "STANDARD";
  const recommendedDiff: "EASY" | "MEDIUM" | "HARD" =
    avgScore < 60 ? "EASY" : avgScore >= 82 ? "HARD" : "MEDIUM";

  const preferredSubjects = Array.isArray(profile?.preferredSubjects)
    ? (profile?.preferredSubjects as string[])
    : [];

  if (profile) {
    await prisma.learningProfile.update({
      where: { userId },
      data: {
        strengthTopics,
        weaknessTopics,
        learningPace,
        recommendedDiff,
      },
    });
  }

  // Build ordered personalized learning path
  const progressMap = new Map(progressList.map((p) => [p.lessonId, p]));
  const scoreMap = new Map(objectiveScores.map((o) => [o.objectiveId, o.score]));

  const pathItems: LearningPathItem[] = [];
  const recommendationsToCreate: {
    lessonId: string | null;
    type: string;
    title: string;
    reason: string;
    priority: number;
  }[] = [];

  for (const course of allCourses) {
    const matchesSubject =
      preferredSubjects.length === 0 ||
      preferredSubjects.includes(course.subject);

    for (const unit of course.units) {
      for (const lesson of unit.lessons) {
        const prog = progressMap.get(lesson.id);
        const objScore = scoreMap.get(lesson.objectiveId);
        const status = prog?.status ?? "NOT_STARTED";
        const completionPercent = prog?.completionPercent ?? 0;
        const masteryScore = prog?.masteryScore ?? (objScore ?? 0);

        let pathTag: LearningPathItem["pathTag"] = "NEXT_STEP";
        let pathReason = "บทเรียนมาตรฐานตามลำดับหลักสูตร";
        let priorityScore = matchesSubject ? 50 : 20;
        let recDiff: "EASY" | "MEDIUM" | "HARD" = recommendedDiff;

        const isWeakObjective = objScore !== undefined && objScore < 60;
        const isStrongObjective = objScore !== undefined && objScore >= 85;
        const isNeedsReview =
          status === "NEEDS_REVIEW" ||
          (status === "COMPLETED" &&
            prog?.postTestScore !== null &&
            prog?.postTestScore !== undefined &&
            prog.postTestScore < 75);

        if (status === "COMPLETED" && !isNeedsReview) {
          pathTag = "COMPLETED";
          pathReason = `เรียนจบแล้ว (ความเชี่ยวชาญ ${masteryScore}%)`;
          priorityScore = -10;
        } else if (isWeakObjective && lesson.isRemedial) {
          pathTag = "REMEDIAL";
          pathReason = `แนะนำซ่อมเสริมด่วน: หัวข้อ "${lesson.objective.title}" ได้ ${objScore}%`;
          priorityScore = 100 + (matchesSubject ? 15 : 0);
          recDiff = "EASY";
        } else if (isWeakObjective && !lesson.isRemedial) {
          pathTag = "REMEDIAL";
          pathReason = `ควรทบทวนหัวข้อนี้ (คะแนนพื้นฐาน ${objScore}%)`;
          priorityScore = 88 + (matchesSubject ? 15 : 0);
          recDiff = "EASY";
        } else if (isNeedsReview) {
          pathTag = "REVIEW";
          pathReason = `ทบทวนความรู้เดิมเพื่อเพิ่มคะแนนจาก ${Math.round(
            prog?.postTestScore ?? masteryScore
          )}% ให้เกิน 75%`;
          priorityScore = 78 + (matchesSubject ? 10 : 0);
          recDiff = "MEDIUM";
        } else if (lesson.difficulty === "ADVANCED" && isStrongObjective) {
          pathTag = "CHALLENGE";
          pathReason = `พร้อมสำหรับความท้าทาย! คุณทำหัวข้อ "${lesson.objective.title}" ได้ ${objScore}%`;
          priorityScore = 72 + (matchesSubject ? 10 : 0);
          recDiff = "HARD";
        } else if (lesson.isRemedial && !isWeakObjective) {
          pathTag = "REVIEW";
          pathReason = "บทเรียนปูพื้นฐานเพิ่มเติม (เลือกเรียนเสริมได้)";
          priorityScore = 25;
          recDiff = "EASY";
        } else if (status === "IN_PROGRESS") {
          pathTag = "NEXT_STEP";
          pathReason = `กำลังเรียนค้างอยู่ (${completionPercent}%) — เรียนต่อจากจุดเดิม`;
          priorityScore = 82 + (matchesSubject ? 10 : 0);
        } else if (lesson.difficulty === "ADVANCED") {
          pathTag = "CHALLENGE";
          pathReason = "บทเรียนระดับท้าทายสำหรับต่อยอดความรู้";
          priorityScore = 35;
          recDiff = "HARD";
        } else {
          pathTag = "NEXT_STEP";
          pathReason = matchesSubject
            ? `ตรงกับวิชาเป้าหมาย (${course.subject}) ของคุณ`
            : "บทเรียนแนะนำถัดไป";
          priorityScore = (matchesSubject ? 65 : 30) - lesson.orderIndex;
        }

        pathItems.push({
          lessonId: lesson.id,
          title: lesson.title,
          summary: lesson.summary,
          courseId: course.id,
          courseTitle: course.title,
          subject: course.subject,
          unitTitle: unit.title,
          objectiveId: lesson.objectiveId,
          objectiveTitle: lesson.objective.title,
          difficulty: lesson.difficulty,
          estimatedMinutes: lesson.estimatedMinutes,
          isRemedial: lesson.isRemedial,
          status,
          completionPercent,
          masteryScore,
          preTestScore: prog?.preTestScore ?? null,
          postTestScore: prog?.postTestScore ?? null,
          pathReason,
          pathTag,
          priorityScore,
          recommendedExerciseDifficulty: recDiff,
        });
      }
    }
  }

  pathItems.sort((a, b) => b.priorityScore - a.priorityScore);

  // Create top actionable recommendations in DB (replace non-dismissed old auto recommendations)
  const topActionable = pathItems
    .filter((item) => item.pathTag !== "COMPLETED")
    .slice(0, 4);

  topActionable.forEach((item, index) => {
    recommendationsToCreate.push({
      lessonId: item.lessonId,
      type: item.pathTag,
      title:
        item.pathTag === "REMEDIAL"
          ? `ซ่อมเสริม: ${item.title}`
          : item.pathTag === "CHALLENGE"
          ? `ท้าทายตนเอง: ${item.title}`
          : item.pathTag === "REVIEW"
          ? `ทบทวนความรู้: ${item.title}`
          : `บทเรียนถัดไป: ${item.title}`,
      reason: item.pathReason,
      priority: index + 1,
    });
  });

  await prisma.recommendation.deleteMany({
    where: { userId, isDismissed: false },
  });

  if (recommendationsToCreate.length > 0) {
    await prisma.recommendation.createMany({
      data: recommendationsToCreate.map((r) => ({
        userId,
        lessonId: r.lessonId,
        type: r.type,
        title: r.title,
        reason: r.reason,
        priority: r.priority,
      })),
    });
  }

  return {
    objectiveScores,
    strengthTopics,
    weaknessTopics,
    learningPace,
    recommendedDiff,
    avgScore,
    pathItems,
  };
}
