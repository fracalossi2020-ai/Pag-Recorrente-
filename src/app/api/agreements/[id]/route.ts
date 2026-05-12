import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(req: Request, context: RouteContext) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { id } = await context.params;

  const agreement = await prisma.agreement.findFirst({
    where: { id, userId: session.userId },
  });
  if (!agreement) {
    return NextResponse.json(
      { error: "Acordo não encontrado" },
      { status: 404 }
    );
  }

  await prisma.$transaction([
    prisma.agreement.update({
      where: { id },
      data: { status: "CANCELLED" },
    }),
    prisma.charge.updateMany({
      where: { agreementId: id, status: "PENDING" },
      data: { status: "CANCELLED" },
    }),
  ]);

  return NextResponse.json({ success: true });
}

export async function PATCH(req: Request, context: RouteContext) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await req.json();

  if (body.status !== "CANCELLED") {
    return NextResponse.json({ error: "Status inválido" }, { status: 400 });
  }

  const agreement = await prisma.agreement.findFirst({
    where: { id, userId: session.userId },
  });
  if (!agreement) {
    return NextResponse.json(
      { error: "Acordo não encontrado" },
      { status: 404 }
    );
  }

  await prisma.$transaction([
    prisma.agreement.update({
      where: { id },
      data: { status: "CANCELLED" },
    }),
    prisma.charge.updateMany({
      where: { agreementId: id, status: "PENDING" },
      data: { status: "CANCELLED" },
    }),
  ]);

  return NextResponse.json({ success: true });
}
