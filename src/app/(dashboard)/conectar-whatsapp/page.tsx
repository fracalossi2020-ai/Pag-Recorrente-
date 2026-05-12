"use client";

import { useEffect, useState, useCallback } from "react";
import {
  MessageCircle,
  QrCode,
  RefreshCw,
  Unplug,
  AlertCircle,
  CheckCircle,
  Wifi,
  WifiOff,
  Loader2,
} from "lucide-react";
import Link from "next/link";
import Tooltip from "@/components/Tooltip";

type ConnectionStatus =
  | "DISCONNECTED"
  | "WAITING_QR"
  | "CONNECTING"
  | "CONNECTED"
  | "ERROR";

interface Contact {
  id: string | null;
  name: string;
  phone: string;
  isSelected: boolean;
}

const statusConfig: Record<
  ConnectionStatus,
  { label: string; color: string; icon: any; description: string }
> = {
  DISCONNECTED: {
    label: "Desconectado",
    color: "text-muted",
    icon: WifiOff,
    description: "Clique em Conectar para iniciar",
  },
  WAITING_QR: {
    label: "Aguardando QR Code",
    color: "text-warning",
    icon: QrCode,
    description: "Escaneie o QR Code com seu WhatsApp",
  },
  CONNECTING: {
    label: "Conectando...",
    color: "text-primary",
    icon: Loader2,
    description: "Estabelecendo conexão",
  },
  CONNECTED: {
    label: "Conectado",
    color: "text-success",
    icon: CheckCircle,
    description: "WhatsApp conectado com sucesso",
  },
  ERROR: {
    label: "Erro na conexão",
    color: "text-danger",
    icon: AlertCircle,
    description: "Ocorreu um erro. Tente novamente.",
  },
};

