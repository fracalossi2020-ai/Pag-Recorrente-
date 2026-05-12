import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { disconnectInstance } from "@/lib/evolution-api";

export async function POST() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const waSession = await prisma.whatsAppSession.findUnique({
    where: { userId: session.userId },
  });

  if (!waSession) {
    return NextResponse.json(
      { error: "Nenhuma sessão encontrada" },
      { status: 404 }
    );
  }

  try {
    await disconnectInstance(waSession.instanceName);
  } catch (err) {
    console.error("Erro ao desconectar da Evolution API:", err);
  }

  await prisma.whatsAppContact.deleteMany({
    where: { sessionId: waSession.id },
  });

  await prisma.whatsAppSession.delete({
    where: { id: waSession.id },
  });

  return NextResponse.json({ success: true });
}
