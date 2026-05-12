import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { generateReceipt } from "@/lib/generate-receipt";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(req: Request, context: RouteContext) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { id } = await context.params;

  const charge = await prisma.charge.findFirst({
    where: { id, userId: session.userId, status: "PAID" },
    include: {
      customer: { select: { name: true, cpfCnpj: true } },
      user: { select: { name: true, cpfCnpj: true } },
    },
  });

  if (!charge) {
    return NextResponse.json(
      { error: "Cobrança não encontrada ou não paga" },
      { status: 404 }
    );
  }

  const pdf = generateReceipt({
    receiverName: charge.user.name,
    receiverCpfCnpj: charge.user.cpfCnpj || "",
    payerName: charge.customer.name,
    description: charge.description,
    value: Number(charge.value),
    paymentDate: (charge.paidAt ?? new Date()).toLocaleDateString("pt-BR"),
  });

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="recibo-${charge.id}.pdf"`,
    },
  });
}
