import { Suspense } from "react";
import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { AppointmentBookingWizard } from "@/components/appointments/appointment-booking-wizard";
import {
  getActiveDepartments,
  getActiveDoctors,
  getClinicSettings,
} from "@/services/public-catalog.service";

export const metadata: Metadata = {
  title: "Book Doctor Appointment",
  description:
    "Select a department, specialist doctor, date, and live available time slot at ClinicCare.",
};

export default async function BookAppointmentPage() {
  const [departments, doctors, settings] = await Promise.all([
    getActiveDepartments(),
    getActiveDoctors(),
    getClinicSettings(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="max-w-2xl space-y-3">
        <Badge variant="secondary" className="text-primary font-semibold">
          Live OPD Slot Booking ({settings.timezone})
        </Badge>
        <h1 className="text-3xl font-extrabold tracking-tight text-clinic-navy sm:text-4xl">
          Book a Doctor Appointment
        </h1>
        <p className="text-base text-muted-foreground">
          Choose your department, consultant, date, and open time slot. Already
          booked slots are automatically excluded with server-side conflict
          protection.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="rounded-2xl border border-border bg-white p-8 text-sm text-muted-foreground">
            Loading live doctor schedules...
          </div>
        }
      >
        <AppointmentBookingWizard
          departments={departments}
          doctors={doctors}
        />
      </Suspense>
    </div>
  );
}
