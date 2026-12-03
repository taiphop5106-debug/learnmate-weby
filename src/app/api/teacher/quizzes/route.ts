import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const createQuizSchema = z.object({
  courseId: z.string().min(1),
  lessonId: z.string().optional(),
  objectiveId: z.string().min(1),
  title: z.string().trim().min(3, "กรุณากรอกชื่อแบบทดสอบ"),
  type: z.enum(["DIAGNOSTIC", "PRE_TEST", "POST_TEST", "PRACTICE"]),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).default("MEDIUM"),
  passingScore: z.number().int().min(10).max(100).default(60),
  questionPrompt: z.string().trim().min(5, "กรุณากรอกคำถาม"),
  options: z.array(z.string().trim().min(1)).min(2, "ต้องมีตัวเลือกอย่างน้อย 2 ข้อ"),
  correctAnswer: z.string().trim().min(1),
  explanation: z.string().trim().min(3).default("ทบทวนหลักการสำคัญจากบทเรียน"),
  hint: z.string().trim().min(3).default("ลองพิจารณาคำสำคัญในโจทย์อีกครั้ง"),
});

export async function POST(request: Request) {
  try {
    const { error, user } = await requireAuth(["TEACHER", "ADMIN"]);
    if (error || !user) return error;

    const body = await request.json();
    const parsed = createQuizSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message ?? "ข้อมูลแบบทดสอบไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    if (!d.options.includes(d.correctAnswer)) {
      return Response.json(
        { error: "คำตอบที่ถูกต้องต้องตรงกับหนึ่งในตัวเลือกที่กำหนด" },
        { status: 400 }
      );
    }

    const quiz = await prisma.quiz.create({
      data: {
        courseId: d.courseId,
        lessonId: d.lessonId || null,
        title: d.title,
        type: d.type,
        difficulty: d.difficulty,
        passingScore: d.passingScore,
        questions: {
          create: {
            objectiveId: d.objectiveId,
            questionType: d.options.length === 2 ? "TRUE_FALSE" : "MULTIPLE_CHOICE",
            prompt: d.questionPrompt,
            options: d.options,
            correctAnswer: d.correctAnswer,
            explanation: d.explanation,
            hint: d.hint,
            difficulty: d.difficulty,
            orderIndex: 1,
          },
        },
      },
      include: { questions: true },
    });

    return Response.json({ quiz }, { status: 201 });
  } catch (err) {
    console.error("Create quiz error:", err);
    return Response.json(
      { error: "ไม่สามารถสร้างแบบทดสอบได้" },
      { status: 500 }
    );
  }
}
