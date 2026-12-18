import { isDatabaseConfigured } from "@/lib/db-mode";
import { sendClinicEmail, type EmailTemplatePayload } from "@/lib/email";
import { NotFoundError } from "@/lib/errors";
import { getOperationsStore, nextSequenceId } from "@/lib/operations-store";
import { prisma } from "@/lib/prisma";
import {
  sendWhatsAppTemplateMessage,
  type WhatsAppFetch,
} from "@/lib/whatsapp";
import type {
  AppointmentRecord,
  DiagnosticBookingRecord,
  NotificationConsentRecord,
  NotificationLogRecord,
  NotificationTemplateKey,
  PharmacyOrderRecord,
} from "@/types/operations";

export async function upsertNotificationConsent(input: {
  phone: string;
  email?: string;
  whatsappOptIn: boolean;
  emailOptIn?: boolean;
}): Promise<NotificationConsentRecord> {
  if (isDatabaseConfigured()) {
    const row = await prisma.notificationConsent.upsert({
      where: { phone: input.phone },
      update: {
        ...(input.email ? { email: input.email } : {}),
        whatsappOptIn: input.whatsappOptIn,
        ...(typeof input.emailOptIn === "boolean"
          ? { emailOptIn: input.emailOptIn }
          : {}),
      },
      create: {
        phone: input.phone,
        email: input.email ?? null,
        whatsappOptIn: input.whatsappOptIn,
        emailOptIn: input.emailOptIn ?? true,
      },
    });
    return {
      phone: row.phone,
      email: row.email ?? undefined,
      whatsappOptIn: row.whatsappOptIn,
      emailOptIn: row.emailOptIn,
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  const store = getOperationsStore();
  const existing = store.notificationConsents.get(input.phone);
  const record: NotificationConsentRecord = {
    phone: input.phone,
    email: input.email ?? existing?.email,
    whatsappOptIn: input.whatsappOptIn,
    emailOptIn: input.emailOptIn ?? existing?.emailOptIn ?? true,
    updatedAt: new Date().toISOString(),
  };
  store.notificationConsents.set(input.phone, record);
  return record;
}

export async function getNotificationConsent(
  phone: string
): Promise<NotificationConsentRecord | null> {
  if (isDatabaseConfigured()) {
    const row = await prisma.notificationConsent.findUnique({
      where: { phone },
    });
    if (!row) return null;
    return {
      phone: row.phone,
      email: row.email ?? undefined,
      whatsappOptIn: row.whatsappOptIn,
      emailOptIn: row.emailOptIn,
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  return getOperationsStore().notificationConsents.get(phone) ?? null;
}

async function recordNotificationLog(
  entry: Omit<NotificationLogRecord, "id" | "createdAt" | "updatedAt">
): Promise<NotificationLogRecord> {
  if (isDatabaseConfigured()) {
    const row = await prisma.notification.create({
      data: {
        channel: entry.channel,
        providerMode: entry.providerMode,
        templateKey: entry.templateKey,
        recipient: entry.recipient,
        recipientName: entry.recipientName,
        subject: entry.subject ?? null,
        messagePreview: entry.messagePreview,
        referenceCode: entry.referenceCode ?? null,
        status: entry.status,
        attempts: entry.attempts,
        errorMessage: entry.errorMessage ?? null,
      },
    });
    return {
      id: row.id,
      channel: row.channel,
      providerMode: row.providerMode as NotificationLogRecord["providerMode"],
      templateKey: row.templateKey as NotificationTemplateKey,
      recipient: row.recipient,
      recipientName: row.recipientName,
      subject: row.subject ?? undefined,
      messagePreview: row.messagePreview,
      referenceCode: row.referenceCode ?? undefined,
      status: row.status,
      attempts: row.attempts,
      errorMessage: row.errorMessage ?? undefined,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  const nowIso = new Date().toISOString();
  const log: NotificationLogRecord = {
    id: nextSequenceId("ntf"),
    ...entry,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  getOperationsStore().notifications.push(log);
  return log;
}

async function dispatchEventNotifications(
  params: {
    phone: string;
    email?: string;
    recipientName: string;
    whatsappOptIn: boolean;
    templateKey: NotificationTemplateKey;
    referenceCode: string;
    emailTemplate: EmailTemplatePayload;
    whatsappParams: string[];
    whatsappPreview: string;
  },
  options?: { whatsappFetchImpl?: WhatsAppFetch }
): Promise<NotificationLogRecord[]> {
  const logs: NotificationLogRecord[] = [];
  const storedConsent = await getNotificationConsent(params.phone);
  const effectiveWhatsappOptIn =
    storedConsent !== null ? storedConsent.whatsappOptIn : params.whatsappOptIn;
  const effectiveEmailOptIn = storedConsent?.emailOptIn ?? true;

  if (params.email && effectiveEmailOptIn) {
    const emailResult = await sendClinicEmail({
      to: params.email,
      template: params.emailTemplate,
    });
    logs.push(
      await recordNotificationLog({
        channel: "EMAIL",
        providerMode: emailResult.providerMode,
        templateKey: params.templateKey,
        recipient: params.email,
        recipientName: params.recipientName,
        subject: emailResult.subject,
        messagePreview: emailResult.preview,
        referenceCode: params.referenceCode,
        status: emailResult.status,
        attempts: 1,
        errorMessage: emailResult.errorMessage,
      })
    );
  }

  if (!effectiveWhatsappOptIn) {
    logs.push(
      await recordNotificationLog({
        channel: "WHATSAPP",
        providerMode: "TEST_MODE",
        templateKey: params.templateKey,
        recipient: params.phone,
        recipientName: params.recipientName,
        messagePreview: params.whatsappPreview,
        referenceCode: params.referenceCode,
        status: "SKIPPED_NO_CONSENT",
        attempts: 0,
      })
    );
  } else {
    const waResult = await sendWhatsAppTemplateMessage(
      {
        toPhone: params.phone,
        templateKey: params.templateKey,
        parameters: params.whatsappParams,
        previewText: params.whatsappPreview,
      },
      { fetchImpl: options?.whatsappFetchImpl }
    );
    logs.push(
      await recordNotificationLog({
        channel: "WHATSAPP",
        providerMode: waResult.providerMode,
        templateKey: params.templateKey,
        recipient: params.phone,
        recipientName: params.recipientName,
        messagePreview: params.whatsappPreview,
        referenceCode: params.referenceCode,
        status: waResult.status,
        attempts: waResult.attempts,
        errorMessage: waResult.errorMessage,
      })
    );
  }

  return logs;
}

export async function notifyAppointmentEvent(
  appointment: AppointmentRecord,
  event: "CONFIRMATION" | "CANCELLATION" | "REMINDER",
  options?: { whatsappFetchImpl?: WhatsAppFetch }
) {
  const templateMap: Record<
    typeof event,
    { key: NotificationTemplateKey; headline: string; summary: string }
  > = {
    CONFIRMATION: {
      key: "APPOINTMENT_CONFIRMATION",
      headline: "Doctor Appointment Confirmed",
      summary: `Your appointment with ${appointment.doctorName} is confirmed.`,
    },
    CANCELLATION: {
      key: "APPOINTMENT_CANCELLATION",
      headline: "Doctor Appointment Cancelled",
      summary: `Your appointment (${appointment.bookingCode}) has been cancelled.`,
    },
    REMINDER: {
      key: "APPOINTMENT_REMINDER",
      headline: "Upcoming Appointment Reminder",
      summary: `Reminder for your upcoming consultation with ${appointment.doctorName}.`,
    },
  };

  const meta = templateMap[event];
  const preview = `${meta.headline}: ${appointment.bookingCode} with ${appointment.doctorName} on ${appointment.appointmentDate} at ${appointment.slotLabel} (IST).`;

  return dispatchEventNotifications(
    {
      phone: appointment.patientPhone,
      email: appointment.patientEmail,
      recipientName: appointment.patientName,
      whatsappOptIn: appointment.whatsappOptIn,
      templateKey: meta.key,
      referenceCode: appointment.bookingCode,
      emailTemplate: {
        templateKey: meta.key,
        recipientName: appointment.patientName,
        referenceCode: appointment.bookingCode,
        headline: meta.headline,
        summary: meta.summary,
        details: [
          { label: "Booking Code", value: appointment.bookingCode },
          { label: "Doctor", value: appointment.doctorName },
          { label: "Department", value: appointment.departmentName },
          {
            label: "Date & Slot",
            value: `${appointment.appointmentDate} at ${appointment.slotLabel}`,
          },
          { label: "Status", value: appointment.status },
        ],
      },
      whatsappParams: [
        appointment.patientName,
        appointment.doctorName,
        appointment.appointmentDate,
        appointment.slotLabel,
        appointment.bookingCode,
      ],
      whatsappPreview: preview,
    },
    options
  );
}

export async function notifyDiagnosticBookingConfirmation(
  booking: DiagnosticBookingRecord
) {
  const preview = `Diagnostic Booking Confirmed (${booking.bookingCode}): ${booking.serviceName} on ${booking.bookingDate} at ${booking.slotLabel}.`;

  return dispatchEventNotifications({
    phone: booking.patientPhone,
    email: booking.patientEmail,
    recipientName: booking.patientName,
    whatsappOptIn: true,
    templateKey: "DIAGNOSTIC_CONFIRMATION",
    referenceCode: booking.bookingCode,
    emailTemplate: {
      templateKey: "DIAGNOSTIC_CONFIRMATION",
      recipientName: booking.patientName,
      referenceCode: booking.bookingCode,
      headline: "Diagnostic Test Booking Confirmed",
      summary: `Your ${
        booking.category === "X_RAY" ? "Digital X-Ray" : "Blood Test"
      } booking is scheduled.`,
      details: [
        { label: "Booking Code", value: booking.bookingCode },
        { label: "Service", value: booking.serviceName },
        {
          label: "Date & Slot",
          value: `${booking.bookingDate} at ${booking.slotLabel}`,
        },
        { label: "Fee (Pay at Clinic)", value: `₹${booking.priceSnapshot}` },
      ],
    },
    whatsappParams: [
      booking.patientName,
      booking.serviceName,
      booking.bookingDate,
      booking.slotLabel,
      booking.bookingCode,
    ],
    whatsappPreview: preview,
  });
}

export async function notifyPharmacyOrderEvent(
  order: PharmacyOrderRecord,
  event: "CONFIRMATION" | "UPDATE"
) {
  const isConfirmation = event === "CONFIRMATION";
  const templateKey: NotificationTemplateKey = isConfirmation
    ? "PHARMACY_ORDER_CONFIRMATION"
    : "PHARMACY_ORDER_UPDATE";
  const headline = isConfirmation
    ? "Pharmacy COD Order Received"
    : `Pharmacy Order Update: ${order.orderStatus}`;
  const summary = isConfirmation
    ? `Thank you for your Cash on Delivery order (${order.orderNumber}).`
    : `Your pharmacy order (${order.orderNumber}) status is now ${order.orderStatus}.`;

  return dispatchEventNotifications({
    phone: order.customerPhone,
    email: order.customerEmail,
    recipientName: order.customerName,
    whatsappOptIn: true,
    templateKey,
    referenceCode: order.orderNumber,
    emailTemplate: {
      templateKey,
      recipientName: order.customerName,
      referenceCode: order.orderNumber,
      headline,
      summary,
      details: [
        { label: "Order Number", value: order.orderNumber },
        { label: "Order Status", value: order.orderStatus },
        { label: "Payment Method", value: `COD (${order.paymentStatus})` },
        { label: "Rx Status", value: order.prescriptionStatus },
        { label: "Total COD Amount", value: `₹${order.totalAmount}` },
      ],
    },
    whatsappParams: [
      order.customerName,
      order.orderNumber,
      order.orderStatus,
      `₹${order.totalAmount}`,
    ],
    whatsappPreview: `${headline} — ${order.orderNumber} (${order.orderStatus}), Total ₹${order.totalAmount} COD.`,
  });
}

export async function listNotifications(filters?: {
  channel?: "EMAIL" | "WHATSAPP";
  status?: NotificationLogRecord["status"];
  phone?: string;
}): Promise<NotificationLogRecord[]> {
  if (isDatabaseConfigured()) {
    const rows = await prisma.notification.findMany({
      where: {
        ...(filters?.channel ? { channel: filters.channel } : {}),
        ...(filters?.status ? { status: filters.status } : {}),
        ...(filters?.phone ? { recipient: filters.phone } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return rows.map((row) => ({
      id: row.id,
      channel: row.channel,
      providerMode: row.providerMode as NotificationLogRecord["providerMode"],
      templateKey: row.templateKey as NotificationTemplateKey,
      recipient: row.recipient,
      recipientName: row.recipientName,
      subject: row.subject ?? undefined,
      messagePreview: row.messagePreview,
      referenceCode: row.referenceCode ?? undefined,
      status: row.status,
      attempts: row.attempts,
      errorMessage: row.errorMessage ?? undefined,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }));
  }

  const store = getOperationsStore();
  return [...store.notifications]
    .reverse()
    .filter((n) => {
      if (filters?.channel && n.channel !== filters.channel) return false;
      if (filters?.status && n.status !== filters.status) return false;
      if (filters?.phone && n.recipient !== filters.phone) return false;
      return true;
    });
}

export async function sendAppointmentReminder(appointmentId: string) {
  if (isDatabaseConfigured()) {
    const row = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: { doctor: true, department: true },
    });
    if (!row) throw new NotFoundError("Appointment not found.");
    return notifyAppointmentEvent(
      {
        id: row.id,
        bookingCode: row.bookingCode,
        departmentSlug: row.department.slug,
        departmentName: row.department.name,
        doctorId: row.doctorId,
        doctorSlug: row.doctor.slug,
        doctorName: row.doctor.fullName,
        consultationFee: Number(row.consultationFeeSnapshot),
        appointmentDate: row.appointmentDate,
        slotTime: row.slotTime,
        slotLabel: row.slotLabel,
        patientName: row.patientName,
        patientPhone: row.patientPhone,
        patientEmail: row.patientEmail ?? undefined,
        patientAge: row.patientAge,
        patientGender: row.patientGender,
        reason: row.reason ?? undefined,
        whatsappOptIn: row.whatsappOptIn,
        status: row.status,
        cancellationReason: row.cancellationReason ?? undefined,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      },
      "REMINDER"
    );
  }

  const apt = getOperationsStore().appointments.get(appointmentId);
  if (!apt) {
    throw new NotFoundError("Appointment not found.");
  }
  return notifyAppointmentEvent(apt, "REMINDER");
}

export async function retryFailedNotification(
  notificationId: string,
  options?: { whatsappFetchImpl?: WhatsAppFetch }
): Promise<NotificationLogRecord> {
  const store = getOperationsStore();
  const idx = store.notifications.findIndex((n) => n.id === notificationId);
  if (idx === -1) {
    throw new NotFoundError("Notification record not found.");
  }

  const existing = store.notifications[idx];
  if (existing.channel === "WHATSAPP") {
    const res = await sendWhatsAppTemplateMessage(
      {
        toPhone: existing.recipient,
        templateKey: existing.templateKey,
        parameters: [existing.recipientName, existing.referenceCode ?? ""],
        previewText: existing.messagePreview,
      },
      { fetchImpl: options?.whatsappFetchImpl }
    );
    const updated: NotificationLogRecord = {
      ...existing,
      providerMode: res.providerMode,
      status: res.status,
      attempts: existing.attempts + res.attempts,
      errorMessage: res.errorMessage,
      updatedAt: new Date().toISOString(),
    };
    store.notifications[idx] = updated;
    return updated;
  }

  const emailRes = await sendClinicEmail({
    to: existing.recipient,
    template: {
      templateKey: existing.templateKey,
      recipientName: existing.recipientName,
      referenceCode: existing.referenceCode ?? "N/A",
      headline: existing.subject ?? "ClinicCare Notification",
      summary: existing.messagePreview,
      details: [{ label: "Reference", value: existing.referenceCode ?? "N/A" }],
    },
  });

  const updated: NotificationLogRecord = {
    ...existing,
    providerMode: emailRes.providerMode,
    status: emailRes.status,
    attempts: existing.attempts + 1,
    errorMessage: emailRes.errorMessage,
    updatedAt: new Date().toISOString(),
  };
  store.notifications[idx] = updated;
  return updated;
}

export function getNotificationProviderStatus() {
  return {
    emailConfigured: Boolean(process.env.RESEND_API_KEY?.trim()),
    emailProvider: process.env.RESEND_API_KEY?.trim() ? "RESEND" : "TEST_MODE",
    whatsappConfigured: Boolean(
      process.env.WHATSAPP_ACCESS_TOKEN?.trim() &&
        process.env.WHATSAPP_PHONE_NUMBER_ID?.trim()
    ),
    whatsappProvider:
      process.env.WHATSAPP_ACCESS_TOKEN?.trim() &&
      process.env.WHATSAPP_PHONE_NUMBER_ID?.trim()
        ? "META_WHATSAPP"
        : "TEST_MODE",
  };
}
