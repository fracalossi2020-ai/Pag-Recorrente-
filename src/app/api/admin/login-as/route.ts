import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, createToken, setSessionCookie } from "@/lib/auth";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const admin = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { isAdmin: true },
  });

  if (!admin?.isAdmin) return NextResponse.json({ error: "Acesso negado" }, { status: 403 });

  const { userId } = await req.json();
  if (!userId) return NextResponse.json({ error: "userId obrigatório" }, { status: 400 });

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true },
  });

  if (!target) return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 });

  const token = await createToken(target.id);
  await setSessionCookie(token);

  return NextResponse.json({ success: true, user: target });
}
