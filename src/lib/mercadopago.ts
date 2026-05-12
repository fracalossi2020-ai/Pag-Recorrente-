import { MercadoPagoConfig, Payment } from "mercadopago";

export function createMPClient(accessToken: string) {
  return new MercadoPagoConfig({ accessToken });
}

export interface CreateMPPixParams {
  accessToken: string;
  customerName: string;
  customerCpfCnpj?: string;
  customerEmail?: string;
  customerPhone?: string;
  description: string;
  value: number;
  notificationUrl?: string;
  externalReference: string;
}

export async function createPixPayment(params: CreateMPPixParams) {
  const client = createMPClient(params.accessToken);
  const payment = new Payment(client);

  const names = params.customerName.trim().split(" ");
  const firstName = names[0];
  const lastName = names.length > 1 ? names.slice(1).join(" ") : firstName;

  const body: any = {
    transaction_amount: params.value,
    description: params.description,
    payment_method_id: "pix",
    external_reference: params.externalReference,
    payer: {
      first_name: firstName,
      last_name: lastName,
    },
  };

  if (params.customerEmail) {
    body.payer.email = params.customerEmail;
  } else {
    body.payer.email = `cliente@pagrecorrente.com`;
  }

  if (params.customerCpfCnpj) {
    const doc = params.customerCpfCnpj.replace(/\D/g, "");
    body.payer.identification = {
      type: doc.length > 11 ? "CNPJ" : "CPF",
      number: doc,
    };
  }

  if (params.notificationUrl) {
    body.notification_url = params.notificationUrl;
  }

  const result = await payment.create({ body });

  const qrData = result.point_of_interaction?.transaction_data;

  return {
    mpPaymentId: String(result.id),
    pixCode: (qrData?.qr_code as string) || null,
    pixQrCodeBase64: (qrData?.qr_code_base64 as string) || null,
  };
}

export async function getPaymentStatus(accessToken: string, paymentId: string) {
  const client = createMPClient(accessToken);
  const payment = new Payment(client);
  const result = await payment.get({ id: paymentId });
  return result;
}

export async function cancelPayment(accessToken: string, paymentId: string) {
  const client = createMPClient(accessToken);
  const payment = new Payment(client);
  await payment.cancel({ id: paymentId });
}
