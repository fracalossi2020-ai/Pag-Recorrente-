import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

const BRAND_NAME = "PagRecorrente";
const BRAND_COLOR = "#16a34a";

function sanitize(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");
}

function baseTemplate(content: string): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:24px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:8px;overflow:hidden;">
        <tr><td style="background-color:${BRAND_COLOR};padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:24px;font-weight:bold;">${BRAND_NAME}</h1>
        </td></tr>
        <tr><td style="padding:32px;color:#1a1a1a;font-size:16px;line-height:1.6;">
          ${content}
        </td></tr>
        <tr><td style="padding:16px 32px;border-top:1px solid #e5e5e5;text-align:center;">
          <p style="margin:0;color:#999999;font-size:12px;">Enviado por ${BRAND_NAME}</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function formatCurrency(value: number): string {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function chargeDetailsTable(details: {
  description: string;
  value: number;
  dueDate: string;
  customerName?: string;
}): string {
  return `
    <table width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;border:1px solid #e5e5e5;border-radius:6px;overflow:hidden;">
      ${
        details.customerName
          ? `<tr><td style="padding:12px 16px;border-bottom:1px solid #e5e5e5;color:#666;font-size:14px;">Cliente</td><td style="padding:12px 16px;border-bottom:1px solid #e5e5e5;font-size:14px;font-weight:bold;">${sanitize(details.customerName)}</td></tr>`
          : ""
      }
      <tr><td style="padding:12px 16px;border-bottom:1px solid #e5e5e5;color:#666;font-size:14px;">Descrição</td><td style="padding:12px 16px;border-bottom:1px solid #e5e5e5;font-size:14px;font-weight:bold;">${sanitize(details.description)}</td></tr>
      <tr><td style="padding:12px 16px;border-bottom:1px solid #e5e5e5;color:#666;font-size:14px;">Valor</td><td style="padding:12px 16px;border-bottom:1px solid #e5e5e5;font-size:14px;font-weight:bold;color:${BRAND_COLOR};">${formatCurrency(details.value)}</td></tr>
      <tr><td style="padding:12px 16px;color:#666;font-size:14px;">Vencimento</td><td style="padding:12px 16px;font-size:14px;font-weight:bold;">${details.dueDate}</td></tr>
    </table>`;
}

export async function sendEmail({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}) {
  try {
    if (!resend || !process.env.RESEND_API_KEY) {
      console.log("[email] RESEND_API_KEY not set, skipping send to:", to);
      return;
    }
    await resend.emails.send({
      from: `${BRAND_NAME} <noreply@${process.env.EMAIL_DOMAIN || "pagrecorrente.com"}>`,
      to,
      subject,
      html,
    });
  } catch (err) {
    console.error("[email] Failed to send email:", err);
  }
}

export async function sendPasswordResetEmail(
  to: string,
  resetUrl: string
) {
  const html = baseTemplate(`
    <h2 style="margin:0 0 16px;color:#1a1a1a;">Redefinição de senha</h2>
    <p style="margin:0 0 16px;">Recebemos uma solicitação para redefinir sua senha. Clique no botão abaixo para criar uma nova senha:</p>
    <table cellpadding="0" cellspacing="0" style="margin:24px 0;">
      <tr><td style="background-color:${BRAND_COLOR};border-radius:6px;">
        <a href="${resetUrl}" style="display:inline-block;padding:12px 32px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:16px;">Redefinir senha</a>
      </td></tr>
    </table>
    <p style="margin:0 0 8px;color:#666;font-size:14px;">Se o botão não funcionar, copie e cole o link abaixo no seu navegador:</p>
    <p style="margin:0;color:${BRAND_COLOR};font-size:14px;word-break:break-all;">${resetUrl}</p>
    <p style="margin:16px 0 0;color:#999;font-size:14px;">Se você não solicitou essa redefinição, ignore este email.</p>
  `);
  await sendEmail({ to, subject: "Redefinição de senha - PagRecorrente", html });
}

export async function sendChargeCreatedEmail(
  to: string,
  chargeDetails: {
    description: string;
    value: number;
    dueDate: string;
    customerName: string;
    paymentUrl?: string;
  }
) {
  let cta = "";
  if (chargeDetails.paymentUrl) {
    cta = `
      <table cellpadding="0" cellspacing="0" style="margin:24px 0;">
        <tr><td style="background-color:${BRAND_COLOR};border-radius:6px;">
          <a href="${chargeDetails.paymentUrl}" style="display:inline-block;padding:12px 32px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:16px;">Ver cobrança</a>
        </td></tr>
      </table>`;
  }
  const html = baseTemplate(`
    <h2 style="margin:0 0 16px;color:#1a1a1a;">Nova cobrança criada</h2>
    <p style="margin:0 0 8px;">Olá <strong>${sanitize(chargeDetails.customerName)}</strong>,</p>
    <p style="margin:0 0 16px;">Uma nova cobrança foi criada para você. Confira os detalhes abaixo:</p>
    ${chargeDetailsTable(chargeDetails)}
    ${cta}
    <p style="margin:0;color:#666;font-size:14px;">Fique atento ao vencimento para evitar atrasos.</p>
  `);
  await sendEmail({ to, subject: "Nova cobrança - PagRecorrente", html });
}

export async function sendPaymentConfirmedEmail(
  to: string,
  chargeDetails: {
    description: string;
    value: number;
    dueDate: string;
    customerName: string;
    paidAt?: string;
  }
) {
  const html = baseTemplate(`
    <h2 style="margin:0 0 16px;color:${BRAND_COLOR};">Pagamento confirmado ✓</h2>
    <p style="margin:0 0 8px;">Olá <strong>${sanitize(chargeDetails.customerName)}</strong>,</p>
    <p style="margin:0 0 16px;">Seu pagamento foi confirmado com sucesso! Aqui estão os detalhes:</p>
    ${chargeDetailsTable(chargeDetails)}
    ${
      chargeDetails.paidAt
        ? `<p style="margin:0 0 16px;color:#666;font-size:14px;">Pago em: <strong>${chargeDetails.paidAt}</strong></p>`
        : ""
    }
    <p style="margin:0;color:#666;font-size:14px;">Obrigado por seu pagamento!</p>
  `);
  await sendEmail({ to, subject: "Pagamento confirmado - PagRecorrente", html });
}

export async function sendOverdueReminderEmail(
  to: string,
  chargeDetails: {
    description: string;
    value: number;
    dueDate: string;
    customerName: string;
    paymentUrl?: string;
  }
) {
  let cta = "";
  if (chargeDetails.paymentUrl) {
    cta = `
      <table cellpadding="0" cellspacing="0" style="margin:24px 0;">
        <tr><td style="background-color:#dc2626;border-radius:6px;">
          <a href="${chargeDetails.paymentUrl}" style="display:inline-block;padding:12px 32px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:16px;">Pagar agora</a>
        </td></tr>
      </table>`;
  }
  const html = baseTemplate(`
    <h2 style="margin:0 0 16px;color:#dc2626;">Cobrança vencida</h2>
    <p style="margin:0 0 8px;">Olá <strong>${sanitize(chargeDetails.customerName)}</strong>,</p>
    <p style="margin:0 0 16px;">Sua cobrança está <strong style="color:#dc2626;">vencida</strong>. Por favor, regularize o pagamento o mais rápido possível:</p>
    ${chargeDetailsTable(chargeDetails)}
    ${cta}
    <p style="margin:0;color:#666;font-size:14px;">Em caso de dúvidas, entre em contato com o credor.</p>
  `);
  await sendEmail({ to, subject: "Cobrança vencida - PagRecorrente", html });
}

export async function sendReceiptEmail(
  to: string,
  chargeDetails: {
    customerName: string;
    description: string;
  },
  pdfBuffer: Buffer
) {
  const html = baseTemplate(`
    <h2 style="margin:0 0 16px;color:#1a1a1a;">Recibo de Pagamento</h2>
    <p style="margin:0 0 8px;">Olá <strong>${sanitize(chargeDetails.customerName)}</strong>,</p>
    <p style="margin:0 0 16px;">Seu recibo de pagamento está em anexo.</p>
    <p style="margin:0;color:#666;font-size:14px;">Referente a: <strong>${sanitize(chargeDetails.description)}</strong></p>
  `);

  if (!resend || !process.env.RESEND_API_KEY) {
    console.log("[email] RESEND_API_KEY not set, skipping send to:", to);
    return;
  }

  try {
    await resend.emails.send({
      from: `${BRAND_NAME} <noreply@${process.env.EMAIL_DOMAIN || "pagrecorrente.com"}>`,
      to,
      subject: "Recibo de pagamento - PagRecorrente",
      html,
      attachments: [
        {
          filename: "recibo.pdf",
          content: pdfBuffer.toString("base64"),
        },
      ],
    });
  } catch (err) {
    console.error("[email] Failed to send receipt email:", err);
  }
}

export async function sendPreDueReminderEmail(
  to: string,
  chargeDetails: {
    description: string;
    value: number;
    dueDate: string;
    customerName: string;
    paymentUrl?: string;
  }
) {
  let cta = "";
  if (chargeDetails.paymentUrl) {
    cta = `
      <table cellpadding="0" cellspacing="0" style="margin:24px 0;">
        <tr><td style="background-color:${BRAND_COLOR};border-radius:6px;">
          <a href="${chargeDetails.paymentUrl}" style="display:inline-block;padding:12px 32px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:16px;">Pagar agora</a>
        </td></tr>
      </table>`;
  }
  const html = baseTemplate(`
    <h2 style="margin:0 0 16px;color:#1a1a1a;">Lembrete: cobrança vence amanhã</h2>
    <p style="margin:0 0 8px;">Olá <strong>${sanitize(chargeDetails.customerName)}</strong>,</p>
    <p style="margin:0 0 16px;">Sua cobrança vence <strong>amanhã</strong>. Confira os detalhes e pague antes do vencimento:</p>
    ${chargeDetailsTable(chargeDetails)}
    ${cta}
    <p style="margin:0;color:#666;font-size:14px;">Evite atrasos e mantenha seus pagamentos em dia!</p>
  `);
  await sendEmail({ to, subject: "Lembrete de vencimento - PagRecorrente", html });
}
