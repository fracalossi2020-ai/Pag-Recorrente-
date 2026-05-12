import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendTextMessage } from "@/lib/evolution-api";
import { logMessage } from "@/lib/log-message";

const CRON_SECRET = process.env.CRON_SECRET;
if (!CRON_SECRET) console.warn("[cron] CRON_SECRET not set - endpoint unsecured");

export async function POST(req: Request) {
  const auth = req.headers.get("authorization");
  if (auth !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();

  const pending = await prisma.scheduledMessage.findMany({
    where: {
      status: "PENDING",
      nextSendAt: { lte: now },
    },
    include: { user: true },
  });

  const usersWithSessions = await prisma.whatsAppSession.findMany({
    where: { status: "CONNECTED" },
    select: { userId: true, instanceName: true },
  });
  const sessionMap = new Map(usersWithSessions.map((s) => [s.userId, s.instanceName]));

  let processed = 0;
  let failed = 0;

  for (const scheduled of pending) {
    const instanceName = sessionMap.get(scheduled.userId);
    if (!instanceName) {
      continue;
    }

    const contacts = scheduled.contacts as { phone: string; name: string }[];
    let pixFooter = "";

    if (scheduled.includePixInfo) {
      const user = scheduled.user;
      if (user.pixKey) {
        pixFooter = `\n\n🔑 Chave Pix (${user.pixKeyType || "Pix"}): ${user.pixKey}`;
        if (user.bankName) pixFooter += `\n🏦 Banco: ${user.bankName}`;
        if (user.bankAgency) pixFooter += ` | Agência: ${user.bankAgency}`;
        if (user.bankAccount) pixFooter += ` | Conta: ${user.bankAccount}`;
        pixFooter += `\n👤 Recebedor: ${user.name}`;
      }
    }

    let valueLine = "";
    if (scheduled.chargeValue) {
      const val = Number(scheduled.chargeValue);
      valueLine = `\n\n💰 Valor: ${val.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}`;
    }

    let allSent = true;

    for (const contact of contacts) {
      const personalizedMessage = scheduled.message.replace(/{nome}/gi, contact.name);
      const fullMessage = personalizedMessage + valueLine + pixFooter;
      let ok = false;

      try {
        await sendTextMessage(instanceName, contact.phone, fullMessage);
        ok = true;
      } catch (err) {
        console.error(`Erro ao enviar para ${contact.phone}:`, err);
        allSent = false;
      }

      await logMessage({
        userId: scheduled.userId,
        type: "SCHEDULED_SEND",
        contactName: contact.name,
        contactPhone: contact.phone,
        message: fullMessage,
        success: ok,
      });

      if (contacts.indexOf(contact) < contacts.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }
    }

    processed++;

    if (scheduled.recurrence === "ONCE") {
      await prisma.scheduledMessage.update({
        where: { id: scheduled.id },
        data: {
          status: allSent ? "SENT" : "FAILED",
          lastSentAt: now,
        },
      });
    } else {
      const nextSendAt = new Date(now);

      switch (scheduled.recurrence) {
        case "MONTHLY":
          nextSendAt.setMonth(nextSendAt.getMonth() + 1);
          break;
        case "BIMONTHLY":
          nextSendAt.setMonth(nextSendAt.getMonth() + 2);
          break;
        case "QUARTERLY":
          nextSendAt.setMonth(nextSendAt.getMonth() + 3);
          break;
        case "CUSTOM":
          nextSendAt.setDate(nextSendAt.getDate() + (scheduled.customIntervalDays || 30));
          break;
      }

      await prisma.scheduledMessage.update({
        where: { id: scheduled.id },
        data: {
          lastSentAt: now,
          nextSendAt,
          status: "PENDING",
        },
      });
    }
  }

  return NextResponse.json({ processed, failed });
}
