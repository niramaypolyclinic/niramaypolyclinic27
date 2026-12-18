import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import {
  Activity,
  Ambulance,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  FlaskConical,
  HeartHandshake,
  Mail,
  MapPin,
  Phone,
  Pill,
  Scan,
  ShieldCheck,
  Stethoscope,
  Truck,
  UserCheck,
  Waves,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DepartmentCard } from "@/components/website/department-card";
import { DiagnosticCard } from "@/components/website/diagnostic-card";
import { DoctorCard } from "@/components/website/doctor-card";
import { MedicineCard } from "@/components/pharmacy/medicine-card";
import { getFeaturedHomepageData } from "@/lib/cached-public-catalog";

export const metadata: Metadata = {
  title:
    "Niramay Polyclinic | Multi-Speciality OPD, Diagnostic Centre & Pharmacy",
  description:
    "Niramay Polyclinic, Tumni Kawahagi Bazar, South Salmara, Assam – 783127. 24×7 Emergency Service, Multi-Speciality OPD, Digital High-Frequency X-Ray, USG & Color Doppler, Advanced Pathology Lab (100+ Blood Tests), ECG Facility & In-House Pharmacy. Call 8761835091.",
};

const BOOKING_STEPS = [
  {
    step: "01",
    title: "Choose Department & Doctor",
    description:
      "Select your medical specialty and review doctor qualifications, fees, and consultation hours.",
    icon: Stethoscope,
  },
  {
    step: "02",
    title: "Pick Date & Live Slot",
    description:
      "View real-time available slots in Asia/Kolkata time without waiting in clinic queues.",
    icon: Clock,
  },
  {
    step: "03",
    title: "Enter Patient Details",
    description:
      "Share patient contact information and optional visit reason in under a minute.",
    icon: UserCheck,
  },
  {
    step: "04",
    title: "Instant Confirmation",
    description:
      "Receive booking confirmation via email & WhatsApp and arrive right on time.",
    icon: CalendarCheck,
  },
];

const FACILITIES_LIST = [
  {
    title: "24×7 Emergency Service",
    subtitle: "Doctor Available 24 Hours",
    description:
      "Round-the-clock emergency medical attention with an on-duty doctor available 24 hours a day.",
    icon: Ambulance,
    href: "/contact",
  },
  {
    title: "Multi-Speciality OPD",
    subtitle: "General Physician & Specialist Doctors",
    description:
      "Consult experienced General Physicians and specialist doctors with structured time-slotted appointments.",
    icon: Stethoscope,
    href: "/doctors",
  },
  {
    title: "Digital High-Frequency X-Ray",
    subtitle: "Low Radiation & Instant Reports",
    description:
      "Modern low-radiation digital radiography for chest, spine, and orthopedic evaluations with instant reports.",
    icon: Scan,
    href: "/diagnostics/xray",
  },
  {
    title: "Ultrasonography (USG) & Color Doppler",
    subtitle: "Abdomen, Pregnancy, TVS & More",
    description:
      "High-clarity USG and Color Doppler imaging covering abdomen, pregnancy/obstetrics, TVS, and vascular scans.",
    icon: Waves,
    href: "/diagnostics/xray",
  },
  {
    title: "Advanced Pathology Lab",
    subtitle: "100+ Blood Tests, Hormones, Vitamins & Biopsy/FNAC",
    description:
      "Comprehensive pathology testing covering 100+ blood tests, hormone panels, vitamins, and Biopsy/FNAC.",
    icon: FlaskConical,
    href: "/diagnostics/blood-tests",
  },
  {
    title: "ECG Facility",
    subtitle: "Accurate Heart Checkup",
    description:
      "Fast and accurate 12-lead ECG heart checkup for chest pain evaluation, hypertension, and cardiac screening.",
    icon: Activity,
    href: "/diagnostics",
  },
  {
    title: "In-House Pharmacy",
    subtitle: "Genuine Medicines Available",
    description:
      "Licensed clinic pharmacy supplying genuine batch-tracked medicines with convenient Cash on Delivery.",
    icon: Pill,
    href: "/pharmacy",
  },
];

