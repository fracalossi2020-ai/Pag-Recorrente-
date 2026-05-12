import { prisma } from "./prisma";

export interface SMSSendResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

export async function sendSMS({
  to,
  message,
  userId,
  chargeId,
}: {
  to: string;
  message: string;
  userId: string;
  chargeId?: string;
}): Promise<SMSSendResult> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { smsEnabled: true, smsProvider: true, smsApiKey: true, smsFrom: true },
  });

  if (!user?.smsEnabled || !user.smsApiKey) {
    console.log("[sms] SMS not configured for user", userId, "— logging only");
    await prisma.sMSLog.create({
      data: {
        userId,
        chargeId: chargeId || null,
        phone: to,
        message,
        success: true,
        providerResponse: "SIMULATED - Provider not configured",
      },
    });
    return { success: true, messageId: "simulated" };
  }

  try {
    let result: SMSSendResult;

    if (user.smsProvider === "twilio") {
      result = await sendViaTwilio(to, message, user.smsApiKey, user.smsFrom);
    } else {
      // Generic fallback - log only
      result = { success: true, messageId: "generic-simulated" };
    }

    await prisma.sMSLog.create({
      data: {
        userId,
        chargeId: chargeId || null,
        phone: to,
        message,
        success: result.success,
        providerResponse: result.messageId || result.error || null,
      },
    });

    return result;
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    await prisma.sMSLog.create({
      data: {
        userId,
        chargeId: chargeId || null,
        phone: to,
        message,
        success: false,
        providerResponse: error,
      },
    });
    return { success: false, error };
  }
}

async function sendViaTwilio(
  to: string,
  message: string,
  apiKey: string,
  from?: string | null
): Promise<SMSSendResult> {
  const [accountSid, authToken] = apiKey.split(":");
  if (!accountSid || !authToken) {
    return { success: false, error: "Invalid Twilio API key format. Use accountSid:authToken" };
  }

  const fromNumber = from || "+1234567890";
  const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;

  const body = new URLSearchParams({
    To: to,
    From: fromNumber,
    Body: message,
  });

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: "Basic " + Buffer.from(`${accountSid}:${authToken}`).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  });

  const data = await res.json();
  if (!res.ok) {
    return { success: false, error: data.message || "Twilio error" };
  }

  return { success: true, messageId: data.sid };
}
