"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Copy, Check } from "lucide-react";
import QRCode from "qrcode";
import { formatCurrency, formatDate } from "@/lib/utils";

interface ChargeData {
  id: string;
  description: string;
  value: number;
  dueDate: string;
  status: string;
  pixCode: string | null;
  pixQrCodeBase64: string | null;
  customerName: string;
  receiver: {
    name: string;
    cpfCnpj: string | null;
    pixKey: string | null;
    pixKeyType: string | null;
    bankName: string | null;
    bankAgency: string | null;
    bankAccount: string | null;
    accountType: string | null;
  };
}

export default function PagamentoPage() {
  const params = useParams();
  const [charge, setCharge] = useState<ChargeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [copiedBank, setCopiedBank] = useState(false);
  const [copiedPixCode, setCopiedPixCode] = useState(false);
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/public/charge/${params.id}`)
      .then((r) => {
        if (!r.ok) throw new Error("Não encontrada");
        return r.json();
      })
      .then(setCharge)
      .catch(() => setError("Cobrança não encontrada"))
      .finally(() => setLoading(false));
  }, [params.id]);

  useEffect(() => {
    if (!charge?.pixCode) return;
    if (charge.pixQrCodeBase64) {
      setQrCodeDataUrl(`data:image/png;base64,${charge.pixQrCodeBase64}`);
      return;
    }
    QRCode.toDataURL(charge.pixCode, {
      width: 256,
      margin: 2,
      color: { dark: "#000000", light: "#ffffff" },
    })
      .then(setQrCodeDataUrl)
      .catch(() => setQrCodeDataUrl(null));
  }, [charge?.pixCode, charge?.pixQrCodeBase64]);

  async function copyPix() {
    if (!charge?.receiver.pixKey) return;
    await navigator.clipboard.writeText(charge.receiver.pixKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  }

  async function copyBankDetails() {
    if (!charge?.receiver) return;
    const r = charge.receiver;
    const text = [
      `Banco: ${r.bankName}`,
      `Agência: ${r.bankAgency}`,
      `Conta: ${r.bankAccount}`,
      r.accountType === "CORRENTE" ? "Tipo: Conta Corrente" : r.accountType === "POUPANCA" ? "Tipo: Conta Poupança" : "",
      `Titular: ${r.name}`,
    ].filter(Boolean).join("\n");
    await navigator.clipboard.writeText(text);
    setCopiedBank(true);
    setTimeout(() => setCopiedBank(false), 3000);
  }

  async function copyPixCode() {
    if (!charge?.pixCode) return;
    await navigator.clipboard.writeText(charge.pixCode);
    setCopiedPixCode(true);
    setTimeout(() => setCopiedPixCode(false), 3000);
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface">
        <p className="text-muted">Carregando...</p>
      </div>
    );
  }

  if (error || !charge) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface">
        <div className="text-center">
          <p className="text-lg font-semibold">{error}</p>
          <p className="text-muted text-sm mt-2">
            Verifique se o link está correto
          </p>
        </div>
      </div>
    );
  }

  const isPaid = charge.status === "PAID";
  const r = charge.receiver;
  const hasBank = r.bankName && r.bankAgency && r.bankAccount;

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface p-4">
      <div className="w-full max-w-md bg-background rounded-2xl shadow-lg border border-border overflow-hidden">
        <div className="bg-primary p-6 text-white text-center">
          <h1 className="text-xl font-bold">PagRecorrente</h1>
          <p className="text-sm opacity-80 mt-1">Pagamento via Pix</p>
        </div>

        <div className="p-6 space-y-5">
          {isPaid ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Check className="text-success" size={32} />
              </div>
              <h2 className="text-xl font-bold text-success">
                Pagamento Confirmado
              </h2>
              <p className="text-muted mt-2">
                Obrigado, {charge.customerName}!
              </p>
            </div>
          ) : (
            <>
              <div className="text-center">
                <p className="text-sm text-muted">Olá, {charge.customerName}</p>
                <h2 className="text-lg font-semibold mt-1">
                  {charge.description}
                </h2>
              </div>

              <div className="bg-surface rounded-xl p-4 text-center">
                <p className="text-sm text-muted mb-1">Valor</p>
                <p className="text-3xl font-bold text-primary">
                  {formatCurrency(charge.value)}
                </p>
                <p className="text-sm text-muted mt-2">
                  Vencimento: {formatDate(charge.dueDate)}
                </p>
              </div>

              {charge.pixCode ? (
                <div className="space-y-3">
                  <p className="text-sm font-medium text-center">
                    Escaneie o QR Code para pagar:
                  </p>
                  <div className="flex justify-center">
                    {qrCodeDataUrl ? (
                      <div className="bg-white rounded-2xl p-4 shadow-sm">
                        <img
                          src={qrCodeDataUrl}
                          alt="QR Code Pix"
                          className="w-56 h-56"
                        />
                      </div>
                    ) : (
                      <div className="w-56 h-56 bg-surface rounded-2xl flex items-center justify-center">
                        <p className="text-sm text-muted">Gerando QR Code...</p>
                      </div>
                    )}
                  </div>
                  <div className="bg-surface rounded-xl p-4 space-y-2">
                    <p className="text-xs text-muted text-center">
                      Ou copie o código Pix:
                    </p>
                    <div className="flex items-center gap-2">
                      <p className="font-mono text-xs flex-1 break-all bg-white rounded-lg p-2 border border-border">
                        {charge.pixCode}
                      </p>
                    </div>
                    <button
                      onClick={copyPixCode}
                      className={`w-full px-3 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-1 transition-colors ${
                        copiedPixCode
                          ? "bg-success text-white"
                          : "bg-primary text-white hover:bg-primary-hover"
                      }`}
                    >
                      {copiedPixCode ? (
                        <>
                          <Check size={14} />
                          Copiado!
                        </>
                      ) : (
                        <>
                          <Copy size={14} />
                          Copia e Cola
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ) : r.pixKey ? (
                <div className="space-y-3">
                  <p className="text-sm font-medium text-center">
                    Pague via Pix para:
                  </p>
                  <div className="bg-surface rounded-xl p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs text-muted">Recebedor</p>
                        <p className="font-medium">{r.name}</p>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-muted">
                        Chave Pix ({r.pixKeyType || "Pix"})
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <p className="font-mono text-sm flex-1 break-all">
                          {r.pixKey}
                        </p>
                        <button
                          onClick={copyPix}
                          className={`px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1 transition-colors shrink-0 ${
                            copied
                              ? "bg-success text-white"
                              : "bg-primary text-white hover:bg-primary-hover"
                          }`}
                        >
                          {copied ? (
                            <>
                              <Check size={14} />
                              Copiado!
                            </>
                          ) : (
                            <>
                              <Copy size={14} />
                              Copiar
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}

              {hasBank && (
                <div className="space-y-3">
                  <p className="text-sm font-medium text-center">
                    Ou faça transferência bancária:
                  </p>
                  <div className="bg-surface rounded-xl p-4 space-y-2">
                    <div className="flex justify-between">
                      <div>
                        <p className="text-xs text-muted">Banco</p>
                        <p className="font-medium">{r.bankName}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted">Agência</p>
                        <p className="font-medium">{r.bankAgency}</p>
                      </div>
                    </div>
                    <div className="flex justify-between">
                      <div>
                        <p className="text-xs text-muted">Conta</p>
                        <p className="font-medium">{r.bankAccount}</p>
                      </div>
                      {r.accountType && (
                        <div>
                          <p className="text-xs text-muted">Tipo</p>
                          <p className="font-medium">
                            {r.accountType === "CORRENTE"
                              ? "Corrente"
                              : "Poupança"}
                          </p>
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="text-xs text-muted">Titular</p>
                      <p className="font-medium">{r.name}</p>
                    </div>
                    <button
                      onClick={copyBankDetails}
                      className={`w-full mt-2 px-3 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-1 transition-colors ${
                        copiedBank
                          ? "bg-success text-white"
                          : "border border-border hover:bg-surface"
                      }`}
                    >
                      {copiedBank ? (
                        <>
                          <Check size={14} />
                          Copiado!
                        </>
                      ) : (
                        <>
                          <Copy size={14} />
                          Copiar dados bancários
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              <p className="text-xs text-muted text-center">
                Após o pagamento, o recebedor confirmará manualmente.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
