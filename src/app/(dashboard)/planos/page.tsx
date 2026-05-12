"use client";

import { useEffect, useState } from "react";
import { Check, X, Crown, Zap, Users, Receipt, Calendar, Shield } from "lucide-react";
import Tooltip from "@/components/Tooltip";

interface PlanLimits {
  maxCustomers: number;
  maxChargesPerMonth: number;
  maxScheduledMessages: number;
  maxBulkSendContacts: number;
  canExport: boolean;
  canAutoFine: boolean;
  canPushNotifications: boolean;
  price: number;
  label: string;
}

interface PlanData {
  plan: string;
  usage: {
    customerCount: number;
    chargesThisMonth: number;
    scheduledCount: number;
  };
  limits: PlanLimits;
}

interface PlanInfo {
  key: string;
  label: string;
  desc: string;
  price: number;
  icon: typeof Zap;
  iconBg: string;
  iconColor: string;
  features: { text: string; included: boolean }[];
  limits: PlanLimits;
}

const PLANS: PlanInfo[] = [
  {
    key: "FREE",
    label: "FREE",
    desc: "Para começar",
    price: 0,
    icon: Zap,
    iconBg: "bg-blue-50",
    iconColor: "text-blue-600",
    limits: {
      maxCustomers: 5,
      maxChargesPerMonth: 10,
      maxScheduledMessages: 5,
      maxBulkSendContacts: 5,
      canExport: false,
      canAutoFine: false,
      canPushNotifications: false,
      price: 0,
      label: "FREE",
    },
    features: [
      { text: "Até 5 clientes", included: true },
      { text: "Até 10 cobranças/mês", included: true },
      { text: "Até 5 mensagens agendadas", included: true },
      { text: "Envio em massa até 5 contatos", included: true },
      { text: "Exportação de relatórios", included: false },
      { text: "Juros/multa automática", included: false },
      { text: "Notificações push", included: false },
    ],
  },
  {
    key: "MEDIUM",
    label: "MEDIUM",
    desc: "Para crescer",
    price: 49.90,
    icon: Shield,
    iconBg: "bg-purple-50",
    iconColor: "text-purple-600",
    limits: {
      maxCustomers: 50,
      maxChargesPerMonth: 100,
      maxScheduledMessages: 30,
      maxBulkSendContacts: 30,
      canExport: true,
      canAutoFine: true,
      canPushNotifications: true,
      price: 49.90,
      label: "MEDIUM",
    },
    features: [
      { text: "Até 50 clientes", included: true },
      { text: "Até 100 cobranças/mês", included: true },
      { text: "Até 30 mensagens agendadas", included: true },
      { text: "Envio em massa até 30 contatos", included: true },
      { text: "Exportação de relatórios", included: true },
      { text: "Juros/multa automática", included: true },
      { text: "Notificações push", included: true },
    ],
  },
  {
    key: "PRO",
    label: "PRO",
    desc: "Sem limites",
    price: 79.90,
    icon: Crown,
    iconBg: "bg-primary/10",
    iconColor: "text-primary",
    limits: {
      maxCustomers: Infinity,
      maxChargesPerMonth: Infinity,
      maxScheduledMessages: Infinity,
      maxBulkSendContacts: Infinity,
      canExport: true,
      canAutoFine: true,
      canPushNotifications: true,
      price: 79.90,
      label: "PRO",
    },
    features: [
      { text: "Clientes ilimitados", included: true },
      { text: "Cobranças ilimitadas", included: true },
      { text: "Mensagens agendadas ilimitadas", included: true },
      { text: "Envio em massa ilimitado", included: true },
      { text: "Exportação de relatórios", included: true },
      { text: "Juros/multa automática", included: true },
      { text: "Notificações push", included: true },
    ],
  },
];

