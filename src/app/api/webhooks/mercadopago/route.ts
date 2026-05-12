import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getPaymentStatus } from "@/lib/mercadopago";

export async function POST(req: Request) {
  const mpWebhookSecret = process.env.MP_WEBHOOK_SECRET;
  if (mpWebhookSecret) {
    const signature = req.headers.get("x-signature");
    if (!signature) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }
  }

  try {
    const body = await req.json();

    const mpPaymentId = body.data?.id;
    if (!mpPaymentId) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const charge = await prisma.charge.findUnique({
      where: { asaasPaymentId: String(mpPaymentId) },
      include: { user: true },
    });

    if (!charge) {
      return NextResponse.json({ error: "Charge not found" }, { status: 404 });
    }

    const user = charge.user;
    if (!user?.asaasApiKey) {
      return NextResponse.json({ error: "No MP token" }, { status: 400 });
    }

    const payment = await getPaymentStatus(user.asaasApiKey, String(mpPaymentId));
    const status = payment.status;

    if (status === "approved") {
      if (charge.status !== "PAID") {
        await prisma.$transaction(async (tx) => {
          await tx.charge.update({
            where: { id: charge.id },
            data: {
              status: "PAID",
              paidAt: new Date(),
            },
          });

          await tx.account.upsert({
            where: { userId: charge.userId },
            update: {
              totalReceived: { increment: charge.value },
              totalPending: { decrement: charge.value },
            },
            create: { userId: charge.userId },
          });
        });
      }
    } else if (status === "rejected" || status === "cancelled") {
      await prisma.$transaction(async (tx) => {
        await tx.charge.update({
          where: { id: charge.id },
          data: { status: "CANCELLED" },
        });

        await tx.account.upsert({
          where: { userId: charge.userId },
          update: { totalPending: { decrement: charge.value } },
          create: { userId: charge.userId },
        });
      });
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("Webhook MP error:", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
