import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const agreementSchema = z.object({
  customerId: z.string(),
  totalValue: z.number().positive(),
  installments: z.number().int().min(1),
  description: z.string().min(1),
  firstDueDate: z.string(),
});

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");

  const agreements = await prisma.agreement.findMany({
    where: {
      userId: session.userId,
      ...(status ? { status: status as any } : {}),
    },
    include: {
      customer: { select: { name: true, phone: true, email: true } },
      _count: { select: { charges: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(
    agreements.map((a) => ({
      ...a,
      totalValue: Number(a.totalValue),
    }))
  );
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const data = agreementSchema.parse(body);

    const customer = await prisma.customer.findFirst({
      where: { id: data.customerId, userId: session.userId },
    });
    if (!customer) {
      return NextResponse.json(
        { error: "Cliente não encontrado" },
        { status: 404 }
      );
    }

    const agreement = await prisma.agreement.create({
      data: {
        userId: session.userId,
        customerId: data.customerId,
        totalValue: data.totalValue,
        installments: data.installments,
        description: data.description,
        status: "ACTIVE",
      },
    });

    const baseValue = Math.round((data.totalValue / data.installments) * 100) / 100;
    const totalDistributed = baseValue * data.installments;
    const remainder = Math.round((data.totalValue - totalDistributed) * 100) / 100;

    const firstDueDate = new Date(data.firstDueDate + "T12:00:00");

    const chargesData = Array.from({ length: data.installments }, (_, i) => {
      const value = i === data.installments - 1 ? baseValue + remainder : baseValue;
      const dueDate = new Date(firstDueDate);
      dueDate.setMonth(dueDate.getMonth() + i);

      return {
        userId: session.userId,
        customerId: data.customerId,
        description: `${data.description} (${i + 1}/${data.installments})`,
        value,
        dueDate,
        status: "PENDING" as const,
        recurrence: "NONE" as const,
        agreementId: agreement.id,
      };
    });

    await prisma.charge.createMany({ data: chargesData });

    const agreementWithCharges = await prisma.agreement.findUnique({
      where: { id: agreement.id },
      include: {
        charges: true,
        customer: { select: { name: true, phone: true, email: true } },
      },
    });

    return NextResponse.json(
      {
        ...agreementWithCharges,
        totalValue: Number(agreementWithCharges!.totalValue),
        charges: agreementWithCharges!.charges.map((c) => ({
          ...c,
          value: Number(c.value),
        })),
      },
      { status: 201 }
    );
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
