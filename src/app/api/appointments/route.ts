import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { requireRole } from "@/lib/permissions";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  bookAppointment,
  listAppointments,
} from "@/services/appointment.service";
import { createAppointmentSchema } from "@/validations/appointment";

export async function GET(request: Request) {
  try {
    const session = await requireRole(["ADMIN", "STAFF", "DOCTOR", "PATIENT"]);
    const { searchParams } = new URL(request.url);

    let doctorSlug = searchParams.get("doctorSlug") ?? undefined;
    let phone = searchParams.get("phone") ?? undefined;

    if (session?.user.role === "DOCTOR" && session.user.doctorSlug) {
      doctorSlug = session.user.doctorSlug;
    }
    if (session?.user.role === "PATIENT" && session.user.phone) {
      phone = session.user.phone;
    }

    const appointments = await listAppointments({
      doctorSlug,
      departmentSlug: searchParams.get("departmentSlug") ?? undefined,
      date: searchParams.get("date") ?? undefined,
      phone,
      query: searchParams.get("query") ?? undefined,
    });
    return NextResponse.json({ appointments });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const rate = checkRateLimit({
      key: `apt-book:${getClientIp(request)}`,
      limit: 20,
      windowMs: 60_000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many booking requests. Please wait a minute." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = createAppointmentSchema.parse(body);
    const appointment = await bookAppointment(parsed);
    return NextResponse.json({ appointment }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
