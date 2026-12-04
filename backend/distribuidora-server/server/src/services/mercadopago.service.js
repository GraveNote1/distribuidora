import { MercadoPagoConfig, Order as MPOrder, Payment as MPPayment, Preference, WebhookSignatureValidator } from "mercadopago";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

function getClient() {
  if (!env.MP_ACCESS_TOKEN) throw new AppError("Falta configurar MP_ACCESS_TOKEN en el servidor", 503);
  if (!env.MP_ACCESS_TOKEN.startsWith("APP_USR-")) {
    throw new AppError("Checkout Pro requiere el Access Token APP_USR- de la aplicación (Credenciales → Prueba); el token TEST- no corresponde a este checkout", 503);
  }
  return new MercadoPagoConfig({ accessToken: env.MP_ACCESS_TOKEN });
}

function getReturnUrl(value) {
  const variableName = "MP_RETURN_URL";
  if (!value) throw new AppError(`Falta configurar ${variableName} en el servidor`, 503);
  const url = new URL(value);
  const localHosts = ["localhost", "127.0.0.1", "::1"];
  const isLocalHttp = url.protocol === "http:" && localHosts.includes(url.hostname);
  if (url.protocol !== "https:" && !isLocalHttp) throw new AppError(`${variableName} debe usar HTTPS, salvo una URL local de desarrollo`, 503);
  return url;
}

function getHttpsUrl(value, variableName) {
  if (!value) throw new AppError(`Falta configurar ${variableName} en el servidor`, 503);
  const url = new URL(value);
  if (url.protocol !== "https:" || ["localhost", "127.0.0.1", "::1"].includes(url.hostname)) {
    throw new AppError(`${variableName} debe ser una URL HTTPS pública`, 503);
  }
  if (!url.pathname.replace(/\/$/, "").endsWith("/api/payments/webhook")) {
    throw new AppError(`${variableName} debe terminar en /api/payments/webhook`, 503);
  }
  return url;
}

export async function createCheckoutPreference(order) {
  const client = getClient();
  const returnBase = getReturnUrl(env.MP_RETURN_URL);
  const notificationUrl = getHttpsUrl(env.MP_NOTIFICATION_URL, "MP_NOTIFICATION_URL");
  const appUrl = env.APP_URL?.trim() || returnBase.origin;
  // A public https:// APP_URL enables auto_return; localhost disables it.
  const publicAppUrl = Boolean(
    appUrl
    && /^https:\/\//i.test(appUrl)
    && !/^https:\/\/(?:localhost|127\.0\.0\.1|0\.0\.0\.0)(?::|\/|$)/i.test(appUrl)
  );
  const returnUrl = (paymentResult) => {
    const url = new URL(returnBase);
    url.searchParams.set("payment", paymentResult);
    url.searchParams.set("order", String(order._id));
    return url.toString();
  };

  const preference = await new Preference(client).create({
    body: {
      items: order.items.map((item) => ({
        id: item.sku,
        title: `${item.productName} · ${item.variantLabel}`,
        quantity: item.quantity,
        currency_id: "ARS",
        unit_price: item.unitPrice,
      })),
      payer: { email: order.customerSnapshot.email, name: order.customerSnapshot.name },
      external_reference: String(order._id),
      back_urls: {
        success: returnUrl("success"),
        pending: returnUrl("pending"),
        failure: returnUrl("failure"),
      },
      ...(publicAppUrl ? { auto_return: "approved" } : {}),
      notification_url: notificationUrl,
      expires: true,
      expiration_date_to: order.reservedUntil.toISOString(),
    },
    requestOptions: { idempotencyKey: String(order._id) },
  });

  const checkoutUrl = preference.init_point;
  if (!preference.id || !checkoutUrl) throw new AppError("Mercado Pago no devolvió la URL de checkout", 502);
  return { preferenceId: String(preference.id), checkoutUrl, rawResponse: preference };
}

export function validateWebhookSignature(req) {
  if (!env.MP_WEBHOOK_SECRET) throw new AppError("Falta configurar MP_WEBHOOK_SECRET en el servidor", 503);
  WebhookSignatureValidator.validate({
    xSignature: req.headers["x-signature"],
    xRequestId: req.headers["x-request-id"],
    dataId: req.query["data.id"],
    secret: env.MP_WEBHOOK_SECRET,
    toleranceSeconds: 300,
  });
}

export async function getPayment(paymentId) {
  return new MPPayment(getClient()).get({ id: paymentId });
}

export async function getCheckoutOrder(orderId) {
  return new MPOrder(getClient()).get({ id: orderId });
}
