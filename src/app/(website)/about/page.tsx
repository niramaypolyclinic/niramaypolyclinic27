import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import {
  Award,
  CalendarCheck,
  CheckCircle2,
  FlaskConical,
  HeartPulse,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getClinicSettings } from "@/lib/cached-public-catalog";

export const metadata: Metadata = {
  title: "About Niramay Polyclinic",
  description:
    "Learn about Niramay Polyclinic — Multi-Speciality OPD, 24×7 Emergency Service, Digital X-Ray, USG & Color Doppler, Advanced Pathology Lab, ECG, and In-House Pharmacy at Tumni Kawahagi Bazar, South Salmara, Assam.",
};

export default async function AboutPage() {
  const settings = await getClinicSettings();

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-14">
      <section className="grid items-center gap-10 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <Badge variant="secondary" className="text-primary font-semibold">
            About Our Clinic
          </Badge>
          <h1 className="text-3xl font-extrabold tracking-tight text-clinic-navy sm:text-4xl">
            Accessible, Ethical & Integrated Outpatient Care
          </h1>
          <p className="text-base leading-relaxed text-muted-foreground">
            {settings.clinicName} ({settings.address}, {settings.city}, {settings.state} – {settings.pincode})
            was established to bring complete, dependable healthcare under one roof:
            24×7 emergency doctor availability, Multi-Speciality OPD consultations,
            Digital High-Frequency X-Ray, Ultrasonography (USG) &amp; Color Doppler,
            ECG, an Advanced Pathology Lab with 100+ blood tests, hormones, vitamins &amp; Biopsy/FNAC,
            and a genuine In-House Pharmacy.
          </p>
          <p className="text-base leading-relaxed text-muted-foreground">
            With our specialist physicians supported by expandable multispecialty
            departments and Cash-on-Delivery pharmacy support, families in South
            Salmara and nearby areas receive coordinated medical care with full
            transparency.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Button asChild>
              <Link href="/book-appointment">
                <CalendarCheck className="mr-2 h-4 w-4" />
                Book a Consultation
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/doctors">Meet Our Doctors</Link>
            </Button>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="overflow-hidden rounded-3xl border border-border bg-white p-3 shadow-sm">
            <Image
              src="/images/about-clinic.svg"
              alt="About Niramay Polyclinic facility"
              width={600}
              height={420}
              className="h-auto w-full rounded-2xl"
            />
          </div>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-3">
        {[
          {
            icon: Users,
            title: "24×7 Emergency & Multi-Speciality OPD",
            description:
              "Doctor available 24 hours for emergencies alongside General Physician and Specialist OPD consultations.",
          },
          {
            icon: FlaskConical,
            title: "Imaging, ECG & 100+ Pathology Tests",
            description:
              "Digital High-Frequency X-Ray, USG & Color Doppler (Abdomen, Pregnancy, TVS), ECG, hormones, vitamins & Biopsy/FNAC.",
          },
          {
            icon: ShieldCheck,
            title: "Genuine In-House Pharmacy",
            description:
              "Authentic batch-tracked medicines, pharmacist prescription verification, and Cash on Delivery support.",
          },
        ].map((pillar) => {
          const Icon = pillar.icon;
          return (
            <Card key={pillar.title} className="border-border/80 bg-white shadow-sm">
              <CardContent className="p-6 space-y-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-primary">
                  <Icon className="h-5 w-5" />
                </span>
                <h2 className="text-lg font-bold text-clinic-navy">{pillar.title}</h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {pillar.description}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </section>

      <section className="rounded-3xl border border-border bg-white p-8 shadow-sm">
        <div className="flex items-center gap-2.5 text-primary font-semibold text-sm">
          <Award className="h-4.5 w-4.5" />
          Our Clinical Standards
        </div>
        <h2 className="mt-2 text-2xl font-bold text-clinic-navy">
          What Every Patient Can Expect
        </h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {[
            "24×7 Emergency Service with Doctor Available 24 Hours.",
            "Strict appointment slot integrity — no double-booked appointments.",
            "Digital High-Frequency X-Ray (low radiation & instant reports) and USG & Color Doppler.",
            "Advanced Pathology Lab (100+ Blood Tests, Hormones, Vitamins & Biopsy/FNAC) & ECG.",
            "Genuine In-House Pharmacy with pharmacist verification before dispatch.",
            "Respect for patient medical privacy aligned with Indian DPDP guidelines.",
          ].map((item) => (
            <div key={item} className="flex items-start gap-2.5 text-sm text-clinic-navy">
              <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-success" />
              <span>{item}</span>
            </div>
          ))}
        </div>
        <div className="mt-6 flex items-center gap-2 text-xs text-muted-foreground">
          <HeartPulse className="h-4 w-4 text-primary" />
          <span>
            Serving {settings.city} & nearby serviceable PIN codes (
            {settings.serviceablePincodes.join(", ")}).
          </span>
        </div>
      </section>
    </div>
  );
}
