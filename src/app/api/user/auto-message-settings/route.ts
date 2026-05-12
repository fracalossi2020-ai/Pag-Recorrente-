import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { autoReminder: true, autoCollection: true },
    });

    return NextResponse.json({
      settings: {
        autoReminder: user?.autoReminder ?? false,
        autoCollection: user?.autoCollection ?? false,
      },
    });
  } catch (err) {
    console.error("[auto-message-settings] GET error:", err);
    return NextResponse.json({ error: "Erro ao buscar configurações" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const data: Record<string, boolean> = {};

    if (typeof body.autoReminder === "boolean") {
      data.autoReminder = body.autoReminder;
    }
    if (typeof body.autoCollection === "boolean") {
      data.autoCollection = body.autoCollection;
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: "Nenhum campo para atualizar" }, { status: 400 });
    }

    const user = await prisma.user.update({
      where: { id: session.userId },
      data,
      select: { autoReminder: true, autoCollection: true },
    });

    return NextResponse.json({ settings: user });
  } catch (err) {
    console.error("[auto-message-settings] PATCH error:", err);
    return NextResponse.json({ error: "Erro ao atualizar configurações" }, { status: 500 });
  }
}
