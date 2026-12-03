import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  awardAchievement,
  recalculatePersonalizedLearning,
  TopicScore,
} from "@/lib/adaptive-engine";

const submitSchema = z.object({
  answers: z.record(z.string(), z.string()),
  timeSpentSeconds: z.number().int().min(1).default(60),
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
    const parsed = submitSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: "รูปแบบคำตอบไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    const quiz = await prisma.quiz.findUnique({
      where: { id },
      include: {
        questions: {
          orderBy: { orderIndex: "asc" },
          include: { objective: true },
        },
        lesson: true,
      },
    });

    if (!quiz) {
      return Response.json({ error: "ไม่พบแบบทดสอบนี้" }, { status: 404 });
    }

    if (quiz.questions.length === 0) {
      return Response.json(
        { error: "แบบทดสอบนี้ยังไม่มีคำถาม" },
        { status: 400 }
      );
    }

    const topicMap = new Map<
      string,
      { objectiveId: string; code: string; title: string; correct: number; total: number }
    >();

    let correctCount = 0;
    const detailedResults = quiz.questions.map((q) => {
      const selected = (parsed.data.answers[q.id] ?? "").trim();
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
        prompt: q.prompt,
        selectedAnswer: selected,
        correctAnswer: q.correctAnswer,
        isCorrect,
        explanation: q.explanation,
        objectiveTitle: q.objective.title,
      };
    });

    const totalCount = quiz.questions.length;
    const scorePercent = Math.round((correctCount / totalCount) * 100);
    const passed = scorePercent >= quiz.passingScore;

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

    const attempt = await prisma.quizAttempt.create({
      data: {
        userId: user.id,
        quizId: quiz.id,
        scorePercent,
        correctCount,
        totalCount,
        timeSpentSeconds: parsed.data.timeSpentSeconds,
        topicBreakdown: topicBreakdown as unknown as object,
        answers: detailedResults.map((r) => ({
          questionId: r.questionId,
          selectedAnswer: r.selectedAnswer,
          isCorrect: r.isCorrect,
        })) as unknown as object,
      },
    });

    // Update LearningProgress if tied to a lesson
    if (quiz.lessonId) {
      const existingProgress = await prisma.learningProgress.findUnique({
        where: {
          userId_lessonId: { userId: user.id, lessonId: quiz.lessonId },
        },
      });

      const updateData: {
        preTestScore?: number;
        postTestScore?: number;
        masteryScore?: number;
        status?: string;
        completionPercent?: number;
        timeSpentSeconds: { increment: number };
        lastStudiedAt: Date;
      } = {
        timeSpentSeconds: { increment: parsed.data.timeSpentSeconds },
        lastStudiedAt: new Date(),
      };

      if (quiz.type === "PRE_TEST") {
        updateData.preTestScore = scorePercent;
        updateData.status =
          existingProgress?.status === "COMPLETED" ? "COMPLETED" : "IN_PROGRESS";
        updateData.completionPercent = Math.max(
          existingProgress?.completionPercent ?? 0,
          30
        );
      } else if (quiz.type === "POST_TEST") {
        updateData.postTestScore = scorePercent;
        updateData.masteryScore = scorePercent;
        updateData.status = scorePercent >= 60 ? "COMPLETED" : "NEEDS_REVIEW";
        updateData.completionPercent = scorePercent >= 60 ? 100 : 80;
      } else if (quiz.type === "PRACTICE") {
        updateData.masteryScore = Math.max(
          existingProgress?.masteryScore ?? 0,
          scorePercent
        );
        updateData.completionPercent = Math.max(
          existingProgress?.completionPercent ?? 0,
          75
        );
        updateData.status =
          existingProgress?.status === "COMPLETED"
            ? "COMPLETED"
            : scorePercent < 60
            ? "NEEDS_REVIEW"
            : "IN_PROGRESS";
      }

      await prisma.learningProgress.upsert({
        where: {
          userId_lessonId: { userId: user.id, lessonId: quiz.lessonId },
        },
        update: updateData,
        create: {
          userId: user.id,
          lessonId: quiz.lessonId,
          status:
            quiz.type === "POST_TEST" && scorePercent >= 60
              ? "COMPLETED"
              : quiz.type === "POST_TEST"
              ? "NEEDS_REVIEW"
              : "IN_PROGRESS",
          completionPercent:
            quiz.type === "POST_TEST" && scorePercent >= 60 ? 100 : 40,
          timeSpentSeconds: parsed.data.timeSpentSeconds,
          preTestScore: quiz.type === "PRE_TEST" ? scorePercent : null,
          postTestScore: quiz.type === "POST_TEST" ? scorePercent : null,
          masteryScore: quiz.type === "PRE_TEST" ? 20 : scorePercent,
        },
      });

      // Check achievements
      if (quiz.type === "POST_TEST" && passed) {
        await awardAchievement(user.id, "FIRST_LESSON");
        const preScore = existingProgress?.preTestScore;
        if (preScore !== null && preScore !== undefined && scorePercent - preScore >= 20) {
          await awardAchievement(user.id, "GROWTH_MASTER");
        }
        if (quiz.difficulty === "HARD" || quiz.lesson?.difficulty === "ADVANCED") {
          await awardAchievement(user.id, "CHALLENGE_ACCEPTED");
        }
      }
    }

    if (quiz.type === "DIAGNOSTIC") {
      await awardAchievement(user.id, "FIRST_DIAGNOSTIC");
    }

    // Add XP
    const earnedXp = 20 + correctCount * 10 + (passed ? 25 : 0);
    await prisma.learningProfile.updateMany({
      where: { userId: user.id },
      data: { totalXp: { increment: earnedXp } },
    });

    const adaptiveSummary = await recalculatePersonalizedLearning(user.id);

    let nextActionAdvice = "";
    if (scorePercent < 60) {
      nextActionAdvice =
        "คะแนนยังไม่ถึงเกณฑ์ 60% ระบบได้แนะนำบทเรียนซ่อมเสริมและปรับแบบฝึกหัดเป็นระดับพื้นฐานให้คุณแล้ว";
    } else if (scorePercent >= 85) {
      nextActionAdvice =
        "ยอดเยี่ยมมาก! คุณเข้าใจหัวข้อนี้ดีเยี่ยม ระบบได้ปลดล็อกและแนะนำโจทย์ระดับท้าทายให้แล้ว";
    } else {
      nextActionAdvice =
        "ผ่านเกณฑ์มาตรฐานแล้ว! แนะนำทบทวนจุดที่ตอบผิดเล็กน้อยและก้าวสู่บทเรียนถัดไป";
    }

    return Response.json({
      attemptId: attempt.id,
      scorePercent,
      correctCount,
      totalCount,
      passed,
      earnedXp,
      topicBreakdown,
      detailedResults,
      nextActionAdvice,
      adaptiveSummary,
    });
  } catch (err) {
    console.error("Quiz submit error:", err);
    return Response.json(
      { error: "ไม่สามารถส่งคำตอบได้ กรุณาลองใหม่" },
      { status: 500 }
    );
  }
}
