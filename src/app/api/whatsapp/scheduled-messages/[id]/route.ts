import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { id } = await params;

  const existing = await prisma.scheduledMessage.findUnique({
    where: { id },
  });

  if (!existing || existing.userId !== session.userId) {
    return NextResponse.json({ error: "Mensagem não encontrada" }, { status: 404 });
  }

  await prisma.scheduledMessage.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
