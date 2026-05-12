"use client";

import { useState } from "react";
import { MessageSquare, Send, AlertCircle } from "lucide-react";

interface SMSModalProps {
  charge: {
    id: string;
    customer: { name: string; phone: string };
    description: string;
    value: number;
    dueDate: string;
  };
  onClose: () => void;
}

export default function SMSModal({ charge, onClose }: SMSModalProps) {
  const [message, setMessage] = useState(
    `Olá ${charge.customer.name}! Lembrete de cobrança: ${charge.description} no valor de R$ ${charge.value.toFixed(2)}. Vencimento: ${new Date(charge.dueDate).toLocaleDateString("pt-BR")}.`
  );
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<"" | "success" | "error">("");

  async function handleSend() {
    setSending(true);
    setStatus("");
    try {
      const res = await fetch("/api/sms/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chargeId: charge.id,
          phone: charge.customer.phone,
          message,
        }),
      });
      if (res.ok) {
        setStatus("success");
        setTimeout(onClose, 1500);
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-background rounded-2xl border border-border w-full max-w-md shadow-2xl">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center">
              <MessageSquare size={20} className="text-white" />
            </div>
            <div>
              <p className="font-semibold">Enviar SMS</p>
              <p className="text-xs text-muted">{charge.customer.name} — {charge.customer.phone}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-muted hover:text-foreground"><span>&times;</span></button>
        </div>

        <div className="p-4 space-y-3">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={4}
            className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
          />
          <p className="text-xs text-muted">{message.length} caracteres</p>

          {status === "success" && (
            <div className="text-sm text-green-600 bg-green-50 p-2 rounded-lg">SMS enviado com sucesso!</div>
          )}
          {status === "error" && (
            <div className="text-sm text-red-600 bg-red-50 p-2 rounded-lg flex items-center gap-2">
              <AlertCircle size={14} /> Erro ao enviar SMS
            </div>
          )}

          <button
            onClick={handleSend}
            disabled={sending || !message.trim()}
            className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <Send size={16} />
            {sending ? "Enviando..." : "Enviar SMS"}
          </button>
        </div>
      </div>
    </div>
  );
}
