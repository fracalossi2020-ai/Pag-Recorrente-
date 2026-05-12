"use client";

import { formatCurrency } from "@/lib/utils";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

interface DashboardChartsProps {
  type: "bar" | "pie";
  data: any;
}

export default function DashboardCharts({ type, data }: DashboardChartsProps) {
  if (type === "bar") {
    return (
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={data}>
          <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#6b7280" />
          <YAxis tick={{ fontSize: 12 }} stroke="#6b7280" />
          <Tooltip
            formatter={(value: any) => formatCurrency(Number(value))}
            contentStyle={{ borderRadius: "8px", border: "1px solid #e5e7eb", fontSize: "13px" }}
          />
          <Bar dataKey="received" name="Recebido" fill="#16a34a" radius={[4, 4, 0, 0]} />
          <Bar dataKey="pending" name="Pendente" fill="#d97706" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    );
  }

  const pieData = [
    { name: "Pagas", value: data.paid, color: "#16a34a" },
    { name: "Pendentes", value: data.pending, color: "#d97706" },
    { name: "Vencidas", value: data.overdue, color: "#dc2626" },
    { name: "Canceladas", value: data.cancelled, color: "#6b7280" },
  ].filter((d) => d.value > 0);

  const total = pieData.reduce((s, d) => s + d.value, 0);
  if (total === 0) {
    return <p className="text-muted text-sm py-16 text-center">Nenhuma cobrança encontrada</p>;
  }

  return (
    <div className="flex items-center justify-center gap-6">
      <ResponsiveContainer width={200} height={200}>
        <PieChart>
          <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
            {pieData.map((entry, index) => (
              <Cell key={index} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value: any) => `${value} cobrança${Number(value) !== 1 ? "s" : ""}`}
            contentStyle={{ borderRadius: "8px", border: "1px solid #e5e7eb", fontSize: "13px" }}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="space-y-3">
        {pieData.map((entry) => (
          <div key={entry.name} className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: entry.color }} />
            <span className="text-sm text-muted">{entry.name}</span>
            <span className="text-sm font-semibold ml-auto pl-3">{entry.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
