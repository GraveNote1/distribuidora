import { WebhookEvent } from "../models/WebhookEvent.js";
import { processCheckoutOrderNotification, processPaymentNotification } from "./order.service.js";

export async function enqueueWebhookEvent({ topic, dataId, payload }) {
  const eventKey = `${payload?.action || "event"}:${payload?.date_created || payload?.version || "latest"}`;
  const filter = { topic, dataId, eventKey };
  try {
    const event = await WebhookEvent.findOneAndUpdate(
      filter,
      { $setOnInsert: { topic, dataId, eventKey, payload, status: "pending", nextAttemptAt: new Date() } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    if (event.status === "failed") {
      await WebhookEvent.updateOne({ _id: event._id, status: "failed" }, {
        $set: { status: "pending", nextAttemptAt: new Date(), payload },
        $unset: { lastError: 1 },
      });
      return WebhookEvent.findById(event._id);
    }
    return event;
  } catch (error) {
    if (error.code !== 11000) throw error;
    return WebhookEvent.findOne(filter);
  }
}

export async function processPendingWebhookEvents(limit = 20) {
  const now = new Date();
  await WebhookEvent.updateMany({
    status: "processing",
    processingStartedAt: { $lte: new Date(now.getTime() - 120_000) },
  }, { $set: { status: "pending", processingStartedAt: null, nextAttemptAt: now } });

  let processed = 0;
  for (let index = 0; index < limit; index += 1) {
    const event = await WebhookEvent.findOneAndUpdate({
      status: "pending",
      nextAttemptAt: { $lte: new Date() },
    }, {
      $set: { status: "processing", processingStartedAt: new Date() },
      $inc: { attempts: 1 },
    }, { sort: { createdAt: 1 }, new: true });
    if (!event) break;

    try {
      if (event.topic === "order") await processCheckoutOrderNotification(event.dataId);
      else if (event.topic === "payment") await processPaymentNotification(event.dataId);
      await WebhookEvent.updateOne({ _id: event._id, status: "processing" }, {
        $set: { status: "processed", processedAt: new Date(), lastError: undefined },
        $unset: { processingStartedAt: 1 },
      });
      processed += 1;
    } catch (error) {
      const exhausted = event.attempts >= 8;
      const delay = Math.min(300_000, 2 ** event.attempts * 1_000);
      await WebhookEvent.updateOne({ _id: event._id, status: "processing" }, {
        $set: {
          status: exhausted ? "failed" : "pending",
          nextAttemptAt: new Date(Date.now() + delay),
          lastError: String(error.message || "Error procesando notificación").slice(0, 500),
        },
        $unset: { processingStartedAt: 1 },
      });
      console.error(`Mercado Pago webhook ${event.topic}/${event.dataId} falló:`, error.message);
    }
  }
  return processed;
}
