import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { cookies } from "next/headers";

function generateReferralCode(): string {
  return "AFF" + Math.random().toString(36).substring(2, 8).toUpperCase();
}

async function getUserId(): Promise<string | null> {
  try {
    const session = await getSession();
    if (session?.userId) return session.userId;
  } catch (e) {
    console.error("[affiliate] getSession failed:", e);
  }
  // fallback: read cookie directly
  try {
    const store = await cookies();
    const token = store.get("cobrapi_token")?.value;
    if (!token) return null;
    const { jwtVerify } = await import("jose");
    const secret = new TextEncoder().encode(process.env.JWT_SECRET!);
    const { payload } = await jwtVerify(token, secret);
    return (payload as any).userId as string;
  } catch (e) {
    console.error("[affiliate] fallback cookie read failed:", e);
    return null;
  }
}

export async function GET() {
  try {
    const userId = await getUserId();
    if (!userId) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { referralCode: true, referredById: true },
    });

    return NextResponse.json({
      referralCode: user?.referralCode || null,
      hasReferredBy: !!user?.referredById,
    });
  } catch (err) {
    console.error("[affiliate GET] error:", err);
    return NextResponse.json(
      { error: "Erro interno do servidor", detail: String(err) },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const userId = await getUserId();
    if (!userId) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));

    if (body.referralCode) {
      const code = body.referralCode.toString().toUpperCase().trim();
      if (code.length < 3) {
        return NextResponse.json({ error: "Código inválido" }, { status: 400 });
      }

      const existing = await prisma.user.findUnique({
        where: { referralCode: code },
        select: { id: true },
      });

      if (!existing) {
        return NextResponse.json({ error: "Código não encontrado" }, { status: 404 });
      }

      if (existing.id === userId) {
        return NextResponse.json({ error: "Não pode usar seu próprio código" }, { status: 400 });
      }

      const currentUser = await prisma.user.findUnique({
        where: { id: userId },
        select: { referredById: true },
      });

      if (currentUser?.referredById) {
        return NextResponse.json({ error: "Você já usou um código de indicação" }, { status: 400 });
      }

      await prisma.user.update({
        where: { id: userId },
        data: { referredById: existing.id },
      });

      return NextResponse.json({ success: true, message: "Código aplicado com sucesso!" });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { referralCode: true },
    });

    if (user?.referralCode) {
      return NextResponse.json({ referralCode: user.referralCode });
    }

    let code = generateReferralCode();
    let attempts = 0;
    while (attempts < 10) {
      const exists = await prisma.user.findUnique({
        where: { referralCode: code },
        select: { id: true },
      });
      if (!exists) break;
      code = generateReferralCode();
      attempts++;
    }

    await prisma.user.update({
      where: { id: userId },
      data: { referralCode: code },
    });

    return NextResponse.json({ referralCode: code });
  } catch (err) {
    console.error("[affiliate POST] error:", err);
    return NextResponse.json(
      { error: "Erro interno do servidor", detail: String(err) },
      { status: 500 }
    );
  }
}