export default function ConectarWhatsAppPage() {
  const [status, setStatus] = useState<ConnectionStatus>("DISCONNECTED");
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState("");

  function clearMessages() {
    setError("");
  }

  const checkStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/whatsapp/status");
      if (res.ok) {
        const data = await res.json();
        const newStatus = data.status as ConnectionStatus;
        setStatus(newStatus);

        if (newStatus === "WAITING_QR" && !qrCode) {
          fetchQR();
        }
      }
    } catch {}
  }, [qrCode]);

  useEffect(() => {
    checkStatus().finally(() => setLoading(false));

    const interval = setInterval(() => {
      if (status === "WAITING_QR" || status === "CONNECTING") {
        checkStatus();
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [status, checkStatus]);

  async function fetchQR() {
    try {
      const res = await fetch("/api/whatsapp/qrcode");
      if (res.ok) {
        const data = await res.json();
        if (data.qrCode) {
          setQrCode(data.qrCode);
        }
      }
    } catch {}
  }

  async function handleConnect() {
    clearMessages();
    setConnecting(true);
    setError("");

    try {
      const res = await fetch("/api/whatsapp/connect", { method: "POST" });
      const data = await res.json();

      if (res.ok) {
        setStatus("WAITING_QR");
        if (data.qrCode) {
          setQrCode(data.qrCode);
        } else {
          fetchQR();
        }
      } else {
        setError(data.error || "Erro ao conectar");
        setStatus("ERROR");
      }
    } catch {
      setError(
        "Erro de conexão com o servidor. Verifique se a Evolution API está rodando."
      );
      setStatus("ERROR");
    } finally {
      setConnecting(false);
    }
  }

  async function handleDisconnect() {
    if (
      !confirm(
        "Tem certeza que deseja desconectar o WhatsApp?"
      )
    )
      return;

    clearMessages();
    try {
      const res = await fetch("/api/whatsapp/disconnect", { method: "POST" });
      if (res.ok) {
        setStatus("DISCONNECTED");
        setQrCode(null);
      } else {
        const data = await res.json();
        setError(data.error || "Erro ao desconectar");
      }
    } catch {
      setError("Erro ao desconectar");
    }
  }

  const StatusIcon = statusConfig[status].icon;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-muted" size={24} />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold">Conectar WhatsApp</h1>
        <p className="text-muted text-sm mt-1">
          Conecte seu WhatsApp para enviar cobranças automaticamente
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-danger text-sm bg-red-50 p-3 rounded-lg">
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      <div className="bg-background rounded-xl border border-border p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center ${
                status === "CONNECTED"
                  ? "bg-green-100"
                  : status === "WAITING_QR" || status === "CONNECTING"
                    ? "bg-yellow-100"
                    : "bg-gray-100"
              }`}
            >
              <MessageCircle
                size={24}
                className={
                  status === "CONNECTED"
                    ? "text-green-600"
                    : "text-muted"
                }
              />
            </div>
            <div>
              <h2 className="font-semibold text-lg">Status da Conexão</h2>
              <div className="flex items-center gap-2 mt-0.5">
                <StatusIcon
                  size={16}
                  className={`${statusConfig[status].color} ${
                    status === "CONNECTING" ? "animate-spin" : ""
                  }`}
                />
                <span className={`text-sm font-medium ${statusConfig[status].color}`}>
                  {statusConfig[status].label}
                </span>
              </div>
              <p className="text-xs text-muted mt-0.5">
                {statusConfig[status].description}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {status === "DISCONNECTED" || status === "ERROR" ? (
              <Tooltip text="Iniciar conexão com WhatsApp via QR Code">
                <button
                  onClick={handleConnect}
                  disabled={connecting}
                  className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-hover transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {connecting ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Wifi size={16} />
                  )}
                  {connecting ? "Conectando..." : "Conectar WhatsApp"}
                </button>
              </Tooltip>
            ) : null}

            {status === "WAITING_QR" && (
              <Tooltip text="Gerar um novo QR Code para escanear">
                <button
                  onClick={fetchQR}
                  className="px-3 py-2 rounded-lg text-sm font-medium text-muted hover:bg-surface flex items-center gap-2"
                >
                  <RefreshCw size={16} />
                  Atualizar QR
                </button>
              </Tooltip>
            )}

            {status === "CONNECTED" && (
              <Tooltip text="Desconectar WhatsApp do sistema">
                <button
                  onClick={handleDisconnect}
                  className="px-3 py-2 rounded-lg text-sm font-medium text-danger hover:bg-red-50 flex items-center gap-2"
                >
                  <Unplug size={16} />
                  Desconectar
                </button>
              </Tooltip>
            )}
          </div>
        </div>

        {status === "WAITING_QR" && (
          <div className="flex flex-col items-center py-8">
            <div className="bg-white p-4 rounded-xl shadow-md mb-4">
              {qrCode ? (
                qrCode.startsWith("data:image") || qrCode.startsWith("iVBOR") ? (
                  <img
                    src={
                      qrCode.startsWith("data:image")
                        ? qrCode
                        : `data:image/png;base64,${qrCode}`
                    }
                    alt="QR Code WhatsApp"
                    className="w-64 h-64"
                  />
                ) : (
                  <div className="w-64 h-64 flex flex-col items-center justify-center bg-surface rounded-lg">
                    <QrCode size={48} className="text-muted mb-2" />
                    <p className="text-sm text-muted text-center px-4">
                      Código: {qrCode}
                    </p>
                  </div>
                )
              ) : (
                <div className="w-64 h-64 flex flex-col items-center justify-center">
                  <Loader2 size={32} className="animate-spin text-muted mb-2" />
                  <p className="text-sm text-muted">Gerando QR Code...</p>
                </div>
              )}
            </div>
            <div className="text-center">
              <p className="text-sm text-muted">
                Abra o WhatsApp no celular {">"} Dispositivos conectados {" "} {" >"}  Conectar dispositivo
              </p>
              <p className="text-xs text-muted mt-1">
                Atualizando automaticamente a cada 3 segundos...
              </p>
            </div>
          </div>
        )}

        {status === "CONNECTING" && (
          <div className="flex flex-col items-center py-12">
            <Loader2 size={40} className="animate-spin text-primary mb-3" />
            <p className="text-muted">Conectando ao WhatsApp...</p>
          </div>
        )}

        {status === "CONNECTED" && (
          <div className="flex items-center gap-3 p-4 bg-green-50 rounded-lg">
            <CheckCircle size={20} className="text-success" />
            <div>
              <p className="text-sm font-medium text-success">
                WhatsApp conectado com sucesso
              </p>
              <p className="text-xs text-muted">
                Acesse a página <Link href="/bot-whatsapp" className="text-primary hover:underline font-medium">Cobrança Automática</Link> para selecionar contatos e agendar mensagens.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
