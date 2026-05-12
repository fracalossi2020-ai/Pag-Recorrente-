import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ customerId: string }> };

export async function GET(req: Request, context: RouteContext) {
  const { customerId } = await context.params;

  const { searchParams } = new URL(req.url);
  const token = searchParams.get("token");

  if (!token) {
    return NextResponse.json({ error: "Token obrigatório" }, { status: 401 });
  }

  const customer = await prisma.customer.findUnique({
    where: { id: customerId },
    include: {
      user: {
        select: {
          name: true,
          pixKey: true,
          pixKeyType: true,
          bankName: true,
          bankAgency: true,
          bankAccount: true,
        },
      },
      charges: {
        where: { status: { in: ["PENDING", "OVERDUE", "PAID"] } },
        orderBy: { dueDate: "desc" },
        select: {
          description: true,
          value: true,
          dueDate: true,
          status: true,
          paidAt: true,
        },
      },
    },
  });

  if (!customer || !customer.portalToken || customer.portalToken !== token) {
    return NextResponse.json({ error: "Portal não encontrado" }, { status: 404 });
  }

  return NextResponse.json({
    customerName: customer.name,
    receiverName: customer.user.name,
    pixKey: customer.user.pixKey,
    pixKeyType: customer.user.pixKeyType,
    bankName: customer.user.bankName,
    bankAgency: customer.user.bankAgency,
    bankAccount: customer.user.bankAccount,
    charges: customer.charges.map((c) => ({
      description: c.description,
      value: Number(c.value),
      dueDate: c.dueDate,
      status: c.status,
      paidAt: c.paidAt,
    })),
  });
}
