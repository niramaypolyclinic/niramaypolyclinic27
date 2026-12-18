import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { auth } from "@/lib/auth";
import { requireRole } from "@/lib/permissions";
import {
  bookDiagnosticService,
  listDiagnosticBookings,
} from "@/services/diagnostic.service";
import type { DiagnosticCategoryType } from "@/types/public";
import { createDiagnosticBookingSchema } from "@/validations/diagnostic";

export async function GET(request: Request) {
  try {
    const session = await requireRole(["ADMIN", "STAFF", "PATIENT"]);
    const { searchParams } = new URL(request.url);
    const cat = searchParams.get("category");
    const category =
      cat === "X_RAY" || cat === "BLOOD_TEST"
        ? (cat as DiagnosticCategoryType)
        : undefined;

    const isPatient = session?.user.role === "PATIENT";
    const phone =
      isPatient && session.user.phone
        ? session.user.phone
        : searchParams.get("phone") ?? undefined;

    const bookings = await listDiagnosticBookings({
      category,
      serviceSlug: searchParams.get("serviceSlug") ?? undefined,
      query: searchParams.get("query") ?? undefined,
      patientId: isPatient ? session.user.patientId ?? undefined : undefined,
      phone,
      email: isPatient ? session.user.email ?? undefined : undefined,
    });
    return NextResponse.json({ bookings });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth().catch(() => null);
    const body = await request.json();
    const parsed = createDiagnosticBookingSchema.parse(body);
    const booking = await bookDiagnosticService({
      ...parsed,
      patientId: session?.user?.patientId ?? undefined,
    });
    return NextResponse.json({ booking }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
