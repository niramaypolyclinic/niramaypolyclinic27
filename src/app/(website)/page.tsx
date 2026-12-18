import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import {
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
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DepartmentCard } from "@/components/website/department-card";
import { DiagnosticCard } from "@/components/website/diagnostic-card";
import { DoctorCard } from "@/components/website/doctor-card";
import { MedicineCard } from "@/components/pharmacy/medicine-card";
import { getFeaturedHomepageData } from "@/services/public-catalog.service";

export const metadata: Metadata = {
  title: "ClinicCare | Trusted Multispecialty Clinic, Diagnostics & Online Pharmacy",
  description:
    "Book specialist doctor appointments, digital X-ray & blood tests, and order verified medicines with Cash on Delivery at ClinicCare.",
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

const WHY_CHOOSE_ITEMS = [
  {
    title: "Experienced Specialist Doctors",
    description:
      "Senior consultants in Cardiology, General Medicine, and Orthopedics supported by structured follow-up.",
    icon: Stethoscope,
  },
  {
    title: "In-House Digital X-Ray & Lab",
    description:
      "Same-day blood test panels and low-dose digital X-rays under one roof for faster diagnosis.",
    icon: FlaskConical,
  },
  {
    title: "Pharmacist-Verified Medicines",
    description:
      "Genuine batch-tracked medicines with mandatory prescription verification for restricted drugs.",
    icon: ShieldCheck,
  },
  {
    title: "Cash on Delivery Convenience",
    description:
      "Pay by cash upon doorstep delivery across serviceable neighborhood PIN codes.",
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
              Complete Neighborhood Healthcare Under One Roof
            </Badge>

            <h1 className="text-3xl font-extrabold tracking-tight text-clinic-navy sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]">
              Compassionate Doctors, Same-Day Diagnostics &{" "}
              <span className="text-primary">Verified Pharmacy</span>
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Welcome to <strong>{settings.clinicName}</strong>. Book instant
              consultations with our specialist physicians, schedule X-rays and
              blood tests, and order genuine medicines with Cash on Delivery.
            </p>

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
                <div className="text-xl font-bold text-primary">3+ Specialists</div>
                <div className="text-xs text-muted-foreground">
                  Core OPD Consultants
                </div>
              </div>
              <div className="rounded-xl border border-border/80 bg-white/90 p-3.5 shadow-2xs">
                <div className="text-xl font-bold text-primary">Same-Day</div>
                <div className="text-xs text-muted-foreground">
                  X-Ray & Lab Reports
                </div>
              </div>
              <div className="col-span-2 rounded-xl border border-border/80 bg-white/90 p-3.5 shadow-2xs sm:col-span-1">
                <div className="text-xl font-bold text-primary">100% COD</div>
                <div className="text-xs text-muted-foreground">
                  Verified Pharmacy Delivery
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative mx-auto max-w-lg overflow-hidden rounded-3xl border border-border/80 bg-white p-3 shadow-lg">
              <Image
                src="/images/hero-clinic.svg"
                alt="ClinicCare medical clinic consultation and diagnostics overview"
                width={640}
                height={480}
                priority
                className="h-auto w-full rounded-2xl"
              />
            </div>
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
                alt="ClinicCare outpatient facility and pharmacy"
                width={600}
                height={420}
                className="h-auto w-full rounded-2xl"
              />
            </div>
          </div>
          <div className="space-y-5 lg:col-span-7">
            <Badge variant="secondary" className="text-primary font-semibold">
              About ClinicCare
            </Badge>
            <h2 className="text-2xl font-bold tracking-tight text-clinic-navy sm:text-3xl">
              Personalised Family & Specialty Care Designed Around Your Time
            </h2>
            <p className="text-base leading-relaxed text-muted-foreground">
              Starting as a trusted neighborhood clinic with dedicated doctors in
              General Medicine, Cardiology, and Orthopedics, ClinicCare combines
              warm in-person clinical care with modern online appointment
              scheduling, on-site X-ray and blood diagnostics, and a licensed
              community pharmacy.
            </p>
            <ul className="grid gap-3 sm:grid-cols-2">
              {[
                "Zero wait-room guesswork with time-slotted OPD",
                "In-house digital X-ray & pathology lab",
                "Pharmacist-checked prescription medicines",
                "Transparent consultation fees & test pricing",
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
                  Digital X-Ray Services
                </h2>
                <p className="mt-1 text-sm text-muted-foreground sm:text-base">
                  Low-dose digital radiography with fast film & report turnaround.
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
                  Blood Test & Wellness Panels
                </h2>
                <p className="mt-1 text-sm text-muted-foreground sm:text-base">
                  Accurate blood panels including CBC, Diabetes HbA1c, Lipid,
                  Thyroid, and Liver/Kidney profiles.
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
              Why Families Trust ClinicCare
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
                Visit ClinicCare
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
                      {settings.phone} • Emergency: {settings.emergencyPhone}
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
                title="ClinicCare Location Map"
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
