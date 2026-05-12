"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  Receipt,
  AlertTriangle,
  CheckCircle,
  Clock,
  TrendingUp,
  Calendar,
  ArrowRight,
  DollarSign,
  UserX,
  Send,
  FileText,
  XCircle,
  PieChart as PieChartIcon,
  BarChart3,
  Download,
  Filter,
  X,
  Target,
} from "lucide-react";
import Tooltip from "@/components/Tooltip";

const ChartComponents = dynamic(() => import("./DashboardCharts"), {
  ssr: false,
  loading: () => <div className="h-[280px] flex items-center justify-center text-muted text-sm">Carregando gráficos...</div>,
});

interface DashboardData {
  account: { totalReceived: number; totalPending: number; totalOverdue: number };
  customersCount: number;
  overdueCount: number;
  paidCount: number;
  overdueCustomers: { id: string; name: string }[];
  recentCharges: {
    id: string;
    description: string;
    value: number;
    dueDate: string;
    status: string;
    paidAt: string | null;
    fineAmount?: number | null;
    interestAmount?: number | null;
    customer: { name: string };
  }[];
  overdueCharges: {
    id: string;
    description: string;
    value: number;
    dueDate: string;
    fineAmount?: number | null;
    interestAmount?: number | null;
    customer: { name: string; phone: string };
  }[];
  upcomingCharges: {
    id: string;
    description: string;
    value: number;
    dueDate: string;
    customer: { name: string };
  }[];
  messageLogs: {
    id: string;
    type: string;
    contactName: string;
    contactPhone: string;
    message?: string | null;
    success: boolean;
    chargeId?: string | null;
    createdAt: string;
    charge: {
      description: string;
      value: number;
      dueDate: string;
      status: string;
      customer: { name: string };
    } | null;
  }[];
  monthlyRevenue: { month: string; received: number; pending: number }[];
  chargeStatusCounts: { paid: number; pending: number; overdue: number; cancelled: number };
  totalFinesInterest: { fines: number; interest: number };
  overdueMetrics: { overdueRate: number; avgOverdueDays: number };
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [goal, setGoal] = useState<{ target: number; received: number; percentage: number; hasGoal: boolean } | null>(null);
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [goalValue, setGoalValue] = useState("");

