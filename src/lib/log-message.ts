import { prisma } from "./prisma";

type LogType = "PRE_DUE_REMINDER" | "OVERDUE_NOTICE" | "BULK_SEND" | "SCHEDULED_SEND" | "MANUAL_REMIND";

export async function logMessage(params: {
  userId: string;
  type: LogType;
  contactName: string;
  contactPhone: string;
  message?: string;
  success?: boolean;
  chargeId?: string;
}) {
  try {
    await prisma.messageLog.create({
      data: {
        userId: params.userId,
        type: params.type,
        contactName: params.contactName,
        contactPhone: params.contactPhone,
        message: params.message?.substring(0, 500),
        success: params.success ?? true,
        chargeId: params.chargeId,
      },
    });
  } catch (err) {
    console.error("[logMessage] Erro:", err);
  }
}
