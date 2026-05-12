import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { sendSMS } from "@/lib/sms";
import { sendPaymentConfirmedEmail } from "@/lib/email";
import { sendPushToUser } from "@/lib/web-push";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(req: Request, context: RouteContext) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    const amount = parseFloat(body.amount);
    const method = body.method || "other";
    const notes = body.notes || "";

    if (!amount || amount <= 0) {
      return NextResponse.json({ error: "Valor inválido" }, { status: 400 });
    }

    const charge = await prisma.charge.findFirst({
      where: { id, userId: session.userId },
      include: { customer: true, partials: true },
    });

    if (!charge) {
      return NextResponse.json({ error: "Cobrança não encontrada" }, { status: 404 });
    }

    const totalPaid = charge.partials.reduce((sum, p) => sum + Number(p.amount), 0);
    const remaining = Number(charge.value) - totalPaid;

    if (amount > remaining) {
      return NextResponse.json(
        { error: `Valor excede o saldo devedor de ${remaining.toFixed(2)}` },
        { status: 400 }
      );
    }

    await prisma.paymentPartial.create({
      data: {
        chargeId: id,
        amount,
        method,
        notes,
      },
    });

    const newTotalPaid = totalPaid + amount;
    const isFullyPaid = newTotalPaid >= Number(charge.value);

    if (isFullyPaid) {
      await prisma.$transaction(async (tx) => {
        await tx.charge.update({
          where: { id },
          data: { status: "PAID", paidAt: new Date() },
        });

        await tx.account.upsert({
          where: { userId: charge.userId },
          update: {
            totalReceived: { increment: charge.value },
            ...(charge.status === "PENDING"
              ? { totalPending: { decrement: charge.value } }
              : charge.status === "OVERDUE"
              ? { totalOverdue: { decrement: charge.value } }
              : {}),
          },
          create: { userId: charge.userId },
        });
      });

      if (charge.customer.email) {
        sendPaymentConfirmedEmail(charge.customer.email, {
          description: charge.description,
          value: Number(charge.value),
          dueDate: charge.dueDate.toLocaleDateString("pt-BR"),
          customerName: charge.customer.name,
          paidAt: new Date().toLocaleDateString("pt-BR"),
        }).catch(() => {});
      }

      sendPushToUser(charge.userId, {
        title: "Pagamento Confirmado",
        body: `${charge.description} - ${charge.customer.name}: R$ ${Number(charge.value).toFixed(2)}`,
        url: "/cobrancas",
      }).catch(() => {});
    }

    return NextResponse.json({
      success: true,
      isFullyPaid,
      totalPaid: newTotalPaid,
      remaining: Number(charge.value) - newTotalPaid,
    });
  } catch (err) {
    console.error("[charges/partial POST] error:", err);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}

export async function GET(req: Request, context: RouteContext) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const { id } = await context.params;

    const charge = await prisma.charge.findFirst({
      where: { id, userId: session.userId },
      include: { partials: { orderBy: { paidAt: "desc" } } },
    });

    if (!charge) {
      return NextResponse.json({ error: "Cobrança não encontrada" }, { status: 404 });
    }

    const totalPaid = charge.partials.reduce((sum, p) => sum + Number(p.amount), 0);

    return NextResponse.json({
      value: Number(charge.value),
      totalPaid,
      remaining: Number(charge.value) - totalPaid,
      partials: charge.partials.map((p) => ({
        id: p.id,
        amount: Number(p.amount),
        paidAt: p.paidAt.toISOString(),
        method: p.method,
        notes: p.notes,
      })),
    });
  } catch (err) {
    console.error("[charges/partial GET] error:", err);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
