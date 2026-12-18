"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Loader2,
  Stethoscope,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { addDaysIST, getTodayIST } from "@/lib/timezone";
import { cn } from "@/lib/utils";
import type { AppointmentRecord, AppointmentSlot } from "@/types/operations";
import type { PublicDepartment, PublicDoctor } from "@/types/public";

interface SlotsResponse {
  doctorSlug: string;
  date: string;
  timezone: string;
  isAvailableDay: boolean;
  unavailableReason?: string;
  dailyBookingsCount: number;
  maxDailyAppointments: number;
  slots: AppointmentSlot[];
}

export function AppointmentBookingWizard({
  departments,
  doctors,
}: {
  departments: PublicDepartment[];
  doctors: PublicDoctor[];
}) {
  const searchParams = useSearchParams();
  const initialDoctorSlug = searchParams.get("doctor") ?? "";
  const initialDeptSlug = searchParams.get("department") ?? "";
  const matchedInitialDoc = doctors.find((d) => d.slug === initialDoctorSlug);

  const todayIST = useMemo(() => getTodayIST(), []);
  const defaultDate = useMemo(() => addDaysIST(todayIST, 1), [todayIST]);

  const [selectedDept, setSelectedDept] = useState<string>(
    matchedInitialDoc?.departmentSlug ?? initialDeptSlug
  );
  const [selectedDoctorSlug, setSelectedDoctorSlug] = useState<string>(
    matchedInitialDoc?.slug ?? doctors[0]?.slug ?? ""
  );
  const [selectedDate, setSelectedDate] = useState<string>(defaultDate);
  const [selectedSlot, setSelectedSlot] = useState<string>("");

  const [slotsData, setSlotsData] = useState<SlotsResponse | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [patientForm, setPatientForm] = useState({
    patientName: "",
    patientPhone: "",
    patientEmail: "",
    patientAge: "",
    patientGender: "MALE" as "MALE" | "FEMALE" | "OTHER",
    reason: "",
    whatsappOptIn: true,
  });

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] =
    useState<AppointmentRecord | null>(null);

  const availableDoctors = useMemo(() => {
    if (!selectedDept) return doctors;
    return doctors.filter((d) => d.departmentSlug === selectedDept);
  }, [doctors, selectedDept]);

  const activeDoctor =
    availableDoctors.find((d) => d.slug === selectedDoctorSlug) ??
    availableDoctors[0] ??
    null;

  const fetchSlots = useCallback(async (doctorSlug: string, date: string) => {
    if (!doctorSlug || !date) return;
    setLoadingSlots(true);
    setSubmitError(null);
    try {
      const res = await fetch(
        `/api/appointments/slots?doctorSlug=${encodeURIComponent(
          doctorSlug
        )}&date=${encodeURIComponent(date)}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to fetch slots.");
      }
      setSlotsData(data);
      setSelectedSlot((prev) => {
        const stillAvailable = (data.slots as AppointmentSlot[]).some(
          (s) => s.time === prev && s.available
        );
        return stillAvailable ? prev : "";
      });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to load doctor slots."
      );
    } finally {
      setLoadingSlots(false);
    }
  }, []);

  useEffect(() => {
    const slug = activeDoctor?.slug;
    if (!slug || !selectedDate) return;
    let cancelled = false;
    fetch(
      `/api/appointments/slots?doctorSlug=${encodeURIComponent(
        slug
      )}&date=${encodeURIComponent(selectedDate)}`,
      { cache: "no-store" }
    )
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (cancelled) return;
        if (!ok) {
          toast.error(data.error || "Unable to fetch slots.");
          return;
        }
        setSlotsData(data);
        setSelectedSlot((prev) =>
          (data.slots as AppointmentSlot[]).some(
            (s) => s.time === prev && s.available
          )
            ? prev
            : ""
        );
      })
      .catch(() => {
        if (!cancelled) toast.error("Failed to load doctor slots.");
      });
    return () => {
      cancelled = true;
    };
  }, [activeDoctor?.slug, selectedDate]);

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDoctor) return;
    if (!selectedSlot) {
      setSubmitError("Please select an available time slot first.");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          doctorSlug: activeDoctor.slug,
          appointmentDate: selectedDate,
          slotTime: selectedSlot,
          patientName: patientForm.patientName,
          patientPhone: patientForm.patientPhone,
          patientEmail: patientForm.patientEmail,
          patientAge: Number(patientForm.patientAge),
          patientGender: patientForm.patientGender,
          reason: patientForm.reason,
          whatsappOptIn: patientForm.whatsappOptIn,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || "Could not confirm booking.");
        if (res.status === 409) {
          toast.error("Slot was just booked. Refreshing live slots...");
          await fetchSlots(activeDoctor.slug, selectedDate);
        } else {
          toast.error(data.error || "Please check your booking details.");
        }
        return;
      }

      setConfirmedBooking(data.appointment);
      toast.success(`Appointment confirmed (${data.appointment.bookingCode})!`);
      await fetchSlots(activeDoctor.slug, selectedDate);
    } catch {
      setSubmitError("Network error while confirming appointment.");
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedBooking) {
    return (
      <Card className="border-success/40 bg-white shadow-md">
        <CardContent className="p-8 space-y-6">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-success/15 text-success">
              <CheckCircle2 className="h-7 w-7" />
            </span>
            <div>
              <Badge className="bg-success text-white">
                {confirmedBooking.status}
              </Badge>
              <h2 className="mt-2 text-2xl font-bold text-clinic-navy">
                Appointment Confirmed — {confirmedBooking.bookingCode}
              </h2>
              <p className="text-sm text-muted-foreground">
                Slot locked atomically in Asia/Kolkata timezone. Present your
                booking code at clinic reception 10 minutes before your slot.
              </p>
            </div>
          </div>

          <div className="grid gap-4 rounded-2xl border border-border bg-clinic-bg p-5 text-sm sm:grid-cols-2">
            <div>
              <div className="text-xs text-muted-foreground">Doctor</div>
              <div className="font-bold text-clinic-navy">
                {confirmedBooking.doctorName} ({confirmedBooking.departmentName})
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Date & Slot</div>
              <div className="font-bold text-clinic-navy">
                {confirmedBooking.appointmentDate} at{" "}
                {confirmedBooking.slotLabel}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Patient</div>
              <div className="font-medium text-clinic-navy">
                {confirmedBooking.patientName} ({confirmedBooking.patientAge}y,{" "}
                {confirmedBooking.patientGender})
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">
                Consultation Fee (Pay at Clinic)
              </div>
              <div className="font-bold text-primary">
                ₹{confirmedBooking.consultationFee}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/patient/appointments">
                View in Patient Appointments Portal
              </Link>
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setConfirmedBooking(null);
                setSelectedSlot("");
              }}
            >
              Book Another Appointment
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <form onSubmit={handleConfirmBooking} className="grid gap-8 lg:grid-cols-12">
      {/* Left: Steps 1-5 */}
      <div className="space-y-6 lg:col-span-8">
        {/* Step 1 & 2: Department + Doctor */}
        <Card className="border-border bg-white shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-clinic-navy">
              <Stethoscope className="h-5 w-5 text-primary" />
              1. Select Department & Doctor
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="wiz-dept">Medical Department</Label>
              <Select
                value={selectedDept || "ALL"}
                onValueChange={(val) => {
                  const nextDept = val === "ALL" ? "" : val;
                  setSelectedDept(nextDept);
                  const first = doctors.find(
                    (d) => !nextDept || d.departmentSlug === nextDept
                  );
                  setSelectedDoctorSlug(first?.slug ?? "");
                  setSelectedSlot("");
                }}
              >
                <SelectTrigger id="wiz-dept">
                  <SelectValue placeholder="Choose department" />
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
              <Label htmlFor="wiz-doc">Doctor</Label>
              {availableDoctors.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border p-2.5 text-xs text-muted-foreground">
                  No online doctor assigned to this department yet.
                </p>
              ) : (
                <Select
                  value={activeDoctor?.slug ?? ""}
                  onValueChange={(val) => {
                    setSelectedDoctorSlug(val);
                    setSelectedSlot("");
                  }}
                >
                  <SelectTrigger id="wiz-doc">
                    <SelectValue placeholder="Select doctor" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableDoctors.map((doc) => (
                      <SelectItem key={doc.id} value={doc.slug}>
                        {doc.fullName} — ₹{doc.consultationFee}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Step 3 & 4: Date + Available Slots */}
        <Card className="border-border bg-white shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-clinic-navy">
              <Calendar className="h-5 w-5 text-primary" />
              2. Pick Date & Available Time Slot (IST)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="space-y-1.5">
                <Label htmlFor="wiz-date">Appointment Date</Label>
                <Input
                  id="wiz-date"
                  type="date"
                  min={todayIST}
                  max={addDaysIST(todayIST, 30)}
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full sm:w-52"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {[0, 1, 2, 3].map((offset) => {
                  const d = addDaysIST(todayIST, offset);
                  const label =
                    offset === 0
                      ? "Today"
                      : offset === 1
                      ? "Tomorrow"
                      : d.slice(5);
                  return (
                    <Button
                      key={d}
                      type="button"
                      size="sm"
                      variant={selectedDate === d ? "default" : "outline"}
                      onClick={() => setSelectedDate(d)}
                    >
                      {label}
                    </Button>
                  );
                })}
              </div>
            </div>

            {loadingSlots ? (
              <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                Checking live slot availability...
              </div>
            ) : slotsData && !slotsData.isAvailableDay && slotsData.slots.length === 0 ? (
              <Alert className="border-amber-300 bg-amber-50">
                <AlertCircle className="h-4 w-4 text-amber-700" />
                <AlertTitle className="text-amber-900">
                  Doctor Unavailable on {selectedDate}
                </AlertTitle>
                <AlertDescription className="text-amber-800">
                  {slotsData.unavailableReason}
                </AlertDescription>
              </Alert>
            ) : slotsData ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>
                    Showing slots for <strong>{selectedDate}</strong> (breaks
                    and booked slots excluded)
                  </span>
                  <span>
                    {slotsData.slots.filter((s) => s.available).length} slots
                    available
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
                  {slotsData.slots
                    .filter((slot) => slot.reason !== "BOOKED")
                    .map((slot) => {
                      const isSelected = selectedSlot === slot.time;
                      return (
                        <button
                          key={slot.time}
                          type="button"
                          disabled={!slot.available}
                          onClick={() => setSelectedSlot(slot.time)}
                          className={cn(
                            "rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all",
                            isSelected
                              ? "border-primary bg-primary text-white shadow-xs"
                              : slot.available
                              ? "border-border bg-white text-clinic-navy hover:border-primary hover:bg-secondary/50"
                              : "cursor-not-allowed border-border/50 bg-muted text-muted-foreground/50 line-through"
                          )}
                        >
                          {slot.label}
                        </button>
                      );
                    })}
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>

        {/* Step 5: Patient Details */}
        <Card className="border-border bg-white shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-clinic-navy">
              <User className="h-5 w-5 text-primary" />
              3. Patient Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="wiz-name">Patient Full Name *</Label>
                <Input
                  id="wiz-name"
                  required
                  value={patientForm.patientName}
                  onChange={(e) =>
                    setPatientForm((p) => ({
                      ...p,
                      patientName: e.target.value,
                    }))
                  }
                  placeholder="e.g., Srijita Banerjee"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="wiz-phone">Mobile Number *</Label>
                <Input
                  id="wiz-phone"
                  required
                  value={patientForm.patientPhone}
                  onChange={(e) =>
                    setPatientForm((p) => ({
                      ...p,
                      patientPhone: e.target.value,
                    }))
                  }
                  placeholder="10-digit Indian mobile"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="wiz-email">Email (Optional)</Label>
                <Input
                  id="wiz-email"
                  type="email"
                  value={patientForm.patientEmail}
                  onChange={(e) =>
                    setPatientForm((p) => ({
                      ...p,
                      patientEmail: e.target.value,
                    }))
                  }
                  placeholder="you@example.com"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="wiz-age">Age (Years) *</Label>
                <Input
                  id="wiz-age"
                  type="number"
                  min={0}
                  max={120}
                  required
                  value={patientForm.patientAge}
                  onChange={(e) =>
                    setPatientForm((p) => ({
                      ...p,
                      patientAge: e.target.value,
                    }))
                  }
                  placeholder="e.g., 35"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="wiz-gender">Gender *</Label>
                <Select
                  value={patientForm.patientGender}
                  onValueChange={(val: "MALE" | "FEMALE" | "OTHER") =>
                    setPatientForm((p) => ({ ...p, patientGender: val }))
                  }
                >
                  <SelectTrigger id="wiz-gender">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MALE">Male</SelectItem>
                    <SelectItem value="FEMALE">Female</SelectItem>
                    <SelectItem value="OTHER">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="wiz-reason">
                Reason for Visit / Symptoms (Optional)
              </Label>
              <Textarea
                id="wiz-reason"
                rows={2}
                value={patientForm.reason}
                onChange={(e) =>
                  setPatientForm((p) => ({ ...p, reason: e.target.value }))
                }
                placeholder="Brief note for the doctor"
              />
            </div>

            <div className="flex items-start gap-2.5 rounded-xl bg-clinic-bg p-3 text-xs">
              <Checkbox
                id="wiz-wa"
                checked={patientForm.whatsappOptIn}
                onCheckedChange={(checked) =>
                  setPatientForm((p) => ({
                    ...p,
                    whatsappOptIn: checked === true,
                  }))
                }
              />
              <Label htmlFor="wiz-wa" className="font-normal text-clinic-navy">
                I consent to receiving appointment confirmation & reminder
                notifications via WhatsApp and Email.
              </Label>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Right: Summary & Confirm */}
      <div className="lg:col-span-4">
        <Card className="sticky top-28 border-border bg-white shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-clinic-navy">
              <CalendarCheck className="h-5 w-5 text-primary" />
              Booking Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            {activeDoctor ? (
              <>
                <div className="rounded-xl bg-secondary/45 p-4">
                  <div className="text-xs font-semibold text-primary">
                    {activeDoctor.departmentName}
                  </div>
                  <div className="text-base font-bold text-clinic-navy">
                    {activeDoctor.fullName}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {activeDoctor.qualification}
                  </div>
                </div>

                <div className="space-y-2 border-b border-border pb-3">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Date</span>
                    <span className="font-semibold text-clinic-navy">
                      {selectedDate}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Time Slot</span>
                    <span className="font-semibold text-clinic-navy">
                      {selectedSlot
                        ? slotsData?.slots.find((s) => s.time === selectedSlot)
                            ?.label ?? selectedSlot
                        : "Select a slot"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      Consultation Fee
                    </span>
                    <span className="font-bold text-clinic-navy">
                      ₹{activeDoctor.consultationFee}
                    </span>
                  </div>
                </div>

                {submitError && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{submitError}</AlertDescription>
                  </Alert>
                )}

                <Button
                  type="submit"
                  size="lg"
                  className="w-full"
                  disabled={submitting || !selectedSlot}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Confirming Slot...
                    </>
                  ) : (
                    "Confirm Appointment"
                  )}
                </Button>

                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-primary" />
                  Free cancellation up to 4 hours prior to slot.
                </p>
              </>
            ) : (
              <p className="text-muted-foreground">
                Select a department with active doctors to continue.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </form>
  );
}
