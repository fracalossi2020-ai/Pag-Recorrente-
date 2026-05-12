import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const referrals = await prisma.user.findMany({
      where: { referredById: session.userId },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        plan: true,
      },
      orderBy: { createdAt: "desc" },
    });

    const total = referrals.length;
    const proCount = referrals.filter((r) => r.plan === "PRO").length;
    const mediumCount = referrals.filter((r) => r.plan === "MEDIUM").length;

    return NextResponse.json({
      total,
      proCount,
      mediumCount,
      referrals: referrals.map((r) => ({
        id: r.id,
        name: r.name,
        email: r.email,
        plan: r.plan,
        date: r.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    console.error("[affiliate/stats GET] error:", err);
    return NextResponse.json(
      { error: "Erro interno do servidor", detail: String(err) },
      { status: 500 }
    );
  }
}
