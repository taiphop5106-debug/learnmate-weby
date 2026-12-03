import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, user } = await requireAuth();
  if (error || !user) return error;

  const { id } = await context.params;

  const lesson = await prisma.lesson.findUnique({
    where: { id },
    include: {
      objective: true,
      unit: {
        include: {
          course: { select: { id: true, title: true, subject: true, gradeLevel: true } },
        },
      },
      quizzes: {
        include: {
          questions: {
            orderBy: { orderIndex: "asc" },
            select: {
              id: true,
              objectiveId: true,
              questionType: true,
              prompt: true,
              options: true,
              hint: true,
              difficulty: true,
              orderIndex: true,
            },
          },
        },
      },
    },
  });

  if (!lesson) {
    return Response.json({ error: "ไม่พบบทเรียนนี้" }, { status: 404 });
  }

  const [progress, profile, conversation] = await Promise.all([
    prisma.learningProgress.findUnique({
      where: { userId_lessonId: { userId: user.id, lessonId: id } },
    }),
    prisma.learningProfile.findUnique({ where: { userId: user.id } }),
    prisma.aIConversation.findFirst({
      where: { userId: user.id, lessonId: id },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  return Response.json({
    lesson,
    progress,
    recommendedDifficulty: profile?.recommendedDiff ?? "MEDIUM",
    conversation,
  });
}

const progressPatchSchema = z.object({
  addSeconds: z.number().int().min(0).max(3600).default(0),
  completionPercent: z.number().int().min(0).max(100).optional(),
  markCompleted: z.boolean().optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { error, user } = await requireAuth();
    if (error || !user) return error;

    const { id } = await context.params;
    const body = await request.json();
    const parsed = progressPatchSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: "ข้อมูลความก้าวหน้าไม่ถูกต้อง" }, { status: 400 });
    }

    const lesson = await prisma.lesson.findUnique({ where: { id } });
    if (!lesson) {
      return Response.json({ error: "ไม่พบบทเรียนนี้" }, { status: 404 });
    }

    const existing = await prisma.learningProgress.findUnique({
      where: { userId_lessonId: { userId: user.id, lessonId: id } },
    });

    const nextCompletion = parsed.data.markCompleted
      ? 100
      : Math.max(
          existing?.completionPercent ?? 0,
          parsed.data.completionPercent ?? 50
        );

    const nextStatus =
      parsed.data.markCompleted || nextCompletion >= 100
        ? existing?.status === "NEEDS_REVIEW"
          ? "NEEDS_REVIEW"
          : "COMPLETED"
        : existing?.status === "COMPLETED"
        ? "COMPLETED"
        : "IN_PROGRESS";

    const updated = await prisma.learningProgress.upsert({
      where: { userId_lessonId: { userId: user.id, lessonId: id } },
      update: {
        timeSpentSeconds: { increment: parsed.data.addSeconds },
        completionPercent: nextCompletion,
        status: nextStatus,
        lastStudiedAt: new Date(),
      },
      create: {
        userId: user.id,
        lessonId: id,
        timeSpentSeconds: parsed.data.addSeconds,
        completionPercent: nextCompletion,
        status: nextStatus,
        masteryScore: nextStatus === "COMPLETED" ? 70 : 30,
      },
    });

    return Response.json({ progress: updated });
  } catch (err) {
    console.error("Lesson progress POST error:", err);
    return Response.json(
      { error: "ไม่สามารถบันทึกความก้าวหน้าได้" },
      { status: 500 }
    );
  }
}
