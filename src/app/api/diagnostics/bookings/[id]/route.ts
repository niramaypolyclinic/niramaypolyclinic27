import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { ForbiddenError } from "@/lib/errors";
import { requireRole } from "@/lib/permissions";
import { updateDiagnosticBookingStatus } from "@/services/diagnostic.service";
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

    const booking = await updateDiagnosticBookingStatus(id, parsed.status);
    return NextResponse.json({ booking });
  } catch (error) {
    return handleApiError(error);
  }
}
