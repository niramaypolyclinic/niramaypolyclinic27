import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { auth } from "@/lib/auth";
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
    const isPatient = session?.user.role === "PATIENT";
    if (isPatient && session.user.phone) {
      phone = session.user.phone;
    }

    const appointments = await listAppointments({
      doctorSlug,
      departmentSlug: searchParams.get("departmentSlug") ?? undefined,
      date: searchParams.get("date") ?? undefined,
      patientId: isPatient ? session.user.patientId ?? undefined : undefined,
      phone,
      email: isPatient ? session.user.email ?? undefined : undefined,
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

    const session = await auth().catch(() => null);
    const body = await request.json();
    const parsed = createAppointmentSchema.parse(body);
    const appointment = await bookAppointment({
      ...parsed,
      patientId: session?.user?.patientId ?? undefined,
    });
    return NextResponse.json({ appointment }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
