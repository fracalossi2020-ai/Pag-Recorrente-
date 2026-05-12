import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        smsEnabled: true,
        smsProvider: true,
        smsFrom: true,
      },
    });

    return NextResponse.json({
      smsEnabled: user?.smsEnabled || false,
      smsProvider: user?.smsProvider || "",
      smsFrom: user?.smsFrom || "",
      // api key is never returned
    });
  } catch (err) {
    console.error("[sms/settings GET] error:", err);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));

    const data: Record<string, unknown> = {};
    if (typeof body.smsEnabled === "boolean") data.smsEnabled = body.smsEnabled;
    if (body.smsProvider !== undefined) data.smsProvider = body.smsProvider || null;
    if (body.smsApiKey !== undefined) data.smsApiKey = body.smsApiKey || null;
    if (body.smsFrom !== undefined) data.smsFrom = body.smsFrom || null;

    await prisma.user.update({
      where: { id: session.userId },
      data,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[sms/settings PUT] error:", err);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
