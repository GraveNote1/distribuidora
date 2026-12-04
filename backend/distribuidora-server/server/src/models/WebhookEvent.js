import mongoose from "mongoose";

const webhookEventSchema = new mongoose.Schema({
  topic: { type: String, required: true, trim: true },
  dataId: { type: String, required: true, trim: true },
  eventKey: { type: String, required: true, trim: true },
  payload: { type: mongoose.Schema.Types.Mixed, required: true },
  status: { type: String, enum: ["pending", "processing", "processed", "failed"], default: "pending", index: true },
  attempts: { type: Number, default: 0 },
  nextAttemptAt: { type: Date, default: Date.now, index: true },
  processingStartedAt: { type: Date },
  processedAt: { type: Date },
  lastError: { type: String, trim: true, maxlength: 500 },
}, { timestamps: true });

webhookEventSchema.index({ topic: 1, dataId: 1, eventKey: 1 }, { unique: true });
export const WebhookEvent = mongoose.model("WebhookEvent", webhookEventSchema);
