"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { AppointmentRecord } from "@/types/operations";

export default function PatientAppointmentsPage() {
  const [appointments, setAppointments] = useState<AppointmentRecord[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (query = "") => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/appointments?query=${encodeURIComponent(query)}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      setAppointments(data.appointments ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/appointments", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) {
          setAppointments(data.appointments ?? []);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleCancel = async (id: string) => {
    try {
      const res = await fetch(`/api/appointments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CANCEL",
          reason: "Cancelled by patient from portal",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Cannot cancel appointment.");
        return;
      }
      toast.success("Appointment cancelled and slot released.");
      await load(search);
    } catch {
      toast.error("Failed to cancel appointment.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-clinic-navy">
            My Appointments
          </h1>
          <p className="text-sm text-muted-foreground">
            View upcoming & past consultations or cancel eligible bookings (4h
            policy).
          </p>
        </div>
        <Button asChild>
          <Link href="/book-appointment">Book Appointment</Link>
        </Button>
      </div>

      <div className="flex gap-2 max-w-md">
        <Input
          placeholder="Filter by code, name, or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Button variant="outline" onClick={() => load(search)}>
          Search
        </Button>
      </div>

      {loading ? (
        <div className="rounded-xl border bg-white p-8 text-sm text-muted-foreground">
          Loading appointments...
        </div>
      ) : appointments.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-white p-10 text-center text-sm text-muted-foreground">
          No appointments found.
        </div>
      ) : (
        <div className="grid gap-4">
          {appointments.map((apt) => (
            <Card key={apt.id} className="border-border bg-white shadow-xs">
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-2">
                <div>
                  <span className="text-xs font-mono text-muted-foreground">
                    {apt.bookingCode}
                  </span>
                  <CardTitle className="text-base text-clinic-navy">
                    {apt.doctorName} — {apt.departmentName}
                  </CardTitle>
                </div>
                <Badge
                  variant={
                    apt.status === "CANCELLED"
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
                <div className="space-y-1 text-muted-foreground">
                  <div>
                    <strong className="text-clinic-navy">Schedule:</strong>{" "}
                    {apt.appointmentDate} at {apt.slotLabel} (IST)
                  </div>
                  <div>
                    <strong className="text-clinic-navy">Patient:</strong>{" "}
                    {apt.patientName} ({apt.patientPhone}) • Fee: ₹
                    {apt.consultationFee}
                  </div>
                </div>
                {(apt.status === "CONFIRMED" || apt.status === "PENDING") && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-destructive border-destructive/40 hover:bg-destructive/10"
                    onClick={() => handleCancel(apt.id)}
                  >
                    Cancel Appointment
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
