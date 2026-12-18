"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, UserX } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PREVIEW_DOCTORS } from "@/lib/clinic-seed-preview";
import type { AppointmentRecord } from "@/types/operations";

export default function DoctorDashboardPage() {
  const [doctorSlug, setDoctorSlug] = useState(PREVIEW_DOCTORS[0].slug);
  const [appointments, setAppointments] = useState<AppointmentRecord[]>([]);

  const load = useCallback(async (slug: string) => {
    const res = await fetch(
      `/api/appointments?doctorSlug=${encodeURIComponent(slug)}`,
      { cache: "no-store" }
    );
    const data = await res.json();
    setAppointments(data.appointments ?? []);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch(
      `/api/appointments?doctorSlug=${encodeURIComponent(doctorSlug)}`,
      { cache: "no-store" }
    )
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) setAppointments(data.appointments ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [doctorSlug]);

  const updateStatus = async (
    id: string,
    status: "COMPLETED" | "NO_SHOW" | "CONFIRMED"
  ) => {
    const res = await fetch(`/api/appointments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "STATUS", status }),
    });
    const data = await res.json();
    if (res.ok) {
      toast.success(`Appointment marked ${status}.`);
      await load(doctorSlug);
    } else {
      toast.error(data.error || "Unable to update status.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-clinic-navy">
            Doctor Consultation Queue
          </h1>
          <p className="text-sm text-muted-foreground">
            Scoped strictly to the selected doctor&apos;s appointments. Pharmacy
            and unrelated clinic records are isolated.
          </p>
        </div>

        <div className="w-full sm:w-64">
          <Select value={doctorSlug} onValueChange={setDoctorSlug}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PREVIEW_DOCTORS.map((d) => (
                <SelectItem key={d.id} value={d.slug}>
                  {d.fullName} ({d.departmentName})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {appointments.length === 0 ? (
        <Card className="border-dashed bg-white p-10 text-center text-sm text-muted-foreground">
          No appointments scheduled for this doctor yet.
        </Card>
      ) : (
        <div className="grid gap-4">
          {appointments.map((apt) => (
            <Card key={apt.id} className="border-border bg-white shadow-xs">
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-2">
                <div>
                  <span className="text-xs font-mono text-muted-foreground">
                    {apt.bookingCode} • {apt.appointmentDate} at {apt.slotLabel}
                  </span>
                  <CardTitle className="text-base text-clinic-navy">
                    {apt.patientName} ({apt.patientAge}y, {apt.patientGender})
                  </CardTitle>
                </div>
                <Badge
                  variant={
                    apt.status === "CANCELLED" || apt.status === "NO_SHOW"
                      ? "destructive"
                      : apt.status === "COMPLETED"
                      ? "secondary"
                      : "default"
                  }
                >
                  {apt.status}
                </Badge>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center justify-between gap-4 text-sm">
                <div className="text-muted-foreground">
                  <div>Phone: {apt.patientPhone}</div>
                  {apt.reason && <div>Visit Reason: {apt.reason}</div>}
                </div>
                {(apt.status === "CONFIRMED" || apt.status === "PENDING") && (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      onClick={() => updateStatus(apt.id, "COMPLETED")}
                    >
                      <CheckCircle2 className="mr-1.5 h-4 w-4" />
                      Mark Completed
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => updateStatus(apt.id, "NO_SHOW")}
                    >
                      <UserX className="mr-1.5 h-4 w-4" />
                      No-Show
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
