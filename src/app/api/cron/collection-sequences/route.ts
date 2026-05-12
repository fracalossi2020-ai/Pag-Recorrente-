import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendTextMessage } from "@/lib/evolution-api";
import { buildReminderMessage } from "@/lib/whatsapp";
import { logMessage } from "@/lib/log-message";
import { sendOverdueReminderEmail, sendPreDueReminderEmail } from "@/lib/email";

const CRON_SECRET = process.env.CRON_SECRET;
if (!CRON_SECRET) console.warn("[cron] CRON_SECRET not set - endpoint unsecured");

export async function POST(req: Request) {
  const auth = req.headers.get("authorization");
  if (auth !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const usersWithSequences = await prisma.collectionSequence.findMany({
    where: { isDefault: true },
    select: { userId: true, steps: true },
  });

  type Step = { daysOffset: number; sendWhatsApp: boolean; sendEmail: boolean; template: string };
  const sequenceMap = new Map<string, Step[]>(usersWithSequences.map((s) => [s.userId, s.steps as Step[]]));

  const usersWithSessions = await prisma.whatsAppSession.findMany({
    where: { status: "CONNECTED" },
    select: { userId: true, instanceName: true },
  });
  const sessionMap = new Map(usersWithSessions.map((s) => [s.userId, s.instanceName]));

  let sent = 0;
  let errors = 0;

  for (const [userId, steps] of sequenceMap) {
    for (const step of steps) {
      const targetDate = new Date(today);
      targetDate.setDate(targetDate.getDate() + step.daysOffset);

      const nextDay = new Date(targetDate);
      nextDay.setDate(nextDay.getDate() + 1);

      const charges = await prisma.charge.findMany({
        where: {
          userId,
          status: step.daysOffset < 0 ? "OVERDUE" : "PENDING",
          dueDate: {
            gte: targetDate,
            lt: nextDay,
          },
          lastReminderAt: null,
        },
        include: { user: true, customer: true },
      });

      for (const charge of charges) {
        const user = charge.user;
        const paymentUrl = `${process.env.NEXT_PUBLIC_APP_URL}/pagar/${charge.id}`;

        if (step.sendWhatsApp) {
          const instanceName = sessionMap.get(userId);
          if (instanceName) {
            const message = buildReminderMessage({
              customerName: charge.customer.name,
              value: Number(charge.value),
              dueDate: charge.dueDate.toLocaleDateString("pt-BR"),
              description: charge.description,
              paymentUrl,
              overdue: step.daysOffset < 0,
              pixKey: user.pixKey || undefined,
              pixKeyType: user.pixKeyType || undefined,
              receiverName: user.name,
            });

            try {
              await sendTextMessage(instanceName, charge.customer.phone, message);
              await logMessage({
                userId,
                type: step.daysOffset < 0 ? "OVERDUE_NOTICE" : "PRE_DUE_REMINDER",
                contactName: charge.customer.name,
                contactPhone: charge.customer.phone,
                message,
                chargeId: charge.id,
              });
              sent++;
            } catch (err) {
              console.error(`Erro sequência charge ${charge.id}:`, err);
              await logMessage({
                userId,
                type: step.daysOffset < 0 ? "OVERDUE_NOTICE" : "PRE_DUE_REMINDER",
                contactName: charge.customer.name,
                contactPhone: charge.customer.phone,
                success: false,
                chargeId: charge.id,
              });
              errors++;
            }
          }
        }

        if (step.sendEmail && charge.customer.email) {
          const emailFn = step.daysOffset < 0 ? sendOverdueReminderEmail : sendPreDueReminderEmail;
          emailFn(charge.customer.email, {
            description: charge.description,
            value: Number(charge.value),
            dueDate: charge.dueDate.toLocaleDateString("pt-BR"),
            customerName: charge.customer.name,
            paymentUrl,
          }).catch(() => {});
          sent++;
        }

        await prisma.charge.update({
          where: { id: charge.id },
          data: { lastReminderAt: new Date() },
        });
      }
    }
  }

  return NextResponse.json({ sent, errors });
}
