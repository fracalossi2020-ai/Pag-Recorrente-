import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const body = await req.json();
  const { endpoint } = body;

  if (!endpoint) {
    return NextResponse.json({ error: "Endpoint obrigatório" }, { status: 400 });
  }

  await prisma.pushSubscription.deleteMany({
    where: { userId: session.userId, endpoint },
  });

  return NextResponse.json({ success: true });
}
