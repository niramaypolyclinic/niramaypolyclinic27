import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { ForbiddenError } from "@/lib/errors";
import { requireRole } from "@/lib/permissions";
import {
  cancelAppointment,
  deleteAppointment,
  editAppointment,
  rescheduleAppointment,
  updateAppointmentStatus,
} from "@/services/appointment.service";
import { updateAppointmentActionSchema } from "@/validations/appointment";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireRole(["ADMIN", "STAFF", "DOCTOR", "PATIENT"]);
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateAppointmentActionSchema.parse(body);

    if (session?.user.role === "PATIENT" && parsed.action !== "CANCEL") {
      throw new ForbiddenError("Patients may only cancel their appointments.");
    }
    if (
      session?.user.role === "DOCTOR" &&
      (parsed.action === "RESCHEDULE" ||
        (parsed.action === "STATUS" &&
          parsed.status !== "COMPLETED" &&
          parsed.status !== "NO_SHOW"))
    ) {
      throw new ForbiddenError(
        "Doctors may only mark consultations Completed or No-Show."
      );
    }

    if (parsed.action === "CANCEL") {
      const canBypass =
        !session ||
        session.user.role === "ADMIN" ||
        session.user.role === "STAFF";
      const appointment = await cancelAppointment(id, {
        reason: parsed.reason,
        bypassPolicy: canBypass ? parsed.bypassPolicy : false,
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

    if (parsed.action === "EDIT") {
      if (session?.user.role === "PATIENT" || session?.user.role === "DOCTOR") {
        throw new ForbiddenError("Only clinic administrators and staff may edit full appointment details.");
      }
      const appointment = await editAppointment(id, parsed);
      return NextResponse.json({ appointment });
    }

    const appointment = await updateAppointmentStatus(id, parsed.status);
    return NextResponse.json({ appointment });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole(["ADMIN", "STAFF"]);
    const { id } = await context.params;
    await deleteAppointment(id);
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
