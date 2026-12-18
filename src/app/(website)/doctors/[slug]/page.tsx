import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  ArrowLeft,
  Calendar,
  CalendarCheck,
  Clock,
  Coffee,
  Globe,
  GraduationCap,
  Stethoscope,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  formatINR,
  getActiveDoctors,
  getDoctorBySlug,
} from "@/lib/cached-public-catalog";

export async function generateStaticParams() {
  const doctors = await getActiveDoctors();
  return doctors.map((doc) => ({ slug: doc.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const doctor = await getDoctorBySlug(slug);
  if (!doctor) {
    return { title: "Doctor Not Found" };
  }
  return {
    title: `${doctor.fullName} — ${doctor.departmentName}`,
    description: `${doctor.fullName} (${doctor.qualification}), ${doctor.specialization} with ${doctor.experienceYears} years of experience at ClinicCare.`,
  };
}

export default async function DoctorProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const doctor = await getDoctorBySlug(slug);

  if (!doctor) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <Link
        href="/doctors"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to All Doctors
      </Link>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left Profile Card */}
        <div className="lg:col-span-4">
          <Card className="overflow-hidden border-border bg-white shadow-sm">
            <div className="flex justify-center bg-secondary/45 p-8">
              <div className="relative h-52 w-52 overflow-hidden rounded-3xl border-4 border-white bg-white shadow-md">
                <Image
                  src={doctor.imageUrl}
                  alt={doctor.fullName}
                  fill
                  sizes="208px"
                  className="object-cover"
                  priority
                />
              </div>
            </div>
            <CardContent className="space-y-4 p-6">
              <div className="text-center">
                <Badge className="bg-secondary text-primary hover:bg-secondary">
                  {doctor.departmentName}
                </Badge>
                <h1 className="mt-3 text-2xl font-bold text-clinic-navy">
                  {doctor.fullName}
                </h1>
                <p className="text-sm font-medium text-primary">
                  {doctor.specialization}
                </p>
              </div>

              <div className="space-y-2.5 border-t border-border pt-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Consultation Fee</span>
                  <span className="text-lg font-bold text-clinic-navy">
                    {formatINR(doctor.consultationFee)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Experience</span>
                  <span className="font-semibold text-clinic-navy">
                    {doctor.experienceYears} Years
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Slot Duration</span>
                  <span className="font-semibold text-clinic-navy">
                    {doctor.slotDurationMinutes} mins
                  </span>
                </div>
              </div>

              <Button asChild size="lg" className="w-full">
                <Link href={`/book-appointment?doctor=${doctor.slug}`}>
                  <CalendarCheck className="mr-2 h-4.5 w-4.5" />
                  Book Appointment
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Right Biography & Schedule */}
        <div className="space-y-6 lg:col-span-8">
          <Card className="border-border bg-white shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-clinic-navy">
                <Stethoscope className="h-5 w-5 text-primary" />
                Clinical Biography & Qualifications
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-2.5 rounded-xl bg-clinic-bg p-4 text-sm">
                <GraduationCap className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <div>
                  <div className="font-semibold text-clinic-navy">
                    Academic Qualifications
                  </div>
                  <div className="text-muted-foreground">{doctor.qualification}</div>
                </div>
              </div>

              <p className="text-base leading-relaxed text-muted-foreground">
                {doctor.biography}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-2">
                <Globe className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium text-clinic-navy">
                  Languages Spoken:
                </span>
                {doctor.languages.map((lang) => (
                  <Badge key={lang} variant="outline">
                    {lang}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="border-border bg-white shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-clinic-navy">
                <Calendar className="h-5 w-5 text-primary" />
                OPD Schedule & Availability (Asia/Kolkata)
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-border/80 p-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Available Days
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {doctor.availableDays.map((day) => (
                    <Badge key={day} variant="secondary" className="text-clinic-navy">
                      {day}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-border/80 p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-clinic-navy">
                  <Clock className="h-4 w-4 text-primary" />
                  Working Hours
                </div>
                <div className="text-sm text-muted-foreground">
                  {doctor.workingHoursLabel}
                </div>
                <div className="flex items-center gap-2 pt-1 text-xs text-muted-foreground">
                  <Coffee className="h-3.5 w-3.5 text-primary" />
                  Break: {doctor.breakTimeLabel}
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-secondary/55 p-6">
            <div>
              <h2 className="text-lg font-bold text-clinic-navy">
                Need to consult {doctor.fullName}?
              </h2>
              <p className="text-sm text-muted-foreground">
                Explore {doctor.departmentName} services or book your time slot online.
              </p>
            </div>
            <div className="flex gap-3">
              <Button asChild variant="outline">
                <Link href={`/departments/${doctor.departmentSlug}`}>
                  View {doctor.departmentName}
                </Link>
              </Button>
              <Button asChild>
                <Link href={`/book-appointment?doctor=${doctor.slug}`}>
                  Book Appointment
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
