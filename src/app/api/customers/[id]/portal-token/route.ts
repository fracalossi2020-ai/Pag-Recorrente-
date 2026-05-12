import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(req: Request, context: RouteContext) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { id } = await context.params;

  const customer = await prisma.customer.findFirst({
    where: { id, userId: session.userId },
  });
  if (!customer) {
    return NextResponse.json({ error: "Cliente não encontrado" }, { status: 404 });
  }

  const portalToken = crypto.randomUUID();

  await prisma.customer.update({
    where: { id },
    data: { portalToken },
  });

  return NextResponse.json({ portalToken });
}

export async function DELETE(req: Request, context: RouteContext) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { id } = await context.params;

  const customer = await prisma.customer.findFirst({
    where: { id, userId: session.userId },
  });
  if (!customer) {
    return NextResponse.json({ error: "Cliente não encontrado" }, { status: 404 });
  }

  await prisma.customer.update({
    where: { id },
    data: { portalToken: null },
  });

  return NextResponse.json({ success: true });
}
