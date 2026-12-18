"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  DiagnosticBookingRecord,
  DiagnosticBookingStatus,
} from "@/types/operations";

export default function AdminDiagnosticsPage() {
  const [bookings, setBookings] = useState<DiagnosticBookingRecord[]>([]);
  const [category, setCategory] = useState("ALL");
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (category !== "ALL") params.set("category", category);
    if (query) params.set("query", query);
    const res = await fetch(`/api/diagnostics/bookings?${params.toString()}`, {
      cache: "no-store",
    });
    const data = await res.json();
    setBookings(data.bookings ?? []);
  }, [category, query]);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (category !== "ALL") params.set("category", category);
    if (query) params.set("query", query);
    fetch(`/api/diagnostics/bookings?${params.toString()}`, {
      cache: "no-store",
    })
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) setBookings(data.bookings ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [category, query]);

  const updateStatus = async (id: string, status: DiagnosticBookingStatus) => {
    const res = await fetch(`/api/diagnostics/bookings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (res.ok) {
      toast.success(`Diagnostic booking marked ${status}.`);
      await load();
    } else {
      toast.error(data.error || "Failed to update booking.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-clinic-navy">
          Diagnostic Bookings (X-Ray & Blood Tests)
        </h1>
        <p className="text-sm text-muted-foreground">
          Managed independently from doctor consultation appointments.
        </p>
      </div>

      <div className="flex flex-wrap gap-3 rounded-xl border bg-white p-4">
        <Input
          placeholder="Search patient, phone, test, or booking code..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="max-w-sm"
        />
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Categories</SelectItem>
            <SelectItem value="X_RAY">Digital X-Ray</SelectItem>
            <SelectItem value="BLOOD_TEST">Blood Tests</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4">
        {bookings.map((b) => (
          <Card key={b.id} className="border-border bg-white shadow-xs">
            <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5 text-sm">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-muted-foreground">
                    {b.bookingCode}
                  </span>
                  <Badge variant="outline">
                    {b.category === "X_RAY" ? "X-Ray" : "Blood Test"}
                  </Badge>
                  <Badge
                    variant={
                      b.status === "CANCELLED" ? "destructive" : "default"
                    }
                  >
                    {b.status}
                  </Badge>
                </div>
                <div className="font-bold text-clinic-navy">
                  {b.patientName} ({b.patientPhone}) — {b.serviceName}
                </div>
                <div className="text-xs text-muted-foreground">
                  {b.bookingDate} at {b.slotLabel} • Fee: ₹{b.priceSnapshot}
                </div>
              </div>

              {b.status !== "CANCELLED" && b.status !== "COMPLETED" && (
                <div className="flex flex-wrap gap-2">
                  {b.status === "PENDING" && (
                    <Button
                      size="sm"
                      onClick={() => updateStatus(b.id, "CONFIRMED")}
                    >
                      Confirm
                    </Button>
                  )}
                  {b.category === "BLOOD_TEST" &&
                    b.status !== "SAMPLE_COLLECTED" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateStatus(b.id, "SAMPLE_COLLECTED")}
                      >
                        Sample Collected
                      </Button>
                    )}
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => updateStatus(b.id, "COMPLETED")}
                  >
                    Mark Completed
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-destructive border-destructive/40"
                    onClick={() => updateStatus(b.id, "CANCELLED")}
                  >
                    Cancel
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
