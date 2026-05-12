import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendPushToUser } from "@/lib/web-push";
import crypto from "crypto";

function verifyAsaasWebhook(req: Request, body: string): boolean {
  const webhookToken = process.env.ASAAS_WEBHOOK_TOKEN;
  if (!webhookToken) {
    console.error("[asaas-webhook] ASAAS_WEBHOOK_TOKEN not configured");
    return false;
  }
  const signature = req.headers.get("asaas-access-token") || "";
  return signature === webhookToken;
}

export async function POST(req: Request) {
  const rawBody = await req.text();

  if (!verifyAsaasWebhook(req, rawBody)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  try {
    const body = JSON.parse(rawBody);

    const paymentId = body.payment?.id;
    const status = body.payment?.status;

    if (!paymentId) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const charge = await prisma.charge.findUnique({
      where: { asaasPaymentId: paymentId },
      include: { customer: { select: { name: true } } },
    });

    if (!charge) {
      return NextResponse.json({ error: "Charge not found" }, { status: 404 });
    }

    if (status === "RECEIVED" || status === "CONFIRMED" || status === "RECEIVED_IN_CASH") {
      await prisma.$transaction(async (tx) => {
        await tx.charge.update({
          where: { id: charge.id },
          data: {
            status: "PAID",
            paidAt: new Date(),
          },
        });

        await tx.account.update({
          where: { userId: charge.userId },
          data: {
            totalReceived: { increment: charge.value },
            totalPending: { decrement: charge.value },
          },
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

      sendPushToUser(charge.userId, {
        title: "Pagamento recebido!",
        body: `${charge.customer.name} pagou R$ ${Number(charge.value).toFixed(2)} - ${charge.description}`,
        url: "/dashboard",
      }).catch(() => {});
    } else if (status === "OVERDUE") {
      await prisma.$transaction(async (tx) => {
        await tx.charge.update({
          where: { id: charge.id },
          data: { status: "OVERDUE" },
        });

        await tx.account.update({
          where: { userId: charge.userId },
          data: {
            totalPending: { decrement: charge.value },
            totalOverdue: { increment: charge.value },
          },
        });
      });

      sendPushToUser(charge.userId, {
        title: "Cobrança vencida",
        body: `${charge.customer.name} - ${charge.description} venceu`,
        url: "/dashboard",
      }).catch(() => {});
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("Webhook error:", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
