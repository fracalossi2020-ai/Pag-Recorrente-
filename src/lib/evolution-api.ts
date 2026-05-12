import axios from "axios";

const EVO_URL = process.env.EVOLUTION_API_URL || "http://localhost:8080";
const EVO_KEY = process.env.EVOLUTION_API_KEY || "";

function evoApi() {
  return axios.create({
    baseURL: EVO_URL,
    headers: {
      apikey: EVO_KEY,
      "Content-Type": "application/json",
    },
    timeout: 30000,
  });
}

export async function createInstance(instanceName: string) {
  const api = evoApi();
  const res = await api.post("/instance/create", {
    instanceName,
    qrcode: true,
    integration: "WHATSAPP-BAILEYS",
  });
  return res.data;
}

function extractQRCode(data: any): string | null {
  const qr = data?.qrcode || data;
  const base64 = qr?.base64;
  const code = qr?.code;
  if (base64) return base64;
  if (code) return code;
  return null;
}

export async function connectInstance(instanceName: string) {
  const api = evoApi();
  const res = await api.get(`/instance/connect/${instanceName}`);
  return res.data;
}

export async function fetchQRCode(instanceName: string): Promise<string | null> {
  try {
    const api = evoApi();
    const res = await api.get(`/instance/connect/${instanceName}`);
    return extractQRCode(res.data);
  } catch (err: any) {
    console.error("[fetchQRCode] Erro:", err?.response?.data || err?.message || err);
    return null;
  }
}

export async function fetchConnectionStatus(instanceName: string): Promise<{
  instance?: {
    state: string;
  };
  state?: string;
  statusReason?: string;
}> {
  const api = evoApi();
  const res = await api.get(`/instance/connectionState/${instanceName}`);
  return res.data;
}

export async function fetchContacts(instanceName: string): Promise<
  {
    id: string;
    name: string | null;
    number: string;
    pushName?: string | null;
  }[]
> {
  try {
    const api = evoApi();
    const res = await api.post(`/chat/findContacts/${instanceName}`, {});
    const data = res.data || [];
    const raw = Array.isArray(data) ? data : data.contacts || data.result || [];

    const seen = new Set<string>();
    return raw
      .map((c: any) => {
        const jid = c.id || c.remoteJid || c.jid || "";
        if (!jid || jid.includes("@g.us") || jid.includes("@broadcast")) return null;
        const number = jid.replace(/@s\.whatsapp\.net|@c\.us/g, "");
        if (!number || seen.has(number)) return null;
        seen.add(number);
        const name = c.pushName || c.name || c.notify || c.verifiedName || number;
        return { id: jid, name, number, pushName: c.pushName || null };
      })
      .filter(Boolean) as { id: string; name: string; number: string; pushName: string | null }[];
  } catch (err: any) {
    console.error("[fetchContacts] Erro:", err?.response?.data || err?.message || err);
    return [];
  }
}

export async function sendTextMessage(
  instanceName: string,
  phone: string,
  message: string
) {
  const api = evoApi();
  let number = phone.replace(/\D/g, "");
  if (!number.startsWith("55")) {
    number = "55" + number;
  }

  await api.post(`/message/sendText/${instanceName}`, {
    number,
    textMessage: { text: message },
  });
}

export async function disconnectInstance(instanceName: string) {
  const api = evoApi();
  try {
    await api.delete(`/instance/logout/${instanceName}`);
  } catch {}
  try {
    await api.delete(`/instance/delete/${instanceName}`);
  } catch {}
}

export async function deleteInstance(instanceName: string) {
  const api = evoApi();
  try {
    await api.delete(`/instance/delete/${instanceName}`);
  } catch {}
}
