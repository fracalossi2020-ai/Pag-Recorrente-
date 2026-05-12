"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Bot,
  Send,
  Loader2,
  AlertCircle,
  CheckCircle,
  XCircle,
  Users,
  MessageSquare,
  RefreshCw,
  Link2,
  Calendar,
  Clock,
  Trash2,
  Repeat,
  Key,
  Play,
  Save,
  Search,
  DollarSign,
  Bell,
  BellRing,
} from "lucide-react";
import Link from "next/link";
import Tooltip from "@/components/Tooltip";

interface WhatsAppContact {
  id: string | null;
  name: string;
  phone: string;
  isSelected: boolean;
}

interface SendResult {
  phone: string;
  name: string;
  success: boolean;
  error?: string;
}

interface ScheduledMessage {
  id: string;
  message: string;
  contacts: { phone: string; name: string }[];
  scheduledAt: string;
  recurrence: string;
  customIntervalDays?: number | null;
  status: string;
  includePixInfo: boolean;
  lastSentAt?: string | null;
  nextSendAt?: string | null;
}

type SendMode = "now" | "schedule";
type RecurrenceType = "ONCE" | "MONTHLY" | "BIMONTHLY" | "QUARTERLY" | "CUSTOM";

const messageTemplates = [
  {
    label: "Cobrança simples",
    value:
      "Olá {nome}! 👋\n\nVocê tem uma cobrança pendente conosco.\n\nPor favor, entre em contato para combinar o pagamento.\n\nObrigado!",
  },
  {
    label: "Lembrete amigável",
    value:
      "Oi {nome}! 😊\n\nPassando para lembrar que seu pagamento está próximo do vencimento.\n\nQualquer dúvida, estou à disposição!",
  },
  {
    label: "Aviso de vencimento",
    value:
      "Olá {nome}! ⚠️\n\nSua cobrança venceu. Por favor, regularize o pagamento o mais rápido possível.\n\nObrigado pela compreensão!",
  },
  {
    label: "Agradecimento",
    value:
      "Olá {nome}! 🎉\n\nRecebemos seu pagamento! Muito obrigado.\n\nQualquer dúvida, estamos à disposição!",
  },
  {
    label: "Mensagem personalizada",
    value: "Olá {nome}!",
  },
];

const recurrenceLabels: Record<RecurrenceType, string> = {
  ONCE: "Única vez",
  MONTHLY: "Todo mês",
  BIMONTHLY: "A cada 2 meses",
  QUARTERLY: "A cada 3 meses",
  CUSTOM: "Personalizado",
};

