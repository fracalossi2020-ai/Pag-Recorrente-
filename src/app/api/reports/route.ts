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
    const from = searchParams.get("from");
    const to = searchParams.get("to");

    const dateFilter: any = {};
    if (from) dateFilter.gte = new Date(from);
    if (to) dateFilter.lte = new Date(to + "T23:59:59");

    // All charges in period
    const charges = await prisma.charge.findMany({
      where: {
        userId: session.userId,
        ...(Object.keys(dateFilter).length > 0 ? { createdAt: dateFilter } : {}),
      },
      include: { customer: { select: { name: true } } },
    });

    const totalCharges = charges.length;
    const paidCount = charges.filter((c) => c.status === "PAID").length;
    const pendingCount = charges.filter((c) => c.status === "PENDING").length;
    const overdueCount = charges.filter((c) => c.status === "OVERDUE").length;
    const conversionRate = totalCharges > 0 ? Math.round((paidCount / totalCharges) * 100) : 0;

    // Revenue forecast (next 30/60/90 days)
    const now = new Date();
    const forecast = [30, 60, 90].map((days) => {
      const end = new Date();
      end.setDate(now.getDate() + days);
      const value = charges
        .filter((c) => c.status === "PENDING" && c.dueDate <= end && c.dueDate >= now)
        .reduce((sum, c) => sum + Number(c.value), 0);
      return { days, value };
    });

    // Aging report (overdue days)
    const overdueCharges = charges.filter((c) => c.status === "OVERDUE");
    const aging = {
      _1_30: overdueCharges.filter((c) => {
        const d = Math.floor((now.getTime() - c.dueDate.getTime()) / (1000 * 60 * 60 * 24));
        return d >= 1 && d <= 30;
      }),
      _31_60: overdueCharges.filter((c) => {
        const d = Math.floor((now.getTime() - c.dueDate.getTime()) / (1000 * 60 * 60 * 24));
        return d >= 31 && d <= 60;
      }),
      _61_90: overdueCharges.filter((c) => {
        const d = Math.floor((now.getTime() - c.dueDate.getTime()) / (1000 * 60 * 60 * 24));
        return d >= 61 && d <= 90;
      }),
      _90_plus: overdueCharges.filter((c) => {
        const d = Math.floor((now.getTime() - c.dueDate.getTime()) / (1000 * 60 * 60 * 24));
        return d > 90;
      }),
    };

    // Top debtors
    const customerDebt = new Map<string, { name: string; total: number; count: number }>();
    for (const c of overdueCharges) {
      const existing = customerDebt.get(c.customerId);
      if (existing) {
        existing.total += Number(c.value);
        existing.count++;
      } else {
        customerDebt.set(c.customerId, {
          name: c.customer.name,
          total: Number(c.value),
          count: 1,
        });
      }
    }
    const topDebtors = Array.from(customerDebt.entries())
      .map(([id, data]) => ({ id, ...data }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 10);

    return NextResponse.json({
      summary: {
        totalCharges,
        paidCount,
        pendingCount,
        overdueCount,
        conversionRate,
        totalValue: charges.reduce((s, c) => s + Number(c.value), 0),
        receivedValue: charges.filter((c) => c.status === "PAID").reduce((s, c) => s + Number(c.value), 0),
        pendingValue: charges.filter((c) => c.status === "PENDING").reduce((s, c) => s + Number(c.value), 0),
        overdueValue: overdueCharges.reduce((s, c) => s + Number(c.value), 0),
      },
      forecast,
      aging: {
        _1_30: { count: aging._1_30.length, value: aging._1_30.reduce((s, c) => s + Number(c.value), 0) },
        _31_60: { count: aging._31_60.length, value: aging._31_60.reduce((s, c) => s + Number(c.value), 0) },
        _61_90: { count: aging._61_90.length, value: aging._61_90.reduce((s, c) => s + Number(c.value), 0) },
        _90_plus: { count: aging._90_plus.length, value: aging._90_plus.reduce((s, c) => s + Number(c.value), 0) },
      },
      topDebtors,
    });
  } catch (err) {
    console.error("[reports GET] error:", err);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
