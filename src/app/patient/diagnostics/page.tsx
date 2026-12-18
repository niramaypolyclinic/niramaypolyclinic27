"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { DiagnosticBookingRecord } from "@/types/operations";

export default function PatientDiagnosticsPage() {
  const [bookings, setBookings] = useState<DiagnosticBookingRecord[]>([]);

  const load = useCallback(async () => {
    const res = await fetch("/api/diagnostics/bookings", { cache: "no-store" });
    const data = await res.json();
    setBookings(data.bookings ?? []);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/diagnostics/bookings", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) setBookings(data.bookings ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleCancel = async (id: string) => {
    const res = await fetch(`/api/diagnostics/bookings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "CANCELLED" }),
    });
    if (res.ok) {
      toast.success("Diagnostic booking cancelled.");
      await load();
    } else {
      const data = await res.json();
      toast.error(data.error || "Unable to cancel booking.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-clinic-navy">
            My Diagnostic Bookings
          </h1>
          <p className="text-sm text-muted-foreground">
            Track your scheduled X-ray and blood test slots.
          </p>
        </div>
        <Button asChild>
          <Link href="/diagnostics/book">Book Diagnostic Test</Link>
        </Button>
      </div>

      <div className="grid gap-4">
        {bookings.map((b) => (
          <Card key={b.id} className="border-border bg-white shadow-xs">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div>
                <span className="text-xs font-mono text-muted-foreground">
                  {b.bookingCode} •{" "}
                  {b.category === "X_RAY" ? "Digital X-Ray" : "Blood Test"}
                </span>
                <CardTitle className="text-base text-clinic-navy">
                  {b.serviceName}
                </CardTitle>
              </div>
              <Badge
                variant={b.status === "CANCELLED" ? "destructive" : "default"}
              >
                {b.status}
              </Badge>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center justify-between gap-4 text-sm text-muted-foreground">
              <div>
                <div>
                  <strong className="text-clinic-navy">Slot:</strong>{" "}
                  {b.bookingDate} at {b.slotLabel}
                </div>
                <div>
                  <strong className="text-clinic-navy">Patient:</strong>{" "}
                  {b.patientName} • Fee: ₹{b.priceSnapshot}
                </div>
              </div>
              {(b.status === "CONFIRMED" || b.status === "PENDING") && (
                <Button
                  size="sm"
                  variant="outline"
                  className="text-destructive border-destructive/40"
                  onClick={() => handleCancel(b.id)}
                >
                  Cancel Test
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