function formatDate(dt: string) {
  return new Date(dt).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getNextOccurrence(lastSentAt: string, recurrence: string, customIntervalDays?: number | null): Date {
  const next = new Date(lastSentAt);
  switch (recurrence) {
    case "MONTHLY":
      next.setMonth(next.getMonth() + 1);
      break;
    case "BIMONTHLY":
      next.setMonth(next.getMonth() + 2);
      break;
    case "QUARTERLY":
      next.setMonth(next.getMonth() + 3);
      break;
    case "CUSTOM":
      next.setDate(next.getDate() + (customIntervalDays || 30));
      break;
  }
  return next;
}

export default function BotWhatsAppPage() {
  const [contacts, setContacts] = useState<WhatsAppContact[]>([]);
  const [selectedPhones, setSelectedPhones] = useState<Set<string>>(new Set());
  const [message, setMessage] = useState(messageTemplates[0].value);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [saving, setSaving] = useState(false);
  const [waConnected, setWaConnected] = useState(false);
  const [results, setResults] = useState<SendResult[] | null>(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [progress, setProgress] = useState({ current: 0, total: 0 });

  const [sendMode, setSendMode] = useState<SendMode>("schedule");
  const [scheduledDate, setScheduledDate] = useState("");
  const [scheduledTime, setScheduledTime] = useState("09:00");
  const [recurrence, setRecurrence] = useState<RecurrenceType>("ONCE");
  const [customIntervalDays, setCustomIntervalDays] = useState(7);
  const [includePixInfo, setIncludePixInfo] = useState(true);
  const [chargeValue, setChargeValue] = useState("");
  const [pixKey, setPixKey] = useState<string | null>(null);
  const [bankName, setBankName] = useState<string | null>(null);
  const [bankAgency, setBankAgency] = useState<string | null>(null);
  const [bankAccount, setBankAccount] = useState<string | null>(null);
  const [pixKeyType, setPixKeyType] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);

  const [scheduledMessages, setScheduledMessages] = useState<ScheduledMessage[]>([]);
  const [loadingScheduled, setLoadingScheduled] = useState(false);
  const [autoReminder, setAutoReminder] = useState(false);
  const [autoCollection, setAutoCollection] = useState(false);
  const [notification, setNotification] = useState<{ message: string; type: "success" | "info" } | null>(null);

  const loadAllContacts = useCallback(async (searchQuery?: string) => {
    setLoadingContacts(true);
    try {
      const url = searchQuery
        ? `/api/whatsapp/contacts?search=${encodeURIComponent(searchQuery)}`
        : "/api/whatsapp/contacts";
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        const all: WhatsAppContact[] = data.contacts || [];
        setContacts(all);
        if (!searchQuery) {
          setSelectedPhones(
            new Set(all.filter((c) => c.isSelected).map((c) => c.phone))
          );
        }
      }
    } catch {
      setError("Erro ao carregar contatos");
    } finally {
      setLoadingContacts(false);
    }
  }, []);

  const loadScheduledMessages = useCallback(async () => {
    setLoadingScheduled(true);
    try {
      const res = await fetch("/api/whatsapp/scheduled-messages");
      if (res.ok) {
        const data = await res.json();
        setScheduledMessages(data.messages || []);
      }
    } catch {
      // silently fail
    } finally {
      setLoadingScheduled(false);
    }
  }, []);

  const loadUserInfo = useCallback(async () => {
    try {
      const [profileRes, settingsRes] = await Promise.all([
        fetch("/api/user/profile"),
        fetch("/api/user/auto-message-settings"),
      ]);

      if (profileRes.ok) {
        const data = await profileRes.json();
        setPixKey(data.user?.pixKey || null);
        setBankName(data.user?.bankName || null);
        setBankAgency(data.user?.bankAgency || null);
        setBankAccount(data.user?.bankAccount || null);
        setPixKeyType(data.user?.pixKeyType || null);
        setUserName(data.user?.name || null);
      }

      if (settingsRes.ok) {
        const data = await settingsRes.json();
        setAutoReminder(data.settings?.autoReminder || false);
        setAutoCollection(data.settings?.autoCollection || false);
      }
    } catch {
      // silently fail
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const res = await fetch("/api/whatsapp/status");
        if (!res.ok || cancelled) return;
        const data = await res.json();
        const connected = data.status === "CONNECTED";
        setWaConnected(connected);
        if (!connected) {
          setLoading(false);
          return;
        }

        const [contactsRes, scheduledRes, profileRes, settingsRes] = await Promise.all([
          fetch("/api/whatsapp/contacts"),
          fetch("/api/whatsapp/scheduled-messages"),
          fetch("/api/user/profile"),
          fetch("/api/user/auto-message-settings"),
        ]);

        if (cancelled) return;

        if (contactsRes.ok) {
          const contactsData = await contactsRes.json();
          const all: WhatsAppContact[] = contactsData.contacts || [];
          setContacts(all);
          setSelectedPhones(
            new Set(all.filter((c) => c.isSelected).map((c) => c.phone))
          );
        }

        if (scheduledRes.ok) {
          const scheduledData = await scheduledRes.json();
          setScheduledMessages(scheduledData.messages || []);
        }

        if (profileRes.ok) {
          const profileData = await profileRes.json();
          setPixKey(profileData.user?.pixKey || null);
          setBankName(profileData.user?.bankName || null);
          setBankAgency(profileData.user?.bankAgency || null);
          setBankAccount(profileData.user?.bankAccount || null);
          setPixKeyType(profileData.user?.pixKeyType || null);
          setUserName(profileData.user?.name || null);
        }

        if (settingsRes.ok) {
          const settingsData = await settingsRes.json();
          setAutoReminder(settingsData.settings?.autoReminder || false);
          setAutoCollection(settingsData.settings?.autoCollection || false);
        }

        const today = new Date();
        const yyyy = today.getFullYear();
        const mm = String(today.getMonth() + 1).padStart(2, "0");
        const dd = String(today.getDate()).padStart(2, "0");
        setScheduledDate(`${yyyy}-${mm}-${dd}`);
      } catch {
        setError("Erro ao carregar dados");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    init();
    return () => {
      cancelled = true;
    };
  }, []);

  function showNotification(message: string, type: "success" | "info" = "success") {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 2000);
  }

  async function toggleAutoSetting(key: "autoReminder" | "autoCollection", currentValue: boolean) {
    const newValue = !currentValue;

    if (key === "autoReminder") setAutoReminder(newValue);
    if (key === "autoCollection") setAutoCollection(newValue);

    const label = key === "autoReminder" ? "Lembrete pré-vencimento" : "Cobrança por atraso";
    showNotification(
      newValue ? `${label} ativado` : `${label} desativado`,
      newValue ? "success" : "info"
    );

    try {
      await fetch("/api/user/auto-message-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [key]: newValue }),
      });
    } catch {
      if (key === "autoReminder") setAutoReminder(currentValue);
      if (key === "autoCollection") setAutoCollection(currentValue);
      showNotification("Erro ao salvar configuração", "info");
    }
  }

  useEffect(() => {
    if (!waConnected || !search) return;
    const timer = setTimeout(() => {
      loadAllContacts(search);
    }, 400);
    return () => clearTimeout(timer);
  }, [search, waConnected, loadAllContacts]);

  function toggleContact(phone: string) {
    setSelectedPhones((prev) => {
      const next = new Set(prev);
      if (next.has(phone)) {
        next.delete(phone);
      } else {
        next.add(phone);
      }
      return next;
    });
  }

  function toggleAll() {
    if (selectedPhones.size === contacts.length) {
      setSelectedPhones(new Set());
    } else {
      setSelectedPhones(new Set(contacts.map((c) => c.phone)));
    }
  }

  async function handleSendBulk() {
    if (selectedPhones.size === 0) {
      setError("Selecione pelo menos um contato");
      return;
    }

    if (!message.trim()) {
      setError("Escreva uma mensagem");
      return;
    }

    setError("");
    setResults(null);
    setSending(true);
    setProgress({ current: 0, total: selectedPhones.size });

    try {
      const res = await fetch("/api/whatsapp/send-bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          phones: Array.from(selectedPhones),
          includePixInfo,
          chargeValue: chargeValue ? Number(chargeValue) : null,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setResults(data.results || []);
        setProgress({ current: data.total, total: data.total });
      } else {
        setError(data.error || "Erro ao enviar mensagens");
      }
    } catch {
      setError("Erro de conexão com o servidor");
    } finally {
      setSending(false);
    }
  }

  async function handleScheduleMessage() {
    if (selectedPhones.size === 0) {
      setError("Selecione pelo menos um contato");
      return;
    }

    if (!message.trim()) {
      setError("Escreva uma mensagem");
      return;
    }

    if (!scheduledDate || !scheduledTime) {
      setError("Selecione a data e horário");
      return;
    }

    if (recurrence === "CUSTOM" && customIntervalDays < 1) {
      setError("Intervalo personalizado deve ser ao menos 1 dia");
      return;
    }

    setError("");
    setSending(true);

    const selectedContacts = contacts
      .filter((c) => selectedPhones.has(c.phone))
      .map((c) => ({ phone: c.phone, name: c.name }));

    const scheduledAt = new Date(`${scheduledDate}T${scheduledTime}:00`);

    try {
      const res = await fetch("/api/whatsapp/scheduled-messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          contacts: selectedContacts,
          scheduledAt: scheduledAt.toISOString(),
          recurrence,
          customIntervalDays: recurrence === "CUSTOM" ? customIntervalDays : undefined,
          includePixInfo,
          chargeValue: chargeValue ? Number(chargeValue) : null,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setScheduledMessages((prev) => [...prev, data.message]);
        setError("");
      } else {
        setError(data.error || "Erro ao agendar mensagem");
      }
    } catch {
      setError("Erro de conexão com o servidor");
    } finally {
      setSending(false);
    }
  }

  async function handleDeleteScheduled(id: string) {
    try {
      const res = await fetch(`/api/whatsapp/scheduled-messages/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setScheduledMessages((prev) => prev.filter((m) => m.id !== id));
      }
    } catch {
      setError("Erro ao deletar mensagem agendada");
    }
  }

  async function handleProcessNow() {
    try {
      const CRON_SECRET = "cobrapi-cron-2024";
      await fetch("/api/cron/scheduled-messages", {
        method: "POST",
        headers: { authorization: `Bearer ${CRON_SECRET}` },
      });
      await loadScheduledMessages();
    } catch {
      // silently fail
    }
  }

  async function handleSaveContacts() {
    setSaving(true);
    const toSave = contacts
      .filter((c) => selectedPhones.has(c.phone))
      .map((c) => ({ name: c.name, phone: c.phone }));

    if (toSave.length === 0) {
      setError("Selecione pelo menos um contato");
      setSaving(false);
      return;
    }

    try {
      const res = await fetch("/api/whatsapp/contacts/select", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contacts: toSave }),
      });

      if (res.ok) {
        await loadAllContacts();
      } else {
        const data = await res.json();
        setError(data.error || "Erro ao salvar contatos");
      }
    } catch {
      setError("Erro ao salvar contatos");
    } finally {
      setSaving(false);
    }
  }

  const formattedChargeValue = chargeValue
    ? Number(chargeValue).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
    : null;

  const previewMessage =
    message.replace(/{nome}/gi, "João") +
    (formattedChargeValue ? `\n\n💰 Valor: ${formattedChargeValue}` : "") +
    (includePixInfo && pixKey
      ? `\n\n🔑 Chave Pix (${pixKeyType || "Pix"}): ${pixKey}` +
        (bankName ? `\n🏦 Banco: ${bankName}` : "") +
        (bankAgency ? ` | Agência: ${bankAgency}` : "") +
        (bankAccount ? ` | Conta: ${bankAccount}` : "") +
        `\n👤 Recebedor: ${userName || ""}`
      : "");

  const pendingMessages = scheduledMessages.filter((m) => m.status === "PENDING");

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-muted" size={24} />
      </div>
    );
  }

  if (!waConnected) {
    return (
      <div className="space-y-6 max-w-3xl">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Bot size={28} />
            Cobrança Automática
          </h1>
          <p className="text-muted text-sm mt-1">
            Envie mensagens automáticas para seus contatos
          </p>
        </div>

        <div className="bg-background rounded-xl border border-border p-12 text-center">
          <div className="w-16 h-16 rounded-full bg-yellow-100 flex items-center justify-center mx-auto mb-4">
            <MessageSquare size={32} className="text-warning" />
          </div>
          <h2 className="text-lg font-semibold mb-2">WhatsApp não conectado</h2>
          <p className="text-muted text-sm mb-6 max-w-md mx-auto">
            Para usar a Cobrança Automática, primeiro conecte seu WhatsApp escaneando o QR Code.
          </p>
          <Link
            href="/conectar-whatsapp"
            className="inline-flex items-center gap-2 bg-primary text-white px-6 py-2.5 rounded-lg font-medium hover:bg-primary-hover transition-colors"
          >
            <Link2 size={18} />
            Conectar WhatsApp
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl relative">
      {notification && (
        <div
          className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg text-sm font-medium transition-all animate-slide-in ${
            notification.type === "success"
              ? "bg-green-600 text-white"
              : "bg-gray-700 text-white"
          }`}
        >
          {notification.type === "success" ? (
            <CheckCircle size={16} />
          ) : (
            <AlertCircle size={16} />
          )}
          {notification.message}
        </div>
      )}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Bot size={28} />
            Cobrança Automática
          </h1>
          <p className="text-muted text-sm mt-1">
            Agende e envie mensagens automáticas para seus contatos
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 bg-green-50 px-3 py-1.5 rounded-lg">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-sm text-success font-medium">Conectado</span>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-danger text-sm bg-red-50 p-3 rounded-lg">
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      {results && (
        <div className="bg-background rounded-xl border border-border p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold">Resultado do Envio</h3>
            <button
              onClick={() => setResults(null)}
              className="text-xs text-muted hover:text-foreground"
            >
              Fechar
            </button>
          </div>
          <div className="flex gap-4 mb-3">
            <div className="flex items-center gap-1 text-success text-sm">
              <CheckCircle size={16} />
              {results.filter((r) => r.success).length} enviadas
            </div>
            <div className="flex items-center gap-1 text-danger text-sm">
              <XCircle size={16} />
              {results.filter((r) => !r.success).length} falharam
            </div>
          </div>
          <div className="max-h-48 overflow-y-auto divide-y divide-border">
            {results.map((r, i) => (
              <div
                key={i}
                className="flex items-center justify-between py-2 text-sm"
              >
                <div className="flex items-center gap-2">
                  {r.success ? (
                    <CheckCircle size={14} className="text-success" />
                  ) : (
                    <XCircle size={14} className="text-danger" />
                  )}
                  <span className="font-medium">{r.name}</span>
                  <span className="text-muted">{r.phone}</span>
                </div>
                {r.error && (
                  <span className="text-xs text-danger">{r.error}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="bg-background rounded-xl border border-border p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold flex items-center gap-2">
                <MessageSquare size={18} />
                Mensagem
              </h2>
            </div>

            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Template</label>
              <select
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm"
              >
                {messageTemplates.map((t, i) => (
                  <option key={i} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Mensagem</label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={5}
                className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm resize-none"
                placeholder="Escreva sua mensagem..."
              />
              <p className="text-xs text-muted mt-1">
                Use &#123;nome&#125; para personalizar com o nome do contato
              </p>
            </div>

            <div className="flex items-center gap-2 mb-3 p-2.5 rounded-lg bg-blue-50 border border-blue-100">
              <Key size={16} className="text-blue-600 flex-shrink-0" />
              <label className="flex items-center gap-2 cursor-pointer flex-1">
                <input
                  type="checkbox"
                  checked={includePixInfo}
                  onChange={(e) => setIncludePixInfo(e.target.checked)}
                  className="rounded text-primary focus:ring-primary"
                />
                <span className="text-sm text-blue-800">
                  Incluir dados bancários/Pix automaticamente
                </span>
              </label>
            </div>
            {includePixInfo && !pixKey && (
              <p className="text-xs text-amber-600 mb-2">
                ⚠️ Você ainda não cadastrou sua chave Pix. Cadastre em &quot;Meu Perfil&quot;.
              </p>
            )}

            <div className="mb-3">
              <label className="block text-sm font-medium mb-1 flex items-center gap-1">
                <DollarSign size={14} />
                Valor da cobrança (opcional)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={chargeValue}
                onChange={(e) => setChargeValue(e.target.value)}
                placeholder="Ex: 150.00"
                className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm"
              />
            </div>

            <div className="bg-green-50 rounded-lg p-3">
              <p className="text-xs font-medium text-green-700 mb-1">
                Prévia (exemplo com &quot;João&quot;)
              </p>
              <div className="text-sm whitespace-pre-line text-green-900">
                {previewMessage}
              </div>
            </div>
          </div>

          <div className="bg-background rounded-xl border border-border p-4">
            <h2 className="font-semibold flex items-center gap-2 mb-3">
              <Clock size={18} />
              Envio
            </h2>

            <div className="flex gap-2 mb-4">
              <button
                onClick={() => setSendMode("now")}
                className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
                  sendMode === "now"
                    ? "bg-green-600 text-white"
                    : "bg-surface text-muted hover:bg-surface/80"
                }`}
              >
                <Send size={14} className="inline mr-1.5" />
                Enviar agora
              </button>
              <button
                onClick={() => setSendMode("schedule")}
                className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
                  sendMode === "schedule"
                    ? "bg-primary text-white"
                    : "bg-surface text-muted hover:bg-surface/80"
                }`}
              >
                <Calendar size={14} className="inline mr-1.5" />
                Agendar
              </button>
            </div>

            {sendMode === "schedule" && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      <Calendar size={12} className="inline mr-1" />
                      Data
                    </label>
                    <input
                      type="date"
                      value={scheduledDate}
                      onChange={(e) => setScheduledDate(e.target.value)}
                      min={new Date().toISOString().split("T")[0]}
                      className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      <Clock size={12} className="inline mr-1" />
                      Horário
                    </label>
                    <input
                      type="time"
                      value={scheduledTime}
                      onChange={(e) => setScheduledTime(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1">
                    <Repeat size={12} className="inline mr-1" />
                    Repetição
                  </label>
                  <div className="grid grid-cols-5 gap-1.5">
                    {(
                      Object.entries(recurrenceLabels) as [RecurrenceType, string][]
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        onClick={() => setRecurrence(key)}
                        className={`py-1.5 px-2 rounded-lg text-xs font-medium transition-colors ${
                          recurrence === key
                            ? "bg-primary text-white"
                            : "bg-surface text-muted hover:bg-surface/80"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {recurrence === "CUSTOM" && (
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Repetir a cada (dias)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={365}
                      value={customIntervalDays}
                      onChange={(e) =>
                        setCustomIntervalDays(parseInt(e.target.value) || 1)
                      }
                      className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm"
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {sending && (
            <div className="bg-background rounded-xl border border-border p-4">
              <div className="flex items-center gap-3 mb-2">
                <Loader2 size={18} className="animate-spin text-primary" />
                <span className="text-sm font-medium">
                  {sendMode === "now"
                    ? `Enviando ${progress.current}/${progress.total}...`
                    : "Agendando mensagem..."}
                </span>
              </div>
              {sendMode === "now" && (
                <div className="w-full bg-surface rounded-full h-2">
                  <div
                    className="bg-primary h-2 rounded-full transition-all duration-300"
                    style={{
                      width: `${
                        progress.total > 0
                          ? (progress.current / progress.total) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              )}
            </div>
          )}

          <div className="flex flex-col gap-2">
            {sendMode === "now" ? (
              <>
                <button
                  onClick={handleSendBulk}
                  disabled={sending || selectedPhones.size === 0}
                  className="w-full bg-primary text-white py-2.5 rounded-lg font-medium hover:bg-primary-hover disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
                >
                  {sending ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Enviando...
                    </>
                  ) : (
                    <>
                      <Send size={18} />
                      Enviar para {selectedPhones.size} selecionado
                      {selectedPhones.size !== 1 ? "s" : ""}
                    </>
                  )}
                </button>
              </>
            ) : (
              <button
                onClick={handleScheduleMessage}
                disabled={sending || selectedPhones.size === 0}
                className="w-full bg-primary text-white py-2.5 rounded-lg font-medium hover:bg-primary-hover disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
              >
                {sending ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Agendando...
                  </>
                ) : (
                  <>
                    <Calendar size={18} />
                    Agendar para {selectedPhones.size} contato
                    {selectedPhones.size !== 1 ? "s" : ""}
                  </>
                )}
              </button>
            )}
          </div>

          <div className="bg-background rounded-xl border border-border p-4">
            <div className="flex items-center gap-2 mb-3">
              <BellRing size={18} />
              <h2 className="font-semibold">Cobrança Automática</h2>
            </div>
            <p className="text-xs text-muted mb-3">
              Mensagens automáticas baseadas nas suas cobranças cadastradas. Enviadas para o WhatsApp do cliente.
            </p>

            <div className="space-y-3">
              <div
                onClick={() => toggleAutoSetting("autoReminder", autoReminder)}
                className="flex items-center justify-between p-3 rounded-lg bg-amber-50 border border-amber-100 cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="p-1.5 rounded bg-amber-100">
                    <Bell size={16} className="text-amber-700" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-amber-900">Lembrete pré-vencimento</p>
                    <p className="text-xs text-amber-700">Envia 1 dia antes do vencimento avisando que a cobrança vence amanhã</p>
                  </div>
                </div>
                <div
                  className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ${
                    autoReminder ? "bg-primary" : "bg-gray-300"
                  }`}
                >
                  <div
                    className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                      autoReminder ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </div>
              </div>

              <div
                onClick={() => toggleAutoSetting("autoCollection", autoCollection)}
                className="flex items-center justify-between p-3 rounded-lg bg-red-50 border border-red-100 cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="p-1.5 rounded bg-red-100">
                    <AlertCircle size={16} className="text-red-700" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-red-900">Cobrança por atraso</p>
                    <p className="text-xs text-red-700">Envia mensagem padrão de cobrança após a data de vencimento</p>
                  </div>
                </div>
                <div
                  className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ${
                    autoCollection ? "bg-primary" : "bg-gray-300"
                  }`}
                >
                  <div
                    className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                      autoCollection ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </div>
              </div>
            </div>

            {autoReminder && !pixKey && (
              <p className="text-xs text-amber-600 mt-2">
                ⚠️ Cadastre sua chave Pix em &quot;Dados Bancários&quot; para incluir na mensagem.
              </p>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-background rounded-xl border border-border p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Users size={18} />
                <h2 className="font-semibold">Contatos do WhatsApp</h2>
                <span className="text-xs bg-surface text-muted px-2 py-0.5 rounded-full">
                  {selectedPhones.size}/{contacts.length}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Tooltip text="Recarregar contatos do WhatsApp">
                  <button
                    onClick={() => loadAllContacts()}
                    disabled={loadingContacts}
                    className="px-2 py-1 rounded-lg text-sm text-muted hover:bg-surface flex items-center gap-1 disabled:opacity-50"
                  >
                    <RefreshCw
                      size={14}
                      className={loadingContacts ? "animate-spin" : ""}
                    />
                  </button>
                </Tooltip>
              </div>
            </div>

            <div className="relative mb-3">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por nome ou telefone..."
                className="w-full pl-9 pr-4 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm"
              />
            </div>

            <div className="flex items-center gap-2 mb-3 pb-3 border-b border-border">
              <button
                onClick={toggleAll}
                className="text-xs text-primary hover:underline"
              >
                {selectedPhones.size === contacts.length
                  ? "Desmarcar todos"
                  : "Selecionar todos"}
              </button>
              <span className="text-xs text-muted">
                ({contacts.length} contatos)
              </span>
            </div>

            {loadingContacts ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="animate-spin text-muted" size={24} />
              </div>
            ) : contacts.length === 0 ? (
              <div className="text-center py-8 text-muted">
                <Users size={32} className="mx-auto mb-2 opacity-50" />
                <p className="text-sm mb-1">Nenhum contato carregado</p>
                <p className="text-xs">Clique no botão de atualizar para carregar seus contatos do WhatsApp</p>
              </div>
            ) : (
              <div className="max-h-64 overflow-y-auto divide-y divide-border">
                {contacts.map((contact) => (
                  <label
                    key={contact.phone}
                    className="flex items-center gap-3 py-2.5 px-2 cursor-pointer hover:bg-surface rounded-lg"
                  >
                    <input
                      type="checkbox"
                      checked={selectedPhones.has(contact.phone)}
                      onChange={() => toggleContact(contact.phone)}
                      disabled={sending}
                      className="rounded text-primary focus:ring-primary"
                    />
                    <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-medium text-green-700">
                        {contact.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {contact.name}
                      </p>
                      <p className="text-xs text-muted">{contact.phone}</p>
                    </div>
                    {contact.isSelected && !selectedPhones.has(contact.phone) && (
                      <span className="text-xs text-muted bg-surface px-1.5 py-0.5 rounded">
                        Salvo
                      </span>
                    )}
                  </label>
                ))}
              </div>
            )}

            <div className="mt-3 pt-3 border-t border-border">
              <button
                onClick={handleSaveContacts}
                disabled={saving || selectedPhones.size === 0}
                className="w-full bg-green-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
              >
                {saving ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Save size={16} />
                )}
                {saving
                  ? "Salvando..."
                  : `Salvar ${selectedPhones.size} contato${selectedPhones.size !== 1 ? "s" : ""} selecionado${selectedPhones.size !== 1 ? "s" : ""}`}
              </button>
            </div>
          </div>

          <div className="bg-background rounded-xl border border-border p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold flex items-center gap-2">
                <Calendar size={18} />
                Mensagens Agendadas
              </h2>
              <div className="flex items-center gap-2">
                <Tooltip text="Processar imediatamente todas as mensagens agendadas pendentes">
                  <button
                    onClick={handleProcessNow}
                    className="text-xs text-primary hover:underline flex items-center gap-1"
                  >
                    <Play size={12} />
                    Processar agora
                  </button>
                </Tooltip>
                <span className="text-xs bg-surface text-muted px-2 py-0.5 rounded-full">
                  {pendingMessages.length} ativa{pendingMessages.length !== 1 ? "s" : ""}
                </span>
              </div>
            </div>

            {loadingScheduled ? (
              <div className="flex items-center justify-center py-6">
                <Loader2 size={18} className="animate-spin text-muted" />
              </div>
            ) : scheduledMessages.length === 0 ? (
              <div className="text-center py-6 text-muted">
                <Calendar size={24} className="mx-auto mb-2 opacity-50" />
                <p className="text-sm">Nenhuma mensagem agendada</p>
              </div>
            ) : (
              <div className="max-h-80 overflow-y-auto divide-y divide-border">
                {pendingMessages.map((sm) => {
                  const nextDate = sm.nextSendAt || sm.scheduledAt;
                  return (
                    <div key={sm.id} className="py-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">
                            {sm.message.substring(0, 50)}
                            {sm.message.length > 50 ? "..." : ""}
                          </p>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1">
                            <span className="text-xs text-muted flex items-center gap-1">
                              <Calendar size={11} />
                              {formatDate(nextDate)}
                            </span>
                            <span className="text-xs px-1.5 py-0.5 rounded bg-blue-50 text-blue-700">
                              {recurrenceLabels[sm.recurrence as RecurrenceType] || sm.recurrence}
                            </span>
                            <span className="text-xs text-muted">
                              {(sm.contacts as { phone: string; name: string }[]).length} contato
                              {(sm.contacts as { phone: string; name: string }[]).length !== 1
                                ? "s"
                                : ""}
                            </span>
                            {sm.includePixInfo && (
                              <span className="text-xs px-1.5 py-0.5 rounded bg-green-50 text-green-700">
                                Pix
                              </span>
                            )}
                          </div>
                        </div>
                        <Tooltip text="Cancelar este agendamento">
                          <button
                            onClick={() => handleDeleteScheduled(sm.id)}
                            className="p-1.5 rounded-lg text-muted hover:bg-red-50 hover:text-danger transition-colors flex-shrink-0"
                          >
                            <Trash2 size={14} />
                          </button>
                        </Tooltip>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