export default function PlanosPage() {
  const [data, setData] = useState<PlanData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/plan")
      .then((r) => r.json())
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, []);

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

  const currentPlan = data?.plan || "FREE";
  const usage = data?.usage;
  const limits = data?.limits;

  function pct(current: number, max: number) {
    if (max === Infinity) return 0;
    return Math.min((current / max) * 100, 100);
  }

  function handleUpgrade(planKey: string) {
    alert(`Integração de pagamento em breve! Entre em contato para fazer upgrade para o plano ${planKey}.`);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Planos</h1>
        <p className="text-muted text-sm mt-1">Escolha o plano ideal para o seu negócio</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl">
        {PLANS.map((plan) => {
          const isCurrent = currentPlan === plan.key;
          const isRecommended = plan.key === "MEDIUM";
          const PlanIcon = plan.icon;
          return (
            <div key={plan.key} className={`bg-background rounded-xl border-2 p-6 space-y-5 relative flex flex-col ${isCurrent ? "border-primary" : "border-border"}`}>
              {isRecommended && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="bg-purple-600 text-white text-xs font-bold px-3 py-1 rounded-full">
                    Recomendado
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={`p-2 rounded-lg ${plan.iconBg}`}>
                    <PlanIcon size={20} className={plan.iconColor} />
                  </div>
                  <div>
                    <h2 className="font-bold text-lg">{plan.label}</h2>
                    <p className="text-xs text-muted">{plan.desc}</p>
                  </div>
                </div>
                {isCurrent && (
                  <span className="text-xs bg-primary/10 text-primary px-2.5 py-1 rounded-full font-medium">
                    Plano atual
                  </span>
                )}
              </div>

              <div className="text-center py-2">
                <span className="text-3xl font-bold">
                  {plan.price === 0 ? "R$ 0" : `R$ ${plan.price.toFixed(2).replace(".", ",")}`}
                </span>
                <span className="text-muted text-sm">/mês</span>
              </div>

              <div className="space-y-3 flex-1">
                {plan.features.map((f, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm">
                    {f.included ? (
                      <Check size={16} className="text-green-600 flex-shrink-0" />
                    ) : (
                      <X size={16} className="text-red-400 flex-shrink-0" />
                    )}
                    <span className={f.included ? "" : "text-muted"}>{f.text}</span>
                  </div>
                ))}
              </div>

              {isCurrent && usage && limits && (
                <div className="border-t border-border pt-4 space-y-3">
                  <h3 className="text-sm font-semibold">Uso atual</h3>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5"><Users size={12} /> Clientes</span>
                      <span>{usage.customerCount}/{limits.maxCustomers === Infinity ? "∞" : limits.maxCustomers}</span>
                    </div>
                    <div className="w-full h-2 bg-surface rounded-full overflow-hidden">
                      <div className="h-full bg-blue-500 rounded-full transition-all" style={{ width: `${pct(usage.customerCount, limits.maxCustomers)}%` }} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5"><Receipt size={12} /> Cobranças este mês</span>
                      <span>{usage.chargesThisMonth}/{limits.maxChargesPerMonth === Infinity ? "∞" : limits.maxChargesPerMonth}</span>
                    </div>
                    <div className="w-full h-2 bg-surface rounded-full overflow-hidden">
                      <div className="h-full bg-amber-500 rounded-full transition-all" style={{ width: `${pct(usage.chargesThisMonth, limits.maxChargesPerMonth)}%` }} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5"><Calendar size={12} /> Agendadas</span>
                      <span>{usage.scheduledCount}/{limits.maxScheduledMessages === Infinity ? "∞" : limits.maxScheduledMessages}</span>
                    </div>
                    <div className="w-full h-2 bg-surface rounded-full overflow-hidden">
                      <div className="h-full bg-purple-500 rounded-full transition-all" style={{ width: `${pct(usage.scheduledCount, limits.maxScheduledMessages)}%` }} />
                    </div>
                  </div>
                </div>
              )}

              <Tooltip text={isCurrent ? "Este é seu plano atual" : `Fazer upgrade para o plano ${plan.label}`}>
                <button
                  onClick={() => !isCurrent && handleUpgrade(plan.key)}
                  disabled={isCurrent}
                  className={`w-full py-3 rounded-lg font-medium text-sm transition-colors ${
                    isCurrent
                      ? "bg-surface text-muted cursor-default"
                      : "bg-primary text-white hover:bg-primary-hover"
                  }`}
                >
                  {isCurrent ? "Plano Ativo" : "Fazer Upgrade"}
                </button>
              </Tooltip>
            </div>
          );
        })}
      </div>
    </div>
  );
}
