"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, Save, X, Bell, Bot } from "lucide-react";

interface Step {
  daysOffset: number;
  sendWhatsApp: boolean;
  sendEmail: boolean;
  template: string;
}

interface Sequence {
  id: string;
  name: string;
  steps: Step[];
  isDefault: boolean;
}

const defaultTemplates: Record<number, string> = {
  [-7]: "Olá {nome}! Sua cobrança {descricao} no valor de {valor} vence em 7 dias. Fique atento ao prazo.",
  [-3]: "Olá {nome}! Lembrete: sua cobrança {descricao} de {valor} vence em 3 dias. Evite atrasos.",
  [-1]: "Olá {nome}! Atenção: sua cobrança {descricao} de {valor} vence amanhã. Pague antes do prazo.",
  [0]: "Olá {nome}! Sua cobrança {descricao} de {valor} vence hoje. Regularize o pagamento.",
  [1]: "Olá {nome}! Sua cobrança {descricao} de {valor} está vencida. Por favor, regularize o pagamento o mais rápido possível.",
  [3]: "Olá {nome}! Cobrança {descricao} de {valor} está vencida há 3 dias. Entre em contato para regularizar.",
  [7]: "Olá {nome}! Último aviso: cobrança {descricao} de {valor} vencida há 7 dias. Regularize imediatamente.",
};

export default function CollectionSequences() {
  const [sequences, setSequences] = useState<Sequence[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formName, setFormName] = useState("");
  const [formSteps, setFormSteps] = useState<Step[]>([
    { daysOffset: -3, sendWhatsApp: true, sendEmail: false, template: defaultTemplates[-3] },
    { daysOffset: 0, sendWhatsApp: true, sendEmail: true, template: defaultTemplates[0] },
    { daysOffset: 3, sendWhatsApp: true, sendEmail: true, template: defaultTemplates[3] },
  ]);
  const [formIsDefault, setFormIsDefault] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadSequences();
  }, []);

  async function loadSequences() {
    setLoading(true);
    try {
      const res = await fetch("/api/collection-sequences");
      const data = await res.json();
      setSequences(data);
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    if (!formName.trim() || formSteps.length === 0) return;
    setSaving(true);
    try {
      const res = await fetch("/api/collection-sequences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formName,
          steps: formSteps,
          isDefault: formIsDefault,
        }),
      });
      if (res.ok) {
        setShowForm(false);
        setFormName("");
        setFormSteps([
          { daysOffset: -3, sendWhatsApp: true, sendEmail: false, template: defaultTemplates[-3] },
        ]);
        setFormIsDefault(false);
        loadSequences();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Excluir esta sequência?")) return;
    await fetch(`/api/collection-sequences/${id}`, { method: "DELETE" });
    loadSequences();
  }

  function addStep() {
    setFormSteps([
      ...formSteps,
      { daysOffset: 0, sendWhatsApp: true, sendEmail: false, template: "" },
    ]);
  }

  function removeStep(index: number) {
    setFormSteps(formSteps.filter((_, i) => i !== index));
  }

  function updateStep(index: number, field: keyof Step, value: string | number | boolean) {
    const updated = [...formSteps];
    updated[index] = { ...updated[index], [field]: value };
    setFormSteps(updated);
  }

  if (loading) {
    return <div className="text-muted text-sm">Carregando sequências...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bot size={18} className="text-primary" />
          <h2 className="font-semibold">Sequência de Cobrança Automatizada</h2>
        </div>
        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="px-3 py-1.5 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-hover transition-colors flex items-center gap-2"
          >
            <Plus size={14} />
            Nova sequência
          </button>
        )}
      </div>

      <p className="text-xs text-muted">
        Configure etapas automáticas de cobrança por WhatsApp e email. O sistema executará as etapas conforme a data de vencimento de cada cobrança.
      </p>

      {showForm && (
        <div className="bg-surface rounded-xl border border-border p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-medium text-sm">Nova sequência</h3>
            <button onClick={() => setShowForm(false)} className="text-muted hover:text-foreground">
              <X size={16} />
            </button>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Nome da sequência</label>
            <input
              type="text"
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              placeholder="Ex: Cobrança padrão"
            />
          </div>

          <div className="space-y-3">
            {formSteps.map((step, idx) => (
              <div key={idx} className="bg-background rounded-lg border border-border p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium">Etapa {idx + 1}</span>
                  {formSteps.length > 1 && (
                    <button onClick={() => removeStep(idx)} className="text-muted hover:text-danger">
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs text-muted mb-1">Dias em relação ao vencimento</label>
                    <input
                      type="number"
                      value={step.daysOffset}
                      onChange={(e) => updateStep(idx, "daysOffset", parseInt(e.target.value) || 0)}
                      className="w-full px-3 py-1.5 rounded-lg border border-border bg-background text-sm"
                    />
                    <p className="text-[10px] text-muted mt-0.5">Negativo = antes do vencimento, Positivo = depois</p>
                  </div>
                  <div className="flex items-end gap-3 pb-1">
                    <label className="flex items-center gap-1.5 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={step.sendWhatsApp}
                        onChange={(e) => updateStep(idx, "sendWhatsApp", e.target.checked)}
                        className="rounded border-border text-primary"
                      />
                      <span className="text-xs">WhatsApp</span>
                    </label>
                    <label className="flex items-center gap-1.5 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={step.sendEmail}
                        onChange={(e) => updateStep(idx, "sendEmail", e.target.checked)}
                        className="rounded border-border text-primary"
                      />
                      <span className="text-xs">Email</span>
                    </label>
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-muted mb-1">Mensagem</label>
                  <textarea
                    value={step.template}
                    onChange={(e) => updateStep(idx, "template", e.target.value)}
                    rows={2}
                    className="w-full px-3 py-1.5 rounded-lg border border-border bg-background text-sm"
                    placeholder="Use {nome}, {valor}, {descricao}, {vencimento}, {link}"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={addStep}
              className="px-3 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-surface flex items-center gap-1"
            >
              <Plus size={12} />
              Adicionar etapa
            </button>
            <label className="flex items-center gap-1.5 text-sm cursor-pointer ml-auto">
              <input
                type="checkbox"
                checked={formIsDefault}
                onChange={(e) => setFormIsDefault(e.target.checked)}
                className="rounded border-border text-primary"
              />
              <span className="text-xs">Tornar padrão</span>
            </label>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleSave}
              disabled={saving || !formName.trim()}
              className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-hover transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              <Save size={14} />
              {saving ? "Salvando..." : "Salvar sequência"}
            </button>
          </div>
        </div>
      )}

      {sequences.length === 0 && !showForm && (
        <div className="text-center py-8 text-muted text-sm">
          <Bell size={24} className="mx-auto mb-2 opacity-30" />
          Nenhuma sequência criada ainda
        </div>
      )}

      {sequences.length > 0 && (
        <div className="space-y-3">
          {sequences.map((seq) => (
            <div key={seq.id} className="bg-background rounded-xl border border-border p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm">{seq.name}</span>
                  {seq.isDefault && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary/10 text-primary font-medium">Padrão</span>
                  )}
                </div>
                <button
                  onClick={() => handleDelete(seq.id)}
                  className="text-muted hover:text-danger p-1"
                >
                  <Trash2 size={14} />
                </button>
              </div>
              <div className="space-y-1">
                {(seq.steps as Step[]).map((step, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-xs text-muted">
                    <span className="w-16 font-medium">{step.daysOffset < 0 ? `${step.daysOffset}d` : `+${step.daysOffset}d`}</span>
                    <span>{step.sendWhatsApp && "WhatsApp"} {step.sendEmail && "Email"}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
