import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { PLAN_LIMITS } from "@/lib/plans";

const customerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().min(10),
  cpfCnpj: z.string().optional().or(z.literal("")),
});

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search") || "";

  const customers = await prisma.customer.findMany({
    where: {
      userId: session.userId,
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { phone: { contains: search } },
              { email: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    include: {
      tags: { include: { tag: { select: { id: true, name: true, color: true } } } },
    },
  });

  return NextResponse.json(customers.map(c => ({
    ...c,
    tags: c.tags,
  })));
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const data = customerSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { plan: true },
    });

    const limits = PLAN_LIMITS[user?.plan as keyof typeof PLAN_LIMITS] || PLAN_LIMITS.FREE;
    const customerCount = await prisma.customer.count({
      where: { userId: session.userId },
    });

    if (customerCount >= limits.maxCustomers) {
      return NextResponse.json(
        { error: `Limite do plano ${user?.plan || "FREE"} atingido. Faça upgrade para ter mais recursos.` },
        { status: 403 }
      );
    }

    const customer = await prisma.customer.create({
      data: {
        userId: session.userId,
        name: data.name,
        email: data.email || null,
        phone: data.phone,
        cpfCnpj: data.cpfCnpj || null,
      },
    });

    return NextResponse.json(customer, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
