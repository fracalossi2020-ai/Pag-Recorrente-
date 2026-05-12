import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import {
  createInstance,
  connectInstance,
  fetchConnectionStatus,
  fetchQRCode,
} from "@/lib/evolution-api";

export async function POST() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const existing = await prisma.whatsAppSession.findUnique({
      where: { userId: session.userId },
    });

    if (existing && existing.status === "CONNECTED") {
      return NextResponse.json(
        { error: "Já existe uma sessão conectada" },
        { status: 400 }
      );
    }

    if (existing) {
      try {
        const { disconnectInstance } = await import("@/lib/evolution-api");
        await disconnectInstance(existing.instanceName);
      } catch {}
      await prisma.whatsAppContact.deleteMany({
        where: { sessionId: existing.id },
      });
      await prisma.whatsAppSession.delete({ where: { id: existing.id } });
    }

    const instanceName = `cobrapi_${session.userId}_${Date.now()}`;

    const createRes = await createInstance(instanceName);
    console.log("[connect] createInstance resposta:", JSON.stringify(createRes, null, 2));

    let qrCode: string | null = null;

    const createQR = createRes?.qrcode?.base64 || createRes?.qrcode?.code || null;
    if (createQR) {
      console.log("[connect] QR obtido do createInstance");
      qrCode = createQR;
    } else {
      try {
        const connectRes = await connectInstance(instanceName);
        console.log("[connect] connectInstance resposta:", JSON.stringify(connectRes, null, 2));
        qrCode =
          connectRes?.qrcode?.base64 ||
          connectRes?.qrcode?.code ||
          connectRes?.base64 ||
          connectRes?.code ||
          null;
      } catch {}
    }

    if (!qrCode) {
      try {
        qrCode = await fetchQRCode(instanceName);
      } catch {}
    }

    const waSession = await prisma.whatsAppSession.create({
      data: {
        userId: session.userId,
        instanceName,
        status: "WAITING_QR",
      },
    });

    return NextResponse.json({
      sessionId: waSession.id,
      instanceName,
      qrCode,
    });
  } catch (err: any) {
    console.error("Erro ao conectar WhatsApp:", err?.response?.data || err);
    return NextResponse.json(
      { error: "Erro ao criar sessão do WhatsApp. Verifique se a Evolution API está rodando." },
      { status: 500 }
    );
  }
}
