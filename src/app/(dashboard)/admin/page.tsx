"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Shield,
  Search,
  LogIn,
  Users,
  Crown,
  Zap,
  Activity,
  Receipt,
  TrendingUp,
  AlertTriangle,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import Tooltip from "@/components/Tooltip";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  plan: string;
  isAdmin: boolean;
  createdAt: string;
  _count: { charges: number; customers: number };
  account: { totalReceived: number; totalPending: number; totalOverdue: number };
}

interface AdminData {
  users: AdminUser[];
  total: number;
  activeUsers: number;
}

const planBadge: Record<string, { label: string; class: string }> = {
  FREE: { label: "FREE", class: "bg-gray-100 text-gray-700" },
  MEDIUM: { label: "MEDIUM", class: "bg-purple-100 text-purple-700" },
  PRO: { label: "PRO", class: "bg-green-100 text-green-700" },
};

export default function AdminPage() {
  const [data, setData] = useState<AdminData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [loginAsLoading, setLoginAsLoading] = useState<string | null>(null);
  const router = useRouter();

  function loadData(searchTerm?: string) {
    setLoading(true);
    setError("");
    const params = new URLSearchParams();
    if (searchTerm) params.set("search", searchTerm);

    fetch(`/api/admin/users?${params.toString()}`)
      .then((r) => {
        if (!r.ok) throw new Error("Sem permissão");
        return r.json();
      })
      .then((d) => setData(d))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadData();
  }, []);

  function handleSearch() {
    loadData(search);
  }

  async function handleLoginAs(userId: string) {
    if (!confirm("Entrar como este usuário? Você será redirecionado ao dashboard dele.")) return;
    setLoginAsLoading(userId);
    try {
      const res = await fetch("/api/admin/login-as", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      if (res.ok) {
        router.push("/dashboard");
      } else {
        const err = await res.json();
        alert(err.error || "Erro ao logar como usuário");
      }
    } catch {
      alert("Erro ao logar como usuário");
    } finally {
      setLoginAsLoading(null);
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
        <Shield size={32} className="text-red-500" />
        <p className="text-sm text-muted">{error}</p>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Shield size={24} className="text-primary" />
            Painel Admin
          </h1>
          <p className="text-muted text-sm mt-1">Gerenciar usuários e contas</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-background rounded-xl border border-blue-100 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-muted font-medium">Total de Usuários</span>
            <div className="p-2 rounded-lg bg-blue-50">
              <Users size={18} className="text-blue-600" />
            </div>
          </div>
          <p className="text-2xl font-bold text-blue-600">{data.total}</p>
        </div>
        <div className="bg-background rounded-xl border border-green-100 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-muted font-medium">Ativos (30 dias)</span>
            <div className="p-2 rounded-lg bg-green-50">
              <Activity size={18} className="text-green-600" />
            </div>
          </div>
          <p className="text-2xl font-bold text-green-600">{data.activeUsers}</p>
        </div>
        <div className="bg-background rounded-xl border border-purple-100 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-muted font-medium">Inativos</span>
            <div className="p-2 rounded-lg bg-gray-50">
              <AlertTriangle size={18} className="text-gray-500" />
            </div>
          </div>
          <p className="text-2xl font-bold text-gray-500">{data.total - data.activeUsers}</p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="flex-1 relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            placeholder="Buscar por nome ou email..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
        </div>
        <Tooltip text="Buscar usuários por nome ou email">
          <button onClick={handleSearch} className="px-4 py-2 rounded-lg text-sm font-medium bg-primary text-white hover:bg-primary-hover">
            Buscar
          </button>
        </Tooltip>
      </div>

      <div className="bg-background rounded-xl border border-border divide-y divide-border">
        {data.users.length === 0 ? (
          <div className="p-8 text-center text-muted text-sm">Nenhum usuário encontrado</div>
        ) : (
          data.users.map((u) => (
            <div key={u.id} className="p-4 flex items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-medium text-sm truncate">{u.name}</p>
                  {u.isAdmin && (
                    <span className="text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded font-medium">Admin</span>
                  )}
                  <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${planBadge[u.plan]?.class || "bg-gray-100 text-gray-600"}`}>
                    {planBadge[u.plan]?.label || u.plan}
                  </span>
                </div>
                <p className="text-xs text-muted truncate">{u.email}</p>
                <div className="flex items-center gap-3 mt-1 text-xs text-muted">
                  <span>{u._count.customers} clientes</span>
                  <span>{u._count.charges} cobranças</span>
                  <span>Recebido: {formatCurrency(Number(u.account.totalReceived))}</span>
                  <span>Pendente: {formatCurrency(Number(u.account.totalPending))}</span>
                  <span>Cadastrado: {formatDate(u.createdAt)}</span>
                </div>
              </div>
              <Tooltip text="Entrar no dashboard deste usuário como admin">
                <button
                  onClick={() => handleLoginAs(u.id)}
                  disabled={loginAsLoading === u.id}
                  className="px-3 py-2 rounded-lg text-sm font-medium border border-border text-muted hover:bg-surface hover:text-foreground disabled:opacity-50 flex items-center gap-2 flex-shrink-0"
                >
                  {loginAsLoading === u.id ? (
                    <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <LogIn size={14} />
                  )}
                  Entrar
                </button>
              </Tooltip>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
