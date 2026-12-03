import crypto from "crypto";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { prisma } from "@/lib/prisma";

export type UserRole = "STUDENT" | "TEACHER" | "ADMIN";

export interface SessionPayload {
  userId: string;
  email: string;
  role: UserRole;
  fullName: string;
}

const SESSION_COOKIE_NAME = "learnmate_session";

function getSecretKey(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET || "learnmate-dev-secret-change-in-production-2026";
  return new TextEncoder().encode(secret);
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuffer = Buffer.from(keyHex, "hex");
  const derivedBuffer = crypto.scryptSync(password, salt, 64);
  if (keyBuffer.length !== derivedBuffer.length) return false;
  return crypto.timingSafeEqual(keyBuffer, derivedBuffer);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({
    userId: payload.userId,
    email: payload.email,
    role: payload.role,
    fullName: payload.fullName,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      typeof payload.userId === "string" &&
      typeof payload.email === "string" &&
      typeof payload.role === "string" &&
      typeof payload.fullName === "string"
    ) {
      return {
        userId: payload.userId,
        email: payload.email,
        role: payload.role as UserRole,
        fullName: payload.fullName,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function setSessionCookie(payload: SessionPayload): Promise<void> {
  const token = await signSessionToken(payload);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true" || process.env.VERCEL === "1",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getSessionUser(): Promise<{
  id: string;
  email: string;
  fullName: string;
  gradeLevel: string;
  avatarColor: string;
  isActive: boolean;
  role: UserRole;
  onboardingCompleted: boolean;
} | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await verifySessionToken(token);
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    include: {
      role: true,
      learningProfile: {
        select: { onboardingCompleted: true },
      },
    },
  });

  if (!user || !user.isActive) return null;

  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    gradeLevel: user.gradeLevel,
    avatarColor: user.avatarColor,
    isActive: user.isActive,
    role: user.role.name as UserRole,
    onboardingCompleted: user.learningProfile?.onboardingCompleted ?? false,
  };
}

export async function requireAuth(allowedRoles?: UserRole[]) {
  const user = await getSessionUser();
  if (!user) {
    return {
      error: Response.json(
        { error: "กรุณาเข้าสู่ระบบก่อนใช้งาน" },
        { status: 401 }
      ),
      user: null,
    };
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return {
      error: Response.json(
        { error: "คุณไม่มีสิทธิ์เข้าถึงข้อมูลหรือฟังก์ชันนี้" },
        { status: 403 }
      ),
      user: null,
    };
  }
  return { error: null, user };
}
