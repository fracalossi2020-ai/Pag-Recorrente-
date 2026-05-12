export interface ExportCharge {
  description: string;
  value: number;
  dueDate: Date;
  status: string;
  customer: { name: string; phone: string };
  paidAt: Date | null;
  fineAmount: number | null;
  interestAmount: number | null;
}

export function generateCSV(charges: ExportCharge[]): string {
  const headers = [
    "Cliente",
    "Telefone",
    "Descrição",
    "Valor Original",
    "Multa",
    "Juros",
    "Valor Total",
    "Vencimento",
    "Status",
    "Data Pagamento",
  ];

  const statusMap: Record<string, string> = {
    PENDING: "Pendente",
    PAID: "Pago",
    OVERDUE: "Vencida",
    CANCELLED: "Cancelada",
  };

  const rows = charges.map((c) => {
    const fine = c.fineAmount || 0;
    const interest = c.interestAmount || 0;
    const total = c.value + fine + interest;
    return [
      c.customer.name,
      c.customer.phone,
      `"${c.description.replace(/"/g, '""')}"`,
      c.value.toFixed(2),
      fine.toFixed(2),
      interest.toFixed(2),
      total.toFixed(2),
      new Date(c.dueDate).toLocaleDateString("pt-BR"),
      statusMap[c.status] || c.status,
      c.paidAt ? new Date(c.paidAt).toLocaleDateString("pt-BR") : "",
    ];
  });

  const total = charges.reduce((s, c) => s + c.value, 0);
  const totalFines = charges.reduce((s, c) => s + (c.fineAmount || 0), 0);
  const totalInterest = charges.reduce((s, c) => s + (c.interestAmount || 0), 0);
  rows.push(["", "", "TOTAL", total.toFixed(2), totalFines.toFixed(2), totalInterest.toFixed(2), (total + totalFines + totalInterest).toFixed(2), "", "", ""]);

  return [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
}
