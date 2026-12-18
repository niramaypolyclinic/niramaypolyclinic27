"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CalendarCheck, FlaskConical, Pill } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function PatientDashboardPage() {
  const [counts, setCounts] = useState({
    appointments: 0,
    diagnostics: 0,
    orders: 0,
  });

  useEffect(() => {
    Promise.all([
      fetch("/api/appointments").then((r) => r.json()),
      fetch("/api/diagnostics/bookings").then((r) => r.json()),
      fetch("/api/pharmacy/orders").then((r) => r.json()),
    ])
      .then(([a, d, o]) => {
        setCounts({
          appointments: a.appointments?.length ?? 0,
          diagnostics: d.bookings?.length ?? 0,
          orders: o.orders?.length ?? 0,
        });
      })
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-clinic-navy">Patient Overview</h1>
        <p className="text-sm text-muted-foreground">
          Manage your doctor consultations, diagnostic bookings, and Cash on
          Delivery medicine orders.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="border-border bg-white shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Doctor Appointments
            </CardTitle>
            <CalendarCheck className="h-5 w-5 text-primary" />
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="text-3xl font-bold text-clinic-navy">
              {counts.appointments}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm">
                <Link href="/book-appointment">Book New</Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link href="/patient/appointments">View All</Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-white shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Diagnostic Bookings
            </CardTitle>
            <FlaskConical className="h-5 w-5 text-primary" />
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="text-3xl font-bold text-clinic-navy">
              {counts.diagnostics}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm">
                <Link href="/diagnostics/book">Book Test</Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link href="/patient/diagnostics">View All</Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-white shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pharmacy COD Orders
            </CardTitle>
            <Pill className="h-5 w-5 text-primary" />
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="text-3xl font-bold text-clinic-navy">
              {counts.orders}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm">
                <Link href="/pharmacy">Order Medicines</Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link href="/patient/orders">Track Orders</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
