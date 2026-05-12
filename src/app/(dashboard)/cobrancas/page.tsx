"use client";

import { useEffect, useState } from "react";
import {
  Plus,
  Send,
  Trash2,
  X,
  Filter,
  CheckCircle,
  MessageSquare,
  ExternalLink,
  Check,
  AlertCircle,
  Mail,
  MessageSquareText,
  Banknote,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import Tooltip from "@/components/Tooltip";
import SMSModal from "@/components/SMSModal";
import PartialPaymentsModal from "@/components/PartialPaymentsModal";

interface Customer {
  id: string;
  name: string;
  phone: string;
}

interface Charge {
  id: string;
  description: string;
  value: number;
  dueDate: string;
  status: "PENDING" | "PAID" | "OVERDUE" | "CANCELLED";
  recurrence: "NONE" | "MONTHLY";
  pixCode: string | null;
  fineAmount: number | null;
  interestAmount: number | null;
  totalWithPenalties: number;
  customer: { name: string; phone: string };
}

interface WhatsAppModal {
  charge: Charge;
  message: string;
  waMeUrl: string;
}

const emptyForm = {
  customerId: "",
  description: "",
  value: "",
  dueDate: "",
  recurrence: "NONE" as "NONE" | "MONTHLY",
  sendWhatsApp: false,
};

function buildWhatsAppMessage(charge: Charge): string {
  const valor = Number(charge.value).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
  const vencimento = formatDate(charge.dueDate);

  return (
    `Olá ${charge.customer.name}! 👋\n\n` +
    `Você tem uma cobrança pendente:\n\n` +
    `📄 ${charge.description}\n` +
    `💰 Valor: ${valor}\n` +
    `📅 Vencimento: ${vencimento}\n\n` +
    `Por favor, entre em contato para combinar o pagamento.\n\n` +
    `Obrigado!`
  );
}

function formatPhoneWaMe(phone: string): string {
  let cleaned = phone.replace(/\D/g, "");
  if (!cleaned.startsWith("55")) {
    cleaned = "55" + cleaned;
  }
  return cleaned;
}

export default function CobrancasPage() {
  const [charges, setCharges] = useState<Charge[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [waModal, setWaModal] = useState<WhatsAppModal | null>(null);
  const [sending, setSending] = useState(false);
  const [sendStatus, setSendStatus] = useState<"idle" | "success" | "error">("idle");
  const [emailSendingId, setEmailSendingId] = useState<string | null>(null);
  const [emailSentId, setEmailSentId] = useState<string | null>(null);
  const [smsCharge, setSmsCharge] = useState<Charge | null>(null);
  const [partialCharge, setPartialCharge] = useState<Charge | null>(null);

  function loadCharges() {
    const url = statusFilter
      ? `/api/charges?status=${statusFilter}`
      : "/api/charges";
    fetch(url)
      .then((r) => r.json())
      .then(setCharges)
      .finally(() => setLoading(false));
  }

  function loadCustomers() {
    fetch("/api/customers")
      .then((r) => r.json())
      .then(setCustomers);
  }

  useEffect(() => {
    loadCharges();
    loadCustomers();
  }, [statusFilter]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/charges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          value: parseFloat(form.value),
        }),
      });

      const data = await res.json();

      if (res.ok) {
        if (form.sendWhatsApp && data.id) {
          const newCharge = charges.length >= 0 ? {
            id: data.id,
            description: form.description,
            value: parseFloat(form.value),
            dueDate: form.dueDate,
            status: "PENDING" as const,
            recurrence: form.recurrence,
            pixCode: null,
            fineAmount: null,
            interestAmount: null,
            totalWithPenalties: parseFloat(form.value),
            customer: {
              name: customers.find((c) => c.id === form.customerId)?.name || "",
              phone: customers.find((c) => c.id === form.customerId)?.phone || "",
            },
          } : null;
          if (newCharge) {
            openWhatsAppModal(newCharge);
          }
        }
        setForm(emptyForm);
        setShowForm(false);
        loadCharges();
      } else {
        setError(data.error || "Erro ao criar cobrança");
      }
    } catch {
      setError("Erro de conexão");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Cancelar esta cobrança?")) return;
    await fetch(`/api/charges/${id}`, { method: "DELETE" });
    loadCharges();
  }

  function openWhatsAppModal(charge: Charge) {
    const message = buildWhatsAppMessage(charge);
    const phone = formatPhoneWaMe(charge.customer.phone);
    const waMeUrl = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
    setWaModal({ charge, message, waMeUrl });
    setSendStatus("idle");
  }

  async function handleSendViaAPI() {
    if (!waModal) return;
    setSending(true);
    setSendStatus("idle");

    try {
      const res = await fetch(`/api/charges/${waModal.charge.id}/remind`, {
        method: "POST",
      });
      if (res.ok) {
        setSendStatus("success");
      } else {
        setSendStatus("error");
      }
    } catch {
      setSendStatus("error");
    } finally {
      setSending(false);
    }
  }

  async function handleMarkPaid(id: string) {
    if (!confirm("Confirmar pagamento desta cobrança?")) return;
    const res = await fetch(`/api/charges/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "PAID" }),
    });
    if (res.ok) loadCharges();
  }

  async function handleSendEmail(id: string) {
    setEmailSendingId(id);
    setEmailSentId(null);
    try {
      const res = await fetch(`/api/charges/${id}/email`, { method: "POST" });
      if (res.ok) {
        setEmailSentId(id);
        setTimeout(() => setEmailSentId(null), 3000);
      } else {
        alert("Erro ao enviar email");
      }
    } catch {
      alert("Erro de conexão");
    } finally {
      setEmailSendingId(null);
    }
  }

  const statusLabels: Record<string, string> = {
    PENDING: "Pendente",
    PAID: "Pago",
    OVERDUE: "Vencido",
    CANCELLED: "Cancelado",
  };

  const statusColors: Record<string, string> = {
    PENDING: "bg-yellow-100 text-warning",
    PAID: "bg-green-100 text-success",
    OVERDUE: "bg-red-100 text-danger",
    CANCELLED: "bg-gray-100 text-muted",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Cobranças</h1>
          <p className="text-muted text-sm mt-1">
            Gerencie suas cobranças e envie via WhatsApp
          </p>
        </div>
        <Tooltip text="Criar uma nova cobrança para um cliente">
          <button
            onClick={() => {
              setForm(emptyForm);
              setShowForm(true);
            }}
            className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-hover transition-colors flex items-center gap-2"
          >
            <Plus size={16} />
            Nova Cobrança
          </button>
        </Tooltip>
      </div>

      <div className="flex items-center gap-2">
        <Tooltip text="Filtrar cobranças por status">
          <Filter size={16} className="text-muted" />
        </Tooltip>
        {["", "PENDING", "PAID", "OVERDUE"].map((s) => (
          <Tooltip key={s} text={s ? `Mostrar apenas ${statusLabels[s]}s` : "Mostrar todas as cobranças"}>
            <button
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                statusFilter === s
                  ? "bg-primary text-white"
                  : "bg-background border border-border text-muted hover:bg-surface"
              }`}
            >
              {s ? statusLabels[s] : "Todas"}
            </button>
          </Tooltip>
        ))}
      </div>

      {showForm && (
        <div className="bg-background rounded-xl border border-border p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">Nova Cobrança</h2>
            <button onClick={() => setShowForm(false)}>
              <X size={20} className="text-muted" />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {error && (
              <div className="md:col-span-2 bg-red-50 text-danger text-sm p-3 rounded-lg">
                {error}
              </div>
            )}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-1">
                Cliente *
              </label>
              <select
                value={form.customerId}
                onChange={(e) =>
                  setForm({ ...form, customerId: e.target.value })
                }
                required
                className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="">Selecione um cliente</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} - {c.phone}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Descrição *
              </label>
              <input
                type="text"
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                required
                className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                placeholder="Ex: Mensalidade Janeiro"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Valor (R$) *
              </label>
              <input
                type="number"
                step="0.01"
                min="1"
                value={form.value}
                onChange={(e) => setForm({ ...form, value: e.target.value })}
                required
                className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                placeholder="99.90"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Vencimento *
              </label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) =>
                  setForm({ ...form, dueDate: e.target.value })
                }
                required
                className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Recorrência
              </label>
              <select
                value={form.recurrence}
                onChange={(e) =>
                  setForm({
                    ...form,
                    recurrence: e.target.value as "NONE" | "MONTHLY",
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="NONE">Única</option>
                <option value="MONTHLY">Mensal</option>
              </select>
            </div>
            <div className="md:col-span-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 rounded-lg border border-border text-sm font-medium hover:bg-surface"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-hover disabled:opacity-50"
              >
                {submitting ? "Criando..." : "Criar Cobrança"}
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-muted">Carregando...</div>
      ) : charges.length === 0 ? (
        <div className="text-center py-12 text-muted">
          <p>Nenhuma cobrança encontrada</p>
        </div>
      ) : (
        <div className="bg-background rounded-xl border border-border divide-y divide-border">
          {charges.map((charge) => {
            const fine = charge.fineAmount || 0;
            const interest = charge.interestAmount || 0;
            const hasPenalties = fine > 0 || interest > 0;
            const displayValue = charge.status === "OVERDUE" && hasPenalties
              ? charge.totalWithPenalties
              : charge.value;
            return (
            <div key={charge.id} className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{charge.customer.name}</p>
                  <p className="text-sm text-muted">{charge.description}</p>
                  {hasPenalties && charge.status === "OVERDUE" && (
                    <p className="text-xs text-amber-600 mt-0.5">
                      +{formatCurrency(fine + interest)} em multa{interest > 0 ? "/juros" : ""}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="font-semibold">
                      {formatCurrency(displayValue)}
                    </p>
                    {hasPenalties && charge.status === "OVERDUE" && (
                      <p className="text-xs text-muted line-through">
                        {formatCurrency(charge.value)}
                      </p>
                    )}
                    <div className="flex items-center gap-2 justify-end">
                      <span className="text-xs text-muted">
                        Vence {formatDate(charge.dueDate)}
                      </span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full ${statusColors[charge.status]}`}
                      >
                        {statusLabels[charge.status]}
                      </span>
                      {charge.recurrence === "MONTHLY" && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-primary">
                          Mensal
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {(charge.status === "PENDING" ||
                      charge.status === "OVERDUE") && (
                      <Tooltip text="Marcar esta cobrança como paga">
                        <button
                          onClick={() => handleMarkPaid(charge.id)}
                          className="p-2 text-muted hover:text-success rounded-lg hover:bg-green-50"
                        >
                          <CheckCircle size={16} />
                        </button>
                      </Tooltip>
                    )}
                    {(charge.status === "PENDING" ||
                      charge.status === "OVERDUE") && (
                      <Tooltip text="Enviar cobrança via WhatsApp">
                        <button
                          onClick={() => openWhatsAppModal(charge)}
                          className="p-2 text-muted hover:text-green-600 rounded-lg hover:bg-green-50"
                        >
                          <MessageSquare size={16} />
                        </button>
                      </Tooltip>
                    )}
                    {(charge.status === "PENDING" ||
                      charge.status === "OVERDUE") && (
                      <Tooltip text="Enviar cobrança por email">
                        <button
                          onClick={() => handleSendEmail(charge.id)}
                          disabled={emailSendingId === charge.id}
                          className="p-2 text-muted hover:text-blue-600 rounded-lg hover:bg-blue-50 disabled:opacity-50"
                        >
                          {emailSentId === charge.id ? (
                            <Check size={16} className="text-blue-600" />
                          ) : (
                            <Mail size={16} />
                          )}
                        </button>
                      </Tooltip>
                    )}
                    {(charge.status === "PENDING" ||
                      charge.status === "OVERDUE") && (
                      <Tooltip text="Enviar cobrança por SMS">
                        <button
                          onClick={() => setSmsCharge(charge)}
                          className="p-2 text-muted hover:text-blue-600 rounded-lg hover:bg-blue-50"
                        >
                          <MessageSquareText size={16} />
                        </button>
                      </Tooltip>
                    )}
                    {(charge.status === "PENDING" ||
                      charge.status === "OVERDUE") && (
                      <Tooltip text="Registrar pagamento parcial">
                        <button
                          onClick={() => setPartialCharge(charge)}
                          className="p-2 text-muted hover:text-primary rounded-lg hover:bg-primary/10"
                        >
                          <Banknote size={16} />
                        </button>
                      </Tooltip>
                    )}
                    {charge.status !== "PAID" &&
                      charge.status !== "CANCELLED" && (
                        <Tooltip text="Cancelar esta cobrança permanentemente">
                          <button
                            onClick={() => handleDelete(charge.id)}
                            className="p-2 text-muted hover:text-danger rounded-lg hover:bg-red-50"
                          >
                            <Trash2 size={16} />
                          </button>
                        </Tooltip>
                      )}
                  </div>
                </div>
              </div>
            </div>
            );
          })}
        </div>
      )}

      {smsCharge && (
        <SMSModal
          charge={smsCharge}
          onClose={() => setSmsCharge(null)}
        />
      )}

      {partialCharge && (
        <PartialPaymentsModal
          chargeId={partialCharge.id}
          chargeValue={Number(partialCharge.value)}
          onClose={() => setPartialCharge(null)}
          onUpdate={loadCharges}
        />
      )}

      {waModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-background rounded-2xl border border-border w-full max-w-lg shadow-2xl">
            <div className="flex items-center justify-between p-4 border-b border-border">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center">
                  <MessageSquare size={20} className="text-white" />
                </div>
                <div>
                  <p className="font-semibold">{waModal.charge.customer.name}</p>
                  <p className="text-xs text-muted">{waModal.charge.customer.phone}</p>
                </div>
              </div>
              <button
                onClick={() => setWaModal(null)}
                className="p-1 rounded-lg hover:bg-surface"
              >
                <X size={20} className="text-muted" />
              </button>
            </div>

            <div className="p-4 space-y-3 max-h-[60vh] overflow-y-auto">
              <div className="bg-green-50 rounded-lg p-3 space-y-2">
                <p className="text-xs font-medium text-green-700 mb-1">Prévia da mensagem</p>
                <div className="text-sm whitespace-pre-line text-green-900">
                  {waModal.message}
                </div>
              </div>

              {sendStatus === "success" && (
                <div className="flex items-center gap-2 text-success text-sm bg-green-50 p-3 rounded-lg">
                  <CheckCircle size={16} />
                  Mensagem enviada com sucesso!
                </div>
              )}
              {sendStatus === "error" && (
                <div className="flex items-center gap-2 text-danger text-sm bg-red-50 p-3 rounded-lg">
                  <AlertCircle size={16} />
                  Erro ao enviar via API. Use o botão &quot;Abrir WhatsApp&quot; abaixo.
                </div>
              )}

              <div className="bg-surface rounded-lg p-3">
                <p className="text-xs text-muted mb-2">Detalhes da cobrança</p>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-muted">Valor:</span>{" "}
                    <span className="font-medium">{formatCurrency(Number(waModal.charge.value))}</span>
                  </div>
                  <div>
                    <span className="text-muted">Vence:</span>{" "}
                    <span className="font-medium">{formatDate(waModal.charge.dueDate)}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-muted">Descrição:</span>{" "}
                    <span className="font-medium">{waModal.charge.description}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-border flex flex-col gap-2">
              <a
                href={waModal.waMeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full bg-green-600 text-white py-2.5 rounded-lg font-medium hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
              >
                <MessageSquare size={18} />
                Abrir WhatsApp
              </a>
              <button
                onClick={handleSendViaAPI}
                disabled={sending || sendStatus === "success"}
                className="w-full bg-primary text-white py-2.5 rounded-lg font-medium hover:bg-primary-hover transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {sending ? (
                  <>
                    <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                    Enviando...
                  </>
                ) : sendStatus === "success" ? (
                  <>
                    <Check size={18} />
                    Enviado!
                  </>
                ) : (
                  <>
                    <Send size={18} />
                    Enviar via WhatsApp
                  </>
                )}
              </button>
              <button
                onClick={() => setWaModal(null)}
                className="w-full py-2 rounded-lg text-sm text-muted hover:bg-surface transition-colors"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
