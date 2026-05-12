"use client";

import { useEffect, useState } from "react";
import { TrendingUp, BarChart3, Receipt, Loader2, AlertCircle } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface WeekData {
  week: string;
  startDate: string;
  amount: number;
  charges: number;
}

export default function FluxoCaixaPage() {
  const [weeks, setWeeks] = useState<WeekData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/dashboard/cashflow")
      .then((r) => {
        if (!r.ok) throw new Error("Erro ao carregar");
        return r.json();
      })
      .then((d) => {
        if (d.error) throw new Error(d.error);
        setWeeks(d);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-2 text-muted">
          <Loader2 size={20} className="animate-spin" />
          Carregando...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3">
        <AlertCircle size={32} className="text-red-500" />
        <p className="text-sm text-muted">{error}</p>
      </div>
    );
  }

  const totalProjected = weeks.reduce((sum, w) => sum + w.amount, 0);
  const maxAmount = Math.max(...weeks.map((w) => w.amount), 1);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Fluxo de Caixa</h1>
        <p className="text-muted text-sm mt-1">
          Projeção de recebimentos para as próximas 12 semanas baseada nas cobranças pendentes
        </p>
      </div>

      <div className="bg-background rounded-xl border border-green-100 p-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-green-50 flex items-center justify-center">
            <TrendingUp size={18} className="text-green-600" />
          </div>
          <div>
            <p className="text-sm text-muted font-medium">Total projetado</p>
            <p className="text-2xl font-bold text-green-600">
              {formatCurrency(totalProjected)}
            </p>
          </div>
        </div>
      </div>

      <div className="bg-background rounded-xl border border-border">
        <div className="p-5 border-b border-border flex items-center gap-2">
          <BarChart3 size={18} className="text-primary" />
          <h2 className="font-semibold">Próximas 12 semanas</h2>
        </div>
        <div className="p-5 space-y-3">
          {weeks.map((week) => {
            const pct = (week.amount / maxAmount) * 100;
            let barColor = "bg-green-500";
            if (week.amount > 2000) barColor = "bg-red-500";
            else if (week.amount >= 500) barColor = "bg-amber-500";

            return (
              <div key={week.week} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-foreground w-20">
                      {week.week}
                    </span>
                    <span className="text-xs text-muted">({week.startDate})</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted flex items-center gap-1">
                      <Receipt size={12} />
                      {week.charges}
                    </span>
                    <span className="font-semibold text-foreground w-28 text-right">
                      {formatCurrency(week.amount)}
                    </span>
                  </div>
                </div>
                <div className="w-full bg-surface rounded-full h-3 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                    style={{ width: `${Math.max(pct, week.amount > 0 ? 2 : 0)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
        <div className="px-5 pb-5 pt-2 border-t border-border">
          <div className="flex items-center gap-6 text-xs text-muted">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-green-500" />
              Até R$500
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-amber-500" />
              R$500 - R$2.000
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-red-500" />
              Acima de R$2.000
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
