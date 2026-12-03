import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { awardAchievement } from "@/lib/adaptive-engine";
import { generateTutorResponse } from "@/lib/ai-tutor";

const chatSchema = z.object({
  lessonId: z.string().min(1),
  message: z.string().trim().min(1, "กรุณาพิมพ์คำถามก่อนส่ง").max(1500),
  difficultyMode: z.enum(["SIMPLE", "STANDARD", "DEEP"]).default("STANDARD"),
  isPracticeActive: z.boolean().default(false),
  activeQuestionId: z.string().optional(),
  selectedAnswer: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const { error, user } = await requireAuth();
    if (error || !user) return error;

    const body = await request.json();
    const parsed = chatSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message ?? "ข้อมูลแชทไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    const {
      lessonId,
      message,
      difficultyMode,
      isPracticeActive,
      activeQuestionId,
      selectedAnswer,
    } = parsed.data;

    const [lesson, profile, activeQuestion] = await Promise.all([
      prisma.lesson.findUnique({
        where: { id: lessonId },
        include: { objective: true },
      }),
      prisma.learningProfile.findUnique({ where: { userId: user.id } }),
      activeQuestionId
        ? prisma.question.findUnique({ where: { id: activeQuestionId } })
        : Promise.resolve(null),
    ]);

    if (!lesson) {
      return Response.json({ error: "ไม่พบบทเรียนที่อนุญาต" }, { status: 404 });
    }

    let conversation = await prisma.aIConversation.findFirst({
      where: { userId: user.id, lessonId },
      orderBy: { updatedAt: "desc" },
    });

    const existingMessages = Array.isArray(conversation?.messages)
      ? (conversation.messages as unknown as {
          id: string;
          role: "user" | "assistant";
          content: string;
          mode?: string;
          timestamp: string;
        }[])
      : [];

    const existingMisconceptions = Array.isArray(
      conversation?.detectedMisconceptions
    )
      ? (conversation.detectedMisconceptions as unknown as string[])
      : [];

    const weaknessTopics = Array.isArray(profile?.weaknessTopics)
      ? (profile.weaknessTopics as unknown as { title: string }[]).map(
          (w) => w.title
        )
      : [];

    const tutorRes = await generateTutorResponse(message, {
      studentName: user.fullName,
      gradeLevel: user.gradeLevel,
      lessonTitle: lesson.title,
      lessonSummary: lesson.summary,
      lessonContent: lesson.contentMarkdown,
      everydayExample: lesson.everydayExample,
      objectiveTitle: lesson.objective.title,
      weaknessTopics,
      difficultyMode,
      isPracticeActive: Boolean(isPracticeActive && activeQuestion),
      activeQuestion: activeQuestion
        ? {
            prompt: activeQuestion.prompt,
            options: Array.isArray(activeQuestion.options)
              ? (activeQuestion.options as string[])
              : [],
            hint: activeQuestion.hint,
            selectedAnswer,
            correctAnswer: activeQuestion.correctAnswer,
          }
        : null,
      history: existingMessages.map((m) => ({
        role: m.role,
        content: m.content,
      })),
    });

    const now = new Date().toISOString();
    const updatedMessages = [
      ...existingMessages,
      {
        id: `u-${Date.now()}`,
        role: "user" as const,
        content: message,
        timestamp: now,
      },
      {
        id: `a-${Date.now() + 1}`,
        role: "assistant" as const,
        content: tutorRes.reply,
        mode: difficultyMode,
        timestamp: now,
      },
    ];

    const updatedMisconceptions = tutorRes.detectedMisconception
      ? Array.from(
          new Set([...existingMisconceptions, tutorRes.detectedMisconception])
        )
      : existingMisconceptions;

    if (conversation) {
      conversation = await prisma.aIConversation.update({
        where: { id: conversation.id },
        data: {
          difficultyMode,
          quizId: activeQuestion?.quizId ?? conversation.quizId,
          messages: updatedMessages as unknown as object,
          detectedMisconceptions: updatedMisconceptions as unknown as object,
        },
      });
    } else {
      conversation = await prisma.aIConversation.create({
        data: {
          userId: user.id,
          lessonId,
          quizId: activeQuestion?.quizId ?? null,
          difficultyMode,
          messages: updatedMessages as unknown as object,
          detectedMisconceptions: updatedMisconceptions as unknown as object,
        },
      });
    }

    await awardAchievement(user.id, "SOCRATIC_THINKER");

    return Response.json({
      reply: tutorRes.reply,
      provider: tutorRes.provider,
      detectedMisconception: tutorRes.detectedMisconception,
      conversationId: conversation.id,
      messages: updatedMessages,
      detectedMisconceptions: updatedMisconceptions,
    });
  } catch (err) {
    console.error("AI Tutor chat error:", err);
    return Response.json(
      { error: "AI Tutor ขัดข้องชั่วคราว กรุณาลองใหม่" },
      { status: 500 }
    );
  }
}
