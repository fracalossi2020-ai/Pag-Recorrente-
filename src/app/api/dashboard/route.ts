import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const fromParam = searchParams.get("from");
    const toParam = searchParams.get("to");

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const next7Days = new Date(today);
    next7Days.setDate(next7Days.getDate() + 7);

    const dateFilter: any = {};
    if (fromParam || toParam) {
      if (fromParam) dateFilter.gte = new Date(fromParam);
      if (toParam) dateFilter.lte = new Date(toParam + "T23:59:59");
    }

    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const chargeWhere: any = { userId: session.userId, status: { not: "CANCELLED" } };
    if (fromParam || toParam) chargeWhere.dueDate = { ...dateFilter };

    const overdueWhere: any = { userId: session.userId, status: "OVERDUE" };
    if (fromParam || toParam) overdueWhere.dueDate = { ...dateFilter };

    const upcomingWhere: any = {
      userId: session.userId,
      status: "PENDING",
      dueDate: { gte: today, lte: next7Days },
    };
    if (fromParam || toParam) upcomingWhere.dueDate = { ...upcomingWhere.dueDate, ...dateFilter };

    const monthlyWhere: any = {
      userId: session.userId,
      status: { in: ["PAID", "PENDING"] },
      dueDate: { gte: sixMonthsAgo },
    };
    if (fromParam || toParam) monthlyWhere.dueDate = { ...monthlyWhere.dueDate, ...dateFilter };

    const paidWhere: any = { userId: session.userId, status: "PAID" };
    if (fromParam || toParam) paidWhere.paidAt = { ...dateFilter };

    const [
      account,
      customersCount,
      recentCharges,
      overdueCharges,
      overdueCount,
      paidCount,
      overdueCustomers,
      upcomingCharges,
      messageLogs,
      chargesForMonthly,
      pendingCount,
      cancelledCount,
    ] = await Promise.all([
      prisma.account.findUnique({ where: { userId: session.userId } }),
      prisma.customer.count({ where: { userId: session.userId } }),
      prisma.charge.findMany({
        where: chargeWhere,
        include: { customer: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
      prisma.charge.findMany({
        where: overdueWhere,
        include: { customer: { select: { name: true, phone: true } } },
        orderBy: { dueDate: "asc" },
        take: 10,
      }),
      prisma.charge.count({ where: overdueWhere }),
      prisma.charge.count({ where: paidWhere }),
      prisma.customer.findMany({
        where: { userId: session.userId, charges: { some: { status: "OVERDUE" } } },
        select: { id: true, name: true },
      }),
      prisma.charge.findMany({
        where: upcomingWhere,
        include: { customer: { select: { name: true } } },
        orderBy: { dueDate: "asc" },
        take: 5,
      }),
      prisma.messageLog.findMany({
        where: { userId: session.userId },
        orderBy: { createdAt: "desc" },
        take: 30,
      }),
      prisma.charge.findMany({
        where: monthlyWhere,
        select: { value: true, status: true, dueDate: true },
      }),
      prisma.charge.count({ where: { userId: session.userId, status: "PENDING" } }),
      prisma.charge.count({ where: { userId: session.userId, status: "CANCELLED" } }),
    ]);

    let totalFines = 0;
    let totalInterest = 0;
    try {
      const fi = await prisma.charge.aggregate({
        where: { userId: session.userId, status: "OVERDUE" },
        _sum: { fineAmount: true, interestAmount: true },
      });
      totalFines = Number(fi._sum.fineAmount || 0);
      totalInterest = Number(fi._sum.interestAmount || 0);
    } catch (fiErr) {
      console.error("[dashboard] Failed to aggregate fines/interest:", fiErr);
    }

    const totalCharges = paidCount + pendingCount + overdueCount + cancelledCount;
    const overdueRate = totalCharges > 0 ? Math.round((overdueCount / totalCharges) * 100) : 0;
    const avgOverdueDays = overdueCount > 0 ? Math.round(
      overdueCharges.reduce((sum: number, c: any) => {
        const days = Math.floor((today.getTime() - new Date(c.dueDate).getTime()) / (1000 * 60 * 60 * 24));
        return sum + days;
      }, 0) / overdueCount
    ) : 0;

    const chargeIds = messageLogs.filter((l) => l.chargeId).map((l) => l.chargeId!);
    const chargesMap = new Map<string, any>();
    if (chargeIds.length > 0) {
      const charges = await prisma.charge.findMany({
        where: { id: { in: chargeIds } },
        include: { customer: { select: { name: true } } },
      });
      for (const c of charges) chargesMap.set(c.id, c);
    }

    const logsWithCharge = messageLogs.map((l) => ({
      id: l.id,
      type: l.type,
      contactName: l.contactName,
      contactPhone: l.contactPhone,
      message: l.message,
      success: l.success,
      chargeId: l.chargeId,
      createdAt: l.createdAt,
      charge: l.chargeId ? chargesMap.get(l.chargeId) || null : null,
    }));

    const monthNames = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
    const months: { year: number; month: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      months.push({ year: d.getFullYear(), month: d.getMonth() });
    }

    const monthlyRevenue = months.map(({ year, month }) => ({
      month: `${monthNames[month]}/${year}`,
      received: chargesForMonthly
        .filter((c) => c.status === "PAID" && c.dueDate.getFullYear() === year && c.dueDate.getMonth() === month)
        .reduce((sum, c) => sum + Number(c.value), 0),
      pending: chargesForMonthly
        .filter((c) => c.status === "PENDING" && c.dueDate.getFullYear() === year && c.dueDate.getMonth() === month)
        .reduce((sum, c) => sum + Number(c.value), 0),
    }));

    return NextResponse.json({
      account: account || { totalReceived: 0, totalPending: 0, totalOverdue: 0 },
      customersCount,
      overdueCount,
      paidCount,
      overdueCustomers,
      recentCharges: recentCharges.map((c: any) => ({
        id: c.id,
        description: c.description,
        value: Number(c.value),
        dueDate: c.dueDate,
        status: c.status,
        paidAt: c.paidAt,
        fineAmount: c.fineAmount ? Number(c.fineAmount) : null,
        interestAmount: c.interestAmount ? Number(c.interestAmount) : null,
        customer: c.customer,
      })),
      overdueCharges: overdueCharges.map((c: any) => ({
        id: c.id,
        description: c.description,
        value: Number(c.value),
        dueDate: c.dueDate,
        fineAmount: c.fineAmount ? Number(c.fineAmount) : null,
        interestAmount: c.interestAmount ? Number(c.interestAmount) : null,
        customer: c.customer,
      })),
      upcomingCharges,
      messageLogs: logsWithCharge,
      monthlyRevenue,
      chargeStatusCounts: {
        paid: paidCount,
        pending: pendingCount,
        overdue: overdueCount,
        cancelled: cancelledCount,
      },
      totalFinesInterest: { fines: totalFines, interest: totalInterest },
      overdueMetrics: { overdueRate, avgOverdueDays },
    });
  } catch (err) {
    console.error("Dashboard API error:", err);
    return NextResponse.json({ error: "Erro ao carregar dashboard" }, { status: 500 });
  }
}
