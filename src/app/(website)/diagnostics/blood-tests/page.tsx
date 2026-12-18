import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, FlaskConical, Info } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { DiagnosticCard } from "@/components/website/diagnostic-card";
import { getDiagnosticServices } from "@/services/public-catalog.service";

export const metadata: Metadata = {
  title: "Blood Tests & Pathology Panels",
  description:
    "Book CBC, Blood Sugar, HbA1c, Lipid Profile, Thyroid Profile, Liver & Kidney Function blood tests at ClinicCare.",
};

export default async function BloodTestsPage() {
  const bloodTests = await getDiagnosticServices("BLOOD_TEST");

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <Link
        href="/diagnostics"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Diagnostics
      </Link>

      <div className="max-w-2xl space-y-3">
        <Badge variant="secondary" className="text-primary font-semibold">
          <FlaskConical className="mr-1.5 h-3.5 w-3.5" />
          Pathology Laboratory
        </Badge>
        <h1 className="text-3xl font-extrabold tracking-tight text-clinic-navy sm:text-4xl">
          Blood Test Services
        </h1>
        <p className="text-base text-muted-foreground">
          Morning fasting sample collection starts at 7:30 AM (Mon–Sat) with
          same-day verified lab reports.
        </p>
      </div>

      <Alert className="border-primary/30 bg-secondary/40">
        <Info className="h-4 w-4 text-primary" />
        <AlertTitle className="text-clinic-navy">Fasting Guidelines</AlertTitle>
        <AlertDescription className="text-muted-foreground">
          Tests such as Fasting Blood Sugar and Lipid Profile require 8–12 hours
          overnight fasting. Plain water is permitted; avoid tea, coffee, or
          breakfast prior to collection.
        </AlertDescription>
      </Alert>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {bloodTests.map((service) => (
          <DiagnosticCard key={service.id} service={service} />
        ))}
      </div>
    </div>
  );
}
