import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const patchCourseSchema = z.object({
  isPublished: z.boolean(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { error, user } = await requireAuth(["ADMIN", "TEACHER"]);
    if (error || !user) return error;

    const { id } = await context.params;
    const body = await request.json();
    const parsed = patchCourseSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
    }

    const course = await prisma.course.update({
      where: { id },
      data: { isPublished: parsed.data.isPublished },
    });

    return Response.json({ course });
  } catch (err) {
    console.error("Patch course error:", err);
    return Response.json({ error: "ไม่สามารถอัปเดตรายวิชาได้" }, { status: 500 });
  }
}
