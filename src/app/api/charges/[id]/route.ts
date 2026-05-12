import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { sendPaymentConfirmedEmail } from "@/lib/email";
import { sendPushToUser } from "@/lib/web-push";

const chargeUpdateSchema = z.object({
  description: z.string().min(1).max(200).optional(),
  value: z.number().positive().max(9999999).optional(),
  dueDate: z.string().optional(),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, context: RouteContext) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await req.json();

  const charge = await prisma.charge.findFirst({
    where: { id, userId: session.userId },
    include: { customer: { select: { name: true, email: true } } },
  });
  if (!charge) {
    return NextResponse.json({ error: "Cobrança não encontrada" }, { status: 404 });
  }

  if (body.status === "PAID" && charge.status !== "PAID") {
    await prisma.$transaction(async (tx) => {
      const previousStatus = charge.status;

      await tx.charge.update({
        where: { id },
        data: {
          status: "PAID",
          paidAt: new Date(),
        },
      });

      await tx.account.upsert({
        where: { userId: charge.userId },
        update: {
          totalReceived: { increment: charge.value },
          ...(previousStatus === "PENDING" ? { totalPending: { decrement: charge.value } } : {}),
          ...(previousStatus === "OVERDUE" ? { totalOverdue: { decrement: charge.value } } : {}),
        },
        create: { userId: charge.userId },
      });

      if (charge.recurrence === "MONTHLY") {
        const nextDueDate = new Date(charge.dueDate);
        nextDueDate.setMonth(nextDueDate.getMonth() + 1);
        await tx.charge.create({
          data: {
            customerId: charge.customerId,
            userId: charge.userId,
            description: charge.description,
            value: charge.value,
            status: "PENDING",
            recurrence: "MONTHLY",
            dueDate: nextDueDate,
          },
        });
        await tx.account.update({
          where: { userId: charge.userId },
          data: { totalPending: { increment: charge.value } },
        });
      }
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

    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: "Status inválido" }, { status: 400 });
}

export async function PUT(req: Request, context: RouteContext) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { id } = await context.params;

  const charge = await prisma.charge.findFirst({
    where: { id, userId: session.userId },
  });
  if (!charge) {
    return NextResponse.json({ error: "Cobrança não encontrada" }, { status: 404 });
  }

  try {
    const body = chargeUpdateSchema.parse(await req.json());

    const updated = await prisma.charge.update({
      where: { id },
      data: {
        ...(body.description && { description: body.description }),
        ...(body.value && { value: body.value }),
        ...(body.dueDate && { dueDate: new Date(body.dueDate + "T12:00:00") }),
      },
    });

    return NextResponse.json(updated);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues }, { status: 400 });
    }
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}

export async function DELETE(req: Request, context: RouteContext) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { id } = await context.params;

  const charge = await prisma.charge.findFirst({
    where: { id, userId: session.userId },
  });
  if (!charge) {
    return NextResponse.json({ error: "Cobrança não encontrada" }, { status: 404 });
  }

  await prisma.$transaction(async (tx) => {
    await tx.charge.update({
      where: { id },
      data: { status: "CANCELLED" },
    });

    if (charge.status === "PENDING") {
      await tx.account.update({
        where: { userId: charge.userId },
        data: { totalPending: { decrement: charge.value } },
      });
    } else if (charge.status === "OVERDUE") {
      await tx.account.update({
        where: { userId: charge.userId },
        data: { totalOverdue: { decrement: charge.value } },
      });
    }
  });

  return NextResponse.json({ success: true });
}
