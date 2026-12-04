import { app } from "./app.js";
import { env } from "./config/env.js";
import { connectDB } from "./config/db.js";
import mongoose from "mongoose";
import { expirePendingOrders } from "./services/order.service.js";
import { processPendingWebhookEvents } from "./services/webhook.service.js";

async function start() {
  await connectDB();
  await expirePendingOrders().catch((err) => console.error("No se pudieron liberar reservas vencidas:", err.message));
  await processPendingWebhookEvents().catch((err) => console.error("No se pudieron recuperar notificaciones pendientes:", err.message));
  const server = app.listen(env.PORT, () => {
    console.log(`API escuchando en http://localhost:${env.PORT}/api`);
  });

  let shuttingDown = false;
  let expiring = false;
  let processingWebhooks = false;
  const expiryInterval = setInterval(async () => {
    if (expiring || shuttingDown) return;
    expiring = true;
    try { await expirePendingOrders(); }
    catch (error) { console.error("Error liberando reservas vencidas:", error.message); }
    finally { expiring = false; }
  }, 60_000);
  expiryInterval.unref();

  const webhookInterval = setInterval(async () => {
    if (processingWebhooks || shuttingDown) return;
    processingWebhooks = true;
    try { await processPendingWebhookEvents(); }
    catch (error) { console.error("Error procesando notificaciones pendientes:", error.message); }
    finally { processingWebhooks = false; }
  }, 15_000);
  webhookInterval.unref();

  async function shutdown(signal) {
    if (shuttingDown) return;
    shuttingDown = true;
    clearInterval(expiryInterval);
    clearInterval(webhookInterval);
    console.log(`${signal}: cerrando servidor...`);
    server.close(async (error) => {
      if (error) console.error("Error cerrando HTTP:", error);
      try {
        await mongoose.disconnect();
        process.exit(error ? 1 : 0);
      } catch (disconnectError) {
        console.error("Error cerrando MongoDB:", disconnectError);
        process.exit(1);
      }
    });
  }
  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));
}

start().catch((err) => {
  console.error("No se pudo iniciar el servidor:", err.message);
  process.exit(1);
});
