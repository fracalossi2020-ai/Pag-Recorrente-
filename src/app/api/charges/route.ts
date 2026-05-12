import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { PLAN_LIMITS } from "@/lib/plans";
import { sendChargeCreatedEmail } from "@/lib/email";
import { sendTextMessage } from "@/lib/evolution-api";
import { buildChargeMessage } from "@/lib/whatsapp";

const chargeSchema = z.object({
  customerId: z.string(),
  description: z.string().min(1),
  value: z.number().positive(),
  dueDate: z.string(),
  recurrence: z.enum(["NONE", "MONTHLY"]).default("NONE"),
  sendWhatsApp: z.boolean().default(false),
});

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const customerId = searchParams.get("customerId");
  const agreementId = searchParams.get("agreementId");

  const charges = await prisma.charge.findMany({
    where: {
      userId: session.userId,
      ...(status ? { status: status as any } : {}),
      ...(customerId ? { customerId } : {}),
      ...(agreementId ? { agreementId } : {}),
    },
    include: { customer: { select: { name: true, phone: true } } },
    orderBy: { dueDate: "desc" },
  });

  return NextResponse.json(charges.map(c => ({
    ...c,
    value: Number(c.value),
    fineAmount: c.fineAmount ? Number(c.fineAmount) : null,
    interestAmount: c.interestAmount ? Number(c.interestAmount) : null,
    totalWithPenalties: Number(c.value) + Number(c.fineAmount || 0) + Number(c.interestAmount || 0),
  })));
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const data = chargeSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
    });

    const limits = PLAN_LIMITS[user?.plan as keyof typeof PLAN_LIMITS] || PLAN_LIMITS.FREE;
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const chargesThisMonth = await prisma.charge.count({
      where: {
        userId: session.userId,
        createdAt: { gte: startOfMonth },
      },
    });

    if (chargesThisMonth >= limits.maxChargesPerMonth) {
      return NextResponse.json(
        { error: `Limite do plano ${user?.plan || "FREE"} atingido. Faça upgrade para ter mais recursos.` },
        { status: 403 }
      );
    }

    if (!user?.pixKey) {
      return NextResponse.json(
        { error: "Cadastre sua chave Pix nas configurações antes de criar cobranças" },
        { status: 400 }
      );
    }

    const customer = await prisma.customer.findFirst({
      where: { id: data.customerId, userId: session.userId },
    });
    if (!customer) {
      return NextResponse.json(
        { error: "Cliente não encontrado" },
        { status: 404 }
      );
    }

    const dueDateObj = new Date(data.dueDate + "T12:00:00");

    const charge = await prisma.charge.create({
      data: {
        userId: session.userId,
        customerId: data.customerId,
        description: data.description,
        value: data.value,
        dueDate: dueDateObj,
        recurrence: data.recurrence,
        status: "PENDING",
      },
    });

    if (customer.email) {
      sendChargeCreatedEmail(customer.email, {
        description: data.description,
        value: data.value,
        dueDate: data.dueDate.split("-").reverse().join("/"),
        customerName: customer.name,
        paymentUrl: `${process.env.NEXT_PUBLIC_APP_URL}/pagar/${charge.id}`,
      }).catch(() => {});
    }

    if (data.sendWhatsApp) {
      try {
        const waSession = await prisma.whatsAppSession.findUnique({
          where: { userId: session.userId },
        });

        if (waSession && waSession.status === "CONNECTED") {
          const paymentUrl = `${process.env.NEXT_PUBLIC_APP_URL}/pagar/${charge.id}`;
          const message = buildChargeMessage({
            customerName: customer.name,
            value: data.value,
            dueDate: data.dueDate.split("-").reverse().join("/"),
            description: data.description,
            paymentUrl,
            pixKey: user.pixKey,
            pixKeyType: user.pixKeyType || "",
            receiverName: user.name,
          });

          await sendTextMessage(waSession.instanceName, customer.phone, message);

          await prisma.charge.update({
            where: { id: charge.id },
            data: { lastReminderAt: new Date() },
          });
        }
      } catch (waErr: any) {
        console.error("Erro ao enviar WhatsApp:", waErr?.response?.data || waErr);
      }
    }

    return NextResponse.json(charge, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues }, { status: 400 });
    }
    console.error(err);
    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
