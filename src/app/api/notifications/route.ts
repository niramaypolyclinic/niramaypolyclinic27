import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { ForbiddenError } from "@/lib/errors";
import { requireRole } from "@/lib/permissions";
import {
  getNotificationConsent,
  getNotificationProviderStatus,
  listNotifications,
  retryFailedNotification,
  sendAppointmentReminder,
  upsertNotificationConsent,
} from "@/services/notification.service";

export async function GET(request: Request) {
  try {
    const session = await requireRole(["ADMIN", "STAFF", "PATIENT"]);
    const { searchParams } = new URL(request.url);
    const channelParam = searchParams.get("channel");
    const channel =
      channelParam === "EMAIL" || channelParam === "WHATSAPP"
        ? channelParam
        : undefined;
    const phone =
      session?.user.role === "PATIENT" && session.user.phone
        ? session.user.phone
        : searchParams.get("phone")?.trim() || undefined;

    const [logs, consent] = await Promise.all([
      listNotifications({ channel, phone }),
      phone ? getNotificationConsent(phone) : Promise.resolve(null),
    ]);

    return NextResponse.json({
      providerStatus: getNotificationProviderStatus(),
      notifications: logs,
      consent,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireRole(["ADMIN", "STAFF", "PATIENT"]);
    const body = await request.json();

    if (
      session?.user.role === "PATIENT" &&
      body?.action !== "UPDATE_CONSENT"
    ) {
      throw new ForbiddenError(
        "Patients may only update their own notification consent."
      );
    }

    if (body?.action === "REMINDER" && typeof body.appointmentId === "string") {
      const logs = await sendAppointmentReminder(body.appointmentId);
      return NextResponse.json({ logs });
    }

    if (body?.action === "RETRY" && typeof body.notificationId === "string") {
      const notification = await retryFailedNotification(body.notificationId);
      return NextResponse.json({ notification });
    }

    if (body?.action === "UPDATE_CONSENT" && typeof body.phone === "string") {
      const consent = await upsertNotificationConsent({
        phone: body.phone,
        email: body.email,
        whatsappOptIn: Boolean(body.whatsappOptIn),
        emailOptIn: body.emailOptIn !== false,
      });
      return NextResponse.json({ consent });
    }

    return NextResponse.json(
      { error: "Unsupported notification action." },
      { status: 400 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
