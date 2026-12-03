import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, setSessionCookie, UserRole } from "@/lib/auth";

const registerSchema = z.object({
  fullName: z.string().trim().min(2, "กรุณากรอกชื่อ-นามสกุลอย่างน้อย 2 ตัวอักษร"),
  email: z.string().trim().email("รูปแบบอีเมลไม่ถูกต้อง").toLowerCase(),
  password: z.string().min(6, "รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร"),
  gradeLevel: z.string().trim().min(1).default("ม.2"),
  roleName: z.enum(["STUDENT", "TEACHER"]).default("STUDENT"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message ?? "ข้อมูลไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    const { fullName, email, password, gradeLevel, roleName } = parsed.data;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return Response.json(
        { error: "อีเมลนี้ถูกใช้งานในระบบแล้ว" },
        { status: 409 }
      );
    }

    const role = await prisma.role.upsert({
      where: { name: roleName },
      update: {},
      create: {
        name: roleName,
        description:
          roleName === "TEACHER" ? "ผู้สอนและผู้สร้างบทเรียน" : "ผู้เรียนในระบบ LearnMate",
      },
    });

    const avatarColors = ["#4F46E5", "#059669", "#EA580C", "#7C3AED", "#0284C7"];
    const avatarColor = avatarColors[Math.floor(Math.random() * avatarColors.length)];

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: hashPassword(password),
        fullName,
        gradeLevel,
        avatarColor,
        roleId: role.id,
        ...(roleName === "STUDENT"
          ? {
              learningProfile: {
                create: {
                  gradeLevel,
                  preferredSubjects: [],
                  targetTopics: [],
                  strengthTopics: [],
                  weaknessTopics: [],
                  onboardingCompleted: false,
                },
              },
            }
          : {}),
      },
      include: { role: true },
    });

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      role: user.role.name as UserRole,
      fullName: user.fullName,
    });

    return Response.json(
      {
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          gradeLevel: user.gradeLevel,
          role: user.role.name,
          onboardingCompleted: roleName !== "STUDENT",
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Register error:", error);
    return Response.json(
      { error: "เกิดข้อผิดพลาดในการสมัครสมาชิก กรุณาลองใหม่อีกครั้ง" },
      { status: 500 }
    );
  }
}
