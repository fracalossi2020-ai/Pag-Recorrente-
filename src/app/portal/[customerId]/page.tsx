"use client";

import { useEffect, useState, use } from "react";
import { Copy, CheckCircle, Landmark, Receipt, Calendar, AlertCircle, Loader2 } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";

interface PortalCharge {
  description: string;
  value: number;
  dueDate: string;
  status: "PENDING" | "PAID" | "OVERDUE" | "CANCELLED";
  paidAt: string | null;
}

interface PortalData {
  customerName: string;
  receiverName: string;
  pixKey: string | null;
  pixKeyType: string | null;
  bankName: string | null;
  bankAgency: string | null;
  bankAccount: string | null;
  charges: PortalCharge[];
}

const statusConfig: Record<string, { label: string; color: string }> = {
  PENDING: { label: "Pendente", color: "bg-yellow-100 text-yellow-800" },
  PAID: { label: "Pago", color: "bg-green-100 text-green-800" },
  OVERDUE: { label: "Vencida", color: "bg-red-100 text-red-800" },
  CANCELLED: { label: "Cancelada", color: "bg-gray-100 text-gray-600" },
};

export default function PortalPage({ params }: { params: Promise<{ customerId: string }> }) {
  const { customerId } = use(params);
  const [data, setData] = useState<PortalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("token");
    if (!token) {
      setError("Link do portal inválido");
      setLoading(false);
      return;
    }
    fetch(`/api/portal/${customerId}?token=${encodeURIComponent(token)}`)
      .then((r) => {
        if (!r.ok) throw new Error("Portal não encontrado");
        return r.json();
      })
      .then((d) => {
        if (d.error) throw new Error(d.error);
        setData(d);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [customerId]);

  async function handleCopyPix() {
    if (!data?.pixKey) return;
    await navigator.clipboard.writeText(data.pixKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-green-50 flex items-center justify-center">
        <div className="flex items-center gap-3 text-green-700">
          <Loader2 size={24} className="animate-spin" />
          <span className="font-medium">Carregando...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-green-50 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <AlertCircle size={48} className="mx-auto mb-4 text-red-500" />
          <h1 className="text-xl font-bold text-gray-900 mb-2">Erro</h1>
          <p className="text-gray-600">{error}</p>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const hasBankInfo = data.bankName || data.bankAgency || data.bankAccount;

  return (
    <div className="min-h-screen bg-green-50">
      <div className="bg-green-600 text-white px-6 py-8">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-2xl font-bold">PagRecorrente</h1>
          <p className="text-green-100 text-sm mt-1">Portal de cobranças</p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 -mt-4 pb-12 space-y-4">
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <p className="text-lg font-semibold text-gray-900">
            Olá, {data.customerName}
          </p>
          <p className="text-sm text-gray-500 mt-1">
            Cobranças de <span className="font-medium">{data.receiverName}</span>
          </p>
        </div>

        {data.pixKey && (
          <div className="bg-white rounded-2xl shadow-lg p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                  <Receipt size={18} className="text-green-700" />
                </div>
                <div>
                  <p className="font-medium text-sm text-gray-900">Chave Pix</p>
                  <p className="text-xs text-gray-500">
                    {data.pixKeyType || "Pix"}: {data.pixKey}
                  </p>
                </div>
              </div>
              <button
                onClick={handleCopyPix}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition-colors"
              >
                {copied ? (
                  <>
                    <CheckCircle size={16} />
                    Copiado!
                  </>
                ) : (
                  <>
                    <Copy size={16} />
                    Copiar Pix
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {hasBankInfo && (
          <div className="bg-white rounded-2xl shadow-lg p-5">
            <div className="flex items-center gap-3 mb-3">
              <Landmark size={18} className="text-green-700" />
              <p className="font-medium text-sm text-gray-900">Dados bancários</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
              {data.bankName && (
                <div>
                  <span className="text-gray-500">Banco:</span>{" "}
                  <span className="font-medium text-gray-900">{data.bankName}</span>
                </div>
              )}
              {data.bankAgency && (
                <div>
                  <span className="text-gray-500">Agência:</span>{" "}
                  <span className="font-medium text-gray-900">{data.bankAgency}</span>
                </div>
              )}
              {data.bankAccount && (
                <div>
                  <span className="text-gray-500">Conta:</span>{" "}
                  <span className="font-medium text-gray-900">{data.bankAccount}</span>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          <div className="p-5 border-b border-gray-100">
            <p className="font-semibold text-gray-900">Suas cobranças</p>
          </div>
          {data.charges.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <Receipt size={32} className="mx-auto mb-2 opacity-30" />
              <p className="text-sm">Nenhuma cobrança encontrada</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {data.charges.map((charge, i) => {
                const status = statusConfig[charge.status] || statusConfig.PENDING;
                return (
                  <div key={i} className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-gray-900 truncate">
                          {charge.description}
                        </p>
                        <div className="flex items-center gap-2 mt-1.5">
                          <Calendar size={14} className="text-gray-400" />
                          <span className="text-xs text-gray-500">
                            Vence {formatDate(charge.dueDate)}
                          </span>
                          {charge.paidAt && (
                            <span className="text-xs text-green-600">
                              Pago em {formatDate(charge.paidAt)}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="font-semibold text-gray-900">
                          {formatCurrency(charge.value)}
                        </p>
                        <span
                          className={`inline-block mt-1 text-xs px-2.5 py-0.5 rounded-full font-medium ${status.color}`}
                        >
                          {status.label}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
