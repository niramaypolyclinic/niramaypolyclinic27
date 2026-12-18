import type { NotificationTemplateKey } from "@/types/operations";

const META_TEMPLATE_NAMES: Record<NotificationTemplateKey, string> = {
  APPOINTMENT_CONFIRMATION: "cliniccare_appointment_confirm",
  APPOINTMENT_CANCELLATION: "cliniccare_appointment_cancel",
  APPOINTMENT_REMINDER: "cliniccare_appointment_reminder",
  DIAGNOSTIC_CONFIRMATION: "cliniccare_diagnostic_confirm",
  PHARMACY_ORDER_CONFIRMATION: "cliniccare_order_confirm",
  PHARMACY_ORDER_UPDATE: "cliniccare_order_update",
};

export function normalizeIndianWhatsAppNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export interface WhatsAppMessagePayload {
  toPhone: string;
  templateKey: NotificationTemplateKey;
  parameters: string[];
  previewText: string;
}

export type WhatsAppFetch = typeof fetch;

export async function sendWhatsAppTemplateMessage(
  payload: WhatsAppMessagePayload,
  options?: {
    fetchImpl?: WhatsAppFetch;
    maxAttempts?: number;
    retryDelayMs?: number;
  }
): Promise<{
  providerMode: "META_WHATSAPP" | "TEST_MODE";
  status: "SENT" | "TEST_MODE_LOGGED" | "FAILED";
  attempts: number;
  errorMessage?: string;
}> {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();

  if (!accessToken || !phoneNumberId) {
    return {
      providerMode: "TEST_MODE",
      status: "TEST_MODE_LOGGED",
      attempts: 1,
    };
  }

  const fetchImpl = options?.fetchImpl ?? fetch;
  const maxAttempts = Math.max(1, options?.maxAttempts ?? 2);
  const retryDelayMs = options?.retryDelayMs ?? 150;
  const templateName = META_TEMPLATE_NAMES[payload.templateKey];
  const endpoint = `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`;

  let lastError = "Unknown WhatsApp API error";

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetchImpl(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: normalizeIndianWhatsAppNumber(payload.toPhone),
          type: "template",
          template: {
            name: templateName,
            language: { code: "en" },
            components: [
              {
                type: "body",
                parameters: payload.parameters.map((text) => ({
                  type: "text",
                  text,
                })),
              },
            ],
          },
        }),
      });

      if (res.ok) {
        return {
          providerMode: "META_WHATSAPP",
          status: "SENT",
          attempts: attempt,
        };
      }

      const errorText = await res.text();
      lastError = `HTTP ${res.status}: ${errorText.slice(0, 200)}`;
      const retryable = res.status === 429 || res.status >= 500;
      if (!retryable || attempt === maxAttempts) {
        return {
          providerMode: "META_WHATSAPP",
          status: "FAILED",
          attempts: attempt,
          errorMessage: lastError,
        };
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : "Network error";
      if (attempt === maxAttempts) {
        return {
          providerMode: "META_WHATSAPP",
          status: "FAILED",
          attempts: attempt,
          errorMessage: lastError,
        };
      }
    }

    if (retryDelayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs * attempt));
    }
  }

  return {
    providerMode: "META_WHATSAPP",
    status: "FAILED",
    attempts: maxAttempts,
    errorMessage: lastError,
  };
}
