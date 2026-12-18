import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { renderClinicEmail } from "../src/lib/email";
import { resetOperationsStore } from "../src/lib/operations-store";
import { addDaysIST, getDayOfWeekIST, getTodayIST } from "../src/lib/timezone";
import { sendWhatsAppTemplateMessage } from "../src/lib/whatsapp";
import { bookAppointment } from "../src/services/appointment.service";
import {
  listNotifications,
  notifyAppointmentEvent,
  retryFailedNotification,
  upsertNotificationConsent,
} from "../src/services/notification.service";

function findNextWorkingDate(): string {
  const today = getTodayIST();
  for (let i = 2; i < 15; i++) {
    const d = addDaysIST(today, i);
    if (getDayOfWeekIST(d) !== 0) return d;
  }
  throw new Error("No working day found");
}

describe("Phase 7 Email & WhatsApp notification system", () => {
  beforeEach(() => {
    resetOperationsStore();
    delete process.env.RESEND_API_KEY;
    delete process.env.WHATSAPP_ACCESS_TOKEN;
    delete process.env.WHATSAPP_PHONE_NUMBER_ID;
  });

  it("escapes HTML in email templates and logs TEST_MODE when credentials are unset", async () => {
    const rendered = renderClinicEmail({
      templateKey: "APPOINTMENT_CONFIRMATION",
      recipientName: "<script>alert(1)</script>",
      referenceCode: "APT-9001",
      headline: "Confirmed",
      summary: "Visit confirmed",
      details: [{ label: "Doctor", value: "Dr. Rahul Sharma" }],
    });
    assert.equal(rendered.html.includes("<script>"), false);
    assert.ok(rendered.html.includes("&lt;script&gt;"));

    const date = findNextWorkingDate();
    const apt = await bookAppointment({
      doctorSlug: "dr-rahul-sharma",
      appointmentDate: date,
      slotTime: "10:15",
      patientName: "Test Mode Patient",
      patientPhone: "9830011223",
      patientEmail: "testmode@example.com",
      patientAge: 30,
      patientGender: "FEMALE",
      whatsappOptIn: true,
    });

    const logs = await listNotifications();
    const aptLogs = logs.filter((l) => l.referenceCode === apt.bookingCode);
    assert.equal(aptLogs.length, 2);
    assert.ok(aptLogs.every((l) => l.status === "TEST_MODE_LOGGED"));
  });

  it("respects WhatsApp opt-out consent", async () => {
    await upsertNotificationConsent({
      phone: "9830088990",
      email: "optout@example.com",
      whatsappOptIn: false,
    });

    const date = findNextWorkingDate();
    await bookAppointment({
      doctorSlug: "dr-rahul-sharma",
      appointmentDate: date,
      slotTime: "10:30",
      patientName: "Opt Out Patient",
      patientPhone: "9830088990",
      patientEmail: "optout@example.com",
      patientAge: 45,
      patientGender: "MALE",
      whatsappOptIn: false,
    });

    const logs = await listNotifications({ channel: "WHATSAPP" });
    assert.equal(logs[0]?.status, "SKIPPED_NO_CONSENT");
  });

  it("retries transient WhatsApp API failures and supports manual retry on failed logs", async () => {
    process.env.WHATSAPP_ACCESS_TOKEN = "test-token";
    process.env.WHATSAPP_PHONE_NUMBER_ID = "123456";

    let callCount = 0;
    const flakyFetch: typeof fetch = async () => {
      callCount += 1;
      if (callCount === 1) {
        return new Response("Temporary outage", { status: 503 });
      }
      return new Response(JSON.stringify({ messages: [{ id: "wamid.1" }] }), {
        status: 200,
      });
    };

    const retrySuccess = await sendWhatsAppTemplateMessage(
      {
        toPhone: "9830012345",
        templateKey: "APPOINTMENT_CONFIRMATION",
        parameters: ["Patient", "APT-1"],
        previewText: "Confirmed",
      },
      { fetchImpl: flakyFetch, maxAttempts: 2, retryDelayMs: 1 }
    );
    assert.equal(retrySuccess.status, "SENT");
    assert.equal(retrySuccess.attempts, 2);

    // Persistent failure logs FAILED and can be retried cleanly
    const alwaysFailFetch: typeof fetch = async () =>
      new Response("Gateway down", { status: 500 });

    const date = findNextWorkingDate();
    const apt = await bookAppointment({
      doctorSlug: "dr-rahul-sharma",
      appointmentDate: date,
      slotTime: "10:45",
      patientName: "Retry Patient",
      patientPhone: "9830044556",
      patientAge: 29,
      patientGender: "FEMALE",
      whatsappOptIn: true,
    });
    // Trigger notification explicitly with failing fetch
    const logs = await notifyAppointmentEvent(apt, "REMINDER", {
      whatsappFetchImpl: alwaysFailFetch,
    });
    const failedWa = logs.find((l) => l.channel === "WHATSAPP")!;
    assert.equal(failedWa.status, "FAILED");

    const recovered = await retryFailedNotification(failedWa.id, {
      whatsappFetchImpl: async () =>
        new Response(JSON.stringify({ ok: true }), { status: 200 }),
    });
    assert.equal(recovered.status, "SENT");
  });
});
