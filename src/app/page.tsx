"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Zap,
  MessageSquare,
  QrCode,
  Clock,
  TrendingUp,
  Shield,
  Check,
  ArrowRight,
  Crown,
  Receipt,
  Users,
  Send,
  ChevronDown,
  Menu,
  X,
  UserPlus,
  CreditCard,
  Bot,
  BarChart3,
  Star,
} from "lucide-react";

export default function LandingPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erro ao fazer login");
        return;
      }
      router.push("/dashboard");
    } catch {
      setError("Erro de conexão");
    } finally {
      setLoading(false);
    }
  }

  const steps = [
    {
      icon: UserPlus,
      step: "01",
      title: "Cadastre seus clientes",
      desc: "Adicione nome, telefone e email. Importe ou cadastre manualmente em segundos.",
    },
    {
      icon: CreditCard,
      step: "02",
      title: "Crie cobranças",
      desc: "Defina valor, data de vencimento e recorrência. O Pix é gerado automaticamente.",
    },
    {
      icon: Bot,
      step: "03",
      title: "Automatize o WhatsApp",
      desc: "Lembretes antes do vencimento, cobranças de atrasados e mensagens em massa.",
    },
    {
      icon: BarChart3,
      step: "04",
      title: "Receba e acompanhe",
      desc: "Acompanhe tudo pelo dashboard. Pagamentos, inadimplência e relatórios em tempo real.",
    },
  ];

  const stats = [
    { value: "10k+", label: "Cobranças enviadas" },
    { value: "500+", label: "Empreendedores" },
    { value: "97%", label: "Taxa de recebimento" },
    { value: "2min", label: "Tempo de setup" },
  ];

  const features = [
    {
      icon: MessageSquare,
      title: "WhatsApp Automático",
      desc: "Lembretes pré-vencimento, cobranças de atrasados e mensagens em massa. Tudo pelo WhatsApp.",
    },
    {
      icon: QrCode,
      title: "Pix na hora",
      desc: "Cada cobrança gera um link com QR Code Pix. Seu cliente paga em dois cliques.",
    },
    {
      icon: Clock,
      title: "Agendamento inteligente",
      desc: "Agende mensagens únicas ou recorrentes. Mensal, quinzenal, trimestral — você escolhe.",
    },
    {
      icon: TrendingUp,
      title: "Dashboard completo",
      desc: "Acompanhe receitas, inadimplência e status de cada cobrança em tempo real.",
    },
    {
      icon: Receipt,
      title: "Cobranças recorrentes",
      desc: "Crie cobranças mensais automáticas. Nunca mais esqueça de cobrar um cliente.",
    },
    {
      icon: Shield,
      title: "Seguro e confiável",
      desc: "Seus dados protegidos. Log completo de todas as mensagens enviadas.",
    },
  ];

  const faqs = [
    {
      q: "Preciso ter conta em algum banco específico para receber via Pix?",
      a: "Não! O PagRecorrente gera cobranças Pix que podem ser pagas por qualquer banco. Você recebe diretamente na sua conta bancária.",
    },
    {
      q: "Como funciona a integração com o WhatsApp?",
      a: "Você conecta seu WhatsApp escaneando um QR Code na plataforma. Depois disso, lembretes e cobranças são enviados automaticamente pelo seu número, sem que você precise enviar nada manualmente.",
    },
    {
      q: "Posso cancelar a qualquer momento?",
      a: "Sim, você pode cancelar ou fazer downgrade quando quiser, sem multas ou taxas extras. O plano FREE é gratuito para sempre.",
    },
    {
      q: "Meus clientes precisam baixar algum app?",
      a: "Não. Seus clientes recebem uma mensagem no WhatsApp com um link de pagamento. Eles abrem o link e pagam pelo Pix usando o app do banco que já têm instalado.",
    },
    {
      q: "Qual a diferença entre os planos FREE, MEDIUM e PREMIUM?",
      a: "O FREE permite até 5 clientes e 10 cobranças/mês, ideal para testar. O MEDIUM (R$ 59,90/mês) oferece até 100 clientes, cobranças ilimitadas, relatórios de inadimplência e exportação em CSV. Já o PREMIUM (R$ 89,90/mês) é sem limites, com webhooks, notificações por SMS, personalização de mensagens com variáveis e suporte prioritário 24h.",
    },
    {
      q: "Os dados dos meus clientes ficam seguros?",
      a: "Sim. Utilizamos criptografia de ponta e infraestrutura segura na nuvem. Todos os dados, tanto seus quanto dos seus clientes, são protegidos conforme as melhores práticas de segurança.",
    },
    {
      q: "Posso fazer upgrade de plano depois?",
      a: "Sim! Você pode começar no plano FREE e fazer upgrade para MEDIUM ou PREMIUM a qualquer momento. A mudança é instantânea e você já tem acesso a todas as funcionalidades do novo plano.",
    },
    {
      q: "Como funciona o envio em massa de mensagens?",
      a: "Você seleciona os contatos, escreve a mensagem e agenda o envio. O sistema envia automaticamente pelo seu WhatsApp conectado. No plano FREE, o limite é de 5 contatos por envio. No MEDIUM, até 100. No PREMIUM, é ilimitado.",
    },
  ];

  return (
    <div className="min-h-screen bg-black text-white overflow-x-hidden">
      <nav className="fixed top-0 w-full z-50 bg-black/80 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-green-500 flex items-center justify-center font-bold text-black text-sm">
              P
            </div>
            <span className="text-lg font-bold">
              Pag<span className="text-green-500">Recorrente</span>
            </span>
          </Link>
          <div className="hidden md:flex items-center gap-8">
            <a href="#como-funciona" className="text-sm text-gray-400 hover:text-white transition-colors">
              Como funciona
            </a>
            <a href="#funcionalidades" className="text-sm text-gray-400 hover:text-white transition-colors">
              Funcionalidades
            </a>
            <a href="#planos" className="text-sm text-gray-400 hover:text-white transition-colors">
              Planos
            </a>
            <a href="#faq" className="text-sm text-gray-400 hover:text-white transition-colors">
              FAQ
            </a>
            <Link
              href="/login"
              className="text-sm text-gray-400 hover:text-white transition-colors"
            >
              Entrar
            </Link>
            <Link
              href="/register"
              className="text-sm px-4 py-2 rounded-lg bg-green-500 text-black font-semibold hover:bg-green-400 transition-colors"
            >
              Criar conta grátis
            </Link>
          </div>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-gray-400 hover:text-white"
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
        {mobileMenuOpen && (
          <div className="md:hidden bg-black/95 border-t border-white/10 px-6 py-4 space-y-4">
            <a
              href="#como-funciona"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm text-gray-400 hover:text-white"
            >
              Como funciona
            </a>
            <a
              href="#funcionalidades"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm text-gray-400 hover:text-white"
            >
              Funcionalidades
            </a>
            <a
              href="#planos"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm text-gray-400 hover:text-white"
            >
              Planos
            </a>
            <a
              href="#faq"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm text-gray-400 hover:text-white"
            >
              FAQ
            </a>
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm text-gray-400 hover:text-white"
            >
              Entrar
            </Link>
            <Link
              href="/register"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm text-center px-4 py-2.5 rounded-lg bg-green-500 text-black font-semibold"
            >
              Criar conta grátis
            </Link>
          </div>
        )}
      </nav>

      <section className="pt-28 pb-20 px-6 relative">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-green-500/10 via-transparent to-transparent pointer-events-none" />
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-12 lg:gap-16 items-center relative">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-green-500/10 border border-green-500/20 mb-6">
              <Zap size={14} className="text-green-500" />
              <span className="text-xs font-medium text-green-500">Cobrança automática via Pix + WhatsApp</span>
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight mb-6">
              Sem esquecer.
              <br />
              Sem implorar.
              <br />
              <span className="bg-gradient-to-r from-green-400 to-green-600 bg-clip-text text-transparent">
                Sem perder dinheiro.
              </span>
            </h1>
            <p className="text-lg text-gray-400 mb-8 max-w-lg">
              Automatize suas cobranças recorrentes com Pix e WhatsApp.
              Seus clientes recebem lembretes, você recebe pagamentos.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 bg-green-500 text-black px-6 py-3 rounded-lg font-semibold hover:bg-green-400 transition-colors"
              >
                Começar grátis
                <ArrowRight size={18} />
              </Link>
              <a
                href="#como-funciona"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg font-semibold border border-white/20 hover:border-white/40 transition-colors"
              >
                Ver como funciona
              </a>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mt-10 text-sm text-gray-500">
              <div className="flex items-center gap-1.5">
                <Check size={14} className="text-green-500" />
                Sem cartão de crédito
              </div>
              <div className="flex items-center gap-1.5">
                <Check size={14} className="text-green-500" />
                Plano grátis disponível
              </div>
              <div className="flex items-center gap-1.5">
                <Check size={14} className="text-green-500" />
                Cancele quando quiser
              </div>
            </div>
          </div>

          <div className="bg-zinc-950 border border-white/10 rounded-2xl p-8 shadow-2xl shadow-green-500/5">
            <div className="text-center mb-6">
              <h2 className="text-xl font-bold">Entrar na sua conta</h2>
              <p className="text-sm text-gray-500 mt-1">Acesse seu painel de cobranças</p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              {error && (
                <div className="text-sm p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400">
                  {error}
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1.5">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-lg bg-black border border-white/10 text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-green-500/30 focus:border-green-500 transition-colors"
                  placeholder="seu@email.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1.5">
                  Senha
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-lg bg-black border border-white/10 text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-green-500/30 focus:border-green-500 transition-colors"
                  placeholder="••••••••"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-green-500 text-black py-3 rounded-lg font-semibold hover:bg-green-400 transition-colors disabled:opacity-50"
              >
                {loading ? "Entrando..." : "Entrar"}
              </button>
              <div className="flex items-center justify-between text-sm">
                <Link href="/forgot-password" className="text-gray-500 hover:text-green-500 transition-colors">
                  Esqueceu a senha?
                </Link>
                <Link href="/register" className="text-green-500 hover:text-green-400 font-medium transition-colors">
                  Criar conta
                </Link>
              </div>
            </form>
          </div>
        </div>
      </section>

      <section className="py-16 px-6 border-y border-white/5 bg-zinc-950/50">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((stat, i) => (
            <div key={i} className="text-center">
              <p className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-green-400 to-green-600 bg-clip-text text-transparent">
                {stat.value}
              </p>
              <p className="text-sm text-gray-500 mt-1">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="como-funciona" className="py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <span className="text-xs font-medium text-green-500 uppercase tracking-widest">Passo a passo</span>
            <h2 className="text-3xl sm:text-4xl font-bold mt-3 mb-4">
              Como <span className="text-green-500">funciona</span>
            </h2>
            <p className="text-gray-500 max-w-lg mx-auto">
              Em 4 passos simples você automatiza todas as suas cobranças recorrentes.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((item, i) => (
              <div key={i} className="relative group">
                <div className="p-6 rounded-2xl bg-zinc-950 border border-white/5 hover:border-green-500/30 transition-all duration-300 h-full">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center group-hover:bg-green-500/20 transition-colors">
                      <item.icon size={20} className="text-green-500" />
                    </div>
                    <span className="text-xs font-bold text-green-500 bg-green-500/10 px-2 py-1 rounded">
                      PASSO {item.step}
                    </span>
                  </div>
                  <h3 className="font-semibold text-lg mb-2">{item.title}</h3>
                  <p className="text-sm text-gray-500 leading-relaxed">{item.desc}</p>
                </div>
                {i < steps.length - 1 && (
                  <div className="hidden lg:block absolute top-1/2 -right-4 transform -translate-y-1/2 text-green-500/30">
                    <ArrowRight size={20} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="funcionalidades" className="py-20 px-6 border-t border-white/5">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <span className="text-xs font-medium text-green-500 uppercase tracking-widest">Funcionalidades</span>
            <h2 className="text-3xl sm:text-4xl font-bold mt-3 mb-4">
              Tudo que você precisa para <span className="text-green-500">receber</span>
            </h2>
            <p className="text-gray-500 max-w-lg mx-auto">
              Do cadastro do cliente ao recebimento via Pix. Automatize todo o processo de cobrança.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((item, i) => (
              <div
                key={i}
                className="p-6 rounded-xl bg-zinc-950 border border-white/5 hover:border-green-500/30 transition-all duration-300 group"
              >
                <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center mb-4 group-hover:bg-green-500/20 transition-colors">
                  <item.icon size={20} className="text-green-500" />
                </div>
                <h3 className="font-semibold mb-2">{item.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-6 border-t border-white/5 bg-zinc-950/50">
        <div className="max-w-4xl mx-auto">
          <div className="rounded-2xl border border-green-500/20 bg-gradient-to-br from-green-500/5 to-transparent p-8 sm:p-12">
            <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-8">
              <div className="flex -space-x-2">
                {["A", "M", "R", "C"].map((letter, i) => (
                  <div
                    key={i}
                    className="w-10 h-10 rounded-full bg-green-500/20 border-2 border-black flex items-center justify-center text-sm font-bold text-green-400"
                  >
                    {letter}
                  </div>
                ))}
              </div>
              <div className="flex-1 text-center sm:text-left">
                <div className="flex items-center justify-center sm:justify-start gap-1 mb-2">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={16} className="text-green-500 fill-green-500" />
                  ))}
                </div>
                <p className="text-gray-300 italic mb-3">
                  &ldquo;Eu perdia muito dinheiro por esquecer de cobrar meus alunos. Com o PagRecorrente, 
                  tudo é automático. Meu faturamento aumentou 30% no primeiro mês.&rdquo;
                </p>
                <p className="text-sm text-gray-500">— Ana Paula, Professora de yoga</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="planos" className="py-20 px-6 border-t border-white/5">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <span className="text-xs font-medium text-green-500 uppercase tracking-widest">Preços</span>
            <h2 className="text-3xl sm:text-4xl font-bold mt-3 mb-4">
              Planos para todo tipo de <span className="text-green-500">negócio</span>
            </h2>
            <p className="text-gray-500">Comece grátis. Evolua quando quiser.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
            <div className="p-8 rounded-2xl bg-zinc-950 border border-white/10 hover:border-white/20 transition-colors">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 rounded-lg bg-white/5">
                  <Zap size={22} className="text-gray-400" />
                </div>
                <div>
                  <h3 className="font-bold text-lg">FREE</h3>
                  <p className="text-xs text-gray-500">Para testar a ferramenta</p>
                </div>
              </div>
              <div className="mb-6">
                <span className="text-4xl font-bold">R$ 0</span>
                <span className="text-gray-500 text-sm">/mês</span>
              </div>
              <div className="space-y-3 mb-8">
                {[
                  "Até 5 clientes",
                  "Até 10 cobranças por mês",
                  "Até 3 mensagens agendadas",
                  "Envio em massa até 5 contatos",
                  "Dashboard básico",
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-2.5 text-sm text-gray-400">
                    <Check size={16} className="text-green-500 flex-shrink-0" />
                    {item}
                  </div>
                ))}
              </div>
              <Link
                href="/register"
                className="block w-full text-center py-3 rounded-lg border border-white/20 font-medium hover:border-green-500 hover:text-green-500 transition-colors"
              >
                Começar grátis
              </Link>
            </div>

            <div className="p-8 rounded-2xl bg-zinc-950 border border-blue-500/40 relative shadow-2xl shadow-blue-500/10">
              <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                <span className="bg-blue-500 text-white text-xs font-bold px-4 py-1.5 rounded-full">
                  Mais popular
                </span>
              </div>
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 rounded-lg bg-blue-500/10">
                  <Star size={22} className="text-blue-500" />
                </div>
                <div>
                  <h3 className="font-bold text-lg">MEDIUM</h3>
                  <p className="text-xs text-gray-500">Para quem quer crescer</p>
                </div>
              </div>
              <div className="mb-6">
                <span className="text-4xl font-bold">R$ 59,90</span>
                <span className="text-gray-500 text-sm">/mês</span>
              </div>
              <div className="space-y-3 mb-8">
                {[
                  "Até 100 clientes",
                  "Cobranças ilimitadas",
                  "Até 50 mensagens agendadas",
                  "Envio em massa até 100 contatos",
                  "Dashboard completo com gráficos",
                  "Relatórios de inadimplência",
                  "Lembretes automáticos por WhatsApp",
                  "Notificações por email",
                  "Exportação de dados em CSV",
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-2.5 text-sm text-gray-300">
                    <Check size={16} className="text-blue-500 flex-shrink-0" />
                    {item}
                  </div>
                ))}
              </div>
              <Link
                href="/register"
                className="block w-full text-center py-3 rounded-lg bg-blue-500 text-white font-semibold hover:bg-blue-400 transition-colors"
              >
                Assinar MEDIUM
              </Link>
            </div>

            <div className="p-8 rounded-2xl bg-zinc-950 border-2 border-green-500 relative shadow-2xl shadow-green-500/10">
              <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                <span className="bg-green-500 text-black text-xs font-bold px-4 py-1.5 rounded-full">
                  Máximo poder
                </span>
              </div>
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 rounded-lg bg-green-500/10">
                  <Crown size={22} className="text-green-500" />
                </div>
                <div>
                  <h3 className="font-bold text-lg">PREMIUM</h3>
                  <p className="text-xs text-gray-500">Para dominar o mercado</p>
                </div>
              </div>
              <div className="mb-6">
                <span className="text-4xl font-bold">R$ 89,90</span>
                <span className="text-gray-500 text-sm">/mês</span>
              </div>
              <div className="space-y-3 mb-8">
                {[
                  "Clientes ilimitados",
                  "Cobranças ilimitadas",
                  "Mensagens agendadas ilimitadas",
                  "Envio em massa ilimitado",
                  "Gráficos e relatórios avançados",
                  "Exportação em CSV e PDF",
                  "Notificações por email e SMS",
                  "Suporte prioritário 24h",
                  "Acesso antecipado a novas features",
                  "Webhooks e integrações",
                  "Personalização de mensagens com variáveis",
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-2.5 text-sm text-gray-300">
                    <Check size={16} className="text-green-500 flex-shrink-0" />
                    {item}
                  </div>
                ))}
              </div>
              <Link
                href="/register"
                className="block w-full text-center py-3 rounded-lg bg-green-500 text-black font-semibold hover:bg-green-400 transition-colors"
              >
                Assinar PREMIUM
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section id="faq" className="py-20 px-6 border-t border-white/5">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-16">
            <span className="text-xs font-medium text-green-500 uppercase tracking-widest">Dúvidas</span>
            <h2 className="text-3xl sm:text-4xl font-bold mt-3 mb-4">
              Perguntas <span className="text-green-500">frequentes</span>
            </h2>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, i) => (
              <div
                key={i}
                className="rounded-xl border border-white/5 bg-zinc-950 overflow-hidden"
              >
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full flex items-center justify-between p-5 text-left hover:bg-white/[0.02] transition-colors"
                >
                  <span className="font-medium pr-4">{faq.q}</span>
                  <ChevronDown
                    size={18}
                    className={`text-gray-500 flex-shrink-0 transition-transform duration-200 ${
                      openFaq === i ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {openFaq === i && (
                  <div className="px-5 pb-5 text-sm text-gray-400 leading-relaxed">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-6 border-t border-white/5">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            Pare de <span className="text-red-400">perder dinheiro</span> por esquecimento
          </h2>
          <p className="text-gray-500 mb-8 max-w-lg mx-auto">
            Junte-se a empreendedores que já automatizaram suas cobranças.
            Menos trabalho, mais receita.
          </p>
          <Link
            href="/register"
            className="inline-flex items-center gap-2 bg-green-500 text-black px-8 py-3.5 rounded-lg font-semibold hover:bg-green-400 transition-colors text-lg"
          >
            Criar minha conta grátis
            <ArrowRight size={20} />
          </Link>
          <p className="text-xs text-gray-600 mt-4">Grátis para sempre. Sem cartão de crédito.</p>
        </div>
      </section>

      <footer className="py-10 px-6 border-t border-white/5">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded bg-green-500 flex items-center justify-center font-bold text-black text-xs">
                P
              </div>
              <span className="text-sm font-semibold">
                Pag<span className="text-green-500">Recorrente</span>
              </span>
            </div>
            <div className="flex items-center gap-6 text-sm text-gray-500">
              <a href="#como-funciona" className="hover:text-white transition-colors">Como funciona</a>
              <a href="#funcionalidades" className="hover:text-white transition-colors">Funcionalidades</a>
              <a href="#planos" className="hover:text-white transition-colors">Planos</a>
              <a href="#faq" className="hover:text-white transition-colors">FAQ</a>
            </div>
            <p className="text-xs text-gray-600">
              &copy; {new Date().getFullYear()} PagRecorrente. Cobrança recorrente via Pix + WhatsApp.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
