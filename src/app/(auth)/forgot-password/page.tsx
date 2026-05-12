"use client";

import { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erro ao enviar email");
        return;
      }
      setSent(true);
    } catch {
      setError("Erro de conexão");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2">
            <div className="w-10 h-10 rounded-lg bg-green-500 flex items-center justify-center font-bold text-black">
              P
            </div>
          </Link>
          <h1 className="text-2xl font-bold mt-4">Esqueceu a senha?</h1>
          <p className="text-sm text-gray-500 mt-2">Enviaremos um link de recuperação</p>
        </div>

        <div className="bg-zinc-950 border border-white/10 rounded-2xl p-8">
          {sent ? (
            <div className="space-y-4 text-center">
              <div className="w-14 h-14 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-2">
                <svg className="w-7 h-7 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h2 className="text-lg font-semibold">Email enviado</h2>
              <p className="text-sm text-gray-500">
                Se o email estiver cadastrado, você receberá um link para redefinir sua senha.
              </p>
              <Link
                href="/login"
                className="inline-block text-sm text-green-500 hover:text-green-400 font-medium"
              >
                Voltar para o login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="text-sm p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400">
                  {error}
                </div>
              )}
              <p className="text-sm text-gray-500">
                Informe seu email e enviaremos um link para criar uma nova senha.
              </p>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1.5">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-lg bg-black border border-white/10 text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-green-500/30 focus:border-green-500 transition-colors"
                  placeholder="seu@email.com"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-green-500 text-black py-3 rounded-lg font-semibold hover:bg-green-400 transition-colors disabled:opacity-50"
              >
                {loading ? "Enviando..." : "Enviar link de recuperação"}
              </button>
              <p className="text-center text-sm text-gray-500">
                <Link href="/login" className="text-green-500 hover:text-green-400">
                  Voltar para o login
                </Link>
              </p>
            </form>
          )}
        </div>

        <p className="text-center mt-6">
          <Link href="/" className="text-sm text-gray-600 hover:text-gray-400 transition-colors">
            &larr; Voltar ao início
          </Link>
        </p>
      </div>
    </div>
  );
}
