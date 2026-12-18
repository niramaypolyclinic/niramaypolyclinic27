import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import {
  bookAppointment,
  listAppointments,
} from "@/services/appointment.service";
import { createAppointmentSchema } from "@/validations/appointment";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const appointments = await listAppointments({
      doctorSlug: searchParams.get("doctorSlug") ?? undefined,
      departmentSlug: searchParams.get("departmentSlug") ?? undefined,
      date: searchParams.get("date") ?? undefined,
      phone: searchParams.get("phone") ?? undefined,
      query: searchParams.get("query") ?? undefined,
    });
    return NextResponse.json({ appointments });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = createAppointmentSchema.parse(body);
    const appointment = await bookAppointment(parsed);
    return NextResponse.json({ appointment }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
