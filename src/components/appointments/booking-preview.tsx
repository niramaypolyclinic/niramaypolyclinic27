"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CalendarCheck, Clock, Info, Stethoscope } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { PublicDepartment, PublicDoctor } from "@/types/public";

export function BookingPreview({
  departments,
  doctors,
  clinicPhone,
}: {
  departments: PublicDepartment[];
  doctors: PublicDoctor[];
  clinicPhone: string;
}) {
  const searchParams = useSearchParams();
  const initialDoctorSlug = searchParams.get("doctor") ?? "";
  const initialDeptSlug = searchParams.get("department") ?? "";

  const matchedInitialDoc = doctors.find((d) => d.slug === initialDoctorSlug);

  const [selectedDept, setSelectedDept] = useState<string>(
    matchedInitialDoc?.departmentSlug ?? initialDeptSlug
  );
  const [selectedDoctorSlug, setSelectedDoctorSlug] = useState<string>(
    matchedInitialDoc?.slug ?? doctors[0]?.slug ?? ""
  );

  const availableDoctors = useMemo(() => {
    if (!selectedDept) return doctors;
    return doctors.filter((d) => d.departmentSlug === selectedDept);
  }, [doctors, selectedDept]);

  const activeDoctor =
    availableDoctors.find((d) => d.slug === selectedDoctorSlug) ??
    availableDoctors[0] ??
    null;

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <Card className="border-border bg-white shadow-sm lg:col-span-7">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-clinic-navy">
            <CalendarCheck className="h-5 w-5 text-primary" />
            Select Department & Doctor
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="booking-dept">1. Medical Department</Label>
            <Select
              value={selectedDept || "ALL"}
              onValueChange={(val) => {
                const nextDept = val === "ALL" ? "" : val;
                setSelectedDept(nextDept);
                const firstDoc = doctors.find(
                  (d) => !nextDept || d.departmentSlug === nextDept
                );
                setSelectedDoctorSlug(firstDoc?.slug ?? "");
              }}
            >
              <SelectTrigger id="booking-dept">
                <SelectValue placeholder="Choose a department" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Departments</SelectItem>
                {departments.map((dept) => (
                  <SelectItem key={dept.id} value={dept.slug}>
                    {dept.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="booking-doc">2. Consultant Doctor</Label>
            {availableDoctors.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                No active online doctors listed in this department yet. Call{" "}
                {clinicPhone} for visiting specialist timings.
              </p>
            ) : (
              <Select
                value={activeDoctor?.slug ?? ""}
                onValueChange={setSelectedDoctorSlug}
              >
                <SelectTrigger id="booking-doc">
                  <SelectValue placeholder="Select a doctor" />
                </SelectTrigger>
                <SelectContent>
                  {availableDoctors.map((doc) => (
                    <SelectItem key={doc.id} value={doc.slug}>
                      {doc.fullName} — {doc.departmentName} (₹
                      {doc.consultationFee})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          <Alert className="border-primary/35 bg-secondary/45">
            <Info className="h-4 w-4 text-primary" />
            <AlertTitle className="text-clinic-navy">
              Live Slot Generation Activates in Phase 4
            </AlertTitle>
            <AlertDescription className="text-muted-foreground">
              Real-time slot checking, atomic PostgreSQL double-booking
              prevention (`Asia/Kolkata`), and instant Email/WhatsApp
              confirmation will be enabled after Phase 2 (Database) and Phase 4
              (Appointment Engine) are connected. For immediate booking, call{" "}
              <strong>{clinicPhone}</strong>.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      <div className="lg:col-span-5">
        {activeDoctor ? (
          <Card className="border-border bg-white shadow-sm">
            <CardHeader>
              <Badge className="w-fit bg-secondary text-primary">
                {activeDoctor.departmentName}
              </Badge>
              <CardTitle className="mt-2 text-clinic-navy">
                {activeDoctor.fullName}
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                {activeDoctor.qualification}
              </p>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between border-b border-border/70 pb-2">
                <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                  <Stethoscope className="h-4 w-4 text-primary" />
                  Consultation Fee
                </span>
                <span className="font-bold text-clinic-navy">
                  ₹{activeDoctor.consultationFee}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-border/70 pb-2">
                <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                  <Clock className="h-4 w-4 text-primary" />
                  Working Hours
                </span>
                <span className="font-medium text-clinic-navy text-right">
                  {activeDoctor.workingHoursLabel}
                </span>
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Available Days
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {activeDoctor.availableDays.map((day) => (
                    <Badge key={day} variant="outline">
                      {day}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="pt-3">
                <Button asChild variant="outline" className="w-full">
                  <Link href={`/doctors/${activeDoctor.slug}`}>
                    View Full Doctor Profile
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
