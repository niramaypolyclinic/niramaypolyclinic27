"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye, Plus } from "lucide-react";
import { toast } from "sonner";
import { AdminDetailsDialog } from "@/components/admin/admin-details-dialog";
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
import { PREVIEW_DEPARTMENTS, PREVIEW_DOCTORS } from "@/lib/clinic-seed-preview";
import { addDaysIST, getTodayIST } from "@/lib/timezone";
import type { AppointmentRecord, AppointmentSlot } from "@/types/operations";

export default function AdminAppointmentsPage() {
  const [appointments, setAppointments] = useState<AppointmentRecord[]>([]);
  const [selected, setSelected] = useState<AppointmentRecord | null>(null);
  const [filters, setFilters] = useState({
    doctorSlug: "ALL",
    departmentSlug: "ALL",
    date: "",
    query: "",
  });

  // Manual Walk-in Booking State
  const [showCreate, setShowCreate] = useState(false);
  const [manualForm, setManualForm] = useState({
    doctorSlug: PREVIEW_DOCTORS[0].slug,
    appointmentDate: "",
    slotTime: "",
    patientName: "",
    patientPhone: "",
    patientAge: "30",
    patientGender: "MALE" as "MALE" | "FEMALE" | "OTHER",
    reason: "Walk-in / phone desk booking",
  });
  const [manualSlots, setManualSlots] = useState<AppointmentSlot[]>([]);

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (filters.doctorSlug !== "ALL") {
      params.set("doctorSlug", filters.doctorSlug);
    }
    if (filters.departmentSlug !== "ALL") {
      params.set("departmentSlug", filters.departmentSlug);
    }
    if (filters.date) params.set("date", filters.date);
    if (filters.query) params.set("query", filters.query);

    const res = await fetch(`/api/appointments?${params.toString()}`, {
      cache: "no-store",
    });
    const data = await res.json();
    setAppointments(data.appointments ?? []);
  }, [filters]);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (filters.doctorSlug !== "ALL") {
      params.set("doctorSlug", filters.doctorSlug);
    }
    if (filters.departmentSlug !== "ALL") {
      params.set("departmentSlug", filters.departmentSlug);
    }
    if (filters.date) params.set("date", filters.date);
    if (filters.query) params.set("query", filters.query);

    fetch(`/api/appointments?${params.toString()}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) setAppointments(data.appointments ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [filters]);

  useEffect(() => {
    if (!showCreate) return;
    const targetDate =
      manualForm.appointmentDate || addDaysIST(getTodayIST(), 1);
    fetch(
      `/api/appointments/slots?doctorSlug=${encodeURIComponent(
        manualForm.doctorSlug
      )}&date=${encodeURIComponent(targetDate)}`,
      { cache: "no-store" }
    )
      .then((r) => r.json())
      .then((d) => {
        const available = (d.slots ?? []).filter(
          (s: AppointmentSlot) => s.available
        );
        setManualSlots(available);
        setManualForm((prev) => ({
          ...prev,
          appointmentDate: prev.appointmentDate || targetDate,
          slotTime: available[0]?.time ?? "",
        }));
      })
      .catch(() => {});
  }, [showCreate, manualForm.doctorSlug, manualForm.appointmentDate]);

  const handleManualCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/appointments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...manualForm,
        patientAge: Number(manualForm.patientAge),
        isManualWalkIn: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Unable to create appointment.");
      return;
    }
    toast.success(`Manual booking created (${data.appointment.bookingCode}).`);
    setShowCreate(false);
    setManualForm((p) => ({ ...p, patientName: "", patientPhone: "" }));
    await load();
  };

  const handleAction = async (
    id: string,
    payload: Record<string, unknown>,
    successMsg: string
  ) => {
    const res = await fetch(`/api/appointments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Action failed.");
      return;
    }
    toast.success(successMsg);
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-clinic-navy">
            Appointments Management
          </h1>
          <p className="text-sm text-muted-foreground">
            Filter, confirm, cancel, or create walk-in appointments.
          </p>
        </div>
        <Button onClick={() => setShowCreate((v) => !v)}>
          <Plus className="mr-2 h-4 w-4" />
          {showCreate ? "Close Manual Form" : "Manual Walk-In Booking"}
        </Button>
      </div>

      {showCreate && (
        <Card className="border-primary/40 bg-white shadow-sm">
          <CardHeader>
            <CardTitle className="text-base text-clinic-navy">
              Create Manual Desk Appointment
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleManualCreate}
              className="grid gap-4 sm:grid-cols-3"
            >
              <div className="space-y-1.5">
                <Label>Doctor</Label>
                <Select
                  value={manualForm.doctorSlug}
                  onValueChange={(v) =>
                    setManualForm((p) => ({ ...p, doctorSlug: v }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PREVIEW_DOCTORS.map((d) => (
                      <SelectItem key={d.id} value={d.slug}>
                        {d.fullName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Date</Label>
                <Input
                  type="date"
                  value={manualForm.appointmentDate}
                  onChange={(e) =>
                    setManualForm((p) => ({
                      ...p,
                      appointmentDate: e.target.value,
                    }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Available Slot</Label>
                <Select
                  value={manualForm.slotTime}
                  onValueChange={(v) =>
                    setManualForm((p) => ({ ...p, slotTime: v }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="No open slots" />
                  </SelectTrigger>
                  <SelectContent>
                    {manualSlots.map((s) => (
                      <SelectItem key={s.time} value={s.time}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Patient Name</Label>
                <Input
                  required
                  value={manualForm.patientName}
                  onChange={(e) =>
                    setManualForm((p) => ({
                      ...p,
                      patientName: e.target.value,
                    }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>10-Digit Phone</Label>
                <Input
                  required
                  value={manualForm.patientPhone}
                  onChange={(e) =>
                    setManualForm((p) => ({
                      ...p,
                      patientPhone: e.target.value,
                    }))
                  }
                />
              </div>
              <div className="flex items-end">
                <Button
                  type="submit"
                  className="w-full"
                  disabled={!manualForm.slotTime}
                >
                  Save Walk-In Booking
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <div className="grid gap-3 rounded-xl border bg-white p-4 sm:grid-cols-4">
        <Input
          placeholder="Search code, patient, phone..."
          value={filters.query}
          onChange={(e) =>
            setFilters((p) => ({ ...p, query: e.target.value }))
          }
        />
        <Select
          value={filters.doctorSlug}
          onValueChange={(v) => setFilters((p) => ({ ...p, doctorSlug: v }))}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Doctors</SelectItem>
            {PREVIEW_DOCTORS.map((d) => (
              <SelectItem key={d.id} value={d.slug}>
                {d.fullName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={filters.departmentSlug}
          onValueChange={(v) =>
            setFilters((p) => ({ ...p, departmentSlug: v }))
          }
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Departments</SelectItem>
            {PREVIEW_DEPARTMENTS.map((d) => (
              <SelectItem key={d.id} value={d.slug}>
                {d.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          type="date"
          value={filters.date}
          onChange={(e) => setFilters((p) => ({ ...p, date: e.target.value }))}
        />
      </div>

      {/* List */}
      <div className="grid gap-4">
        {appointments.map((apt) => (
          <Card key={apt.id} className="border-border bg-white shadow-xs">
            <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5 text-sm">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-muted-foreground">
                    {apt.bookingCode}
                  </span>
                  <Badge
                    variant={
                      apt.status === "CANCELLED" || apt.status === "NO_SHOW"
                        ? "destructive"
                        : "default"
                    }
                  >
                    {apt.status}
                  </Badge>
                </div>
                <div className="font-bold text-clinic-navy">
                  {apt.patientName} ({apt.patientPhone}) → {apt.doctorName}
                </div>
                <div className="text-xs text-muted-foreground">
                  {apt.departmentName} • {apt.appointmentDate} at{" "}
                  {apt.slotLabel} (IST)
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setSelected(apt)}
                >
                  <Eye className="mr-1.5 h-3.5 w-3.5" />
                  Details
                </Button>
                {apt.status === "PENDING" && (
                  <Button
                    size="sm"
                    onClick={() =>
                      handleAction(
                        apt.id,
                        { action: "STATUS", status: "CONFIRMED" },
                        "Appointment confirmed."
                      )
                    }
                  >
                    Confirm
                  </Button>
                )}
                {(apt.status === "PENDING" || apt.status === "CONFIRMED") && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        handleAction(
                          apt.id,
                          { action: "STATUS", status: "COMPLETED" },
                          "Marked completed."
                        )
                      }
                    >
                      Complete
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-destructive border-destructive/40"
                      onClick={() =>
                        handleAction(
                          apt.id,
                          {
                            action: "CANCEL",
                            reason: "Cancelled by clinic admin",
                            bypassPolicy: true,
                          },
                          "Cancelled & slot released."
                        )
                      }
                    >
                      Cancel
                    </Button>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <AdminDetailsDialog
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelected(null)}
        title={`Appointment ${selected?.bookingCode ?? ""}`}
        subtitle={`${selected?.doctorName ?? ""} • ${selected?.departmentName ?? ""}`}
        badges={
          selected
            ? [
                {
                  label: selected.status,
                  variant:
                    selected.status === "CANCELLED" || selected.status === "NO_SHOW"
                      ? "destructive"
                      : "default",
                },
                { label: `₹${selected.consultationFee} Fee`, variant: "secondary" },
              ]
            : []
        }
        fields={
          selected
            ? [
                { label: "Patient Name", value: selected.patientName },
                { label: "Mobile Number", value: selected.patientPhone },
                { label: "Email Address", value: selected.patientEmail || "Not provided" },
                { label: "Age / Gender", value: `${selected.patientAge} yrs • ${selected.patientGender}` },
                { label: "Appointment Date", value: selected.appointmentDate },
                { label: "Time Slot (IST)", value: `${selected.slotLabel} (${selected.slotTime})` },
                { label: "Consultation Fee", value: `₹${selected.consultationFee.toLocaleString("en-IN")}` },
                {
                  label: "Created At",
                  value: new Date(selected.createdAt).toLocaleString("en-IN", {
                    timeZone: "Asia/Kolkata",
                  }),
                },
                { label: "Reason / Notes", value: selected.reason || "Routine consultation", fullWidth: true },
                ...(selected.cancellationReason
                  ? [{ label: "Cancellation Reason", value: selected.cancellationReason, fullWidth: true }]
                  : []),
              ]
            : []
        }
      />
    </div>
  );
}
