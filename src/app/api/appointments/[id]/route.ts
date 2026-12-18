import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import {
  cancelAppointment,
  rescheduleAppointment,
  updateAppointmentStatus,
} from "@/services/appointment.service";
import { updateAppointmentActionSchema } from "@/validations/appointment";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateAppointmentActionSchema.parse(body);

    if (parsed.action === "CANCEL") {
      const appointment = await cancelAppointment(id, {
        reason: parsed.reason,
        bypassPolicy: parsed.bypassPolicy,
      });
      return NextResponse.json({ appointment });
    }

    if (parsed.action === "RESCHEDULE") {
      const appointment = await rescheduleAppointment(
        id,
        parsed.appointmentDate,
        parsed.slotTime
      );
      return NextResponse.json({ appointment });
    }

    const appointment = await updateAppointmentStatus(id, parsed.status);
    return NextResponse.json({ appointment });
  } catch (error) {
    return handleApiError(error);
  }
}
