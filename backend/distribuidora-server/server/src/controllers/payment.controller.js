import { InvalidWebhookSignatureError } from "mercadopago";
import { validateWebhookSignature } from "../services/mercadopago.service.js";
import { enqueueWebhookEvent, processPendingWebhookEvents } from "../services/webhook.service.js";

export async function webhook(req, res) {
  try {
    validateWebhookSignature(req);
  } catch (error) {
    if (error instanceof InvalidWebhookSignatureError) return res.sendStatus(401);
    throw error;
  }

  const type = req.query.type || req.query.topic || req.body?.type;
  if (!type || !["payment", "order"].includes(type)) return res.sendStatus(200);
  const dataId = req.query["data.id"] || req.body?.data?.id;
  if (!dataId || !/^[a-z\d_-]{1,80}$/i.test(String(dataId))) return res.sendStatus(200);

  await enqueueWebhookEvent({ topic: type, dataId: String(dataId), payload: req.body || {} });
  res.sendStatus(200);
  queueMicrotask(() => processPendingWebhookEvents().catch((error) => {
    console.error("No se pudieron procesar las notificaciones de Mercado Pago:", error.message);
  }));
}
