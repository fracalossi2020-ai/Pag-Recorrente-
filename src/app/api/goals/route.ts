import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const year = parseInt(searchParams.get("year") || String(new Date().getFullYear()));
    const month = parseInt(searchParams.get("month") || String(new Date().getMonth() + 1));

    const goal = await prisma.goal.findUnique({
      where: {
        userId_year_month: {
          userId: session.userId,
          year,
          month,
        },
      },
    });

    // Calculate received this month
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 1);

    const receivedAgg = await prisma.charge.aggregate({
      where: {
        userId: session.userId,
        status: "PAID",
        paidAt: { gte: start, lt: end },
      },
      _sum: { value: true },
    });

    const received = Number(receivedAgg._sum.value || 0);
    const target = goal ? Number(goal.target) : 0;

    return NextResponse.json({
      year,
      month,
      target,
      received,
      percentage: target > 0 ? Math.min(100, Math.round((received / target) * 100)) : 0,
      hasGoal: !!goal,
    });
  } catch (err) {
    console.error("[goals GET] error:", err);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const year = parseInt(body.year);
    const month = parseInt(body.month);
    const target = parseFloat(body.target);

    if (!year || !month || !target || target <= 0) {
      return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
    }

    await prisma.goal.upsert({
      where: {
        userId_year_month: {
          userId: session.userId,
          year,
          month,
        },
      },
      update: { target },
      create: {
        userId: session.userId,
        year,
        month,
        target,
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[goals POST] error:", err);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const year = parseInt(searchParams.get("year") || "0");
    const month = parseInt(searchParams.get("month") || "0");

    if (!year || !month) {
      return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
    }

    await prisma.goal.deleteMany({
      where: { userId: session.userId, year, month },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[goals DELETE] error:", err);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
