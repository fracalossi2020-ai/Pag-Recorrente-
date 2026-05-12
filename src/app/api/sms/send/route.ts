import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { sendSMS } from "@/lib/sms";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const { chargeId, phone, message } = body;

    if (!phone || !message) {
      return NextResponse.json({ error: "Telefone e mensagem são obrigatórios" }, { status: 400 });
    }

    const result = await sendSMS({
      to: phone,
      message,
      userId: session.userId,
      chargeId,
    });

    if (!result.success) {
      return NextResponse.json({ error: result.error || "Erro ao enviar SMS" }, { status: 500 });
    }

    return NextResponse.json({ success: true, messageId: result.messageId });
  } catch (err) {
    console.error("[sms/send POST] error:", err);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
