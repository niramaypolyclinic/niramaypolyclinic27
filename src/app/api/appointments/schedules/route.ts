import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { getActiveDoctors } from "@/services/public-catalog.service";
import {
  getDoctorSchedule,
  updateDoctorSchedule,
} from "@/services/appointment.service";
import { updateDoctorScheduleSchema } from "@/validations/appointment";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const doctorSlug = searchParams.get("doctorSlug")?.trim();

    if (doctorSlug) {
      const schedule = await getDoctorSchedule(doctorSlug);
      return NextResponse.json({ schedule });
    }

    const doctors = await getActiveDoctors();
    const schedules = await Promise.all(
      doctors.map((doc) => getDoctorSchedule(doc.slug))
    );
    return NextResponse.json({ schedules });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const parsed = updateDoctorScheduleSchema.parse(body);
    const schedule = await updateDoctorSchedule(parsed);
    return NextResponse.json({ schedule });
  } catch (error) {
    return handleApiError(error);
  }
}
