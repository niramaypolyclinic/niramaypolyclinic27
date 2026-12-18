import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import {
  bookDiagnosticService,
  listDiagnosticBookings,
} from "@/services/diagnostic.service";
import type { DiagnosticCategoryType } from "@/types/public";
import { createDiagnosticBookingSchema } from "@/validations/diagnostic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const cat = searchParams.get("category");
    const category =
      cat === "X_RAY" || cat === "BLOOD_TEST"
        ? (cat as DiagnosticCategoryType)
        : undefined;

    const bookings = await listDiagnosticBookings({
      category,
      serviceSlug: searchParams.get("serviceSlug") ?? undefined,
      query: searchParams.get("query") ?? undefined,
      phone: searchParams.get("phone") ?? undefined,
    });
    return NextResponse.json({ bookings });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = createDiagnosticBookingSchema.parse(body);
    const booking = await bookDiagnosticService(parsed);
    return NextResponse.json({ booking }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
