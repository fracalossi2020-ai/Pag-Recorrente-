import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { fetchConnectionStatus } from "@/lib/evolution-api";
import axios from "axios";

function isInstanceNotFound(err: any): boolean {
  const data = err?.response?.data;
  if (!data) return false;
  const msgs = data.message || data.error || [];
  if (Array.isArray(msgs)) {
    return msgs.some((m: string) => typeof m === "string" && m.includes("does not exist"));
  }
  return typeof msgs === "string" && msgs.includes("does not exist");
}

async function cleanOrphanSession(userId: string) {
  await prisma.whatsAppSession.deleteMany({
    where: { userId },
  });
}

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const waSession = await prisma.whatsAppSession.findUnique({
    where: { userId: session.userId },
  });

  if (!waSession) {
    return NextResponse.json({ status: "DISCONNECTED" });
  }

  try {
    const evoStatus = await fetchConnectionStatus(waSession.instanceName);
    const state = (evoStatus?.instance?.state || evoStatus?.state || "").toLowerCase();

    let newStatus: string = waSession.status;

    if (state === "open") {
      newStatus = "CONNECTED";
    } else if (state === "connecting") {
      newStatus = "CONNECTING";
    } else if (state === "closed" || state === "disconnected") {
      if (waSession.status === "WAITING_QR") {
        newStatus = "WAITING_QR";
      } else {
        newStatus = "DISCONNECTED";
      }
    }

    if (newStatus !== waSession.status) {
      await prisma.whatsAppSession.update({
        where: { id: waSession.id },
        data: {
          status: newStatus as any,
          ...(newStatus === "CONNECTED" ? { connectedAt: new Date() } : {}),
        },
      });
    }

    return NextResponse.json({ status: newStatus });
  } catch (err: any) {
    if (isInstanceNotFound(err) || (axios.isAxiosError(err) && err.response?.status === 404)) {
      console.log("[status] Instância não encontrada na Evolution API, limpando sessão órfã:", waSession.instanceName);
      await cleanOrphanSession(session.userId);
      return NextResponse.json({ status: "DISCONNECTED" });
    }
    return NextResponse.json({ status: waSession.status });
  }
}
