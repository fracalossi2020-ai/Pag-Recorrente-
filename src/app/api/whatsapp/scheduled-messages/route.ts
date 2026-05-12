import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { PLAN_LIMITS } from "@/lib/plans";
import { z } from "zod";

const createSchema = z.object({
  message: z.string().min(1),
  contacts: z.array(z.object({ phone: z.string(), name: z.string() })).min(1),
  scheduledAt: z.string().min(1),
  recurrence: z.enum(["ONCE", "MONTHLY", "BIMONTHLY", "QUARTERLY", "CUSTOM"]).default("ONCE"),
  customIntervalDays: z.number().int().min(1).optional(),
  includePixInfo: z.boolean().default(false),
  chargeValue: z.number().nullable().optional(),
});

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const messages = await prisma.scheduledMessage.findMany({
    where: { userId: session.userId },
    orderBy: { scheduledAt: "asc" },
  });

  return NextResponse.json({ messages });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const data = createSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { plan: true },
    });

    const limits = PLAN_LIMITS[user?.plan as keyof typeof PLAN_LIMITS] || PLAN_LIMITS.FREE;
    const scheduledCount = await prisma.scheduledMessage.count({
      where: {
        userId: session.userId,
        status: "PENDING",
      },
    });

    if (scheduledCount >= limits.maxScheduledMessages) {
      return NextResponse.json(
        { error: "Limite do plano FREE atingido. Upgrade para PRO para mais recursos." },
        { status: 403 }
      );
    }

    const waSession = await prisma.whatsAppSession.findUnique({
      where: { userId: session.userId },
    });

    if (!waSession || waSession.status !== "CONNECTED") {
      return NextResponse.json(
        { error: "WhatsApp não conectado" },
        { status: 400 }
      );
    }

    const scheduledAt = new Date(data.scheduledAt);
    const now = new Date();
    const nextSendAt = scheduledAt <= now ? scheduledAt : scheduledAt;

    const message = await prisma.scheduledMessage.create({
      data: {
        userId: session.userId,
        message: data.message,
        contacts: data.contacts,
        scheduledAt,
        recurrence: data.recurrence,
        customIntervalDays: data.customIntervalDays || null,
        includePixInfo: data.includePixInfo,
        chargeValue: data.chargeValue || null,
        status: "PENDING",
        nextSendAt,
      },
    });

    return NextResponse.json({ message }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues }, { status: 400 });
    }
    console.error("Erro ao agendar mensagem:", err);
    return NextResponse.json(
      { error: "Erro ao agendar mensagem" },
      { status: 500 }
    );
  }
}
