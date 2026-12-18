import { Suspense } from "react";
import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { DiagnosticBookingWizard } from "@/components/diagnostics/diagnostic-booking-wizard";
import { getDiagnosticServices } from "@/services/public-catalog.service";

export const metadata: Metadata = {
  title: "Book Diagnostic Test (X-Ray & Blood Tests)",
  description:
    "Schedule digital X-ray imaging or blood pathology tests at ClinicCare with transparent pricing and preparation guidance.",
};

export default async function DiagnosticBookPage() {
  const services = await getDiagnosticServices();

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="max-w-2xl space-y-3">
        <Badge variant="secondary" className="text-primary font-semibold">
          Diagnostic Scheduling (Asia/Kolkata)
        </Badge>
        <h1 className="text-3xl font-extrabold tracking-tight text-clinic-navy sm:text-4xl">
          Book X-Ray or Blood Test
        </h1>
        <p className="text-base text-muted-foreground">
          Diagnostic bookings are managed separately from doctor consultations.
          Select your test, review preparation guidelines, and reserve a slot.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="rounded-2xl border border-border bg-white p-8 text-sm text-muted-foreground">
            Loading diagnostic booking scheduler...
          </div>
        }
      >
        <DiagnosticBookingWizard services={services} />
      </Suspense>
    </div>
  );
}
