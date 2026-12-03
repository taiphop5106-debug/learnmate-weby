import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const { error, user } = await requireAuth(["ADMIN"]);
  if (error || !user) return error;

  const [users, courses, totalAttempts, totalAiChats] = await Promise.all([
    prisma.user.findMany({
      include: {
        role: true,
        learningProfile: {
          select: { totalXp: true, onboardingCompleted: true },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.course.findMany({
      include: {
        creator: { select: { fullName: true } },
        _count: { select: { units: true, quizzes: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.quizAttempt.count(),
    prisma.aIConversation.count(),
  ]);

  return Response.json({
    users: users.map((u) => ({
      id: u.id,
      email: u.email,
      fullName: u.fullName,
      gradeLevel: u.gradeLevel,
      role: u.role.name,
      isActive: u.isActive,
      totalXp: u.learningProfile?.totalXp ?? 0,
      onboardingCompleted: u.learningProfile?.onboardingCompleted ?? false,
      createdAt: u.createdAt,
    })),
    courses,
    systemStats: {
      totalUsers: users.length,
      totalCourses: courses.length,
      totalAttempts,
      totalAiChats,
      aiMode:
        process.env.GEMINI_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim()
          ? "External LLM Connected"
          : "Built-in Thai Socratic Engine",
    },
  });
}
