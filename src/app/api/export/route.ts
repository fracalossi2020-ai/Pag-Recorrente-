import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { PLAN_LIMITS } from "@/lib/plans";
import { generateCSV } from "@/lib/export-csv";
import { generatePDF } from "@/lib/export-pdf";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { plan: true, name: true },
  });

  if (!user || !PLAN_LIMITS[user.plan as keyof typeof PLAN_LIMITS].canExport) {
    return NextResponse.json(
      { error: "Exportação disponível apenas nos planos MEDIUM e PRO" },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(req.url);
  const format = searchParams.get("format") || "csv";
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const where: any = { userId: session.userId, status: { not: "CANCELLED" } };

  if (from || to) {
    where.dueDate = {};
    if (from) where.dueDate.gte = new Date(from);
    if (to) where.dueDate.lte = new Date(to + "T23:59:59");
  }

  const charges = await prisma.charge.findMany({
    where,
    include: { customer: { select: { name: true, phone: true } } },
    orderBy: { dueDate: "desc" },
  });

  const periodLabel = from && to
    ? `${new Date(from).toLocaleDateString("pt-BR")} a ${new Date(to).toLocaleDateString("pt-BR")}`
    : "Todos os períodos";

  if (format === "pdf") {
    const pdfBuffer = generatePDF(
      charges.map((c) => ({
        description: c.description,
        value: Number(c.value),
        dueDate: c.dueDate,
        status: c.status,
        customer: c.customer,
        paidAt: c.paidAt,
        fineAmount: c.fineAmount ? Number(c.fineAmount) : null,
        interestAmount: c.interestAmount ? Number(c.interestAmount) : null,
      })),
      periodLabel,
      user.name
    );

    return new NextResponse(new Uint8Array(pdfBuffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="relatorio-cobrancas.pdf"`,
      },
    });
  }

  const csv = generateCSV(
    charges.map((c) => ({
      description: c.description,
      value: Number(c.value),
      dueDate: c.dueDate,
      status: c.status,
      customer: c.customer,
      paidAt: c.paidAt,
      fineAmount: c.fineAmount ? Number(c.fineAmount) : null,
      interestAmount: c.interestAmount ? Number(c.interestAmount) : null,
    }))
  );

  const bom = "\uFEFF";
  return new NextResponse(bom + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="relatorio-cobrancas.csv"`,
    },
  });
}
