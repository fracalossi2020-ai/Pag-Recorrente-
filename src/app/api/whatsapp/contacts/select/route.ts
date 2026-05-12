import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { z } from "zod";

const selectSchema = z.object({
  contacts: z.array(
    z.object({
      name: z.string(),
      phone: z.string(),
    })
  ),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const data = selectSchema.parse(body);

    const waSession = await prisma.whatsAppSession.findUnique({
      where: { userId: session.userId },
    });

    if (!waSession) {
      return NextResponse.json(
        { error: "Nenhuma sessão do WhatsApp encontrada" },
        { status: 404 }
      );
    }

    await prisma.whatsAppContact.updateMany({
      where: { userId: session.userId, isSelected: true },
      data: { isSelected: false },
    });

    const selectedPhones = data.contacts.map((c) => c.phone);

    for (const contact of data.contacts) {
      await prisma.whatsAppContact.upsert({
        where: {
          userId_phone: {
            userId: session.userId,
            phone: contact.phone,
          },
        },
        create: {
          userId: session.userId,
          sessionId: waSession.id,
          name: contact.name,
          phone: contact.phone,
          isSelected: true,
        },
        update: {
          name: contact.name,
          isSelected: true,
        },
      });
    }

    return NextResponse.json({ success: true, count: selectedPhones.length });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues }, { status: 400 });
    }
    console.error("Erro ao salvar contatos:", err);
    return NextResponse.json(
      { error: "Erro ao salvar contatos" },
      { status: 500 }
    );
  }
}
