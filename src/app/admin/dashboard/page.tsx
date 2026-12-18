"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CalendarCheck,
  ClipboardList,
  FlaskConical,
  IndianRupee,
  Stethoscope,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AdminAnalyticsCharts,
  type AdminChartsData,
} from "@/components/admin/admin-analytics-charts";

interface AnalyticsResponse {
  kpis: {
    totalAppointments: number;
    todayAppointments: number;
    upcomingAppointments: number;
    totalDoctors: number;
    totalPatients: number;
    totalDiagnosticBookings: number;
    totalPharmacyOrders: number;
    pendingOrders: number;
    monthlyPharmacyRevenue: number;
    codCollectedRevenue: number;
    lowStockMedicines: number;
  };
  charts: AdminChartsData;
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<AnalyticsResponse | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/analytics", { cache: "no-store" })
      .then((r) => r.json())
      .then((json: AnalyticsResponse) => {
        if (!cancelled) setData(json);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (!data) {
    return (
      <div className="rounded-xl border bg-white p-8 text-sm text-muted-foreground">
        Loading live clinic analytics...
      </div>
    );
  }

  const { kpis, charts } = data;

  const cards = [
    {
      title: "Appointments (Today / Upcoming / Total)",
      value: `${kpis.todayAppointments} / ${kpis.upcomingAppointments} / ${kpis.totalAppointments}`,
      icon: CalendarCheck,
      href: "/admin/appointments",
    },
    {
      title: "Active Doctors / Patients",
      value: `${kpis.totalDoctors} / ${kpis.totalPatients}`,
      icon: Stethoscope,
      href: "/admin/doctors",
    },
    {
      title: "Diagnostic Bookings",
      value: kpis.totalDiagnosticBookings,
      icon: FlaskConical,
      href: "/admin/diagnostics",
    },
    {
      title: "Pharmacy Orders (Pending / Total)",
      value: `${kpis.pendingOrders} / ${kpis.totalPharmacyOrders}`,
      icon: ClipboardList,
      href: "/admin/orders",
    },
    {
      title: "Pharmacy Revenue (Collected COD)",
      value: `₹${kpis.monthlyPharmacyRevenue.toLocaleString("en-IN")} (₹${kpis.codCollectedRevenue.toLocaleString("en-IN")})`,
      icon: IndianRupee,
      href: "/admin/reports",
    },
    {
      title: "Low-Stock Medicines",
      value: kpis.lowStockMedicines,
      icon: AlertTriangle,
      href: "/admin/inventory",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-clinic-navy">
            ClinicCare Admin Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            Real-time statistics & charts computed from appointments,
            diagnostics, inventory, and COD orders.
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/patients">
              <Users className="mr-1.5 h-4 w-4" />
              Patients
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/admin/reports">View & Export Reports</Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.title} className="border-border bg-white shadow-xs">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {card.title}
                </CardTitle>
                <Icon className="h-4.5 w-4.5 text-primary" />
              </CardHeader>
              <CardContent className="flex items-end justify-between gap-2">
                <div className="text-xl font-bold text-clinic-navy">
                  {card.value}
                </div>
                <Button asChild size="sm" variant="outline">
                  <Link href={card.href}>Manage</Link>
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <AdminAnalyticsCharts charts={charts} />
    </div>
  );
}
