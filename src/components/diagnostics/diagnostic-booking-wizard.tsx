"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  FlaskConical,
  Loader2,
  Scan,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import type { DiagnosticBookingRecord } from "@/types/operations";
import type {
  DiagnosticCategoryType,
  PublicDiagnosticService,
} from "@/types/public";

interface DiagnosticSlot {
  time: string;
  label: string;
  available: boolean;
  remainingCapacity: number;
}

export function DiagnosticBookingWizard({
  services,
}: {
  services: PublicDiagnosticService[];
}) {
  const searchParams = useSearchParams();
  const initialServiceSlug = searchParams.get("service") ?? "";
  const initialCatParam = searchParams.get("category");
  const matchedService = services.find((s) => s.slug === initialServiceSlug);

  const todayIST = useMemo(() => getTodayIST(), []);
  const defaultDate = useMemo(() => addDaysIST(todayIST, 1), [todayIST]);

  const [category, setCategory] = useState<DiagnosticCategoryType>(
    matchedService?.category ??
      (initialCatParam === "X_RAY" ? "X_RAY" : "BLOOD_TEST")
  );

  const filteredServices = useMemo(
    () => services.filter((s) => s.category === category),
    [services, category]
  );

  const [serviceSlug, setServiceSlug] = useState<string>(
    matchedService?.slug ?? filteredServices[0]?.slug ?? ""
  );
  const [bookingDate, setBookingDate] = useState<string>(defaultDate);
  const [slotTime, setSlotTime] = useState<string>("");

  const [slots, setSlots] = useState<DiagnosticSlot[]>([]);
  const [unavailableReason, setUnavailableReason] = useState<string | null>(
    null
  );
  const [loadingSlots, setLoadingSlots] = useState(true);

  const [patientForm, setPatientForm] = useState({
    patientName: "",
    patientPhone: "",
    patientEmail: "",
    patientAge: "",
    patientGender: "MALE" as "MALE" | "FEMALE" | "OTHER",
    notes: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<DiagnosticBookingRecord | null>(
    null
  );

  const activeService =
    filteredServices.find((s) => s.slug === serviceSlug) ??
    filteredServices[0] ??
    null;

  useEffect(() => {
    const slug = activeService?.slug;
    if (!slug || !bookingDate) return;
    let cancelled = false;
    fetch(
      `/api/diagnostics/slots?serviceSlug=${encodeURIComponent(
        slug
      )}&date=${encodeURIComponent(bookingDate)}`,
      { cache: "no-store" }
    )
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (cancelled) return;
        setLoadingSlots(false);
        if (!ok) {
          toast.error(data.error || "Failed to load slots.");
          return;
        }
        setSlots(data.slots ?? []);
        setUnavailableReason(
          data.isAvailableDay ? null : data.unavailableReason ?? "Unavailable"
        );
        setSlotTime((prev) =>
          (data.slots as DiagnosticSlot[]).some(
            (s) => s.time === prev && s.available
          )
            ? prev
            : ""
        );
      })
      .catch(() => {
        if (!cancelled) {
          setLoadingSlots(false);
          toast.error("Unable to load slots.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [activeService?.slug, bookingDate]);

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeService || !slotTime) {
      setSubmitError("Please choose a diagnostic test and time slot.");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/diagnostics/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceSlug: activeService.slug,
          bookingDate,
          slotTime,
          patientName: patientForm.patientName,
          patientPhone: patientForm.patientPhone,
          patientEmail: patientForm.patientEmail,
          patientAge: Number(patientForm.patientAge),
          patientGender: patientForm.patientGender,
          notes: patientForm.notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || "Could not book diagnostic service.");
        toast.error(data.error || "Booking failed.");
        return;
      }

      setConfirmed(data.booking);
      toast.success(`Diagnostic booking confirmed (${data.booking.bookingCode})!`);
    } catch {
      setSubmitError("Network error while creating diagnostic booking.");
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmed) {
    return (
      <Card className="border-success/40 bg-white shadow-md">
        <CardContent className="p-8 space-y-6">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-success/15 text-success">
              <CheckCircle2 className="h-7 w-7" />
            </span>
            <div>
              <Badge className="bg-success text-white">{confirmed.status}</Badge>
              <h2 className="mt-2 text-2xl font-bold text-clinic-navy">
                Diagnostic Booking Confirmed — {confirmed.bookingCode}
              </h2>
              <p className="text-sm text-muted-foreground">
                Keep this booking code ready at the clinic diagnostic counter.
              </p>
            </div>
          </div>

          <div className="grid gap-4 rounded-2xl border border-border bg-clinic-bg p-5 text-sm sm:grid-cols-2">
            <div>
              <div className="text-xs text-muted-foreground">Test / Scan</div>
              <div className="font-bold text-clinic-navy">
                {confirmed.serviceName}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Date & Slot</div>
              <div className="font-bold text-clinic-navy">
                {confirmed.bookingDate} at {confirmed.slotLabel}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Patient</div>
              <div className="font-medium text-clinic-navy">
                {confirmed.patientName} ({confirmed.patientPhone})
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">
                Test Fee (Pay at Lab Desk)
              </div>
              <div className="font-bold text-primary">
                ₹{confirmed.priceSnapshot}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/patient/diagnostics">
                View in Patient Diagnostics Portal
              </Link>
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setConfirmed(null);
                setSlotTime("");
              }}
            >
              Book Another Test
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <form onSubmit={handleConfirm} className="grid gap-8 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-8">
        <Card className="border-border bg-white shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-clinic-navy">
              {category === "X_RAY" ? (
                <Scan className="h-5 w-5 text-primary" />
              ) : (
                <FlaskConical className="h-5 w-5 text-primary" />
              )}
              1. Select Diagnostic Category & Test
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-3">
              <Button
                type="button"
                variant={category === "BLOOD_TEST" ? "default" : "outline"}
                onClick={() => {
                  setCategory("BLOOD_TEST");
                  const first = services.find((s) => s.category === "BLOOD_TEST");
                  setServiceSlug(first?.slug ?? "");
                  setSlotTime("");
                }}
              >
                <FlaskConical className="mr-2 h-4 w-4" />
                Blood Test Services
              </Button>
              <Button
                type="button"
                variant={category === "X_RAY" ? "default" : "outline"}
                onClick={() => {
                  setCategory("X_RAY");
                  const first = services.find((s) => s.category === "X_RAY");
                  setServiceSlug(first?.slug ?? "");
                  setSlotTime("");
                }}
              >
                <Scan className="mr-2 h-4 w-4" />
                Digital X-Ray Services
              </Button>
            </div>

            <div className="space-y-2">
              <Label htmlFor="diag-select">Select Test / Scan</Label>
              <Select
                value={activeService?.slug ?? ""}
                onValueChange={(val) => {
                  setServiceSlug(val);
                  setSlotTime("");
                }}
              >
                <SelectTrigger id="diag-select">
                  <SelectValue placeholder="Choose diagnostic service" />
                </SelectTrigger>
                <SelectContent>
                  {filteredServices.map((srv) => (
                    <SelectItem key={srv.id} value={srv.slug}>
                      {srv.name} — ₹{srv.discountedPrice ?? srv.price}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {activeService && (
              <div className="rounded-xl bg-secondary/45 p-4 text-xs space-y-1.5">
                <div className="font-semibold text-clinic-navy">
                  Preparation Instructions:
                </div>
                <p className="text-muted-foreground">
                  {activeService.preparationInstructions}
                </p>
                <p className="text-primary font-medium">
                  Report Turnaround: {activeService.reportTurnaround}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border bg-white shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-clinic-navy">
              <Calendar className="h-5 w-5 text-primary" />
              2. Select Date & Time Slot (IST)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              type="date"
              min={todayIST}
              max={addDaysIST(todayIST, 30)}
              value={bookingDate}
              onChange={(e) => setBookingDate(e.target.value)}
              className="w-full sm:w-52"
            />

            {loadingSlots ? (
              <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                Loading diagnostic slots...
              </div>
            ) : unavailableReason ? (
              <Alert className="border-amber-300 bg-amber-50">
                <AlertCircle className="h-4 w-4 text-amber-700" />
                <AlertTitle className="text-amber-900">Closed</AlertTitle>
                <AlertDescription className="text-amber-800">
                  {unavailableReason}
                </AlertDescription>
              </Alert>
            ) : (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                {slots.map((slot) => (
                  <button
                    key={slot.time}
                    type="button"
                    disabled={!slot.available}
                    onClick={() => setSlotTime(slot.time)}
                    className={cn(
                      "rounded-xl border px-3 py-2 text-xs font-semibold transition-all",
                      slotTime === slot.time
                        ? "border-primary bg-primary text-white"
                        : slot.available
                        ? "border-border bg-white text-clinic-navy hover:border-primary hover:bg-secondary/45"
                        : "cursor-not-allowed border-border/50 bg-muted text-muted-foreground/50 line-through"
                    )}
                  >
                    {slot.label}
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border bg-white shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-clinic-navy">
              <User className="h-5 w-5 text-primary" />
              3. Patient Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="diag-name">Full Name *</Label>
                <Input
                  id="diag-name"
                  required
                  value={patientForm.patientName}
                  onChange={(e) =>
                    setPatientForm((p) => ({
                      ...p,
                      patientName: e.target.value,
                    }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="diag-phone">Mobile Number *</Label>
                <Input
                  id="diag-phone"
                  required
                  value={patientForm.patientPhone}
                  onChange={(e) =>
                    setPatientForm((p) => ({
                      ...p,
                      patientPhone: e.target.value,
                    }))
                  }
                  placeholder="10-digit mobile"
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="diag-email">Email (Optional)</Label>
                <Input
                  id="diag-email"
                  type="email"
                  value={patientForm.patientEmail}
                  onChange={(e) =>
                    setPatientForm((p) => ({
                      ...p,
                      patientEmail: e.target.value,
                    }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="diag-age">Age *</Label>
                <Input
                  id="diag-age"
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
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="diag-gender">Gender *</Label>
                <Select
                  value={patientForm.patientGender}
                  onValueChange={(val: "MALE" | "FEMALE" | "OTHER") =>
                    setPatientForm((p) => ({ ...p, patientGender: val }))
                  }
                >
                  <SelectTrigger id="diag-gender">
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
              <Label htmlFor="diag-notes">Referring Doctor / Notes</Label>
              <Textarea
                id="diag-notes"
                rows={2}
                value={patientForm.notes}
                onChange={(e) =>
                  setPatientForm((p) => ({ ...p, notes: e.target.value }))
                }
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="lg:col-span-4">
        <Card className="sticky top-28 border-border bg-white shadow-sm">
          <CardHeader>
            <CardTitle className="text-clinic-navy">Diagnostic Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            {activeService && (
              <>
                <div className="rounded-xl bg-secondary/45 p-4">
                  <div className="text-xs font-semibold text-primary">
                    {activeService.category === "X_RAY"
                      ? "Digital X-Ray"
                      : "Blood Test"}
                  </div>
                  <div className="font-bold text-clinic-navy">
                    {activeService.name}
                  </div>
                </div>
                <div className="space-y-2 border-b border-border pb-3">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Date</span>
                    <span className="font-semibold">{bookingDate}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Slot</span>
                    <span className="font-semibold">
                      {slotTime
                        ? slots.find((s) => s.time === slotTime)?.label ??
                          slotTime
                        : "Select a slot"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Test Fee</span>
                    <span className="font-bold text-clinic-navy">
                      ₹{activeService.discountedPrice ?? activeService.price}
                    </span>
                  </div>
                </div>
              </>
            )}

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
              disabled={submitting || !slotTime}
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Confirming Test...
                </>
              ) : (
                "Confirm Diagnostic Booking"
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    </form>
  );
}
