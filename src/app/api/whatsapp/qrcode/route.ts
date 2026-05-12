import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { fetchQRCode } from "@/lib/evolution-api";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const waSession = await prisma.whatsAppSession.findUnique({
    where: { userId: session.userId },
  });

  if (!waSession) {
    return NextResponse.json({ error: "Nenhuma sessão encontrada" }, { status: 404 });
  }

  try {
    const qrCode = await fetchQRCode(waSession.instanceName);
    console.log("[qrcode] QR obtido:", qrCode ? "sim" : "null");
    return NextResponse.json({ qrCode });
  } catch (err: any) {
    console.error("[qrcode] Erro:", err?.response?.data || err?.message || err);
    return NextResponse.json({ qrCode: null });
  }
}
