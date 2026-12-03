import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const { error, user } = await requireAuth();
  if (error || !user) return error;

  const courses = await prisma.course.findMany({
    where: { isPublished: true },
    orderBy: { createdAt: "asc" },
    include: {
      creator: { select: { fullName: true } },
      objectives: true,
      units: {
        orderBy: { orderIndex: "asc" },
        include: {
          lessons: {
            orderBy: { orderIndex: "asc" },
            select: {
              id: true,
              title: true,
              summary: true,
              difficulty: true,
              estimatedMinutes: true,
              isRemedial: true,
              objectiveId: true,
            },
          },
        },
      },
      quizzes: {
        where: { type: "DIAGNOSTIC" },
        select: { id: true, title: true },
      },
    },
  });

  const progress = await prisma.learningProgress.findMany({
    where: { userId: user.id },
  });
  const progressMap = new Map(progress.map((p) => [p.lessonId, p]));

  const enriched = courses.map((course) => {
    const allLessons = course.units.flatMap((u) => u.lessons);
    const completedCount = allLessons.filter(
      (l) => progressMap.get(l.id)?.status === "COMPLETED"
    ).length;
    const totalCount = allLessons.length;
    const completionPercent =
      totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    return {
      ...course,
      totalLessons: totalCount,
      completedLessons: completedCount,
      completionPercent,
      units: course.units.map((unit) => ({
        ...unit,
        lessons: unit.lessons.map((lesson) => ({
          ...lesson,
          progress: progressMap.get(lesson.id) ?? null,
        })),
      })),
    };
  });

  return Response.json({ courses: enriched });
}
