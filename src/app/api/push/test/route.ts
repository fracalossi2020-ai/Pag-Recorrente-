import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { sendPushToUser } from "@/lib/web-push";

export async function POST() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  await sendPushToUser(session.userId, {
    title: "PagRecorrente",
    body: "Notificações push estão funcionando!",
    url: "/dashboard",
  });

  return NextResponse.json({ success: true });
}
