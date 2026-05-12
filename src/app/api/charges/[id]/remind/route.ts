import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { sendTextMessage } from "@/lib/evolution-api";
import { buildChargeMessage } from "@/lib/whatsapp";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(req: Request, context: RouteContext) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { id } = await context.params;

  const charge = await prisma.charge.findFirst({
    where: { id, userId: session.userId },
    include: { customer: true },
  });
  if (!charge) {
    return NextResponse.json({ error: "Cobrança não encontrada" }, { status: 404 });
  }

  const waSession = await prisma.whatsAppSession.findUnique({
    where: { userId: session.userId },
  });

  if (!waSession || waSession.status !== "CONNECTED") {
    return NextResponse.json(
      { error: "WhatsApp não conectado. Conecte na página 'Conectar WhatsApp'." },
      { status: 400 }
    );
  }

  const user = await prisma.user.findUnique({ where: { id: session.userId } });

  const paymentUrl = `${process.env.NEXT_PUBLIC_APP_URL}/pagar/${charge.id}`;
  const message = buildChargeMessage({
    customerName: charge.customer.name,
    value: Number(charge.value),
    dueDate: charge.dueDate.toLocaleDateString("pt-BR"),
    description: charge.description,
    paymentUrl,
    pixKey: user?.pixKey || "",
    pixKeyType: user?.pixKeyType || "",
    receiverName: user?.name || "",
  });

  try {
    await sendTextMessage(waSession.instanceName, charge.customer.phone, message);

    await prisma.charge.update({
      where: { id },
      data: { lastReminderAt: new Date() },
    });

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    console.error("Erro WhatsApp:", err);
    return NextResponse.json(
      { error: "Erro ao enviar mensagem" },
      { status: 500 }
    );
  }
}
