import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, Info, Scan } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { DiagnosticCard } from "@/components/website/diagnostic-card";
import { getDiagnosticServices } from "@/lib/cached-public-catalog";

export const metadata: Metadata = {
  title: "Digital High-Frequency X-Ray, USG & ECG",
  description:
    "Digital High-Frequency X-Ray (low radiation & instant reports), Ultrasonography (USG) & Color Doppler, and ECG facility at Niramay Polyclinic.",
};

export default async function XrayServicesPage() {
  const imagingServices = await getDiagnosticServices("X_RAY");

  const isUsgOrDoppler = (name: string) => {
    const l = name.toLowerCase();
    return (
      l.includes("usg") ||
      l.includes("doppler") ||
      l.includes("sonography") ||
      l.includes("follicular") ||
      l.includes("pregnancy")
    );
  };

  const xrays = imagingServices.filter(
    (s) => !isUsgOrDoppler(s.name) && !s.name.toLowerCase().includes("ecg")
  );
  const usgAndDoppler = imagingServices.filter((s) => isUsgOrDoppler(s.name));
  const ecgServices = imagingServices.filter((s) =>
    s.name.toLowerCase().includes("ecg")
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <Link
        href="/diagnostics"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Diagnostics
      </Link>

      <div className="max-w-3xl space-y-3">
        <Badge variant="secondary" className="text-primary font-semibold">
          <Scan className="mr-1.5 h-3.5 w-3.5" />
          Radiology, Ultrasound &amp; ECG Unit
        </Badge>
        <h1 className="text-3xl font-extrabold tracking-tight text-clinic-navy sm:text-4xl">
          Digital High-Frequency X-Ray, USG &amp; Doppler
        </h1>
        <p className="text-base text-muted-foreground">
          Low-radiation Digital High-Frequency X-Ray with instant reports,
          Ultrasonography (USG) &amp; Color Doppler (Abdomen, Pregnancy, TVS &amp;
          more), and 12-lead Digital ECG heart checkup.
        </p>
      </div>

      <Alert className="border-primary/30 bg-secondary/40">
        <Info className="h-4 w-4 text-primary" />
        <AlertTitle className="text-clinic-navy">
          Radiology &amp; Ultrasound Preparation Note
        </AlertTitle>
        <AlertDescription className="text-muted-foreground">
          For X-Ray: inform our technician if pregnant and remove metallic
          chains/jewelry. For Whole Abdomen USG: 6 hours fasting. For KUB /
          Pelvic USG: drink 3–4 glasses of water 1 hour prior (full bladder).
        </AlertDescription>
      </Alert>

      <section className="space-y-4">
        <h2 className="text-2xl font-bold text-clinic-navy">
          Common Digital High-Frequency X-Ray
        </h2>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {xrays.map((service) => (
            <DiagnosticCard key={service.id} service={service} />
          ))}
        </div>
      </section>

      <section id="usg-doppler" className="space-y-4">
        <h2 className="text-2xl font-bold text-clinic-navy">
          Common Ultrasonography (USG) &amp; Color Doppler
        </h2>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {usgAndDoppler.map((service) => (
            <DiagnosticCard key={service.id} service={service} />
          ))}
        </div>
      </section>

      {ecgServices.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-clinic-navy">ECG Facility</h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {ecgServices.map((service) => (
              <DiagnosticCard key={service.id} service={service} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
