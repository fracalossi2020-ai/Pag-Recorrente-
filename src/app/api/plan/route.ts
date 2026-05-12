import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { PLAN_LIMITS } from "@/lib/plans";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { plan: true },
  });

  if (!user) {
    return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 });
  }

  const plan = user.plan as keyof typeof PLAN_LIMITS;
  const limits = PLAN_LIMITS[plan];

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [customerCount, chargesThisMonth, scheduledCount] = await Promise.all([
    prisma.customer.count({ where: { userId: session.userId } }),
    prisma.charge.count({
      where: {
        userId: session.userId,
        createdAt: { gte: startOfMonth },
      },
    }),
    prisma.scheduledMessage.count({
      where: {
        userId: session.userId,
        status: "PENDING",
      },
    }),
  ]);

  return NextResponse.json({
    plan,
    usage: {
      customerCount,
      chargesThisMonth,
      scheduledCount,
    },
    limits,
  });
}
