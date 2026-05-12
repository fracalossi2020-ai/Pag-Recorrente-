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

  const tag = await prisma.tag.findFirst({
    where: { id, userId: session.userId },
  });
  if (!tag) {
    return NextResponse.json({ error: "Tag não encontrada" }, { status: 404 });
  }

  await prisma.$transaction([
    prisma.customerTag.deleteMany({ where: { tagId: id } }),
    prisma.tag.delete({ where: { id } }),
  ]);

  return NextResponse.json({ success: true });
}
