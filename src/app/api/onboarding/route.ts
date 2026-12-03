import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  awardAchievement,
  recalculatePersonalizedLearning,
  TopicScore,
} from "@/lib/adaptive-engine";

export async function GET() {
  const { error, user } = await requireAuth();
  if (error || !user) return error;

  const courses = await prisma.course.findMany({
    where: { isPublished: true },
    include: {
      objectives: true,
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
              objective: { select: { id: true, title: true, code: true } },
            },
          },
        },
      },
    },
  });

  const profile = await prisma.learningProfile.findUnique({
    where: { userId: user.id },
  });

  return Response.json({ courses, profile });
}

const onboardingCompleteSchema = z.object({
  gradeLevel: z.string().trim().min(1),
  preferredSubjects: z.array(z.string()).min(1, "กรุณาเลือกอย่างน้อย 1 วิชา"),
  targetTopics: z.array(z.string()).default([]),
  quizId: z.string().optional(),
  answers: z.record(z.string(), z.string()).default({}),
  timeSpentSeconds: z.number().int().min(1).default(120),
});

export async function POST(request: Request) {
  try {
    const { error, user } = await requireAuth();
    if (error || !user) return error;

    const body = await request.json();
    const parsed = onboardingCompleteSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message ?? "ข้อมูล Onboarding ไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    const {
      gradeLevel,
      preferredSubjects,
      targetTopics,
      quizId,
      answers,
      timeSpentSeconds,
    } = parsed.data;

    await prisma.user.update({
      where: { id: user.id },
      data: { gradeLevel },
    });

    await prisma.learningProfile.upsert({
      where: { userId: user.id },
      update: {
        gradeLevel,
        preferredSubjects,
        targetTopics,
        onboardingCompleted: true,
      },
      create: {
        userId: user.id,
        gradeLevel,
        preferredSubjects,
        targetTopics,
        strengthTopics: [],
        weaknessTopics: [],
        onboardingCompleted: true,
      },
    });

    let diagnosticResult: {
      scorePercent: number;
      correctCount: number;
      totalCount: number;
      topicBreakdown: TopicScore[];
    } | null = null;

    if (quizId) {
      const quiz = await prisma.quiz.findUnique({
        where: { id: quizId },
        include: {
          questions: {
            include: { objective: true },
          },
        },
      });

      if (quiz && quiz.questions.length > 0) {
        const topicMap = new Map<
          string,
          { objectiveId: string; code: string; title: string; correct: number; total: number }
        >();

        let correctCount = 0;
        const gradedAnswers = quiz.questions.map((q) => {
          const selected = (answers[q.id] ?? "").trim();
          const isCorrect =
            selected.toLowerCase() === q.correctAnswer.trim().toLowerCase();
          if (isCorrect) correctCount++;

          const prev = topicMap.get(q.objectiveId) ?? {
            objectiveId: q.objectiveId,
            code: q.objective.code,
            title: q.objective.title,
            correct: 0,
            total: 0,
          };
          prev.total += 1;
          if (isCorrect) prev.correct += 1;
          topicMap.set(q.objectiveId, prev);

          return {
            questionId: q.id,
            selectedAnswer: selected,
            isCorrect,
          };
        });

        const totalCount = quiz.questions.length;
        const scorePercent = Math.round((correctCount / totalCount) * 100);
        const topicBreakdown: TopicScore[] = Array.from(topicMap.values()).map(
          (t) => ({
            objectiveId: t.objectiveId,
            code: t.code,
            title: t.title,
            correct: t.correct,
            total: t.total,
            percent: Math.round((t.correct / Math.max(t.total, 1)) * 100),
          })
        );

        await prisma.quizAttempt.create({
          data: {
            userId: user.id,
            quizId: quiz.id,
            scorePercent,
            correctCount,
            totalCount,
            timeSpentSeconds,
            topicBreakdown: topicBreakdown as unknown as object,
            answers: gradedAnswers as unknown as object,
          },
        });

        await prisma.learningProfile.update({
          where: { userId: user.id },
          data: { totalXp: { increment: 50 + correctCount * 10 } },
        });

        await awardAchievement(user.id, "FIRST_DIAGNOSTIC");

        diagnosticResult = {
          scorePercent,
          correctCount,
          totalCount,
          topicBreakdown,
        };
      }
    }

    const adaptiveSummary = await recalculatePersonalizedLearning(user.id);

    return Response.json({
      ok: true,
      diagnosticResult,
      adaptiveSummary,
    });
  } catch (err) {
    console.error("Onboarding POST error:", err);
    return Response.json(
      { error: "ไม่สามารถบันทึกข้อมูล Onboarding ได้" },
      { status: 500 }
    );
  }
}
