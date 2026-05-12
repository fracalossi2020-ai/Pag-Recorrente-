"use client";

import { useEffect, useState } from "react";
import { Copy, Users, Gift, CheckCircle, AlertCircle, Link as LinkIcon } from "lucide-react";
import Tooltip from "@/components/Tooltip";

interface Referral {
  id: string;
  name: string;
  email: string;
  plan: string;
  date: string;
}

interface Stats {
  total: number;
  proCount: number;
  mediumCount: number;
  referrals: Referral[];
}

export default function AfiliadosPage() {
  const [referralCode, setReferralCode] = useState<string | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [inputCode, setInputCode] = useState("");
  const [applying, setApplying] = useState(false);
  const [applyMsg, setApplyMsg] = useState("");
  const [loadError, setLoadError] = useState("");

  async function loadData() {
    setLoading(true);
    setLoadError("");
    try {
      const [codeRes, statsRes] = await Promise.all([
        fetch("/api/affiliate"),
        fetch("/api/affiliate/stats"),
      ]);
      if (!codeRes.ok || !statsRes.ok) {
        const err = await codeRes.text();
        setLoadError("Erro ao carregar dados: " + (err || codeRes.statusText));
        return;
      }
      const codeData = await codeRes.json();
      const statsData = await statsRes.json();
      setReferralCode(codeData.referralCode);
      setStats(statsData);
    } catch (e) {
      setLoadError("Erro de conexão ao carregar dados. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
  }, []);

  async function generateCode() {
    try {
      const res = await fetch("/api/affiliate", { method: "POST" });
      if (!res.ok) {
        const err = await res.text();
        setLoadError("Erro ao gerar código: " + (err || res.statusText));
        return;
      }
      const data = await res.json();
      if (data.referralCode) {
        setReferralCode(data.referralCode);
        setLoadError("");
      }
    } catch {
      setLoadError("Erro de conexão ao gerar código.");
    }
  }

  function copyCode() {
    if (!referralCode) return;
    const url = `${window.location.origin}/register?ref=${referralCode}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function applyCode() {
    if (!inputCode.trim()) return;
    setApplying(true);
    setApplyMsg("");
    try {
      const res = await fetch("/api/affiliate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ referralCode: inputCode.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setApplyMsg("Código aplicado com sucesso!");
        setInputCode("");
      } else {
        setApplyMsg(data.error || "Erro ao aplicar código");
      }
    } catch {
      setApplyMsg("Erro de conexão");
    } finally {
      setApplying(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted">Carregando...</div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3">
        <AlertCircle size={32} className="text-red-500" />
        <p className="text-sm text-muted">{loadError}</p>
        <button onClick={loadData} className="text-primary text-sm hover:underline">Tentar novamente</button>
      </div>
    );
  }

  const referralUrl = referralCode
    ? `${typeof window !== "undefined" ? window.location.origin : ""}/register?ref=${referralCode}`
    : "";

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold">Indique e Ganhe</h1>
        <p className="text-muted text-sm mt-1">
          Convide amigos e acompanhe suas indicações
        </p>
      </div>

      <div className="bg-background rounded-xl border border-border p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <Gift size={20} className="text-primary" />
          </div>
          <h2 className="font-semibold">Seu link de indicação</h2>
        </div>

        {referralCode ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={referralUrl}
                readOnly
                className="flex-1 px-3 py-2 rounded-lg border border-border bg-surface text-sm text-muted"
              />
              <Tooltip text="Copiar link de indicação">
                <button
                  onClick={copyCode}
                  className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-hover transition-colors flex items-center gap-2"
                >
                  {copied ? <CheckCircle size={16} /> : <Copy size={16} />}
                  {copied ? "Copiado!" : "Copiar"}
                </button>
              </Tooltip>
            </div>
            <p className="text-xs text-muted">
              Compartilhe este link com amigos. Quando eles se cadastrarem, aparecerão na sua lista de indicações.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted">
              Você ainda não tem um código de indicação. Gere um agora para começar a convidar amigos.
            </p>
            <button
              onClick={generateCode}
              className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-hover transition-colors flex items-center gap-2"
            >
              <LinkIcon size={16} />
              Gerar código de indicação
            </button>
          </div>
        )}
      </div>

      <div className="bg-background rounded-xl border border-border p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-amber-500/10">
            <Users size={20} className="text-amber-600" />
          </div>
          <h2 className="font-semibold">Usar código de indicação</h2>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={inputCode}
            onChange={(e) => setInputCode(e.target.value)}
            placeholder="Digite o código que você recebeu"
            className="flex-1 px-3 py-2 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
          <button
            onClick={applyCode}
            disabled={applying || !inputCode.trim()}
            className="px-4 py-2 rounded-lg bg-amber-600 text-white text-sm font-medium hover:bg-amber-700 transition-colors disabled:opacity-50"
          >
            {applying ? "Aplicando..." : "Aplicar"}
          </button>
        </div>
        {applyMsg && (
          <p className={`text-xs flex items-center gap-1 ${applyMsg.includes("sucesso") ? "text-green-600" : "text-red-600"}`}>
            {applyMsg.includes("sucesso") ? <CheckCircle size={12} /> : <AlertCircle size={12} />}
            {applyMsg}
          </p>
        )}
      </div>

      {stats && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-background rounded-xl border border-border p-5">
              <span className="text-sm text-muted font-medium">Total de indicações</span>
              <p className="text-2xl font-bold mt-2 text-primary">{stats.total}</p>
            </div>
            <div className="bg-background rounded-xl border border-border p-5">
              <span className="text-sm text-muted font-medium">Plano Pro</span>
              <p className="text-2xl font-bold mt-2 text-purple-600">{stats.proCount}</p>
            </div>
            <div className="bg-background rounded-xl border border-border p-5">
              <span className="text-sm text-muted font-medium">Plano Medium</span>
              <p className="text-2xl font-bold mt-2 text-amber-600">{stats.mediumCount}</p>
            </div>
          </div>

          {stats.referrals.length > 0 && (
            <div className="bg-background rounded-xl border border-border">
              <div className="p-5 border-b border-border">
                <h2 className="font-semibold flex items-center gap-2">
                  <Users size={18} className="text-primary" />
                  Suas indicações
                </h2>
              </div>
              <div className="divide-y divide-border">
                {stats.referrals.map((ref) => (
                  <div key={ref.id} className="p-4 flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm">{ref.name}</p>
                      <p className="text-xs text-muted">{ref.email}</p>
                    </div>
                    <div className="text-right">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        ref.plan === "PRO"
                          ? "bg-purple-100 text-purple-700"
                          : ref.plan === "MEDIUM"
                          ? "bg-amber-100 text-amber-700"
                          : "bg-gray-100 text-gray-600"
                      }`}>
                        {ref.plan}
                      </span>
                      <p className="text-xs text-muted mt-1">
                        {new Date(ref.date).toLocaleDateString("pt-BR")}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
