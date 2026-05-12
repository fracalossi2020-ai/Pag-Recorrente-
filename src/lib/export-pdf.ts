import fs from "fs";
import path from "path";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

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

function loadFont(fontPath: string): string {
  const resolved = path.isAbsolute(fontPath) ? fontPath : path.join(process.cwd(), fontPath);
  const buf = fs.readFileSync(resolved);
  return buf.toString("base64");
}

export function generatePDF(
  charges: ExportCharge[],
  periodLabel: string,
  userName: string
): Buffer {
  const doc = new jsPDF();

  const fontRegular = loadFont(path.join(process.cwd(), "public", "fonts", "Arial.ttf"));
  const fontBold = loadFont(path.join(process.cwd(), "public", "fonts", "Arial-Bold.ttf"));

  doc.addFileToVFS("Arial.ttf", fontRegular);
  doc.addFont("Arial.ttf", "Arial", "normal");
  doc.addFileToVFS("Arial-Bold.ttf", fontBold);
  doc.addFont("Arial-Bold.ttf", "Arial", "bold");

  doc.setFont("Arial", "bold");
  doc.setFontSize(18);
  doc.text("PagRecorrente - Relatório de Cobranças", 14, 22);

  doc.setFont("Arial", "normal");
  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(`Período: ${periodLabel}`, 14, 30);
  doc.text(`Gerado em: ${new Date().toLocaleDateString("pt-BR")} por ${userName}`, 14, 36);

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
      c.description,
      `R$ ${c.value.toFixed(2)}`,
      fine > 0 ? `R$ ${fine.toFixed(2)}` : "-",
      interest > 0 ? `R$ ${interest.toFixed(2)}` : "-",
      `R$ ${total.toFixed(2)}`,
      new Date(c.dueDate).toLocaleDateString("pt-BR"),
      statusMap[c.status] || c.status,
      c.paidAt ? new Date(c.paidAt).toLocaleDateString("pt-BR") : "-",
    ];
  });

  autoTable(doc, {
    startY: 44,
    head: [["Cliente", "Descrição", "Valor", "Multa", "Juros", "Total", "Vencimento", "Status", "Pgto"]],
    body: rows,
    styles: { fontSize: 7, font: "Arial" },
    headStyles: { fillColor: [59, 130, 246], font: "Arial", fontStyle: "bold" },
    alternateRowStyles: { fillColor: [245, 247, 250] },
  });

  const total = charges.reduce((s, c) => s + c.value, 0);
  const totalFines = charges.reduce((s, c) => s + (c.fineAmount || 0), 0);
  const totalInterest = charges.reduce((s, c) => s + (c.interestAmount || 0), 0);
  const paid = charges.filter((c) => c.status === "PAID");
  const pending = charges.filter((c) => c.status === "PENDING");
  const overdue = charges.filter((c) => c.status === "OVERDUE");

  const finalY = (doc as any).lastAutoTable?.finalY || 200;
  const summaryY = finalY + 12;

  doc.setFont("Arial", "bold");
  doc.setFontSize(11);
  doc.setTextColor(0);
  doc.text("Resumo", 14, summaryY);

  doc.setFont("Arial", "normal");
  doc.setFontSize(9);
  doc.setTextColor(80);
  doc.text(`Total de cobranças: ${charges.length}`, 14, summaryY + 7);
  doc.text(`Total original: R$ ${total.toFixed(2)}`, 14, summaryY + 13);
  doc.text(`Total multas: R$ ${totalFines.toFixed(2)}`, 14, summaryY + 19);
  doc.text(`Total juros: R$ ${totalInterest.toFixed(2)}`, 14, summaryY + 25);
  doc.text(`Total geral (com penalidades): R$ ${(total + totalFines + totalInterest).toFixed(2)}`, 14, summaryY + 31);
  doc.text(
    `Pagas: ${paid.length} (R$ ${paid.reduce((s, c) => s + c.value, 0).toFixed(2)})`,
    14,
    summaryY + 37
  );
  doc.text(
    `Pendentes: ${pending.length} (R$ ${pending.reduce((s, c) => s + c.value, 0).toFixed(2)})`,
    14,
    summaryY + 43
  );
  doc.text(
    `Vencidas: ${overdue.length} (R$ ${overdue.reduce((s, c) => s + c.value, 0).toFixed(2)})`,
    14,
    summaryY + 49
  );

  return Buffer.from(doc.output("arraybuffer"));
}
