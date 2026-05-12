import axios from "axios";

const ASAAS_BASE = "https://api.asaas.com/v3";

export function createAsaasClient(apiKey: string) {
  return axios.create({
    baseURL: ASAAS_BASE,
    headers: { access_token: apiKey },
  });
}

export interface CreatePixChargeParams {
  apiKey: string;
  walletId: string;
  customerName: string;
  customerCpfCnpj?: string;
  customerEmail?: string;
  customerPhone?: string;
  description: string;
  value: number;
  dueDate: string;
  externalReference: string;
  fineEnabled?: boolean;
  finePercent?: number;
  interestEnabled?: boolean;
  interestPercent?: number;
}

export async function createPixCharge(params: CreatePixChargeParams) {
  const client = createAsaasClient(params.apiKey);

  const customerRes = await client.post("/customers", {
    name: params.customerName,
    cpfCnpj: params.customerCpfCnpj,
    email: params.customerEmail,
    phone: params.customerPhone,
  });

  const customerId = customerRes.data.id;

  const paymentData: any = {
    customer: customerId,
    billingType: "PIX",
    value: params.value,
    description: params.description,
    dueDate: params.dueDate,
    externalReference: params.externalReference,
    walletId: params.walletId || undefined,
  };

  if (params.fineEnabled && params.finePercent) {
    paymentData.fine = {
      value: params.finePercent,
      type: "PERCENTAGE",
    };
  }

  if (params.interestEnabled && params.interestPercent) {
    paymentData.interest = {
      value: params.interestPercent,
      type: "PERCENTAGE",
    };
  }

  const paymentRes = await client.post("/payments", paymentData);

  const paymentId = paymentRes.data.id;

  const pixRes = await client.get(`/payments/${paymentId}/pixQrCode`);

  return {
    asaasPaymentId: paymentId,
    asaasCustomerId: customerId,
    pixCode: pixRes.data.payload as string,
    pixQrCodeBase64: pixRes.data.encodedImage as string,
    pixUrl: pixRes.data.qrCodeUrl as string,
  };
}

export async function getPixStatus(apiKey: string, paymentId: string) {
  const client = createAsaasClient(apiKey);
  const res = await client.get(`/payments/${paymentId}`);
  return res.data;
}

export async function deletePayment(apiKey: string, paymentId: string) {
  const client = createAsaasClient(apiKey);
  await client.delete(`/payments/${paymentId}`);
}
