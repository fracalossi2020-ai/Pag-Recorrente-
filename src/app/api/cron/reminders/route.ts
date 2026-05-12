import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendTextMessage } from "@/lib/evolution-api";
import { buildReminderMessage } from "@/lib/whatsapp";
import { logMessage } from "@/lib/log-message";
import { sendOverdueReminderEmail, sendPreDueReminderEmail } from "@/lib/email";
import { sendPushToUser } from "@/lib/web-push";

const CRON_SECRET = process.env.CRON_SECRET;
if (!CRON_SECRET) console.warn("[cron] CRON_SECRET not set - endpoint unsecured");

export async function POST(req: Request) {
  const auth = req.headers.get("authorization");
  if (auth !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const dayAfterTomorrow = new Date(today);
  dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 2);

  const overdueCharges = await prisma.charge.findMany({
    where: {
      status: "PENDING",
      dueDate: { lt: today },
    },
    include: { user: true, customer: true },
  });

  const userFineSettings = new Map<string, { fineEnabled: boolean; finePercent: number; interestEnabled: boolean; interestPercent: number }>();

  for (const charge of overdueCharges) {
    if (!userFineSettings.has(charge.userId)) {
      const u = charge.user;
      userFineSettings.set(charge.userId, {
        fineEnabled: u.autoFineEnabled,
        finePercent: u.autoFinePercent ? Number(u.autoFinePercent) : 0,
        interestEnabled: u.autoInterestEnabled,
        interestPercent: u.autoInterestPercent ? Number(u.autoInterestPercent) : 0,
      });
    }

    const settings = userFineSettings.get(charge.userId)!;
    let fineAmount: number | null = null;
    let interestAmount: number | null = null;
    const chargeValue = Number(charge.value);

    if (settings.fineEnabled && settings.finePercent > 0) {
      fineAmount = Number((chargeValue * settings.finePercent / 100).toFixed(2));
    }

    if (settings.interestEnabled && settings.interestPercent > 0) {
      const daysOverdue = Math.floor((today.getTime() - new Date(charge.dueDate).getTime()) / (1000 * 60 * 60 * 24));
      const dailyRate = settings.interestPercent / 30;
      interestAmount = Number((chargeValue * dailyRate / 100 * daysOverdue).toFixed(2));
    }

    const totalWithPenalties = chargeValue + (fineAmount || 0) + (interestAmount || 0);

    await prisma.charge.update({
      where: { id: charge.id },
      data: {
        status: "OVERDUE",
        ...(fineAmount !== null && { fineAmount }),
        ...(interestAmount !== null && { interestAmount }),
      },
    });

    await prisma.account.upsert({
      where: { userId: charge.userId },
      update: {
        totalPending: { decrement: charge.value },
        totalOverdue: { increment: charge.value },
      },
      create: { userId: charge.userId },
    });

    sendPushToUser(charge.userId, {
      title: "Cobrança Vencida",
      body: `${charge.description} - ${charge.customer.name} venceu!${totalWithPenalties > chargeValue ? ` Com juros/multa: R$ ${totalWithPenalties.toFixed(2)}` : ""}`,
      url: "/cobrancas",
    }).catch(() => {});
  }

  const usersWithSessions = await prisma.whatsAppSession.findMany({
    where: { status: "CONNECTED" },
    select: { userId: true, instanceName: true },
  });
  const sessionMap = new Map(usersWithSessions.map((s) => [s.userId, s.instanceName]));

  const usersWithReminders = await prisma.user.findMany({
    where: {
      OR: [{ autoReminder: true }, { autoCollection: true }],
    },
    select: { id: true, autoReminder: true, autoCollection: true },
  });
  const userSettingsMap = new Map(usersWithReminders.map((u) => [u.id, u]));

  let preDueSent = 0;
  let overdueSent = 0;

  for (const charge of overdueCharges) {
    const settings = userSettingsMap.get(charge.userId);
    if (!settings?.autoCollection) continue;

    const instanceName = sessionMap.get(charge.userId);
    if (!instanceName) continue;

    const user = charge.user;
    const paymentUrl = `${process.env.NEXT_PUBLIC_APP_URL}/pagar/${charge.id}`;
    const message = buildReminderMessage({
      customerName: charge.customer.name,
      value: Number(charge.value),
      dueDate: charge.dueDate.toLocaleDateString("pt-BR"),
      description: charge.description,
      paymentUrl,
      overdue: true,
      pixKey: user.pixKey || undefined,
      pixKeyType: user.pixKeyType || undefined,
      receiverName: user.name,
    });

    try {
      await sendTextMessage(instanceName, charge.customer.phone, message);
      await prisma.charge.update({
        where: { id: charge.id },
        data: { lastReminderAt: new Date() },
      });
      await logMessage({
        userId: charge.userId,
        type: "OVERDUE_NOTICE",
        contactName: charge.customer.name,
        contactPhone: charge.customer.phone,
        message,
        chargeId: charge.id,
      });
      overdueSent++;
    } catch (err) {
      console.error(`Erro cobrança vencida charge ${charge.id}:`, err);
      await logMessage({
        userId: charge.userId,
        type: "OVERDUE_NOTICE",
        contactName: charge.customer.name,
        contactPhone: charge.customer.phone,
        success: false,
        chargeId: charge.id,
      });
    }

    if (charge.customer.email) {
      sendOverdueReminderEmail(charge.customer.email, {
        description: charge.description,
        value: Number(charge.value),
        dueDate: charge.dueDate.toLocaleDateString("pt-BR"),
        customerName: charge.customer.name,
        paymentUrl,
      }).catch(() => {});
    }
  }

  if (usersWithReminders.some((u) => u.autoReminder)) {
    const preDueCharges = await prisma.charge.findMany({
      where: {
        status: "PENDING",
        dueDate: { gte: tomorrow, lt: dayAfterTomorrow },
        lastReminderAt: null,
      },
      include: { user: true, customer: true },
    });

    for (const charge of preDueCharges) {
      const settings = userSettingsMap.get(charge.userId);
      if (!settings?.autoReminder) continue;

      const instanceName = sessionMap.get(charge.userId);
      if (!instanceName) continue;

      const user = charge.user;
      const valor = Number(charge.value).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
      });
      const paymentUrl = `${process.env.NEXT_PUBLIC_APP_URL}/pagar/${charge.id}`;

      let pixLine = "";
      if (user.pixKey) {
        pixLine = `\n🔑 Chave Pix (${user.pixKeyType || "Pix"}): ${user.pixKey}\n👤 Recebedor: ${user.name}`;
      }

      const message =
        `📅 *Lembrete: Sua cobrança vence amanhã*\n\n` +
        `Olá ${charge.customer.name}! ⏰\n\n` +
        `Sua cobrança vence amanhã:\n\n` +
        `📄 ${charge.description}\n` +
        `💰 Valor: ${valor}\n` +
        `📅 Vencimento: ${charge.dueDate.toLocaleDateString("pt-BR")}` +
        pixLine +
        `\n\nPague agora e evite atrasos: ${paymentUrl}`;

      try {
        await sendTextMessage(instanceName, charge.customer.phone, message);
        await prisma.charge.update({
          where: { id: charge.id },
          data: { lastReminderAt: new Date() },
        });
        await logMessage({
          userId: charge.userId,
          type: "PRE_DUE_REMINDER",
          contactName: charge.customer.name,
          contactPhone: charge.customer.phone,
          message,
          chargeId: charge.id,
        });
        preDueSent++;
      } catch (err) {
        console.error(`Erro lembrete pré-vencimento charge ${charge.id}:`, err);
        await logMessage({
          userId: charge.userId,
          type: "PRE_DUE_REMINDER",
          contactName: charge.customer.name,
          contactPhone: charge.customer.phone,
          success: false,
          chargeId: charge.id,
        });
      }

      if (charge.customer.email) {
        sendPreDueReminderEmail(charge.customer.email, {
          description: charge.description,
          value: Number(charge.value),
          dueDate: charge.dueDate.toLocaleDateString("pt-BR"),
          customerName: charge.customer.name,
          paymentUrl,
        }).catch(() => {});
      }
    }
  }

  const oldOverdue = await prisma.charge.findMany({
    where: {
      status: "OVERDUE",
      lastReminderAt: null,
    },
    include: { user: true, customer: true },
    take: 50,
  });

  for (const charge of oldOverdue) {
    const settings = userSettingsMap.get(charge.userId);
    if (!settings?.autoCollection) continue;

    const instanceName = sessionMap.get(charge.userId);
    if (!instanceName) continue;

    const user = charge.user;
    const paymentUrl = `${process.env.NEXT_PUBLIC_APP_URL}/pagar/${charge.id}`;
    const message = buildReminderMessage({
      customerName: charge.customer.name,
      value: Number(charge.value),
      dueDate: charge.dueDate.toLocaleDateString("pt-BR"),
      description: charge.description,
      paymentUrl,
      overdue: true,
      pixKey: user.pixKey || undefined,
      pixKeyType: user.pixKeyType || undefined,
      receiverName: user.name,
    });

    try {
      await sendTextMessage(instanceName, charge.customer.phone, message);
      await prisma.charge.update({
        where: { id: charge.id },
        data: { lastReminderAt: new Date() },
      });
      await logMessage({
        userId: charge.userId,
        type: "OVERDUE_NOTICE",
        contactName: charge.customer.name,
        contactPhone: charge.customer.phone,
        message,
        chargeId: charge.id,
      });
      overdueSent++;
    } catch (err) {
      console.error(`Erro cobrança vencida charge ${charge.id}:`, err);
      await logMessage({
        userId: charge.userId,
        type: "OVERDUE_NOTICE",
        contactName: charge.customer.name,
        contactPhone: charge.customer.phone,
        success: false,
        chargeId: charge.id,
      });
    }

    if (charge.customer.email) {
      sendOverdueReminderEmail(charge.customer.email, {
        description: charge.description,
        value: Number(charge.value),
        dueDate: charge.dueDate.toLocaleDateString("pt-BR"),
        customerName: charge.customer.name,
        paymentUrl,
      }).catch(() => {});
    }
  }

  return NextResponse.json({
    overdueMarked: overdueCharges.length,
    preDueSent,
    overdueSent,
  });
}
