import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { chargeId } = await req.json();
  if (!chargeId) {
    return NextResponse.json({ error: "chargeId é obrigatório" }, { status: 400 });
  }

  const charge = await prisma.charge.findFirst({
    where: { id: chargeId, userId: session.userId },
  });
  if (!charge) {
    return NextResponse.json({ error: "Cobrança não encontrada" }, { status: 404 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { googleAccessToken: true },
  });

  if (!user?.googleAccessToken) {
    return NextResponse.json(
      { error: "Conecte sua conta Google nas configurações" },
      { status: 400 }
    );
  }

  const dueDate = charge.dueDate;
  const yyyy = dueDate.getFullYear();
  const mm = String(dueDate.getMonth() + 1).padStart(2, "0");
  const dd = String(dueDate.getDate()).padStart(2, "0");
  const dateStr = `${yyyy}-${mm}-${dd}`;

  const event = {
    summary: charge.description,
    start: { date: dateStr },
    end: { date: dateStr },
    description: `Valor: R$ ${Number(charge.value).toFixed(2)}\nStatus: ${charge.status}`,
  };

  const response = await fetch(
    "https://www.googleapis.com/calendar/v3/calendars/primary/events",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${user.googleAccessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(event),
    }
  );

  if (!response.ok) {
    const error = await response.text();
    return NextResponse.json(
      { error: "Erro ao criar evento no Google Calendar", details: error },
      { status: 500 }
    );
  }

  const created = await response.json();
  return NextResponse.json({ success: true, eventId: created.id });
}
