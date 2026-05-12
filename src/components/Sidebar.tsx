"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Receipt,
  Settings,
  LogOut,
  Menu,
  X,
  Sun,
  Moon,
  Landmark,
  MessageCircle,
  Bot,
  Crown,
  Shield,
  Zap,
  Handshake,
  TrendingUp,
  Gift,
  BarChart3,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useTheme } from "./ThemeProvider";
import Tooltip from "./Tooltip";

const navDescriptions: Record<string, string> = {
  "/dashboard": "Visão geral financeira do seu negócio",
  "/clientes": "Gerenciar clientes, tags e anotações",
  "/cobrancas": "Criar e gerenciar cobranças",
  "/acordos": "Parcelamentos e acordos com clientes",
  "/fluxo-caixa": "Projeção de recebimentos futuros",
  "/bot-whatsapp": "Agendar e enviar mensagens automáticas",
  "/conectar-whatsapp": "Conectar WhatsApp via QR Code",
  "/dados-bancarios": "Cadastrar chave Pix e dados bancários",
  "/planos": "Ver e comparar planos disponíveis",
  "/admin": "Painel administrativo do sistema",
  "/configuracoes": "Configurar conta e integrações",
  "/afiliados": "Indique amigos e acompanhe suas indicações",
  "/relatorios": "Relatórios avançados e análises",
};

const planIcons: Record<string, { icon: typeof Zap; color: string }> = {
  FREE: { icon: Zap, color: "text-gray-500" },
  MEDIUM: { icon: Crown, color: "text-purple-600" },
  PRO: { icon: Crown, color: "text-primary" },
};

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [userPlan, setUserPlan] = useState("FREE");
  const [isAdmin, setIsAdmin] = useState(false);
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (d.plan) setUserPlan(d.plan);
        if (d.isAdmin) setIsAdmin(true);
      })
      .catch(() => {});
  }, []);

  const nav = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/clientes", label: "Clientes", icon: Users },
    { href: "/cobrancas", label: "Cobranças", icon: Receipt },
    { href: "/acordos", label: "Acordos", icon: Handshake },
    { href: "/fluxo-caixa", label: "Fluxo de Caixa", icon: TrendingUp },
    { href: "/bot-whatsapp", label: "Cobrança Automática", icon: Bot },
    { href: "/conectar-whatsapp", label: "Conectar WhatsApp", icon: MessageCircle },
    { href: "/dados-bancarios", label: "Dados bancários", icon: Landmark },
    { href: "/planos", label: "Planos", icon: Crown },
    { href: "/afiliados", label: "Indique e Ganhe", icon: Gift },
    { href: "/relatorios", label: "Relatórios", icon: BarChart3 },
    ...(isAdmin ? [{ href: "/admin", label: "Admin", icon: Shield }] : []),
    { href: "/configuracoes", label: "Configurações", icon: Settings },
  ];

  async function handleLogout() {
    await fetch("/api/auth/login", { method: "DELETE" });
    document.cookie = "cobrapi_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    router.push("/login");
  }

  const PlanIcon = planIcons[userPlan]?.icon || Zap;
  const planColor = planIcons[userPlan]?.color || "text-gray-500";

  return (
    <>
      <button
        className="lg:hidden fixed top-4 left-4 z-50 p-2 rounded-md bg-background shadow-md"
        onClick={() => setOpen(!open)}
      >
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>

      {open && (
        <div className="lg:hidden fixed inset-0 bg-black/50 z-30" onClick={() => setOpen(false)} />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-background border-r border-border flex flex-col transform transition-transform lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="p-6 border-b border-border">
          <h1 className="text-xl font-bold text-primary">PagRecorrente</h1>
          <p className="text-xs text-muted mt-1">Cobrança via Pix + WhatsApp</p>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {nav.map((item) => {
            const active = pathname === item.href;
            return (
              <Tooltip key={item.href} text={navDescriptions[item.href] || item.label}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors w-full ${
                    active
                      ? "bg-primary text-white"
                      : item.href === "/admin"
                        ? "text-amber-600 hover:bg-amber-50 hover:text-amber-700"
                        : "text-muted hover:bg-surface hover:text-foreground"
                  }`}
                >
                  <item.icon size={18} />
                  {item.label}
                </Link>
              </Tooltip>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border space-y-1">
          <div className="flex items-center justify-between px-3 py-1.5">
            <div className="flex items-center gap-2">
              <PlanIcon size={14} className={planColor} />
              <span className={`text-xs font-semibold ${planColor}`}>{userPlan}</span>
            </div>
            <Link href="/planos" className="text-xs text-muted hover:text-primary">Ver planos</Link>
          </div>
          <Tooltip text="Alternar entre modo claro e escuro">
            <button
              onClick={toggleTheme}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-muted hover:bg-surface hover:text-foreground w-full transition-colors"
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
              {theme === "dark" ? "Modo claro" : "Modo noturno"}
            </button>
          </Tooltip>
          <Tooltip text="Sair da sua conta">
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-danger hover:bg-red-50 dark:hover:bg-red-950 w-full transition-colors"
            >
              <LogOut size={18} />
              Sair
            </button>
          </Tooltip>
        </div>
      </aside>
    </>
  );
}
