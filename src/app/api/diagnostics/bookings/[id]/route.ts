import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { ForbiddenError } from "@/lib/errors";
import { requireRole } from "@/lib/permissions";
import {
  deleteDiagnosticBooking,
  editDiagnosticBooking,
  updateDiagnosticBookingStatus,
} from "@/services/diagnostic.service";
import { updateDiagnosticBookingSchema } from "@/validations/diagnostic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireRole(["ADMIN", "STAFF", "PATIENT"]);
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateDiagnosticBookingSchema.parse(body);

    if (session?.user.role === "PATIENT" && parsed.status !== "CANCELLED") {
      throw new ForbiddenError(
        "Patients may only cancel their diagnostic bookings."
      );
    }

    if (
      parsed.patientName ||
      parsed.patientPhone ||
      parsed.patientEmail !== undefined ||
      parsed.bookingDate ||
      parsed.slotTime ||
      parsed.notes !== undefined
    ) {
      if (session?.user.role === "PATIENT") {
        throw new ForbiddenError(
          "Patients may only cancel their diagnostic bookings."
        );
      }
      const booking = await editDiagnosticBooking(id, parsed);
      return NextResponse.json({ booking });
    }

    const booking = await updateDiagnosticBookingStatus(id, parsed.status);
    return NextResponse.json({ booking });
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
    await deleteDiagnosticBooking(id);
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
