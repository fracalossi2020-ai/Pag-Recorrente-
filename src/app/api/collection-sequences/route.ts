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

const sequenceSchema = z.object({
  name: z.string().min(1).max(100),
  steps: z.array(stepSchema).min(1).max(10),
  isDefault: z.boolean().default(false),
});

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const sequences = await prisma.collectionSequence.findMany({
    where: { userId: session.userId },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(sequences);
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const body = sequenceSchema.parse(await req.json());

    if (body.isDefault) {
      await prisma.collectionSequence.updateMany({
        where: { userId: session.userId },
        data: { isDefault: false },
      });
    }

    const sequence = await prisma.collectionSequence.create({
      data: {
        userId: session.userId,
        name: body.name,
        steps: body.steps as Prisma.InputJsonValue,
        isDefault: body.isDefault,
      },
    });

    return NextResponse.json(sequence, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues }, { status: 400 });
    }
    console.error(err);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
