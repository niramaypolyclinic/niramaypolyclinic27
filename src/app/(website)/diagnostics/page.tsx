import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, FlaskConical, Scan, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DiagnosticCard } from "@/components/website/diagnostic-card";
import { getDiagnosticServices } from "@/services/public-catalog.service";

export const metadata: Metadata = {
  title: "Diagnostic Services — Digital X-Ray & Blood Tests",
  description:
    "Explore ClinicCare's in-house Digital X-Ray imaging and Blood Test pathology services with clear pricing and preparation instructions.",
};

export default async function DiagnosticsPage() {
  const [xrays, bloodTests] = await Promise.all([
    getDiagnosticServices("X_RAY"),
    getDiagnosticServices("BLOOD_TEST"),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
      <section className="max-w-3xl space-y-3">
        <Badge variant="secondary" className="text-primary font-semibold">
          Diagnostics & Imaging
        </Badge>
        <h1 className="text-3xl font-extrabold tracking-tight text-clinic-navy sm:text-4xl">
          Digital X-Ray & Blood Test Services
        </h1>
        <p className="text-base text-muted-foreground">
          In-house diagnostic support coordinated directly with our consulting
          doctors—transparent test prices, clear preparation instructions, and
          same-day reporting.
        </p>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <Card className="border-border bg-white shadow-sm">
          <CardContent className="flex flex-col justify-between gap-4 p-6">
            <div className="space-y-2">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-clinic-navy text-white">
                <Scan className="h-5 w-5" />
              </span>
              <h2 className="text-xl font-bold text-clinic-navy">
                Digital X-Ray Suite
              </h2>
              <p className="text-sm text-muted-foreground">
                Low-dose Chest, Spine, and Extremity digital X-rays with rapid
                film & radiologist reporting.
              </p>
            </div>
            <Button asChild variant="outline" className="w-fit">
              <Link href="/diagnostics/xray">
                Explore {xrays.length} X-Ray Services
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="border-border bg-white shadow-sm">
          <CardContent className="flex flex-col justify-between gap-4 p-6">
            <div className="space-y-2">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-white">
                <FlaskConical className="h-5 w-5" />
              </span>
              <h2 className="text-xl font-bold text-clinic-navy">
                Blood Testing & Pathology
              </h2>
              <p className="text-sm text-muted-foreground">
                CBC, Fasting Blood Sugar + HbA1c, Lipid Profile, Thyroid Panel,
                and Liver/Kidney function panels.
              </p>
            </div>
            <Button asChild variant="outline" className="w-fit">
              <Link href="/diagnostics/blood-tests">
                Explore {bloodTests.length} Blood Tests
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </section>

      <section className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-2xl font-bold text-clinic-navy">X-Ray Services</h2>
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

      <section className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-2xl font-bold text-clinic-navy">
            Blood Test Panels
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

      <div className="flex items-start gap-3 rounded-2xl border border-border bg-secondary/50 p-5 text-sm text-clinic-navy">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
        <p>
          Online diagnostic slot booking & database-backed scheduling will be
          activated in Phase 5 after PostgreSQL setup. Call our diagnostic desk
          for immediate assistance.
        </p>
      </div>
    </div>
  );
}
