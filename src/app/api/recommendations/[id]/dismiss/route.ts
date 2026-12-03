import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, user } = await requireAuth();
  if (error || !user) return error;

  const { id } = await context.params;

  const existing = await prisma.recommendation.findUnique({ where: { id } });
  if (!existing || existing.userId !== user.id) {
    return Response.json({ error: "ไม่พบคำแนะนำนี้" }, { status: 404 });
  }

  await prisma.recommendation.update({
    where: { id },
    data: { isDismissed: true },
  });

  return Response.json({ ok: true });
}
