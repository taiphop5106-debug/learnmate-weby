import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return Response.json({ user: null }, { status: 401 });
  }

  const profile = await prisma.learningProfile.findUnique({
    where: { userId: sessionUser.id },
  });

  const externalAiConfigured = Boolean(
    process.env.GEMINI_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim()
  );

  return Response.json({
    user: sessionUser,
    profile,
    aiEngineMode: externalAiConfigured
      ? process.env.GEMINI_API_KEY?.trim()
        ? "Gemini LLM API"
        : "OpenAI LLM API"
      : "Built-in Thai Socratic Engine",
  });
}
