import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, CalendarCheck, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DoctorCard } from "@/components/website/doctor-card";
import {
  getActiveDepartments,
  getDepartmentBySlug,
} from "@/services/public-catalog.service";

export async function generateStaticParams() {
  const departments = await getActiveDepartments();
  return departments.map((dept) => ({ slug: dept.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getDepartmentBySlug(slug);
  if (!data) {
    return { title: "Department Not Found" };
  }
  return {
    title: `${data.department.name} Department`,
    description: data.department.shortDescription,
  };
}

export default async function DepartmentDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getDepartmentBySlug(slug);

  if (!data) {
    notFound();
  }

  const { department, doctors } = data;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-12">
      <Link
        href="/departments"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        All Departments
      </Link>

      <section className="grid items-center gap-8 rounded-3xl border border-border bg-white p-6 shadow-sm sm:p-10 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <Badge variant="secondary" className="text-primary font-semibold">
            ClinicCare Department
          </Badge>
          <h1 className="text-3xl font-extrabold tracking-tight text-clinic-navy sm:text-4xl">
            {department.name}
          </h1>
          <p className="text-base leading-relaxed text-muted-foreground">
            {department.description}
          </p>
          <div className="space-y-2.5 pt-2">
            {department.highlights.map((highlight) => (
              <div
                key={highlight}
                className="flex items-start gap-2.5 text-sm font-medium text-clinic-navy"
              >
                <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-success" />
                <span>{highlight}</span>
              </div>
            ))}
          </div>
          <div className="pt-3">
            <Button asChild>
              <Link href={`/book-appointment?department=${department.slug}`}>
                <CalendarCheck className="mr-2 h-4 w-4" />
                Book {department.name} Appointment
              </Link>
            </Button>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="overflow-hidden rounded-2xl border border-border bg-clinic-bg p-3">
            <Image
              src={department.imageUrl}
              alt={department.name}
              width={400}
              height={260}
              className="h-auto w-full rounded-xl"
            />
          </div>
        </div>
      </section>

      <section className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-clinic-navy">
            Specialists in {department.name}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Consult available doctors assigned to this department.
          </p>
        </div>

        {doctors.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-white p-10 text-center">
            <p className="text-base font-medium text-clinic-navy">
              Visiting consultant schedule for {department.name} is available via
              our reception desk.
            </p>
            <Button asChild variant="outline" className="mt-4">
              <Link href="/contact">Contact Reception to Schedule</Link>
            </Button>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {doctors.map((doctor) => (
              <DoctorCard key={doctor.id} doctor={doctor} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
