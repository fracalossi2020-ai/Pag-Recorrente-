import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sendPasswordResetEmail } from "@/lib/email";

const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const data = forgotPasswordSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { email: data.email },
    });

    if (user) {
      const token = crypto.randomUUID();
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

      await prisma.passwordReset.create({
        data: {
          userId: user.id,
          token,
          expiresAt,
        },
      });

      const { origin } = new URL(req.url);
      const resetUrl = `${origin}/reset-password?token=${token}`;

      await sendPasswordResetEmail(user.email, resetUrl).catch((err) => {
        console.error("[Forgot Password] Failed to send email:", err);
      });
    }

    return NextResponse.json({ message: "ok" });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues }, { status: 400 });
    }
    console.error("[Forgot Password] Error:", err);
    return NextResponse.json({ message: "ok" });
  }
}
