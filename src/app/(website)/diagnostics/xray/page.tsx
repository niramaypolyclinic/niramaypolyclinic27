import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, Info, Scan } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { DiagnosticCard } from "@/components/website/diagnostic-card";
import { getDiagnosticServices } from "@/services/public-catalog.service";

export const metadata: Metadata = {
  title: "Digital X-Ray Services",
  description:
    "Low-dose Chest, Spine, Hand, and Leg digital X-ray services at ClinicCare with fast reporting.",
};

export default async function XrayServicesPage() {
  const xrays = await getDiagnosticServices("X_RAY");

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
          <Scan className="mr-1.5 h-3.5 w-3.5" />
          Radiology Unit
        </Badge>
        <h1 className="text-3xl font-extrabold tracking-tight text-clinic-navy sm:text-4xl">
          Digital X-Ray Services
        </h1>
        <p className="text-base text-muted-foreground">
          High-clarity digital radiography supporting general medicine and
          orthopedic evaluations.
        </p>
      </div>

      <Alert className="border-primary/30 bg-secondary/40">
        <Info className="h-4 w-4 text-primary" />
        <AlertTitle className="text-clinic-navy">Radiology Preparation Note</AlertTitle>
        <AlertDescription className="text-muted-foreground">
          Please inform our technician before imaging if you are pregnant or
          suspect pregnancy. Remove metallic chains, watches, or jewelry over
          the scan region.
        </AlertDescription>
      </Alert>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {xrays.map((service) => (
          <DiagnosticCard key={service.id} service={service} />
        ))}
      </div>
    </div>
  );
}
