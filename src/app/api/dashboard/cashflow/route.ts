import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const charges = await prisma.charge.findMany({
    where: {
      userId: session.userId,
      status: { in: ["PENDING", "OVERDUE"] },
    },
    select: { value: true, dueDate: true },
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const weeks: { week: string; startDate: string; amount: number; charges: number }[] = [];

  for (let i = 0; i < 12; i++) {
    const weekStart = new Date(today);
    weekStart.setDate(weekStart.getDate() + i * 7);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);
    weekEnd.setHours(23, 59, 59, 999);

    const dd = String(weekStart.getDate()).padStart(2, "0");
    const mm = String(weekStart.getMonth() + 1).padStart(2, "0");

    weeks.push({
      week: `Semana ${i + 1}`,
      startDate: `${dd}/${mm}`,
      amount: 0,
      charges: 0,
    });

    for (const charge of charges) {
      const dueDate = new Date(charge.dueDate);
      dueDate.setHours(0, 0, 0, 0);
      if (dueDate >= weekStart && dueDate <= weekEnd) {
        weeks[i].amount += Number(charge.value);
        weeks[i].charges += 1;
      }
    }
  }

  return NextResponse.json(weeks);
}
