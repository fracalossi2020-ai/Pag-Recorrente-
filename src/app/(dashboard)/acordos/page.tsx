"use client";

import { useEffect, useState } from "react";
import {
  Plus,
  X,
  Filter,
  Trash2,
  ChevronDown,
  ChevronUp,
  RefreshCw,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import Tooltip from "@/components/Tooltip";

interface Customer {
  id: string;
  name: string;
  phone: string;
}

interface AgreementCharge {
  id: string;
  description: string;
  value: number;
  dueDate: string;
  status: "PENDING" | "PAID" | "OVERDUE" | "CANCELLED";
}

interface Agreement {
  id: string;
  description: string;
  totalValue: number;
  installments: number;
  status: "ACTIVE" | "CANCELLED" | "COMPLETED";
  createdAt: string;
  customer: { name: string; phone: string; email: string | null };
  _count: { charges: number };
}

const emptyForm = {
  customerId: "",
  description: "",
  totalValue: "",
  installments: "1",
  firstDueDate: "",
};

const statusLabels: Record<string, string> = {
  ACTIVE: "Ativo",
  CANCELLED: "Cancelado",
  COMPLETED: "Concluído",
};

const statusColors: Record<string, string> = {
  ACTIVE: "bg-green-100 text-success",
  CANCELLED: "bg-red-100 text-danger",
  COMPLETED: "bg-blue-100 text-primary",
};

const chargeStatusLabels: Record<string, string> = {
  PENDING: "Pendente",
  PAID: "Pago",
  OVERDUE: "Vencido",
  CANCELLED: "Cancelado",
};

const chargeStatusColors: Record<string, string> = {
  PENDING: "bg-yellow-100 text-warning",
  PAID: "bg-green-100 text-success",
  OVERDUE: "bg-red-100 text-danger",
  CANCELLED: "bg-gray-100 text-muted",
};

export default function AcordosPage() {
  const [agreements, setAgreements] = useState<Agreement[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [chargesMap, setChargesMap] = useState<Record<string, AgreementCharge[]>>({});
  const [loadingCharges, setLoadingCharges] = useState<Record<string, boolean>>({});

  function loadAgreements() {
    const url = statusFilter
      ? `/api/agreements?status=${statusFilter}`
      : "/api/agreements";
    fetch(url)
      .then((r) => r.json())
      .then(setAgreements)
      .finally(() => setLoading(false));
  }

  function loadCustomers() {
    fetch("/api/customers")
      .then((r) => r.json())
      .then(setCustomers);
  }

  useEffect(() => {
    loadAgreements();
    loadCustomers();
  }, [statusFilter]);

  async function loadCharges(agreementId: string) {
    setLoadingCharges((prev) => ({ ...prev, [agreementId]: true }));
    try {
      const res = await fetch(`/api/charges?agreementId=${agreementId}`);
      const data = await res.json();
      setChargesMap((prev) => ({ ...prev, [agreementId]: data }));
    } finally {
      setLoadingCharges((prev) => ({ ...prev, [agreementId]: false }));
    }
  }

  function toggleExpand(id: string) {
    if (expandedId === id) {
      setExpandedId(null);
    } else {
      setExpandedId(id);
      if (!chargesMap[id]) {
        loadCharges(id);
      }
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/agreements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: form.customerId,
          description: form.description,
          totalValue: parseFloat(form.totalValue),
          installments: parseInt(form.installments),
          firstDueDate: form.firstDueDate,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setForm(emptyForm);
        setShowForm(false);
        loadAgreements();
      } else {
        setError(data.error || "Erro ao criar acordo");
      }
    } catch {
      setError("Erro de conexão");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancel(id: string) {
    if (!confirm("Cancelar este acordo? As parcelas pendentes também serão canceladas.")) return;
    await fetch(`/api/agreements/${id}`, { method: "DELETE" });
    setExpandedId(null);
    loadAgreements();
  }

  const filters = [
    { value: "", label: "Todos" },
    { value: "ACTIVE", label: "Ativos" },
    { value: "CANCELLED", label: "Cancelados" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Acordos</h1>
          <p className="text-muted text-sm mt-1">
            Gerencie acordos de parcelamento com seus clientes
          </p>
        </div>
        <Tooltip text="Criar novo acordo de parcelamento com um cliente">
          <button
            onClick={() => {
              setForm(emptyForm);
              setShowForm(true);
            }}
            className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-hover transition-colors flex items-center gap-2"
          >
            <Plus size={16} />
            Novo Acordo
          </button>
        </Tooltip>
      </div>

      <div className="flex items-center gap-2">
        <Tooltip text="Filtrar acordos por status">
          <Filter size={16} className="text-muted" />
        </Tooltip>
        {filters.map((f) => (
          <Tooltip key={f.value} text={f.value ? `Mostrar apenas ${f.label.toLowerCase()}` : "Mostrar todos os acordos"}>
            <button
              onClick={() => setStatusFilter(f.value)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                statusFilter === f.value
                  ? "bg-primary text-white"
                  : "bg-background border border-border text-muted hover:bg-surface"
              }`}
            >
              {f.label}
            </button>
          </Tooltip>
        ))}
      </div>

      {showForm && (
        <div className="bg-background rounded-xl border border-border p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">Novo Acordo</h2>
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
                placeholder="Ex: Parcelamento dívida"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Valor Total (R$) *
              </label>
              <input
                type="number"
                step="0.01"
                min="1"
                value={form.totalValue}
                onChange={(e) =>
                  setForm({ ...form, totalValue: e.target.value })
                }
                required
                className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                placeholder="999.90"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Parcelas *
              </label>
              <select
                value={form.installments}
                onChange={(e) =>
                  setForm({ ...form, installments: e.target.value })
                }
                required
                className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n}x
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Primeiro Vencimento *
              </label>
              <input
                type="date"
                value={form.firstDueDate}
                onChange={(e) =>
                  setForm({ ...form, firstDueDate: e.target.value })
                }
                required
                className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>
            {form.installments && form.totalValue && (
              <div className="md:col-span-2 bg-surface rounded-lg p-3 text-sm">
                <span className="text-muted">Valor por parcela: </span>
                <span className="font-medium">
                  {formatCurrency(
                    parseFloat(form.totalValue) / parseInt(form.installments)
                  )}
                </span>
              </div>
            )}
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
                {submitting ? "Criando..." : "Criar Acordo"}
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-muted">Carregando...</div>
      ) : agreements.length === 0 ? (
        <div className="text-center py-12 text-muted">
          <p>Nenhum acordo encontrado</p>
        </div>
      ) : (
        <div className="bg-background rounded-xl border border-border divide-y divide-border">
          {agreements.map((agreement) => (
            <div key={agreement.id}>
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium">{agreement.customer.name}</p>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full ${statusColors[agreement.status]}`}
                      >
                        {statusLabels[agreement.status]}
                      </span>
                    </div>
                    <p className="text-sm text-muted">{agreement.description}</p>
                    <div className="flex items-center gap-4 mt-1 text-xs text-muted">
                      <span>{agreement.installments}x {formatCurrency(agreement.totalValue / agreement.installments)}</span>
                      <span>Total: {formatCurrency(agreement.totalValue)}</span>
                      <span>{agreement._count.charges} cobrança{agreement._count.charges !== 1 ? "s" : ""}</span>
                      <span>Criado em {formatDate(agreement.createdAt)}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {agreement.status === "ACTIVE" && (
                      <Tooltip text="Cancelar acordo e todas as parcelas pendentes">
                        <button
                          onClick={() => handleCancel(agreement.id)}
                          className="p-2 text-muted hover:text-danger rounded-lg hover:bg-red-50"
                        >
                          <Trash2 size={16} />
                        </button>
                      </Tooltip>
                    )}
                    <Tooltip text={expandedId === agreement.id ? "Ocultar parcelas do acordo" : "Ver parcelas detalhadas do acordo"}>
                      <button
                        onClick={() => toggleExpand(agreement.id)}
                        className="p-2 text-muted hover:text-primary rounded-lg hover:bg-surface"
                      >
                        {expandedId === agreement.id ? (
                          <ChevronUp size={16} />
                        ) : (
                          <ChevronDown size={16} />
                        )}
                      </button>
                    </Tooltip>
                  </div>
                </div>
              </div>

              {expandedId === agreement.id && (
                <div className="px-4 pb-4">
                  <div className="border border-border rounded-lg overflow-hidden">
                    <div className="bg-surface px-3 py-2 flex items-center justify-between">
                      <span className="text-sm font-medium">Parcelas</span>
                      <Tooltip text="Recarregar parcelas do servidor">
                        <button
                          onClick={() => loadCharges(agreement.id)}
                          className="p-1 text-muted hover:text-primary rounded hover:bg-background"
                        >
                          <RefreshCw size={14} />
                        </button>
                      </Tooltip>
                    </div>
                    {loadingCharges[agreement.id] ? (
                      <div className="text-center py-4 text-sm text-muted">
                        Carregando parcelas...
                      </div>
                    ) : (chargesMap[agreement.id] || []).length === 0 ? (
                      <div className="text-center py-4 text-sm text-muted">
                        Nenhuma cobrança encontrada
                      </div>
                    ) : (
                      <div className="divide-y divide-border">
                        {(chargesMap[agreement.id] || []).map((charge) => (
                          <div
                            key={charge.id}
                            className="px-3 py-2 flex items-center justify-between"
                          >
                            <div>
                              <p className="text-sm font-medium">
                                {charge.description}
                              </p>
                              <p className="text-xs text-muted">
                                Vence {formatDate(charge.dueDate)}
                              </p>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-sm font-semibold">
                                {formatCurrency(charge.value)}
                              </span>
                              <span
                                className={`text-xs px-2 py-0.5 rounded-full ${chargeStatusColors[charge.status]}`}
                              >
                                {chargeStatusLabels[charge.status]}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
