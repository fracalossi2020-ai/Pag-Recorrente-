"use client";

import { useEffect, useState } from "react";
import { Save, CheckCircle, AlertCircle } from "lucide-react";
import Tooltip from "@/components/Tooltip";

interface BankSettings {
  pixKey: string;
  pixKeyType: string;
  cpfCnpj: string;
  bankName: string;
  bankAgency: string;
  bankAccount: string;
  accountType: string;
}

export default function DadosBancariosPage() {
  const [form, setForm] = useState<BankSettings>({
    pixKey: "",
    pixKeyType: "",
    cpfCnpj: "",
    bankName: "",
    bankAgency: "",
    bankAccount: "",
    accountType: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) =>
        setForm({
          pixKey: data.pixKey || "",
          pixKeyType: data.pixKeyType || "",
          cpfCnpj: data.cpfCnpj || "",
          bankName: data.bankName || "",
          bankAgency: data.bankAgency || "",
          bankAccount: data.bankAccount || "",
          accountType: data.accountType || "",
        })
      )
      .finally(() => setLoading(false));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);

    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      if (res.ok) {
        setSuccess(true);
        setTimeout(() => setSuccess(false), 3000);
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted">Carregando...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold">Dados Bancários</h1>
        <p className="text-muted text-sm mt-1">
          Cadastre sua chave Pix e agência bancária para receber pagamentos
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-background rounded-xl border border-border p-6 space-y-4">
          <div className="flex items-center gap-2">
            <h2 className="font-semibold text-lg">Chave Pix</h2>
            {form.pixKey ? (
              <CheckCircle size={18} className="text-success" />
            ) : (
              <AlertCircle size={18} className="text-warning" />
            )}
          </div>
          <p className="text-sm text-muted">
            Obrigatório — será enviada ao cliente junto com a cobrança.
          </p>
          <div>
            <label className="block text-sm font-medium mb-1">
              CPF/CNPJ do titular
            </label>
            <input
              type="text"
              value={form.cpfCnpj}
              onChange={(e) => setForm({ ...form, cpfCnpj: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              placeholder="000.000.000-00"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">
              Tipo da chave
            </label>
            <select
              value={form.pixKeyType}
              onChange={(e) => setForm({ ...form, pixKeyType: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="">Selecione...</option>
              <option value="CPF">CPF</option>
              <option value="CNPJ">CNPJ</option>
              <option value="TELEFONE">Telefone</option>
              <option value="EMAIL">Email</option>
              <option value="ALEATORIA">Chave aleatória</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">
              Chave Pix
            </label>
            <input
              type="text"
              value={form.pixKey}
              onChange={(e) => setForm({ ...form, pixKey: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              placeholder="Sua chave Pix"
            />
          </div>
        </div>

        <div className="bg-background rounded-xl border border-border p-6 space-y-4">
          <div className="flex items-center gap-2">
            <h2 className="font-semibold text-lg">Dados Bancários</h2>
            <span className="text-xs bg-surface text-muted px-2 py-0.5 rounded-full">
              Opcional
            </span>
          </div>
          <p className="text-sm text-muted">
            Se cadastrado, aparecerá na cobrança para transferência bancária.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-1">Banco</label>
              <input
                type="text"
                value={form.bankName}
                onChange={(e) => setForm({ ...form, bankName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                placeholder="Ex: Banco do Brasil"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Agência</label>
              <input
                type="text"
                value={form.bankAgency}
                onChange={(e) => setForm({ ...form, bankAgency: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                placeholder="0001"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Conta + Dígito
              </label>
              <input
                type="text"
                value={form.bankAccount}
                onChange={(e) => setForm({ ...form, bankAccount: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                placeholder="12345-6"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Tipo de conta
              </label>
              <select
                value={form.accountType}
                onChange={(e) => setForm({ ...form, accountType: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="">Selecione...</option>
                <option value="CORRENTE">Conta Corrente</option>
                <option value="POUPANCA">Conta Poupança</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Tooltip text="Salvar chave Pix e dados bancários">
            <button
              type="submit"
              disabled={saving}
              className="bg-primary text-white px-6 py-2.5 rounded-lg font-medium hover:bg-primary-hover transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              <Save size={16} />
              {saving ? "Salvando..." : "Salvar Dados"}
            </button>
          </Tooltip>
          {success && (
            <span className="text-success text-sm flex items-center gap-1">
              <CheckCircle size={14} />
              Salvo com sucesso!
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
