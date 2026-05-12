export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const CRON_SECRET = process.env.CRON_SECRET || "cobrapi-cron-2024";
    const PORT = process.env.PORT || 3000;

    async function processScheduledMessages() {
      try {
        const baseUrl = `http://localhost:${PORT}`;
        await fetch(`${baseUrl}/api/cron/scheduled-messages`, {
          method: "POST",
          headers: { authorization: `Bearer ${CRON_SECRET}` },
        });
      } catch (err) {
        console.error("[scheduler] Erro ao processar mensagens:", err);
      }
    }

    const oneMinute = 60 * 1000;
    setTimeout(() => {
      processScheduledMessages();
      setInterval(processScheduledMessages, oneMinute);
    }, 10000);

    console.log("[scheduler] Processador de mensagens agendadas iniciado (a cada 60s)");
  }
}
