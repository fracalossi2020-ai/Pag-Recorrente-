import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { sendChargeCreatedEmail } from "@/lib/email";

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

  if (!charge.customer.email) {
    return NextResponse.json({ error: "Cliente não possui email cadastrado" }, { status: 400 });
  }

  try {
    await sendChargeCreatedEmail(charge.customer.email, {
      description: charge.description,
      value: Number(charge.value),
      dueDate: charge.dueDate.toLocaleDateString("pt-BR"),
      customerName: charge.customer.name,
      paymentUrl: `${process.env.NEXT_PUBLIC_APP_URL}/pagar/${charge.id}`,
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Erro ao enviar email" }, { status: 500 });
  }
}
