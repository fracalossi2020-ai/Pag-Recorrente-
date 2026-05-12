"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, CheckCircle, X } from "lucide-react";

interface PartialPayment {
  id: string;
  amount: number;
  paidAt: string;
  method: string | null;
  notes: string | null;
}

interface PartialPaymentsModalProps {
  chargeId: string;
  chargeValue: number;
  onClose: () => void;
  onUpdate: () => void;
}

export default function PartialPaymentsModal({ chargeId, chargeValue, onClose, onUpdate }: PartialPaymentsModalProps) {
  const [partials, setPartials] = useState<PartialPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("pix");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadPartials();
  }, []);

  async function loadPartials() {
    const res = await fetch(`/api/charges/${chargeId}/partial`);
    const data = await res.json();
    setPartials(data.partials || []);
    setLoading(false);
  }

  const totalPaid = partials.reduce((s, p) => s + p.amount, 0);
  const remaining = chargeValue - totalPaid;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!amount || parseFloat(amount) <= 0) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/charges/${chargeId}/partial`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: parseFloat(amount), method, notes }),
      });
      const data = await res.json();
      if (data.success) {
        setAmount("");
        setNotes("");
        loadPartials();
        onUpdate();
        if (data.isFullyPaid) {
          setTimeout(onClose, 1000);
        }
      } else {
        alert(data.error || "Erro");
      }
    } catch {
      alert("Erro de conexão");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-background rounded-2xl border border-border w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h3 className="font-semibold">Pagamentos Parciais</h3>
          <button onClick={onClose} className="text-muted hover:text-foreground"><X size={18} /></button>
        </div>

        <div className="p-4 space-y-4">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="bg-surface rounded-lg p-3">
              <p className="text-xs text-muted">Total</p>
              <p className="font-bold">R$ {chargeValue.toFixed(2)}</p>
            </div>
            <div className="bg-green-50 rounded-lg p-3">
              <p className="text-xs text-green-700">Pago</p>
              <p className="font-bold text-green-700">R$ {totalPaid.toFixed(2)}</p>
            </div>
            <div className="bg-amber-50 rounded-lg p-3">
              <p className="text-xs text-amber-700">Restante</p>
              <p className="font-bold text-amber-700">R$ {remaining.toFixed(2)}</p>
            </div>
          </div>

          {remaining > 0 && (
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-muted mb-1">Valor (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    max={remaining}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted mb-1">Método</label>
                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  >
                    <option value="pix">Pix</option>
                    <option value="cash">Dinheiro</option>
                    <option value="transfer">Transferência</option>
                    <option value="card">Cartão</option>
                    <option value="other">Outro</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted mb-1">Observação</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  placeholder="Opcional"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-primary text-white py-2 rounded-lg font-medium hover:bg-primary-hover transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Plus size={14} />
                {submitting ? "Registrando..." : "Registrar Pagamento"}
              </button>
            </form>
          )}

          {partials.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted">Histórico</p>
              {partials.map((p) => (
                <div key={p.id} className="flex items-center justify-between bg-surface rounded-lg p-3">
                  <div>
                    <p className="font-medium text-sm">R$ {p.amount.toFixed(2)}</p>
                    <p className="text-xs text-muted">
                      {new Date(p.paidAt).toLocaleDateString("pt-BR")} — {p.method}
                    </p>
                    {p.notes && <p className="text-xs text-muted">{p.notes}</p>}
                  </div>
                  <CheckCircle size={16} className="text-green-600" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
