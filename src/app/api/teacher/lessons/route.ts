import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const createLessonSchema = z.object({
  unitId: z.string().min(1),
  objectiveId: z.string().min(1),
  title: z.string().trim().min(3, "กรุณากรอกชื่อบทเรียน"),
  summary: z.string().trim().min(5, "กรุณากรอกสรุปบทเรียน"),
  difficulty: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).default("INTERMEDIATE"),
  contentMarkdown: z.string().trim().min(10, "กรุณากรอกเนื้อหาบทเรียน"),
  everydayExample: z.string().trim().optional(),
  estimatedMinutes: z.number().int().min(1).max(180).default(15),
  isRemedial: z.boolean().default(false),
});

export async function POST(request: Request) {
  try {
    const { error, user } = await requireAuth(["TEACHER", "ADMIN"]);
    if (error || !user) return error;

    const body = await request.json();
    const parsed = createLessonSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message ?? "ข้อมูลบทเรียนไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    const existingCount = await prisma.lesson.count({
      where: { unitId: parsed.data.unitId },
    });

    const lesson = await prisma.lesson.create({
      data: {
        ...parsed.data,
        orderIndex: existingCount + 1,
        imageUrl: "/images/lessons/math-equation.svg",
      },
    });

    return Response.json({ lesson }, { status: 201 });
  } catch (err) {
    console.error("Create lesson error:", err);
    return Response.json(
      { error: "ไม่สามารถสร้างบทเรียนได้" },
      { status: 500 }
    );
  }
}
