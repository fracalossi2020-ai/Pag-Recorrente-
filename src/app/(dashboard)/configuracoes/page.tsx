"use client";

import { useEffect, useState } from "react";
import { Save, CheckCircle, Bell, BellOff, Send, MessageSquareText } from "lucide-react";
import Tooltip from "@/components/Tooltip";
import CollectionSequences from "@/components/CollectionSequences";

interface Settings {
  name: string;
  email: string;
  phone: string | null;
  autoFineEnabled: boolean;
  autoFinePercent: string;
  autoInterestEnabled: boolean;
  autoInterestPercent: string;
}

export default function ConfiguracoesPage() {
  const [form, setForm] = useState<Settings>({
    name: "",
    email: "",
    phone: "",
    autoFineEnabled: false,
    autoFinePercent: "2",
    autoInterestEnabled: false,
    autoInterestPercent: "1",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [pushSupported, setPushSupported] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushLoading, setPushLoading] = useState(false);
  const [smsForm, setSmsForm] = useState({ smsEnabled: false, smsProvider: "", smsApiKey: "", smsFrom: "" });
  const [smsSaving, setSmsSaving] = useState(false);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) =>
        setForm({
          name: data.name || "",
          email: data.email || "",
          phone: data.phone || "",
          autoFineEnabled: data.autoFineEnabled || false,
          autoFinePercent: data.autoFinePercent ? String(data.autoFinePercent) : "2",
          autoInterestEnabled: data.autoInterestEnabled || false,
          autoInterestPercent: data.autoInterestPercent ? String(data.autoInterestPercent) : "1",
        })
      )
      .finally(() => setLoading(false));

    setPushSupported("Notification" in window && "serviceWorker" in navigator && "PushManager" in window);
    checkPushStatus();

    fetch("/api/sms/settings")
      .then((r) => r.json())
      .then((d) => {
        if (!d.error) {
          setSmsForm({
            smsEnabled: d.smsEnabled || false,
            smsProvider: d.smsProvider || "",
            smsApiKey: "",
            smsFrom: d.smsFrom || "",
          });
        }
      })
      .catch(() => {});
  }, []);

  async function checkPushStatus() {
    if (!("serviceWorker" in navigator)) return;
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        const sub = await reg.pushManager.getSubscription();
        setPushEnabled(!!sub);
      }
    } catch {}
  }

  async function handleTogglePush() {
    setPushLoading(true);
    try {
      if (pushEnabled) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          const sub = await reg.pushManager.getSubscription();
          if (sub) {
            await fetch("/api/push/unsubscribe", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ endpoint: sub.endpoint }),
            });
            await sub.unsubscribe();
          }
        }
        setPushEnabled(false);
      } else {
        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
          alert("Permissão de notificação negada pelo navegador.");
          setPushLoading(false);
          return;
        }

        const reg = await navigator.serviceWorker.register("/sw.js");
        await navigator.serviceWorker.ready;

        const vapidRes = await fetch("/api/push/vapid-public-key");
        const { publicKey } = await vapidRes.json();

        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: publicKey,
        });

        const subJson = sub.toJSON();
        await fetch("/api/push/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            endpoint: sub.endpoint,
            keys: subJson.keys,
          }),
        });

        setPushEnabled(true);
      }
    } catch (err) {
      console.error("Push error:", err);
      alert("Erro ao configurar notificações push.");
    } finally {
      setPushLoading(false);
    }
  }

  async function handleTestPush() {
    try {
      const res = await fetch("/api/push/test", { method: "POST" });
      if (res.ok) {
        alert("Notificação de teste enviada!");
      } else {
        alert("Erro ao enviar notificação de teste.");
      }
    } catch {
      alert("Erro ao enviar notificação de teste.");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);

    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          phone: form.phone || null,
          autoFineEnabled: form.autoFineEnabled,
          autoFinePercent: form.autoFineEnabled ? parseFloat(form.autoFinePercent) : null,
          autoInterestEnabled: form.autoInterestEnabled,
          autoInterestPercent: form.autoInterestEnabled ? parseFloat(form.autoInterestPercent) : null,
        }),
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
        <h1 className="text-2xl font-bold">Configurações</h1>
        <p className="text-muted text-sm mt-1">
          Dados da conta e integrações
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-background rounded-xl border border-border p-6 space-y-4">
          <h2 className="font-semibold">Dados da conta</h2>
          <div>
            <label className="block text-sm font-medium mb-1">
              Nome do negócio
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input
              type="email"
              value={form.email}
              disabled
              className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-muted"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">WhatsApp</label>
            <input
              type="tel"
              value={form.phone || ""}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              placeholder="(11) 99999-9999"
            />
          </div>
        </div>

        <div className="bg-background rounded-xl border border-border p-6 space-y-4">
          <h2 className="font-semibold">Juros e Multa Automática</h2>
          <p className="text-xs text-muted">
            Configure juros e multa que serão aplicados automaticamente em cobranças com atraso via Asaas.
          </p>

          <div className="space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={form.autoFineEnabled}
                onChange={(e) => setForm({ ...form, autoFineEnabled: e.target.checked })}
                className="w-4 h-4 rounded border-border text-primary focus:ring-primary"
              />
              <span className="text-sm font-medium">Ativar multa por atraso</span>
            </label>
            {form.autoFineEnabled && (
              <div className="ml-7">
                <label className="block text-xs text-muted mb-1">
                  Percentual da multa (%)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  value={form.autoFinePercent}
                  onChange={(e) => setForm({ ...form, autoFinePercent: e.target.value })}
                  className="w-32 px-3 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  placeholder="2"
                />
                <p className="text-xs text-muted mt-1">
                  Valor padrão recomendado: 2%
                </p>
              </div>
            )}

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={form.autoInterestEnabled}
                onChange={(e) => setForm({ ...form, autoInterestEnabled: e.target.checked })}
                className="w-4 h-4 rounded border-border text-primary focus:ring-primary"
              />
              <span className="text-sm font-medium">Ativar juros por atraso (ao mês)</span>
            </label>
            {form.autoInterestEnabled && (
              <div className="ml-7">
                <label className="block text-xs text-muted mb-1">
                  Percentual de juros ao mês (%)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  value={form.autoInterestPercent}
                  onChange={(e) => setForm({ ...form, autoInterestPercent: e.target.value })}
                  className="w-32 px-3 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  placeholder="1"
                />
                <p className="text-xs text-muted mt-1">
                  Valor padrão recomendado: 1% ao mês
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Tooltip text="Salvar todas as configurações da conta">
            <button
              type="submit"
              disabled={saving}
              className="bg-primary text-white px-6 py-2.5 rounded-lg font-medium hover:bg-primary-hover transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              <Save size={16} />
              {saving ? "Salvando..." : "Salvar Configurações"}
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

      <div className="bg-background rounded-xl border border-border p-6 space-y-4">
        <CollectionSequences />
      </div>

      <div className="bg-background rounded-xl border border-border p-6 space-y-4">
        <h2 className="font-semibold flex items-center gap-2">
          <MessageSquareText size={18} className="text-blue-600" />
          Notificações SMS
        </h2>
        <p className="text-xs text-muted">
          Configure o envio de SMS para cobranças críticas. Suporta Twilio (accountSid:authToken).
        </p>

        <div className="space-y-3">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={smsForm.smsEnabled}
              onChange={(e) => setSmsForm({ ...smsForm, smsEnabled: e.target.checked })}
              className="w-4 h-4 rounded border-border text-primary focus:ring-primary"
            />
            <span className="text-sm font-medium">Ativar envio de SMS</span>
          </label>

          {smsForm.smsEnabled && (
            <div className="space-y-3 ml-7">
              <div>
                <label className="block text-xs text-muted mb-1">Provedor</label>
                <select
                  value={smsForm.smsProvider}
                  onChange={(e) => setSmsForm({ ...smsForm, smsProvider: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                >
                  <option value="">Selecione</option>
                  <option value="twilio">Twilio</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-muted mb-1">API Key</label>
                <input
                  type="password"
                  value={smsForm.smsApiKey}
                  onChange={(e) => setSmsForm({ ...smsForm, smsApiKey: e.target.value })}
                  placeholder="accountSid:authToken"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
                <p className="text-[10px] text-muted mt-1">Formato Twilio: accountSid:authToken</p>
              </div>
              <div>
                <label className="block text-xs text-muted mb-1">Número de origem</label>
                <input
                  type="text"
                  value={smsForm.smsFrom}
                  onChange={(e) => setSmsForm({ ...smsForm, smsFrom: e.target.value })}
                  placeholder="+1234567890"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <button
                onClick={async () => {
                  setSmsSaving(true);
                  try {
                    const res = await fetch("/api/sms/settings", {
                      method: "PUT",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify(smsForm),
                    });
                    if (res.ok) alert("Configurações de SMS salvas!");
                  } finally {
                    setSmsSaving(false);
                  }
                }}
                disabled={smsSaving}
                className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-hover transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                <Save size={14} />
                {smsSaving ? "Salvando..." : "Salvar SMS"}
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="bg-background rounded-xl border border-border p-6 space-y-4">
        <h2 className="font-semibold flex items-center gap-2">
          {pushEnabled ? <Bell size={18} className="text-green-600" /> : <BellOff size={18} className="text-muted" />}
          Notificações Push
        </h2>
        <p className="text-xs text-muted">
          Receba notificações no navegador quando um pagamento for confirmado ou uma cobrança vencer.
        </p>

        {!pushSupported ? (
          <p className="text-sm text-amber-600">
            Seu navegador não suporta notificações push.
          </p>
        ) : (
          <div className="flex items-center gap-3">
            <Tooltip text={pushEnabled ? "Desativar notificações push no navegador" : "Ativar notificações push no navegador"}>
              <button
                type="button"
                onClick={handleTogglePush}
                disabled={pushLoading}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 ${
                  pushEnabled
                    ? "bg-red-50 text-red-600 hover:bg-red-100"
                    : "bg-primary text-white hover:bg-primary-hover"
                }`}
              >
                {pushLoading ? "Aguarde..." : pushEnabled ? "Desativar Notificações" : "Ativar Notificações"}
              </button>
            </Tooltip>
            {pushEnabled && (
              <Tooltip text="Enviar uma notificação de teste para o navegador">
                <button
                  type="button"
                  onClick={handleTestPush}
                  className="px-4 py-2 rounded-lg text-sm font-medium border border-border hover:bg-surface flex items-center gap-2"
                >
                  <Send size={14} />
                  Enviar teste
                </button>
              </Tooltip>
            )}
            {pushEnabled && (
              <span className="text-xs text-green-600 flex items-center gap-1">
                <CheckCircle size={12} />
                Ativo
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
