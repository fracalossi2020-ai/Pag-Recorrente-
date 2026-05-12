import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const settingsUpdateSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  phone: z.string().max(20).nullable().optional(),
  cpfCnpj: z.string().max(20).nullable().optional(),
  pixKey: z.string().max(100).nullable().optional(),
  pixKeyType: z.enum(["", "CPF", "CNPJ", "TELEFONE", "EMAIL", "ALEATORIA"]).nullable().optional(),
  bankName: z.string().max(100).nullable().optional(),
  bankAgency: z.string().max(20).nullable().optional(),
  bankAccount: z.string().max(30).nullable().optional(),
  accountType: z.enum(["", "CORRENTE", "POUPANCA"]).nullable().optional(),
  autoFineEnabled: z.boolean().optional(),
  autoFinePercent: z.number().min(0).max(100).nullable().optional(),
  autoInterestEnabled: z.boolean().optional(),
  autoInterestPercent: z.number().min(0).max(100).nullable().optional(),
});

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      name: true,
      email: true,
      phone: true,
      cpfCnpj: true,
      pixKey: true,
      pixKeyType: true,
      bankName: true,
      bankAgency: true,
      bankAccount: true,
      accountType: true,
      autoFineEnabled: true,
      autoFinePercent: true,
      autoInterestEnabled: true,
      autoInterestPercent: true,
    },
  });

  return NextResponse.json(user);
}

export async function PUT(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  let body;
  try {
    body = settingsUpdateSchema.parse(await req.json());
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues }, { status: 400 });
    }
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const user = await prisma.user.update({
    where: { id: session.userId },
    data: {
      ...(body.name && { name: body.name }),
      ...(body.phone !== undefined && { phone: body.phone || null }),
      ...(body.cpfCnpj !== undefined && { cpfCnpj: body.cpfCnpj || null }),
      ...(body.pixKey !== undefined && { pixKey: body.pixKey || null }),
      ...(body.pixKeyType !== undefined && { pixKeyType: body.pixKeyType || null }),
      ...(body.bankName !== undefined && { bankName: body.bankName || null }),
      ...(body.bankAgency !== undefined && { bankAgency: body.bankAgency || null }),
      ...(body.bankAccount !== undefined && { bankAccount: body.bankAccount || null }),
      ...(body.accountType !== undefined && { accountType: body.accountType || null }),
      ...(body.autoFineEnabled !== undefined && { autoFineEnabled: body.autoFineEnabled }),
      ...(body.autoFinePercent !== undefined && { autoFinePercent: body.autoFinePercent || null }),
      ...(body.autoInterestEnabled !== undefined && { autoInterestEnabled: body.autoInterestEnabled }),
      ...(body.autoInterestPercent !== undefined && { autoInterestPercent: body.autoInterestPercent || null }),
    },
  });

  return NextResponse.json({
    name: user.name,
    email: user.email,
    phone: user.phone,
    cpfCnpj: user.cpfCnpj,
    pixKey: user.pixKey,
    pixKeyType: user.pixKeyType,
    bankName: user.bankName,
    bankAgency: user.bankAgency,
    bankAccount: user.bankAccount,
    accountType: user.accountType,
    autoFineEnabled: user.autoFineEnabled,
    autoFinePercent: user.autoFinePercent,
    autoInterestEnabled: user.autoInterestEnabled,
    autoInterestPercent: user.autoInterestPercent,
  });
}
