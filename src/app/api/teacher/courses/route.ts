import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const createCourseSchema = z.object({
  title: z.string().trim().min(3, "กรุณากรอกชื่อรายวิชาอย่างน้อย 3 ตัวอักษร"),
  description: z.string().trim().min(10, "กรุณากรอกคำอธิบายรายวิชาอย่างน้อย 10 ตัวอักษร"),
  subject: z.string().trim().min(2),
  gradeLevel: z.string().trim().min(1),
  unitTitle: z.string().trim().min(2).default("หน่วยการเรียนรู้ที่ 1"),
  objectiveCode: z.string().trim().min(2).default("OBJ-1"),
  objectiveTitle: z.string().trim().min(2, "กรุณากรอกหัวข้อจุดประสงค์การเรียนรู้"),
});

export async function POST(request: Request) {
  try {
    const { error, user } = await requireAuth(["TEACHER", "ADMIN"]);
    if (error || !user) return error;

    const body = await request.json();
    const parsed = createCourseSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message ?? "ข้อมูลรายวิชาไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    const {
      title,
      description,
      subject,
      gradeLevel,
      unitTitle,
      objectiveCode,
      objectiveTitle,
    } = parsed.data;

    const slug = `${subject}-${Date.now()}`
      .toLowerCase()
      .replace(/[^a-z0-9ก-๙-]+/g, "-");

    const course = await prisma.course.create({
      data: {
        title,
        slug,
        description,
        subject,
        gradeLevel,
        thumbnailUrl: "/images/lessons/math-equation.svg",
        accentColor: "#4F46E5",
        creatorId: user.id,
        units: {
          create: {
            title: unitTitle,
            orderIndex: 1,
          },
        },
        objectives: {
          create: {
            code: objectiveCode,
            title: objectiveTitle,
            description: objectiveTitle,
          },
        },
      },
      include: {
        units: true,
        objectives: true,
      },
    });

    return Response.json({ course }, { status: 201 });
  } catch (err) {
    console.error("Create course error:", err);
    return Response.json(
      { error: "ไม่สามารถสร้างรายวิชาได้" },
      { status: 500 }
    );
  }
}
