import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { sendTextMessage } from "@/lib/evolution-api";
import { logMessage } from "@/lib/log-message";
import { PLAN_LIMITS } from "@/lib/plans";
import { z } from "zod";

const bulkSendSchema = z.object({
  message: z.string().min(1),
  phones: z.array(z.string()).min(1).optional(),
  sendToSelected: z.boolean().optional(),
  includePixInfo: z.boolean().optional(),
  chargeValue: z.number().nullable().optional(),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const data = bulkSendSchema.parse(body);

    const waSession = await prisma.whatsAppSession.findUnique({
      where: { userId: session.userId },
    });

    if (!waSession || waSession.status !== "CONNECTED") {
      return NextResponse.json(
        { error: "WhatsApp não conectado. Conecte na página 'Conectar WhatsApp'." },
        { status: 400 }
      );
    }

    let contacts: { phone: string; name: string }[] = [];

    if (data.sendToSelected) {
      const selectedContacts = await prisma.whatsAppContact.findMany({
        where: { userId: session.userId, isSelected: true },
      });
      contacts = selectedContacts.map((c) => ({ phone: c.phone, name: c.name }));
    } else if (data.phones) {
      const savedContacts = await prisma.whatsAppContact.findMany({
        where: {
          userId: session.userId,
          phone: { in: data.phones },
        },
      });
      const contactMap = new Map(savedContacts.map((c) => [c.phone, c.name]));
      contacts = data.phones.map((p) => ({
        phone: p,
        name: contactMap.get(p) || p,
      }));
    }

    if (contacts.length === 0) {
      return NextResponse.json(
        { error: "Nenhum contato encontrado para envio" },
        { status: 400 }
      );
    }

    const bulkUser = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { plan: true },
    });
    const bulkLimits = PLAN_LIMITS[bulkUser?.plan as keyof typeof PLAN_LIMITS] || PLAN_LIMITS.FREE;
    if (contacts.length > bulkLimits.maxBulkSendContacts) {
      return NextResponse.json(
        { error: "Limite do plano FREE atingido. Upgrade para PRO para mais recursos." },
        { status: 403 }
      );
    }

    let pixFooter = "";
    if (data.includePixInfo) {
      const user = await prisma.user.findUnique({
        where: { id: session.userId },
        select: { pixKey: true, pixKeyType: true, bankName: true, bankAgency: true, bankAccount: true, name: true },
      });
      if (user?.pixKey) {
        pixFooter = `\n\n🔑 Chave Pix (${user.pixKeyType || "Pix"}): ${user.pixKey}`;
        if (user.bankName) pixFooter += `\n🏦 Banco: ${user.bankName}`;
        if (user.bankAgency) pixFooter += ` | Agência: ${user.bankAgency}`;
        if (user.bankAccount) pixFooter += ` | Conta: ${user.bankAccount}`;
        pixFooter += `\n👤 Recebedor: ${user.name}`;
      }
    }

    const results: { phone: string; name: string; success: boolean; error?: string }[] = [];
    let successCount = 0;
    let failCount = 0;

    for (const contact of contacts) {
      const personalizedMessage = data.message.replace(/{nome}/gi, contact.name) +
        (data.chargeValue ? `\n\n💰 Valor: ${data.chargeValue.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}` : "") +
        pixFooter;
      let ok = false;

      try {
        await sendTextMessage(waSession.instanceName, contact.phone, personalizedMessage);
        results.push({ phone: contact.phone, name: contact.name, success: true });
        successCount++;
        ok = true;
      } catch (err: unknown) {
        console.error(`Erro ao enviar para ${contact.phone}:`, err);
        results.push({ phone: contact.phone, name: contact.name, success: false, error: "Falha no envio" });
        failCount++;
      }

      await logMessage({
        userId: session.userId,
        type: "BULK_SEND",
        contactName: contact.name,
        contactPhone: contact.phone,
        message: personalizedMessage,
        success: ok,
      });

      if (results.length < contacts.length) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }
    }

    return NextResponse.json({
      total: contacts.length,
      successCount,
      failCount,
      results,
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues }, { status: 400 });
    }
    console.error("Erro no envio em massa:", err);
    return NextResponse.json(
      { error: "Erro ao enviar mensagens" },
      { status: 500 }
    );
  }
}
