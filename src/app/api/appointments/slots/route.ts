import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { getAvailableSlots } from "@/services/appointment.service";
import { dateStringSchema } from "@/validations/appointment";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const doctorSlug = searchParams.get("doctorSlug")?.trim() ?? "";
    const date = searchParams.get("date")?.trim() ?? "";

    if (!doctorSlug) {
      return NextResponse.json(
        { error: "doctorSlug query parameter is required." },
        { status: 400 }
      );
    }

    const parsedDate = dateStringSchema.parse(date);
    const result = await getAvailableSlots(doctorSlug, parsedDate);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
