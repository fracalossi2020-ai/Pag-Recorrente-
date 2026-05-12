import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { fetchContacts } from "@/lib/evolution-api";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const waSession = await prisma.whatsAppSession.findUnique({
    where: { userId: session.userId },
  });

  if (!waSession || waSession.status !== "CONNECTED") {
    return NextResponse.json(
      { error: "WhatsApp não conectado" },
      { status: 400 }
    );
  }

  try {
    const evoContacts = await fetchContacts(waSession.instanceName);

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.toLowerCase() || "";

    const filtered = search
      ? evoContacts.filter(
          (c) =>
            (c.name && c.name.toLowerCase().includes(search)) ||
            c.number.includes(search)
        )
      : evoContacts;

    const savedContacts = await prisma.whatsAppContact.findMany({
      where: { userId: session.userId },
    });

    const contactMap = new Map(savedContacts.map((c) => [c.phone, c]));

    const contacts = filtered.map((c) => {
      const existing = contactMap.get(c.number);
      return {
        id: existing?.id || null,
        name: c.name || c.number,
        phone: c.number,
        isSelected: existing?.isSelected || false,
      };
    });

    for (const saved of savedContacts) {
      if (!contacts.some((c) => c.phone === saved.phone)) {
        if (!search || saved.name.toLowerCase().includes(search) || saved.phone.includes(search)) {
          contacts.push({
            id: saved.id,
            name: saved.name,
            phone: saved.phone,
            isSelected: saved.isSelected,
          });
        }
      }
    }

    return NextResponse.json({ contacts });
  } catch (err: any) {
    console.error("Erro ao buscar contatos:", err?.response?.data || err);
    return NextResponse.json(
      { error: "Erro ao buscar contatos do WhatsApp" },
      { status: 500 }
    );
  }
}
