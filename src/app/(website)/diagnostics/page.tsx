import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, FlaskConical, Scan, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DiagnosticCard } from "@/components/website/diagnostic-card";
import { getDiagnosticServices } from "@/lib/cached-public-catalog";

export const metadata: Metadata = {
  title: "Diagnostic Services — Digital X-Ray, USG, ECG & Pathology Lab",
  description:
    "Explore Niramay Polyclinic's Digital High-Frequency X-Ray, Ultrasonography (USG) & Color Doppler, ECG Facility, and Advanced Pathology Lab (100+ Blood Tests, Hormones, Vitamins & Biopsy/FNAC).",
};

export default async function DiagnosticsPage() {
  const [imagingServices, bloodTests] = await Promise.all([
    getDiagnosticServices("X_RAY"),
    getDiagnosticServices("BLOOD_TEST"),
  ]);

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
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
      <section className="max-w-3xl space-y-3">
        <Badge variant="secondary" className="text-primary font-semibold">
          Diagnostics &amp; Imaging
        </Badge>
        <h1 className="text-3xl font-extrabold tracking-tight text-clinic-navy sm:text-4xl">
          Digital X-Ray, USG &amp; Doppler, ECG &amp; Pathology Lab
        </h1>
        <p className="text-base text-muted-foreground">
          In-house diagnostic centre at Niramay Polyclinic featuring Common
          Blood Tests &amp; Pathology (100+ tests), Digital High-Frequency X-Ray
          (low radiation &amp; instant reports), Ultrasonography (USG) &amp;
          Color Doppler, and 12-Lead ECG Facility.
        </p>
      </section>

      <section className="grid gap-6 md:grid-cols-3">
        <Card className="border-border bg-white shadow-sm">
          <CardContent className="flex flex-col justify-between gap-4 p-6 h-full">
            <div className="space-y-2">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-white">
                <FlaskConical className="h-5 w-5" />
              </span>
              <h2 className="text-lg font-bold text-clinic-navy">
                1. Common Blood Tests &amp; Pathology
              </h2>
              <p className="text-sm text-muted-foreground">
                CBC, Blood Sugar &amp; HbA1c, LFT, KFT/RFT, Lipid, Thyroid,
                Fever Panel, Vitamins &amp; Iron, Viral Markers, and Biopsy &amp; FNAC.
              </p>
            </div>
            <Button asChild variant="outline" className="w-fit">
              <Link href="/diagnostics/blood-tests">
                View {bloodTests.length} Pathology Tests
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="border-border bg-white shadow-sm">
          <CardContent className="flex flex-col justify-between gap-4 p-6 h-full">
            <div className="space-y-2">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-clinic-navy text-white">
                <Scan className="h-5 w-5" />
              </span>
              <h2 className="text-lg font-bold text-clinic-navy">
                2. Digital High-Frequency X-Ray
              </h2>
              <p className="text-sm text-muted-foreground">
                Chest, Spine, Hand/Wrist/Elbow/Shoulder, Leg/Knee/Ankle/Foot,
                Pelvis &amp; Hip, Abdomen/KUB, and Skull &amp; PNS (Sinus).
              </p>
            </div>
            <Button asChild variant="outline" className="w-fit">
              <Link href="/diagnostics/xray">
                View {xrays.length} X-Ray Scans
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="border-border bg-white shadow-sm">
          <CardContent className="flex flex-col justify-between gap-4 p-6 h-full">
            <div className="space-y-2">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-clinic-navy text-white">
                <Scan className="h-5 w-5" />
              </span>
              <h2 className="text-lg font-bold text-clinic-navy">
                3. Ultrasonography (USG) &amp; Doppler
              </h2>
              <p className="text-sm text-muted-foreground">
                Whole Abdomen &amp; Pelvis, KUB, Pregnancy/Obstetric Scans, TVS,
                Follicular Monitoring, Thyroid/Neck/Breast USG &amp; Color Doppler.
              </p>
            </div>
            <Button asChild variant="outline" className="w-fit">
              <Link href="/diagnostics/xray#usg-doppler">
                View {usgAndDoppler.length} USG &amp; Doppler Scans
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </section>

      <section className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-2xl font-bold text-clinic-navy">
            1. Common Blood Tests &amp; Pathology
          </h2>
          <Button asChild variant="link" className="text-primary">
            <Link href="/diagnostics/blood-tests">View all blood tests</Link>
          </Button>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {bloodTests.map((service) => (
            <DiagnosticCard key={service.id} service={service} />
          ))}
        </div>
      </section>

      <section className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-2xl font-bold text-clinic-navy">
            2. Common Digital High-Frequency X-Ray
          </h2>
          <Button asChild variant="link" className="text-primary">
            <Link href="/diagnostics/xray">View all X-rays</Link>
          </Button>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {xrays.map((service) => (
            <DiagnosticCard key={service.id} service={service} />
          ))}
        </div>
      </section>

      <section id="usg-doppler" className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-2xl font-bold text-clinic-navy">
            3. Common Ultrasonography (USG) &amp; Doppler
          </h2>
          <Button asChild variant="link" className="text-primary">
            <Link href="/diagnostics/book?category=X_RAY">Book USG / Doppler</Link>
          </Button>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {usgAndDoppler.map((service) => (
            <DiagnosticCard key={service.id} service={service} />
          ))}
        </div>
      </section>

      {ecgServices.length > 0 && (
        <section className="space-y-6">
          <h2 className="text-2xl font-bold text-clinic-navy">
            ECG Facility (Heart Checkup)
          </h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {ecgServices.map((service) => (
              <DiagnosticCard key={service.id} service={service} />
            ))}
          </div>
        </section>
      )}

      <div className="flex items-start gap-3 rounded-2xl border border-border bg-secondary/50 p-5 text-sm text-clinic-navy">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
        <p>
          Online diagnostic bookings are confirmed in real time. For clinic
          diagnostic schedule queries or ECG and X-ray assistance, call Niramay Polyclinic at{" "}
          <strong>+91 8761835091</strong>.
        </p>
      </div>
    </div>
  );
}
