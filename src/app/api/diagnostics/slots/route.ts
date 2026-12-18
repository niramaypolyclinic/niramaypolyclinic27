import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { getDiagnosticSlots } from "@/services/diagnostic.service";
import { dateStringSchema } from "@/validations/appointment";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const serviceSlug = searchParams.get("serviceSlug")?.trim() ?? "";
    const date = searchParams.get("date")?.trim() ?? "";

    if (!serviceSlug) {
      return NextResponse.json(
        { error: "serviceSlug query parameter is required." },
        { status: 400 }
      );
    }

    const parsedDate = dateStringSchema.parse(date);
    const result = await getDiagnosticSlots(serviceSlug, parsedDate);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