  const loadData = useCallback(() => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams();
    if (dateFrom) params.set("from", dateFrom);
    if (dateTo) params.set("to", dateTo);

    fetch(`/api/dashboard?${params.toString()}`)
      .then((r) => {
        if (!r.ok) throw new Error("Erro ao carregar");
        return r.json();
      })
      .then((d) => {
        if (d.error) throw new Error(d.error);
        setData(d);
      })
      .catch((e) => setError(e.message || "Erro ao carregar dashboard"))
      .finally(() => setLoading(false));
  }, [dateFrom, dateTo]);

  useEffect(() => {
    loadData();
    loadGoal();
  }, [loadData]);

  async function loadGoal() {
    try {
      const res = await fetch("/api/goals");
      if (res.ok) {
        const d = await res.json();
        setGoal(d);
      }
    } catch {}
  }

  async function handleSaveGoal() {
    const val = parseFloat(goalValue);
    if (!val || val <= 0) return;
    const now = new Date();
    const res = await fetch("/api/goals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ year: now.getFullYear(), month: now.getMonth() + 1, target: val }),
    });
    if (res.ok) {
      setShowGoalForm(false);
      setGoalValue("");
      loadGoal();
    }
  }

  async function handleExport(format: "csv" | "pdf") {
    setExporting(true);
    try {
      const params = new URLSearchParams({ format });
      if (dateFrom) params.set("from", dateFrom);
      if (dateTo) params.set("to", dateTo);
      const res = await fetch(`/api/export?${params.toString()}`);
      if (!res.ok) {
        const err = await res.json();
        alert(err.error || "Erro ao exportar");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = format === "pdf" ? "relatorio-cobrancas.pdf" : "relatorio-cobrancas.csv";
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      alert("Erro ao exportar");
    } finally {
      setExporting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-2 text-muted">
          <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          Carregando...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3">
        <AlertTriangle size={32} className="text-red-500" />
        <p className="text-sm text-muted">{error}</p>
        <button onClick={loadData} className="text-primary text-sm hover:underline">Tentar novamente</button>
      </div>
    );
  }

  if (!data) return null;

  const cards = [
    {
      label: "Total Recebido",
      value: formatCurrency(Number(data.account.totalReceived)),
      icon: TrendingUp,
      color: "text-green-600",
      bg: "bg-green-50",
      border: "border-green-100",
      sub: data.paidCount > 0 ? `${data.paidCount} pagamentos` : undefined,
    },
    {
      label: "Total Pendente",
      value: formatCurrency(Number(data.account.totalPending)),
      icon: Clock,
      color: "text-amber-600",
      bg: "bg-amber-50",
      border: "border-amber-100",
    },
    {
      label: "Inadimplentes",
      value: data.overdueCustomers.length.toString(),
      icon: UserX,
      color: "text-red-600",
      bg: "bg-red-50",
      border: "border-red-100",
      sub: "clientes inadimplentes",
    },
    {
      label: "Cobranças Vencidas",
      value: formatCurrency(Number(data.account.totalOverdue)),
      icon: AlertTriangle,
      color: "text-red-600",
      bg: "bg-red-50",
      border: "border-red-100",
      sub: data.overdueCount > 0 ? `${data.overdueCount} cobrança${data.overdueCount !== 1 ? "s" : ""}` : undefined,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted text-sm mt-1">Visão geral financeira do seu negócio</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Tooltip text="Filtrar dados por período específico">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                showFilters || dateFrom || dateTo
                  ? "bg-primary text-white"
                  : "border border-border text-muted hover:bg-surface"
              }`}
            >
              <Filter size={16} />
              Período
            </button>
          </Tooltip>
          <Tooltip text="Baixar relatório em planilha (CSV)">
            <button
              onClick={() => handleExport("csv")}
              disabled={exporting}
              className="px-3 py-2 rounded-lg text-sm font-medium border border-border text-muted hover:bg-surface disabled:opacity-50 flex items-center gap-2"
            >
              <Download size={16} />
              CSV
            </button>
          </Tooltip>
          <Tooltip text="Baixar relatório em PDF">
            <button
              onClick={() => handleExport("pdf")}
              disabled={exporting}
              className="px-3 py-2 rounded-lg text-sm font-medium border border-border text-muted hover:bg-surface disabled:opacity-50 flex items-center gap-2"
            >
              <FileText size={16} />
              PDF
            </button>
          </Tooltip>
          <Tooltip text="Criar uma nova cobrança para um cliente">
            <Link
              href="/cobrancas"
              className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-hover transition-colors flex items-center gap-2"
            >
              <Receipt size={16} />
              Nova Cobrança
            </Link>
          </Tooltip>
        </div>
      </div>

      {showFilters && (
        <div className="bg-background rounded-xl border border-border p-4">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-sm font-medium text-muted">Filtrar por período:</span>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
              <span className="text-muted text-sm">até</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>
            {(dateFrom || dateTo) && (
              <Tooltip text="Remover todos os filtros de período">
                <button
                  onClick={() => { setDateFrom(""); setDateTo(""); }}
                  className="text-xs text-muted hover:text-foreground flex items-center gap-1 px-2 py-1 rounded hover:bg-surface"
                >
                  <X size={12} />
                  Limpar
                </button>
              </Tooltip>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => (
          <div key={card.label} className={`bg-background rounded-xl border ${card.border} p-5 hover:shadow-sm transition-shadow`}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-muted font-medium">{card.label}</span>
              <div className={`p-2 rounded-lg ${card.bg}`}>
                <card.icon size={18} className={card.color} />
              </div>
            </div>
            <p className={`text-2xl font-bold ${card.color}`}>{card.value}</p>
            {card.sub && <p className="text-xs text-muted mt-1">{card.sub}</p>}
          </div>
        ))}
      </div>

      {goal && (
        <div className="bg-background rounded-xl border border-border p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Target size={18} className="text-primary" />
              <span className="text-sm text-muted font-medium">Meta do Mês</span>
            </div>
            {!showGoalForm && (
              <button onClick={() => setShowGoalForm(true)} className="text-xs text-primary hover:underline">
                {goal.hasGoal ? "Editar" : "Definir meta"}
              </button>
            )}
          </div>
          {showGoalForm ? (
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={goalValue}
                onChange={(e) => setGoalValue(e.target.value)}
                placeholder="Valor da meta"
                className="flex-1 px-3 py-1.5 rounded-lg border border-border text-sm"
              />
              <button onClick={handleSaveGoal} className="px-3 py-1.5 bg-primary text-white text-sm rounded-lg">Salvar</button>
              <button onClick={() => setShowGoalForm(false)} className="px-3 py-1.5 text-sm text-muted">Cancelar</button>
            </div>
          ) : goal.hasGoal ? (
            <>
              <div className="flex items-center justify-between text-sm mb-1">
                <span>{formatCurrency(goal.received)} de {formatCurrency(goal.target)}</span>
                <span className="font-bold text-primary">{goal.percentage}%</span>
              </div>
              <div className="w-full bg-surface rounded-full h-2">
                <div
                  className="bg-primary h-2 rounded-full transition-all"
                  style={{ width: `${Math.min(100, goal.percentage)}%` }}
                />
              </div>
            </>
          ) : (
            <p className="text-sm text-muted">Nenhuma meta definida para este mês.</p>
          )}
        </div>
      )}

      {(data.totalFinesInterest?.fines > 0 || data.totalFinesInterest?.interest > 0) && (
        <div className="bg-amber-50 rounded-xl border border-amber-200 p-4 flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <AlertTriangle size={18} className="text-amber-600" />
            <span className="text-sm font-medium text-amber-800">Penalidades acumuladas (vencidas)</span>
          </div>
          <div className="flex items-center gap-4 text-sm">
            {data.totalFinesInterest.fines > 0 && (
              <span className="text-amber-700">Multas: <strong>{formatCurrency(data.totalFinesInterest.fines)}</strong></span>
            )}
            {data.totalFinesInterest.interest > 0 && (
              <span className="text-amber-700">Juros: <strong>{formatCurrency(data.totalFinesInterest.interest)}</strong></span>
            )}
            <span className="text-amber-900 font-semibold">
              Total: {formatCurrency(data.totalFinesInterest.fines + data.totalFinesInterest.interest)}
            </span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-background rounded-xl border border-border p-5">
          <span className="text-sm text-muted font-medium">Taxa de Inadimplência</span>
          <p className={`text-2xl font-bold mt-2 ${data.overdueMetrics?.overdueRate > 20 ? "text-red-600" : data.overdueMetrics?.overdueRate > 10 ? "text-amber-600" : "text-green-600"}`}>
            {data.overdueMetrics?.overdueRate || 0}%
          </p>
          <p className="text-xs text-muted mt-1">das cobranças vencidas</p>
        </div>
        <div className="bg-background rounded-xl border border-border p-5">
          <span className="text-sm text-muted font-medium">Tempo Médio de Atraso</span>
          <p className="text-2xl font-bold mt-2 text-amber-600">
            {data.overdueMetrics?.avgOverdueDays || 0} dias
          </p>
          <p className="text-xs text-muted mt-1">média das cobranças vencidas</p>
        </div>
        <div className="bg-background rounded-xl border border-border p-5">
          <span className="text-sm text-muted font-medium">Clientes</span>
          <p className="text-2xl font-bold mt-2 text-primary">{data.customersCount}</p>
          <p className="text-xs text-muted mt-1">{data.overdueCustomers.length} inadimplentes</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-background rounded-xl border border-border">
          <div className="p-5 border-b border-border">
            <h2 className="font-semibold flex items-center gap-2">
              <BarChart3 size={18} className="text-primary" />
              Receita Mensal
            </h2>
          </div>
          <div className="p-5">
            <ChartComponents type="bar" data={data.monthlyRevenue} />
          </div>
        </div>

        <div className="bg-background rounded-xl border border-border">
          <div className="p-5 border-b border-border">
            <h2 className="font-semibold flex items-center gap-2">
              <PieChartIcon size={18} className="text-primary" />
              Status das Cobranças
            </h2>
          </div>
          <div className="p-5">
            <ChartComponents type="pie" data={data.chargeStatusCounts} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          {data.upcomingCharges.length > 0 && (
            <div className="bg-background rounded-xl border border-border">
              <div className="p-5 border-b border-border flex items-center justify-between">
                <h2 className="font-semibold flex items-center gap-2">
                  <Calendar size={18} className="text-amber-600" />
                  Próximos Vencimentos
                </h2>
                <Link href="/cobrancas" className="text-xs text-primary hover:underline flex items-center gap-1">
                  Ver todas <ArrowRight size={12} />
                </Link>
              </div>
              <div className="divide-y divide-border">
                {data.upcomingCharges.map((charge) => (
                  <div key={charge.id} className="p-4 flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm">{charge.customer.name}</p>
                      <p className="text-xs text-muted">{charge.description}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-sm">{formatCurrency(Number(charge.value))}</p>
                      <p className="text-xs text-amber-600">Vence {formatDate(charge.dueDate)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.overdueCustomers.length > 0 && (
            <div className="bg-background rounded-xl border border-red-100">
              <div className="p-5 border-b border-red-100 flex items-center justify-between">
                <h2 className="font-semibold flex items-center gap-2">
                  <UserX size={18} className="text-red-600" />
                  Clientes Inadimplentes
                </h2>
                <span className="text-xs bg-red-50 text-red-600 px-2 py-1 rounded-full font-medium">
                  {data.overdueCustomers.length}
                </span>
              </div>
              <div className="divide-y divide-border">
                {data.overdueCustomers.slice(0, 8).map((customer) => (
                  <div key={customer.id} className="p-3 px-4 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-red-50 flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-bold text-red-600">{customer.name.charAt(0).toUpperCase()}</span>
                    </div>
                    <p className="text-sm font-medium">{customer.name}</p>
                  </div>
                ))}
                {data.overdueCustomers.length > 8 && (
                  <div className="p-3 text-center">
                    <span className="text-xs text-muted">+{data.overdueCustomers.length - 8} outros clientes</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {data.overdueCharges.length > 0 && (
            <div className="bg-background rounded-xl border border-red-100">
              <div className="p-5 border-b border-red-100">
                <h2 className="font-semibold flex items-center gap-2">
                  <AlertTriangle size={18} className="text-red-600" />
                  Cobranças Vencidas ({data.overdueCount})
                </h2>
              </div>
              <div className="divide-y divide-border">
                {data.overdueCharges.slice(0, 5).map((charge) => {
                  const fine = charge.fineAmount || 0;
                  const interest = charge.interestAmount || 0;
                  const total = Number(charge.value) + fine + interest;
                  return (
                    <div key={charge.id} className="p-4 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-sm">{charge.customer.name}</p>
                        <p className="text-xs text-muted">{charge.description}</p>
                        {(fine > 0 || interest > 0) && (
                          <p className="text-xs text-amber-600 mt-0.5">
                            +{formatCurrency(fine + interest)} em penalidades
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-sm text-red-600">{formatCurrency(total)}</p>
                        {(fine > 0 || interest > 0) && (
                          <p className="text-xs text-muted line-through">{formatCurrency(Number(charge.value))}</p>
                        )}
                        <p className="text-xs text-muted">Venceu {formatDate(charge.dueDate)}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="bg-background rounded-xl border border-border h-fit">
          <div className="p-5 border-b border-border flex items-center justify-between">
            <h2 className="font-semibold flex items-center gap-2">
              <DollarSign size={18} className="text-primary" />
              Atividade Recente
            </h2>
            <Link href="/cobrancas" className="text-xs text-primary hover:underline flex items-center gap-1">
              Ver todas <ArrowRight size={12} />
            </Link>
          </div>
          {data.recentCharges.length === 0 ? (
            <div className="p-8 text-center text-muted">
              <Receipt size={40} className="mx-auto mb-3 opacity-30" />
              <p className="text-sm">Nenhuma cobrança criada ainda</p>
              <Link href="/cobrancas" className="text-primary text-sm hover:underline mt-2 inline-block">
                Criar primeira cobrança
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {data.recentCharges.map((charge) => {
                const isPaid = charge.status === "PAID";
                const isOverdue = charge.status === "OVERDUE";
                const fine = charge.fineAmount || 0;
                const interest = charge.interestAmount || 0;
                const total = Number(charge.value) + fine + interest;
                return (
                  <div key={charge.id} className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${isPaid ? "bg-green-50" : isOverdue ? "bg-red-50" : "bg-amber-50"}`}>
                        {isPaid ? <CheckCircle size={14} className="text-green-600" /> : isOverdue ? <AlertTriangle size={14} className="text-red-600" /> : <Clock size={14} className="text-amber-600" />}
                      </div>
                      <div>
                        <p className="font-medium text-sm">{charge.customer.name}</p>
                        <p className="text-xs text-muted">{charge.description}</p>
                        {isPaid && charge.paidAt && <p className="text-xs text-green-600 mt-0.5">Pago em {formatDate(charge.paidAt)}</p>}
                        {isOverdue && (fine > 0 || interest > 0) && (
                          <p className="text-xs text-amber-600 mt-0.5">+{formatCurrency(fine + interest)} em penalidades</p>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-sm">{formatCurrency(isOverdue && total > Number(charge.value) ? total : Number(charge.value))}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${isPaid ? "bg-green-100 text-green-700" : isOverdue ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"}`}>
                        {isPaid ? "Pago" : isOverdue ? "Vencido" : "Pendente"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {data.overdueCustomers.length === 0 && data.overdueCharges.length === 0 && data.upcomingCharges.length === 0 && data.recentCharges.length > 0 && (
        <div className="bg-green-50 rounded-xl border border-green-100 p-6 text-center">
          <CheckCircle size={32} className="mx-auto mb-2 text-green-600" />
          <p className="text-sm font-medium text-green-800">Tudo em dia! Nenhuma cobrança vencida ou inadimplente.</p>
        </div>
      )}

      <div className="bg-background rounded-xl border border-border">
        <div className="p-5 border-b border-border flex items-center justify-between">
          <h2 className="font-semibold flex items-center gap-2">
            <FileText size={18} className="text-primary" />
            Log de Envio
          </h2>
          <span className="text-xs text-muted">
            {data.messageLogs.length} mensagen{data.messageLogs.length !== 1 ? "s" : ""} recente{data.messageLogs.length !== 1 ? "s" : ""}
          </span>
        </div>
        {data.messageLogs.length === 0 ? (
          <div className="p-8 text-center text-muted">
            <Send size={32} className="mx-auto mb-2 opacity-30" />
            <p className="text-sm">Nenhuma mensagem enviada ainda</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {data.messageLogs.map((log) => {
              const tc: Record<string, { label: string; color: string; bg: string }> = {
                PRE_DUE_REMINDER: { label: "Lembrete pré-vencimento", color: "text-amber-700", bg: "bg-amber-50" },
                OVERDUE_NOTICE: { label: "Cobrança vencida", color: "text-red-700", bg: "bg-red-50" },
                BULK_SEND: { label: "Envio em massa", color: "text-blue-700", bg: "bg-blue-50" },
                SCHEDULED_SEND: { label: "Agendada", color: "text-purple-700", bg: "bg-purple-50" },
                MANUAL_REMIND: { label: "Lembrete manual", color: "text-green-700", bg: "bg-green-50" },
              };
              const c = tc[log.type] || { label: log.type, color: "text-gray-700", bg: "bg-gray-50" };
              return (
                <div key={log.id} className="p-4">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${c.bg}`}>
                        {log.success ? <CheckCircle size={14} className={c.color} /> : <XCircle size={14} className="text-red-500" />}
                      </div>
                      <div>
                        <p className="font-medium text-sm">{log.contactName}</p>
                        <span className={`text-xs px-1.5 py-0.5 rounded ${c.bg} ${c.color}`}>{c.label}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted">{new Date(log.createdAt).toLocaleDateString("pt-BR")}</p>
                      <p className="text-xs text-muted">{new Date(log.createdAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</p>
                    </div>
                  </div>
                  {log.charge && (
                    <div className="ml-11 mt-1.5 p-2.5 rounded-lg bg-surface text-xs space-y-0.5">
                      <p className="font-medium text-foreground">{log.charge.description}</p>
                      <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-muted">
                        <span>{formatCurrency(Number(log.charge.value))}</span>
                        <span>Venc: {new Date(log.charge.dueDate).toLocaleDateString("pt-BR")}</span>
                        <span>{log.charge.status === "PAID" ? "Pago" : log.charge.status === "OVERDUE" ? "Vencida" : "Pendente"}</span>
                      </div>
                    </div>
                  )}
                  {!log.charge && log.message && (
                    <p className="ml-11 mt-1.5 text-xs text-muted truncate max-w-md">
                      {log.message.substring(0, 80)}{log.message.length > 80 ? "..." : ""}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
