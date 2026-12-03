import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const patchUserSchema = z.object({
  roleName: z.enum(["STUDENT", "TEACHER", "ADMIN"]).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { error, user } = await requireAuth(["ADMIN"]);
    if (error || !user) return error;

    const { id } = await context.params;
    const body = await request.json();
    const parsed = patchUserSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
    }

    if (id === user.id && parsed.data.isActive === false) {
      return Response.json(
        { error: "ไม่สามารถระงับบัญชีของตนเองได้" },
        { status: 400 }
      );
    }

    let roleId: string | undefined;
    if (parsed.data.roleName) {
      const role = await prisma.role.findUnique({
        where: { name: parsed.data.roleName },
      });
      if (!role) {
        return Response.json({ error: "ไม่พบ Role นี้" }, { status: 404 });
      }
      roleId = role.id;
    }

    const updated = await prisma.user.update({
      where: { id },
      data: {
        ...(roleId ? { roleId } : {}),
        ...(parsed.data.isActive !== undefined
          ? { isActive: parsed.data.isActive }
          : {}),
      },
      include: { role: true },
    });

    return Response.json({
      user: {
        id: updated.id,
        role: updated.role.name,
        isActive: updated.isActive,
      },
    });
  } catch (err) {
    console.error("Admin patch user error:", err);
    return Response.json({ error: "ไม่สามารถอัปเดตผู้ใช้ได้" }, { status: 500 });
  }
}
