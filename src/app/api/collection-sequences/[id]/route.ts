import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";

const stepSchema = z.object({
  daysOffset: z.number().int(),
  sendWhatsApp: z.boolean().default(false),
  sendEmail: z.boolean().default(false),
  template: z.string().min(1),
});

const sequenceUpdateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  steps: z.array(stepSchema).min(1).max(10).optional(),
  isDefault: z.boolean().optional(),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(req: Request, context: RouteContext) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { id } = await context.params;

  const existing = await prisma.collectionSequence.findFirst({
    where: { id, userId: session.userId },
  });
  if (!existing) {
    return NextResponse.json({ error: "Sequência não encontrada" }, { status: 404 });
  }

  try {
    const body = sequenceUpdateSchema.parse(await req.json());

    if (body.isDefault) {
      await prisma.collectionSequence.updateMany({
        where: { userId: session.userId },
        data: { isDefault: false },
      });
    }

    const updated = await prisma.collectionSequence.update({
      where: { id },
      data: {
        ...(body.name && { name: body.name }),
        ...(body.steps && { steps: body.steps as Prisma.InputJsonValue }),
        ...(body.isDefault !== undefined && { isDefault: body.isDefault }),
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

  const existing = await prisma.collectionSequence.findFirst({
    where: { id, userId: session.userId },
  });
  if (!existing) {
    return NextResponse.json({ error: "Sequência não encontrada" }, { status: 404 });
  }

  await prisma.collectionSequence.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
