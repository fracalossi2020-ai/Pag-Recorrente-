import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(req: Request, context: RouteContext) {
  const { id } = await context.params;

  const charge = await prisma.charge.findUnique({
    where: { id },
    include: {
      customer: { select: { name: true } },
      user: {
        select: {
          name: true,
          pixKey: true,
          pixKeyType: true,
          bankName: true,
          bankAgency: true,
          bankAccount: true,
          accountType: true,
          cpfCnpj: true,
        },
      },
    },
  });

  if (!charge) {
    return NextResponse.json({ error: "Cobrança não encontrada" }, { status: 404 });
  }

  return NextResponse.json({
    id: charge.id,
    description: charge.description,
    value: Number(charge.value),
    dueDate: charge.dueDate,
    status: charge.status,
    pixCode: charge.pixCode,
    pixQrCodeBase64: charge.pixQrCodeBase64,
    customerName: charge.customer.name,
    receiver: {
      name: charge.user.name,
      cpfCnpj: charge.user.cpfCnpj,
      pixKey: charge.user.pixKey,
      pixKeyType: charge.user.pixKeyType,
      bankName: charge.user.bankName,
      bankAgency: charge.user.bankAgency,
      bankAccount: charge.user.bankAccount,
      accountType: charge.user.accountType,
    },
  });
}