const WHY_CHOOSE_ITEMS = [
  {
    title: "24×7 Emergency & Specialist OPD",
    description:
      "Doctor available 24 hours for emergencies alongside Multi-Speciality OPD consultations.",
    icon: Stethoscope,
  },
  {
    title: "Complete Diagnostic Centre",
    description:
      "Digital High-Frequency X-Ray, USG & Color Doppler, ECG, and 100+ Pathology & Biopsy/FNAC tests.",
    icon: FlaskConical,
  },
  {
    title: "Genuine In-House Pharmacy",
    description:
      "Authentic batch-tracked medicines with pharmacist prescription verification.",
    icon: ShieldCheck,
  },
  {
    title: "Cash on Delivery Convenience",
    description:
      "Order medicines online and pay by cash upon doorstep delivery in South Salmara & nearby PINs.",
    icon: Truck,
  },
];

export default async function HomePage() {
  const {
    settings,
    departments,
    featuredDoctors,
    xrayServices,
    bloodTestServices,
    featuredMedicines,
  } = await getFeaturedHomepageData();

  return (
    <div className="flex flex-col">
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden border-b border-border/70 bg-gradient-to-br from-white via-secondary/35 to-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-12 lg:px-8">
          <div className="space-y-6 lg:col-span-7">
            <Badge className="rounded-full bg-secondary px-3.5 py-1 text-xs font-semibold text-primary hover:bg-secondary">
              <HeartHandshake className="mr-1.5 h-3.5 w-3.5" />
              24×7 Emergency Service • Doctor Available 24 Hours
            </Badge>

            <h1 className="text-3xl font-extrabold tracking-tight text-clinic-navy sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]">
              {settings.clinicName}:{" "}
              <span className="text-primary">
                Multi-Speciality OPD, Diagnostic Centre &amp; Pharmacy
              </span>
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Serving <strong>Tumni Kawahagi Bazar, South Salmara, Assam – 783127</strong>{" "}
              with 24×7 Emergency Care, General Physician &amp; Specialist OPD,
              Digital High-Frequency X-Ray, USG &amp; Color Doppler, Advanced
              Pathology Lab (100+ Blood Tests, Hormones, Vitamins &amp;
              Biopsy/FNAC), ECG Facility, and Genuine In-House Pharmacy.
            </p>

            <div className="flex flex-wrap items-center gap-4 text-sm font-medium text-clinic-navy">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 border border-border/80 shadow-2xs">
                <MapPin className="h-4 w-4 text-primary" />
                {settings.address}, {settings.city}, {settings.state} – {settings.pincode}
              </span>
              <a
                href={`tel:${settings.phone.replaceAll(/\s+/g, "")}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 border border-border/80 shadow-2xs hover:border-primary transition-colors"
              >
                <Phone className="h-4 w-4 text-primary" />
                8761835091
              </a>
            </div>

            <div className="flex flex-col gap-3 pt-1 sm:flex-row">
              <Button asChild size="lg" className="h-12 px-6 text-base shadow-sm">
                <Link href="/book-appointment">
                  <CalendarCheck className="mr-2 h-5 w-5" />
                  Book Appointment
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="h-12 bg-white px-6 text-base"
              >
                <Link href="/doctors">
                  Explore Doctors
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4 sm:grid-cols-3">
              <div className="rounded-xl border border-border/80 bg-white/90 p-3.5 shadow-2xs">
                <div className="text-xl font-bold text-primary">24×7</div>
                <div className="text-xs text-muted-foreground">
                  Emergency Doctor Available
                </div>
              </div>
              <div className="rounded-xl border border-border/80 bg-white/90 p-3.5 shadow-2xs">
                <div className="text-xl font-bold text-primary">100+ Tests</div>
                <div className="text-xs text-muted-foreground">
                  Pathology, X-Ray, USG &amp; ECG
                </div>
              </div>
              <div className="col-span-2 rounded-xl border border-border/80 bg-white/90 p-3.5 shadow-2xs sm:col-span-1">
                <div className="text-xl font-bold text-primary">In-House</div>
                <div className="text-xs text-muted-foreground">
                  Genuine Pharmacy (COD)
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative mx-auto max-w-lg overflow-hidden rounded-3xl border border-border/80 bg-white p-3 shadow-lg">
              <Image
                src="/images/hero-clinic.svg"
                alt="Niramay Polyclinic multi-speciality OPD, diagnostics, and pharmacy"
                width={640}
                height={480}
                priority
                className="h-auto w-full rounded-2xl"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 1B. Key Facilities Overview */}
      <section className="border-b border-border/70 bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end mb-8">
            <div>
              <Badge variant="secondary" className="text-primary font-semibold">
                Complete Healthcare Services
              </Badge>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-clinic-navy sm:text-3xl">
                Facilities at {settings.clinicName}
              </h2>
            </div>
            <p className="text-sm text-muted-foreground max-w-md">
              Multi-Speciality OPD, advanced imaging &amp; pathology, 24×7 emergency doctor, and genuine medicines in one place.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FACILITIES_LIST.map((facility) => {
              const Icon = facility.icon;
              return (
                <Link
                  key={facility.title}
                  href={facility.href}
                  className="group rounded-2xl border border-border/80 bg-clinic-bg/60 p-5 transition-all hover:border-primary/40 hover:bg-white hover:shadow-md"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-primary group-hover:bg-primary group-hover:text-white transition-colors">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-3.5 text-base font-bold text-clinic-navy">
                    {facility.title}
                  </h3>
                  <p className="mt-0.5 text-xs font-semibold text-primary">
                    {facility.subtitle}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    {facility.description}
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2. About the Clinic */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-3xl border border-border/80 bg-white p-3 shadow-sm">
              <Image
                src="/images/about-clinic.svg"
                alt="Niramay Polyclinic outpatient facility and pharmacy"
                width={600}
                height={420}
                className="h-auto w-full rounded-2xl"
              />
            </div>
          </div>
          <div className="space-y-5 lg:col-span-7">
            <Badge variant="secondary" className="text-primary font-semibold">
              About {settings.clinicName}
            </Badge>
            <h2 className="text-2xl font-bold tracking-tight text-clinic-navy sm:text-3xl">
              Personalised Multi-Speciality Care in South Salmara, Assam
            </h2>
            <p className="text-base leading-relaxed text-muted-foreground">
              Located at Tumni Kawahagi Bazar, South Salmara, Assam – 783127,{" "}
              {settings.clinicName} brings together 24×7 emergency doctor care,
              General Physician &amp; specialist OPD consultations, Digital
              High-Frequency X-Ray, Ultrasonography (USG) &amp; Color Doppler,
              ECG, an Advanced Pathology Lab (100+ tests), and a genuine
              In-House Pharmacy.
            </p>
            <ul className="grid gap-3 sm:grid-cols-2">
              {[
                "24×7 Emergency Service with Doctor Available 24 Hours",
                "Digital High-Frequency X-Ray, USG, Color Doppler & ECG",
                "Advanced Pathology Lab (100+ Tests, Hormones, Vitamins & Biopsy/FNAC)",
                "Genuine In-House Pharmacy with Cash on Delivery",
              ].map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-2.5 text-sm font-medium text-clinic-navy"
                >
                  <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-success" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
            <div className="pt-2">
              <Button asChild variant="outline">
                <Link href="/about">
                  Learn More About Us
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Medical Departments */}
      <section className="border-y border-border/70 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <Badge variant="secondary" className="text-primary font-semibold">
                Specialties
              </Badge>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-clinic-navy sm:text-3xl">
                Our Medical Departments
              </h2>
              <p className="mt-1 max-w-2xl text-sm text-muted-foreground sm:text-base">
                Focused outpatient departments delivering attentive diagnosis,
                chronic disease management, and preventive health guidance.
              </p>
            </div>
            <Button asChild variant="outline">
              <Link href="/departments">
                All Departments
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {departments.map((dept) => (
              <DepartmentCard key={dept.id} department={dept} />
            ))}
          </div>
        </div>
      </section>

      {/* 4. Featured Doctors */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Badge variant="secondary" className="text-primary font-semibold">
              Medical Team
            </Badge>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-clinic-navy sm:text-3xl">
              Meet Our Specialist Doctors
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground sm:text-base">
              Consult experienced, compassionate physicians with clear consultation
              schedules and transparent OPD fees.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href="/doctors">
              View All Doctors
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {featuredDoctors.map((doctor) => (
            <DoctorCard key={doctor.id} doctor={doctor} />
          ))}
        </div>
      </section>

      {/* 5. Appointment Booking Steps */}
      <section className="bg-clinic-navy py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge className="bg-primary text-white hover:bg-primary">
              Simple 4-Step Process
            </Badge>
            <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              How Appointment Booking Works
            </h2>
            <p className="mt-2 text-sm text-white/75 sm:text-base">
              Reserve your consultation slot in seconds with double-booking
              protection and instant confirmation.
            </p>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {BOOKING_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="relative rounded-2xl border border-white/15 bg-white/5 p-6 backdrop-blur-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-white">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="text-2xl font-extrabold text-secondary/40">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="mt-5 text-base font-bold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/75">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-10 text-center">
            <Button
              asChild
              size="lg"
              className="bg-white text-clinic-navy hover:bg-secondary"
            >
              <Link href="/book-appointment">
                Start Booking Your Visit
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* 6. X-Ray & 7. Blood Test Diagnostic Services */}
      <section className="border-b border-border/70 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14">
          {/* X-Ray Services */}
          <div>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <Badge variant="secondary" className="text-primary font-semibold">
                  <Scan className="mr-1.5 h-3.5 w-3.5" />
                  Radiology Suite
                </Badge>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-clinic-navy sm:text-3xl">
                  Digital High-Frequency X-Ray, USG &amp; ECG
                </h2>
                <p className="mt-1 text-sm text-muted-foreground sm:text-base">
                  Low-radiation Digital X-Ray with instant reports, Ultrasonography (USG) &amp; Color Doppler (Abdomen, Pregnancy, TVS &amp; more), and accurate ECG heart checkups.
                </p>
              </div>
              <Button asChild variant="outline">
                <Link href="/diagnostics/xray">
                  All X-Ray Services
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
            <div className="mt-7 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {xrayServices.slice(0, 3).map((service) => (
                <DiagnosticCard key={service.id} service={service} />
              ))}
            </div>
          </div>

          {/* Blood Test Services */}
          <div>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <Badge variant="secondary" className="text-primary font-semibold">
                  <FlaskConical className="mr-1.5 h-3.5 w-3.5" />
                  Pathology Lab
                </Badge>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-clinic-navy sm:text-3xl">
                  Advanced Pathology Lab (100+ Blood Tests)
                </h2>
                <p className="mt-1 text-sm text-muted-foreground sm:text-base">
                  100+ blood tests including CBC, Diabetes HbA1c, Lipid, Thyroid,
                  Hormones, Vitamins, Liver/Kidney profiles &amp; Biopsy/FNAC.
                </p>
              </div>
              <Button asChild variant="outline">
                <Link href="/diagnostics/blood-tests">
                  All Blood Tests
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
            <div className="mt-7 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {bloodTestServices.slice(0, 3).map((service) => (
                <DiagnosticCard key={service.id} service={service} />
              ))}
            </div>
          </div>

          {/* Complete Diagnostic & Imaging Test Directory */}
          <div className="rounded-3xl border border-border/80 bg-clinic-bg/70 p-6 sm:p-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end mb-6">
              <div>
                <Badge variant="secondary" className="text-primary font-semibold">
                  Complete Test Menu
                </Badge>
                <h3 className="mt-2 text-xl font-bold text-clinic-navy sm:text-2xl">
                  Common Blood Tests, Digital X-Ray &amp; USG / Doppler Available
                </h3>
              </div>
              <Button asChild size="sm">
                <Link href="/diagnostics/book">
                  Book Any Test Online
                  <ArrowRight className="ml-1.5 h-4 w-4" />
                </Link>
              </Button>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              <div className="rounded-2xl border border-border/70 bg-white p-5">
                <h4 className="font-bold text-clinic-navy text-base mb-3">
                  1. Common Blood Tests &amp; Pathology
                </h4>
                <ul className="space-y-1.5 text-sm text-muted-foreground">
                  {[
                    "CBC (Complete Blood Count)",
                    "Blood Sugar (Fasting, PP & Random) & HbA1c",
                    "LFT (Liver Function Test)",
                    "KFT / RFT (Kidney Function Test & Uric Acid)",
                    "Lipid Profile (Cholesterol)",
                    "Thyroid Profile (T3, T4, TSH)",
                    "Fever Panel (Widal, Malaria, Dengue, CRP)",
                    "Vitamins & Iron (Vitamin D, Vitamin B12, Ferritin)",
                    "Viral Markers (HIV, HBsAg, Anti-HCV)",
                    "Biopsy & FNAC",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-border/70 bg-white p-5">
                <h4 className="font-bold text-clinic-navy text-base mb-3">
                  2. Common Digital High-Frequency X-Ray
                </h4>
                <ul className="space-y-1.5 text-sm text-muted-foreground">
                  {[
                    "Chest (PA & Lateral)",
                    "Spine (Cervical, Dorsal & L-S Spine)",
                    "Hand, Wrist, Elbow & Shoulder",
                    "Leg, Knee, Ankle & Foot",
                    "Pelvis & Hip Joint",
                    "Abdomen (Erect/Supine) & KUB",
                    "Skull & PNS (Sinus)",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-border/70 bg-white p-5">
                <h4 className="font-bold text-clinic-navy text-base mb-3">
                  3. Common Ultrasonography (USG) &amp; Doppler
                </h4>
                <ul className="space-y-1.5 text-sm text-muted-foreground">
                  {[
                    "Whole Abdomen & Pelvis USG",
                    "KUB USG (Kidney & Urinary Bladder)",
                    "Pregnancy / Obstetric Scan (Early, NT/NB, Anomaly & Growth Scan)",
                    "TVS (Transvaginal Sonography)",
                    "Follicular Monitoring (Ovulation Study)",
                    "Thyroid, Neck & Breast USG",
                    "Color Doppler (Carotid, Leg & Scrotal)",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. Featured Medicines */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Badge variant="secondary" className="text-primary font-semibold">
              <Pill className="mr-1.5 h-3.5 w-3.5" />
              Online Pharmacy (COD)
            </Badge>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-clinic-navy sm:text-3xl">
              Featured Medicines & Essentials
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground sm:text-base">
              Order authentic OTC and prescription medicines directly from our
              clinic pharmacy with Cash on Delivery.
            </p>
          </div>
          <Button asChild>
            <Link href="/pharmacy">
              Visit Pharmacy Store
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featuredMedicines.map((medicine) => (
            <MedicineCard key={medicine.id} medicine={medicine} />
          ))}
        </div>
      </section>

      {/* 9. Why Choose Our Clinic */}
      <section className="border-y border-border/70 bg-secondary/45 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge className="bg-white text-primary hover:bg-white">
              Patient-First Standards
            </Badge>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-clinic-navy sm:text-3xl">
              Why Families Trust {settings.clinicName}
            </h2>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_CHOOSE_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.title} className="border-border/80 bg-white shadow-sm">
                  <CardContent className="p-6">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-primary">
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 text-base font-bold text-clinic-navy">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* 10. Contact Details, Opening Hours & Configurable Map */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <div>
              <Badge variant="secondary" className="text-primary font-semibold">
                Visit {settings.clinicName}
              </Badge>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-clinic-navy sm:text-3xl">
                Location, Timings & Contact
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Walk in for scheduled appointments, morning blood draws, X-rays,
                or pharmacy pickup.
              </p>
            </div>

            <Card className="border-border/80 bg-white shadow-sm">
              <CardContent className="space-y-4 p-6 text-sm">
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                  <div>
                    <div className="font-semibold text-clinic-navy">
                      Clinic Address
                    </div>
                    <div className="text-muted-foreground">
                      {settings.address}, {settings.city}, {settings.state} -{" "}
                      {settings.pincode}
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                  <div>
                    <div className="font-semibold text-clinic-navy">
                      Appointment & Pharmacy Desk
                    </div>
                    <div className="text-muted-foreground">
                      {settings.phone} • 24×7 Emergency: {settings.emergencyPhone}
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                  <div>
                    <div className="font-semibold text-clinic-navy">Email</div>
                    <div className="text-muted-foreground">{settings.email}</div>
                  </div>
                </div>
                <div className="border-t border-border pt-4">
                  <div className="mb-2 flex items-center gap-2 font-semibold text-clinic-navy">
                    <Clock className="h-4 w-4 text-primary" />
                    Opening Hours ({settings.timezone})
                  </div>
                  <div className="space-y-1.5 text-xs text-muted-foreground">
                    {settings.openingHours.map((slot) => (
                      <div
                        key={slot.days}
                        className="flex flex-wrap justify-between gap-2"
                      >
                        <span className="font-medium text-clinic-navy">
                          {slot.days}
                        </span>
                        <span>{slot.hours}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="flex flex-wrap gap-3">
              <Button asChild>
                <Link href="/contact">Send an Inquiry</Link>
              </Button>
              <Button asChild variant="outline">
                <a
                  href={settings.mapDirectionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open in Google Maps
                </a>
              </Button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="h-full min-h-[360px] overflow-hidden rounded-3xl border border-border/80 bg-white p-2 shadow-sm">
              <iframe
                title={`${settings.clinicName} Location Map`}
                src={settings.mapEmbedUrl}
                className="h-full min-h-[344px] w-full rounded-2xl border-0"
                loading="lazy"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
