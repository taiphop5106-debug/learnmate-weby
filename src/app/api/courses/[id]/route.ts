import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, user } = await requireAuth();
  if (error || !user) return error;

  const { id } = await context.params;

  const course = await prisma.course.findUnique({
    where: { id },
    include: {
      creator: { select: { fullName: true } },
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
      quizzes: {
        where: { type: "DIAGNOSTIC" },
        include: {
          questions: {
            orderBy: { orderIndex: "asc" },
            select: {
              id: true,
              objectiveId: true,
              questionType: true,
              prompt: true,
              options: true,
              difficulty: true,
              orderIndex: true,
              objective: { select: { id: true, title: true } },
            },
          },
        },
      },
    },
  });

  if (!course || (!course.isPublished && user.role === "STUDENT")) {
    return Response.json({ error: "ไม่พบรายวิชานี้" }, { status: 404 });
  }

  const progress = await prisma.learningProgress.findMany({
    where: { userId: user.id },
  });
  const progressMap = new Map(progress.map((p) => [p.lessonId, p]));

  return Response.json({
    course: {
      ...course,
      units: course.units.map((u) => ({
        ...u,
        lessons: u.lessons.map((l) => ({
          ...l,
          progress: progressMap.get(l.id) ?? null,
        })),
      })),
    },
  });
}
