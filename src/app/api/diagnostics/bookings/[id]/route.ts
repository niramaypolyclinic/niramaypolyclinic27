import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { updateDiagnosticBookingStatus } from "@/services/diagnostic.service";
import { updateDiagnosticBookingSchema } from "@/validations/diagnostic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateDiagnosticBookingSchema.parse(body);
    const booking = await updateDiagnosticBookingStatus(id, parsed.status);
    return NextResponse.json({ booking });
  } catch (error) {
    return handleApiError(error);
  }
}
