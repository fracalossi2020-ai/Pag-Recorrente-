"use client";

import { useEffect, useState } from "react";
import { Target, TrendingUp, BarChart3, Users, Clock, AlertTriangle, ArrowRight } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface ReportData {
  summary: {
    totalCharges: number;
    paidCount: number;
    pendingCount: number;
    overdueCount: number;
    conversionRate: number;
    totalValue: number;
    receivedValue: number;
    pendingValue: number;
    overdueValue: number;
  };
  forecast: { days: number; value: number }[];
  aging: {
    _1_30: { count: number; value: number };
    _31_60: { count: number; value: number };
    _61_90: { count: number; value: number };
    _90_plus: { count: number; value: number };
  };
  topDebtors: { id: string; name: string; total: number; count: number }[];
}

export default function RelatoriosPage() {
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/reports")
      .then((r) => r.json())
      .then((d) => {
        setData(d);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted">Carregando...</div>
      </div>
    );
  }

  if (!data) return null;

  const s = data.summary;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Relatórios Avançados</h1>
        <p className="text-muted text-sm mt-1">Análise completa das suas cobranças</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card icon={BarChart3} label="Total Cobranças" value={s.totalCharges.toString()} color="text-primary" bg="bg-primary/10" />
        <Card icon={TrendingUp} label="Taxa de Conversão" value={`${s.conversionRate}%`} color="text-green-600" bg="bg-green-50" />
        <Card icon={Target} label="Recebido" value={formatCurrency(s.receivedValue)} color="text-green-600" bg="bg-green-50" />
        <Card icon={Clock} label="Pendente" value={formatCurrency(s.pendingValue)} color="text-amber-600" bg="bg-amber-50" />
      </div>

      <div className="bg-background rounded-xl border border-border p-6">
        <h2 className="font-semibold mb-4 flex items-center gap-2">
          <TrendingUp size={18} className="text-primary" />
          Previsão de Receita
        </h2>
        <div className="grid grid-cols-3 gap-4">
          {data.forecast.map((f) => (
            <div key={f.days} className="bg-surface rounded-lg p-4 text-center">
              <p className="text-xs text-muted">Próximos {f.days} dias</p>
              <p className="text-xl font-bold text-primary mt-1">{formatCurrency(f.value)}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-background rounded-xl border border-border p-6">
        <h2 className="font-semibold mb-4 flex items-center gap-2">
          <AlertTriangle size={18} className="text-red-600" />
          Inadimplência por Faixa (Aging)
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <AgingCard label="1-30 dias" count={data.aging._1_30.count} value={data.aging._1_30.value} color="text-amber-600" bg="bg-amber-50" />
          <AgingCard label="31-60 dias" count={data.aging._31_60.count} value={data.aging._31_60.value} color="text-orange-600" bg="bg-orange-50" />
          <AgingCard label="61-90 dias" count={data.aging._61_90.count} value={data.aging._61_90.value} color="text-red-600" bg="bg-red-50" />
          <AgingCard label="90+ dias" count={data.aging._90_plus.count} value={data.aging._90_plus.value} color="text-red-800" bg="bg-red-100" />
        </div>
      </div>

      {data.topDebtors.length > 0 && (
        <div className="bg-background rounded-xl border border-border">
          <div className="p-5 border-b border-border">
            <h2 className="font-semibold flex items-center gap-2">
              <Users size={18} className="text-red-600" />
              Top Inadimplentes
            </h2>
          </div>
          <div className="divide-y divide-border">
            {data.topDebtors.map((d, i) => (
              <div key={d.id} className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-surface text-muted text-xs font-bold flex items-center justify-center">{i + 1}</span>
                  <div>
                    <p className="font-medium text-sm">{d.name}</p>
                    <p className="text-xs text-muted">{d.count} cobrança{d.count > 1 ? "s" : ""} vencida{d.count > 1 ? "s" : ""}</p>
                  </div>
                </div>
                <p className="font-bold text-red-600">{formatCurrency(d.total)}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Card({ icon: Icon, label, value, color, bg }: { icon: typeof Target; label: string; value: string; color: string; bg: string }) {
  return (
    <div className="bg-background rounded-xl border border-border p-5">
      <div className="flex items-center gap-2 mb-2">
        <div className={`p-1.5 rounded-lg ${bg}`}>
          <Icon size={16} className={color} />
        </div>
        <span className="text-xs text-muted">{label}</span>
      </div>
      <p className={`text-xl font-bold ${color}`}>{value}</p>
    </div>
  );
}

function AgingCard({ label, count, value, color, bg }: { label: string; count: number; value: number; color: string; bg: string }) {
  return (
    <div className={`${bg} rounded-lg p-4`}>
      <p className="text-xs text-muted">{label}</p>
      <p className={`text-lg font-bold ${color}`}>{formatCurrency(value)}</p>
      <p className="text-xs text-muted">{count} cobrança{count > 1 ? "s" : ""}</p>
    </div>
  );
}
