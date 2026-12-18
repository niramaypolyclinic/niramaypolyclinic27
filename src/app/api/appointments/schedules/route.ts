import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { ForbiddenError } from "@/lib/errors";
import { requireRole } from "@/lib/permissions";
import { getActiveDoctors } from "@/services/public-catalog.service";
import {
  getDoctorSchedule,
  updateDoctorSchedule,
} from "@/services/appointment.service";
import { updateDoctorScheduleSchema } from "@/validations/appointment";

export async function GET(request: Request) {
  try {
    const session = await requireRole(["ADMIN", "STAFF", "DOCTOR"]);
    const { searchParams } = new URL(request.url);
    const doctorSlug =
      session?.user.role === "DOCTOR" && session.user.doctorSlug
        ? session.user.doctorSlug
        : searchParams.get("doctorSlug")?.trim();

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
    const session = await requireRole(["ADMIN", "STAFF", "DOCTOR"]);
    const body = await request.json();
    const parsed = updateDoctorScheduleSchema.parse(body);
    if (
      session?.user.role === "DOCTOR" &&
      session.user.doctorSlug &&
      parsed.doctorSlug !== session.user.doctorSlug
    ) {
      throw new ForbiddenError("Doctors may only modify their own schedule.");
    }
    const schedule = await updateDoctorSchedule(parsed);
    return NextResponse.json({ schedule });
  } catch (error) {
    return handleApiError(error);
  }
}
