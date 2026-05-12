import jsPDF from "jspdf";

function numberToWords(n: number): string {
  if (n === 0) return "zero";

  const units = [
    "", "um", "dois", "três", "quatro", "cinco",
    "seis", "sete", "oito", "nove", "dez",
    "onze", "doze", "treze", "quatorze", "quinze",
    "dezesseis", "dezessete", "dezoito", "dezenove",
  ];
  const tens = [
    "", "", "vinte", "trinta", "quarenta", "cinquenta",
    "sessenta", "setenta", "oitenta", "noventa",
  ];
  const hundreds = [
    "", "cento", "duzentos", "trezentos", "quatrocentos",
    "quinhentos", "seiscentos", "setecentos", "oitocentos", "novecentos",
  ];

  function convert(num: number): string {
    if (num === 0) return "";
    if (num === 100) return "cem";
    if (num < 20) return units[num];
    if (num < 100) {
      const t = Math.floor(num / 10);
      const u = num % 10;
      return u === 0 ? tens[t] : `${tens[t]} e ${units[u]}`;
    }
    if (num < 1000) {
      const h = Math.floor(num / 100);
      const rest = num % 100;
      return rest === 0 ? hundreds[h] : `${hundreds[h]} e ${convert(rest)}`;
    }
    if (num < 1000000) {
      const thousands = Math.floor(num / 1000);
      const rest = num % 1000;
      const thousandStr = thousands === 1 ? "mil" : `${convert(thousands)} mil`;
      return rest === 0 ? thousandStr : `${thousandStr} e ${convert(rest)}`;
    }
    const millions = Math.floor(num / 1000000);
    const rest = num % 1000000;
    const millionStr = millions === 1 ? "um milhão" : `${convert(millions)} milhões`;
    return rest === 0 ? millionStr : `${millionStr}, ${convert(rest)}`;
  }

  const reais = Math.floor(n);
  const centavos = Math.round((n - reais) * 100);

  let result = "";
  if (reais > 0) {
    result += convert(reais);
    result += reais === 1 ? " real" : " reais";
  }
  if (centavos > 0) {
    if (reais > 0) result += " e ";
    result += convert(centavos);
    result += centavos === 1 ? " centavo" : " centavos";
  }

  return result;
}

export function generateReceipt(data: {
  receiverName: string;
  receiverCpfCnpj: string;
  payerName: string;
  description: string;
  value: number;
  paymentDate: string;
}): Buffer {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setDrawColor(0);
  doc.setLineWidth(0.5);
  doc.rect(15, 15, pageWidth - 30, 25);

  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text("RECIBO DE PAGAMENTO", pageWidth / 2, 30, { align: "center" });

  let y = 55;
  const left = 20;
  const lineHeight = 8;

  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("Recebedor:", left, y);
  doc.setFont("helvetica", "normal");
  doc.text(data.receiverName, left + 35, y);
  y += lineHeight;

  doc.setFont("helvetica", "bold");
  doc.text("CPF/CNPJ:", left, y);
  doc.setFont("helvetica", "normal");
  doc.text(data.receiverCpfCnpj || "Não informado", left + 35, y);
  y += lineHeight + 4;

  doc.setFont("helvetica", "bold");
  doc.text("Pagador:", left, y);
  doc.setFont("helvetica", "normal");
  doc.text(data.payerName, left + 35, y);
  y += lineHeight + 4;

  doc.setFont("helvetica", "bold");
  doc.text("Descrição:", left, y);
  doc.setFont("helvetica", "normal");
  const descLines = doc.splitTextToSize(data.description, pageWidth - 70);
  doc.text(descLines, left + 35, y);
  y += descLines.length * lineHeight + 4;

  const formattedValue = data.value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  doc.setFont("helvetica", "bold");
  doc.text("Valor:", left, y);
  doc.setFont("helvetica", "normal");
  doc.text(formattedValue, left + 35, y);
  y += lineHeight;

  doc.setFont("helvetica", "bold");
  doc.text("Valor por extenso:", left, y);
  doc.setFont("helvetica", "normal");
  doc.text(numberToWords(data.value), left + 55, y);
  y += lineHeight + 4;

  doc.setFont("helvetica", "bold");
  doc.text("Data do pagamento:", left, y);
  doc.setFont("helvetica", "normal");
  doc.text(data.paymentDate, left + 60, y);
  y += lineHeight + 20;

  doc.setFontSize(9);
  doc.setFont("helvetica", "italic");
  doc.text(
    "Declaro que recebi o valor acima descrito, dando plena e geral quitação.",
    pageWidth / 2,
    y,
    { align: "center" }
  );
  y += 25;

  doc.setDrawColor(0);
  doc.setLineWidth(0.3);
  doc.line(pageWidth / 2 - 40, y, pageWidth / 2 + 40, y);
  y += 5;
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text(data.receiverName, pageWidth / 2, y, { align: "center" });

  return Buffer.from(doc.output("arraybuffer"));
}
