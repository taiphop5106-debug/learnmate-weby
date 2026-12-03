import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recalculatePersonalizedLearning } from "@/lib/adaptive-engine";

export async function GET() {
  const { error, user } = await requireAuth();
  if (error || !user) return error;

  const [profile, recommendations, userAchievements, adaptive] =
    await Promise.all([
      prisma.learningProfile.findUnique({ where: { userId: user.id } }),
      prisma.recommendation.findMany({
        where: { userId: user.id, isDismissed: false },
        orderBy: { priority: "asc" },
        include: {
          lesson: {
            select: {
              id: true,
              title: true,
              difficulty: true,
              estimatedMinutes: true,
              isRemedial: true,
            },
          },
        },
      }),
      prisma.userAchievement.findMany({
        where: { userId: user.id },
        include: { achievement: true },
        orderBy: { earnedAt: "desc" },
      }),
      recalculatePersonalizedLearning(user.id),
    ]);

  return Response.json({
    profile,
    recommendations,
    achievements: userAchievements.map((ua) => ({
      ...ua.achievement,
      earnedAt: ua.earnedAt,
    })),
    adaptive,
  });
}
