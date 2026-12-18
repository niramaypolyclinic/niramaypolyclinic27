import { Resend } from "resend";
import type { NotificationTemplateKey } from "@/types/operations";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export interface EmailTemplatePayload {
  templateKey: NotificationTemplateKey;
  recipientName: string;
  referenceCode: string;
  headline: string;
  summary: string;
  details: { label: string; value: string }[];
}

export function renderClinicEmail(payload: EmailTemplatePayload): {
  subject: string;
  html: string;
  text: string;
} {
  const subject = `[Niramay Polyclinic] ${payload.headline} (${payload.referenceCode})`;
  const safeName = escapeHtml(payload.recipientName);
  const safeHeadline = escapeHtml(payload.headline);
  const safeSummary = escapeHtml(payload.summary);

  const detailRows = payload.details
    .map(
      (d) =>
        `<tr><td style="padding:6px 10px;color:#526877;font-size:13px;">${escapeHtml(
          d.label
        )}</td><td style="padding:6px 10px;color:#183344;font-weight:600;font-size:13px;">${escapeHtml(
          d.value
        )}</td></tr>`
    )
    .join("");

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;border:1px solid #d9e6ec;border-radius:12px;overflow:hidden;background:#ffffff;">
      <div style="background:#147D92;color:#ffffff;padding:18px 22px;">
        <h2 style="margin:0;font-size:18px;">Niramay Polyclinic — Multi-Speciality OPD, Diagnostics & Pharmacy</h2>
      </div>
      <div style="padding:20px 22px;color:#183344;">
        <p style="margin:0 0 10px;">Hello ${safeName},</p>
        <h3 style="margin:0 0 8px;color:#147D92;">${safeHeadline}</h3>
        <p style="margin:0 0 14px;color:#526877;font-size:14px;">${safeSummary}</p>
        <table style="width:100%;border-collapse:collapse;background:#f7fafc;border-radius:8px;">
          ${detailRows}
        </table>
        <p style="margin:16px 0 0;font-size:12px;color:#526877;">
          Tumni Kawahagi Bazar, South Salmara, Assam – 783127 | Helpline: +91 8761835091 (24×7 Emergency). Timings in Asia/Kolkata (IST).
        </p>
      </div>
    </div>
  `.trim();

  const text = [
    `Hello ${payload.recipientName},`,
    `${payload.headline} (${payload.referenceCode})`,
    payload.summary,
    ...payload.details.map((d) => `- ${d.label}: ${d.value}`),
  ].join("\n");

  return { subject, html, text };
}

export async function sendClinicEmail(params: {
  to: string;
  template: EmailTemplatePayload;
}): Promise<{
  providerMode: "RESEND" | "TEST_MODE";
  status: "SENT" | "TEST_MODE_LOGGED" | "FAILED";
  subject: string;
  preview: string;
  errorMessage?: string;
}> {
  const { subject, html, text } = renderClinicEmail(params.template);
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromAddress =
    process.env.EMAIL_FROM?.trim() || "Niramay Polyclinic <noreply@niramaypolyclinic.in>";

  if (!apiKey) {
    return {
      providerMode: "TEST_MODE",
      status: "TEST_MODE_LOGGED",
      subject,
      preview: text,
    };
  }

  try {
    const resend = new Resend(apiKey);
    const result = await resend.emails.send({
      from: fromAddress,
      to: params.to,
      subject,
      html,
      text,
    });

    if (result.error) {
      return {
        providerMode: "RESEND",
        status: "FAILED",
        subject,
        preview: text,
        errorMessage: result.error.message,
      };
    }

    return {
      providerMode: "RESEND",
      status: "SENT",
      subject,
      preview: text,
    };
  } catch (err) {
    return {
      providerMode: "RESEND",
      status: "FAILED",
      subject,
      preview: text,
      errorMessage: err instanceof Error ? err.message : "Email send failed.",
    };
  }
}
