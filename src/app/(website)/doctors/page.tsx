import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { DoctorsDirectory } from "@/components/website/doctors-directory";
import {
  getActiveDepartments,
  getActiveDoctors,
} from "@/services/public-catalog.service";

export const metadata: Metadata = {
  title: "Our Doctors",
  description:
    "Browse ClinicCare's specialist doctors, qualifications, consultation fees, and weekly OPD schedules.",
};

export default async function DoctorsPage() {
  const [doctors, departments] = await Promise.all([
    getActiveDoctors(),
    getActiveDepartments(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="max-w-2xl space-y-3">
        <Badge variant="secondary" className="text-primary font-semibold">
          Specialist Medical Team
        </Badge>
        <h1 className="text-3xl font-extrabold tracking-tight text-clinic-navy sm:text-4xl">
          Our Doctors & Consultants
        </h1>
        <p className="text-base text-muted-foreground">
          Review each physician&apos;s qualifications, department, working hours,
          and consultation fee before booking your slot.
        </p>
      </div>

      <DoctorsDirectory doctors={doctors} departments={departments} />
    </div>
  );
}
