function formatPhone(phone: string): string {
  let cleaned = phone.replace(/\D/g, "");
  if (!cleaned.startsWith("55")) {
    cleaned = "55" + cleaned;
  }
  return cleaned;
}

export function buildChargeMessage(params: {
  customerName: string;
  value: number;
  dueDate: string;
  description: string;
  paymentUrl: string;
  pixKey: string;
  pixKeyType: string;
  receiverName: string;
}): string {
  const valor = params.value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  return (
    `Olá ${params.customerName}! 👋\n\n` +
    `Você tem uma cobrança pendente:\n\n` +
    `📄 ${params.description}\n` +
    `💰 Valor: ${valor}\n` +
    `📅 Vencimento: ${params.dueDate}\n\n` +
    `🔑 Chave Pix (${params.pixKeyType || "Pix"}): ${params.pixKey}\n` +
    `👤 Recebedor: ${params.receiverName}\n\n` +
    `Ou acesse: ${params.paymentUrl}\n\n` +
    `Obrigado!`
  );
}

export function buildReminderMessage(params: {
  customerName: string;
  value: number;
  dueDate: string;
  description: string;
  paymentUrl: string;
  overdue: boolean;
  pixKey?: string;
  pixKeyType?: string;
  receiverName?: string;
}): string {
  const valor = params.value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  const prefix = params.overdue
    ? `⚠️ *Lembrete: Cobrança vencida*\n\nOlá ${params.customerName}, sua cobrança está vencida:`
    : `🔔 *Lembrete: Cobrança vence hoje*\n\nOlá ${params.customerName}, sua cobrança vence hoje:`;

  let pixLine = "";
  if (params.pixKey) {
    pixLine = `\n🔑 Chave Pix (${params.pixKeyType || "Pix"}): ${params.pixKey}\n👤 Recebedor: ${params.receiverName}`;
  }

  return (
    `${prefix}\n\n` +
    `📄 ${params.description}\n` +
    `💰 Valor: ${valor}\n` +
    `📅 Vencimento: ${params.dueDate}` +
    pixLine +
    `\n\nPague agora: ${params.paymentUrl}`
  );
}
