"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CalendarCheck,
  ClipboardList,
  Download,
  FlaskConical,
  IndianRupee,
  Package,
  ShieldCheck,
  Stethoscope,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  recentAppointments?: {
    id: string;
    bookingCode: string;
    patientName: string;
    doctorName: string;
    departmentName: string;
    appointmentDate: string;
    slotLabel: string;
    status: string;
    fee: number;
  }[];
  recentOrders?: {
    id: string;
    orderNumber: string;
    customerName: string;
    pincode: string;
    totalAmount: number;
    orderStatus: string;
    paymentStatus: string;
    createdAt: string;
  }[];
  lowStockAlerts?: {
    id: string;
    name: string;
    sku: string;
    stockQuantity: number;
  }[];
}

function getStatusVariant(status: string): "default" | "secondary" | "destructive" | "outline" {
  if (status === "CANCELLED" || status === "NO_SHOW" || status === "RETURNED") {
    return "destructive";
  }
  if (status === "COMPLETED" || status === "DELIVERED" || status === "PAID") {
    return "secondary";
  }
  if (status === "PENDING") {
    return "outline";
  }
  return "default";
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/analytics", { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw new Error("Unable to load analytics");
        return (await r.json()) as AnalyticsResponse;
      })
      .then((json) => {
        if (!cancelled) setData(json);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load dashboard.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <Card className="rounded-2xl border-destructive/30 bg-white p-8 text-sm text-destructive">
        {error}
      </Card>
    );
  }

  if (!data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-36 w-full rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-2xl" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-80 w-full rounded-2xl" />
          <Skeleton className="h-80 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  const { kpis, charts } = data;
  const recentAppointments = data.recentAppointments ?? [];
  const recentOrders = data.recentOrders ?? [];
  const lowStockAlerts = data.lowStockAlerts ?? [];

  const kpiCards = [
    {
      title: "Appointments",
      subtitle: "Today / Upcoming / Total",
      value: `${kpis.todayAppointments} / ${kpis.upcomingAppointments} / ${kpis.totalAppointments}`,
      icon: CalendarCheck,
      href: "/admin/appointments",
      iconWrap: "bg-primary/10 text-primary",
      accent: "border-l-4 border-l-primary",
    },
    {
      title: "Doctors & Patients",
      subtitle: "Active Doctors / Registered Patients",
      value: `${kpis.totalDoctors} / ${kpis.totalPatients}`,
      icon: Stethoscope,
      href: "/admin/doctors",
      iconWrap: "bg-sky-500/10 text-sky-600",
      accent: "border-l-4 border-l-sky-500",
    },
    {
      title: "Diagnostic Bookings",
      subtitle: "X-Ray, USG, ECG & Pathology",
      value: String(kpis.totalDiagnosticBookings),
      icon: FlaskConical,
      href: "/admin/diagnostics",
      iconWrap: "bg-indigo-500/10 text-indigo-600",
      accent: "border-l-4 border-l-indigo-500",
    },
    {
      title: "Pharmacy Orders",
      subtitle: "Pending / Total COD Orders",
      value: `${kpis.pendingOrders} / ${kpis.totalPharmacyOrders}`,
      icon: ClipboardList,
      href: "/admin/orders",
      iconWrap: "bg-amber-500/10 text-amber-600",
      accent: "border-l-4 border-l-amber-500",
    },
    {
      title: "Pharmacy Revenue",
      subtitle: `COD Collected: ₹${kpis.codCollectedRevenue.toLocaleString("en-IN")}`,
      value: `₹${kpis.monthlyPharmacyRevenue.toLocaleString("en-IN")}`,
      icon: IndianRupee,
      href: "/admin/reports",
      iconWrap: "bg-emerald-500/10 text-emerald-600",
      accent: "border-l-4 border-l-emerald-500",
    },
    {
      title: "Low-Stock Medicines",
      subtitle: "Active SKUs with ≤ 30 units",
      value: String(kpis.lowStockMedicines),
      icon: AlertTriangle,
      href: "/admin/inventory",
      iconWrap:
        kpis.lowStockMedicines > 0
          ? "bg-rose-500/10 text-rose-600"
          : "bg-emerald-500/10 text-emerald-600",
      accent:
        kpis.lowStockMedicines > 0
          ? "border-l-4 border-l-rose-500"
          : "border-l-4 border-l-emerald-500",
    },
  ];

  return (
    <div className="space-y-5">
      {/* Compact Executive Header Bar */}
      <section className="relative overflow-hidden rounded-xl bg-gradient-to-r from-[#183344] via-[#145d72] to-[#147D92] px-5 py-4 text-white shadow-xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-secondary">
              <ShieldCheck className="h-3 w-3" />
              Niramay Polyclinic Operations Center
            </div>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              Clinic, Diagnostics &amp; Pharmacy Overview
            </h1>
            <p className="text-xs text-white/80">
              Live KPIs across Multi-Speciality OPD, Digital X-Ray, USG &amp;
              Pathology, and In-House COD Pharmacy (Asia/Kolkata).
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              asChild
              size="sm"
              className="rounded-lg bg-white text-clinic-navy hover:bg-secondary shadow-2xs"
            >
              <Link href="/admin/appointments">
                <CalendarCheck className="mr-1.5 h-3.5 w-3.5" />
                Appointments
              </Link>
            </Button>
            <Button
              asChild
              size="sm"
              variant="secondary"
              className="rounded-lg bg-white/15 text-white border border-white/25 hover:bg-white/25"
            >
              <Link href="/admin/patients">
                <Users className="mr-1.5 h-3.5 w-3.5" />
                Patients
              </Link>
            </Button>
            <Button
              asChild
              size="sm"
              variant="secondary"
              className="rounded-lg bg-white/15 text-white border border-white/25 hover:bg-white/25"
            >
              <Link href="/admin/reports">
                <Download className="mr-1.5 h-3.5 w-3.5" />
                Export CSV
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Standard Compact KPI Cards */}
      <section className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.title}
              href={card.href}
              className="group block focus-visible:outline-none"
            >
              <Card
                className={`gap-0 py-0 rounded-xl border-border/80 bg-white shadow-2xs transition-all group-hover:-translate-y-0.5 group-hover:shadow-md ${card.accent}`}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {card.title}
                      </p>
                      <p className="text-xl font-bold tracking-tight text-clinic-navy tabular-nums">
                        {card.value}
                      </p>
                    </div>
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${card.iconWrap}`}
                    >
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
                    <span className="truncate text-muted-foreground">
                      {card.subtitle}
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-primary group-hover:underline">
                      Manage
                      <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </section>

      {/* Analytics Charts */}
      <AdminAnalyticsCharts charts={charts} />

      {/* Live Operational Activity Tables */}
      <section className="grid gap-4 xl:grid-cols-12">
        {/* Recent Appointments */}
        <Card size="sm" className="rounded-xl border-border/80 bg-white shadow-2xs xl:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <div>
              <CardTitle className="text-sm font-bold text-clinic-navy">
                Recent OPD Appointments
              </CardTitle>
              <CardDescription className="text-xs">
                Latest scheduled doctor consultations
              </CardDescription>
            </div>
            <Button asChild size="sm" variant="outline" className="rounded-lg">
              <Link href="/admin/appointments">View All</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recentAppointments.length === 0 ? (
              <div className="rounded-lg border border-dashed py-6 text-center text-xs text-muted-foreground">
                No appointments booked yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Code</TableHead>
                      <TableHead className="text-xs">Patient</TableHead>
                      <TableHead className="text-xs">Doctor</TableHead>
                      <TableHead className="text-xs">Slot</TableHead>
                      <TableHead className="text-xs text-right">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentAppointments.map((apt) => (
                      <TableRow key={apt.id}>
                        <TableCell className="font-mono text-xs font-medium text-clinic-navy">
                          {apt.bookingCode}
                        </TableCell>
                        <TableCell className="text-xs font-medium">
                          {apt.patientName}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          <div>{apt.doctorName}</div>
                          <div className="text-[11px]">{apt.departmentName}</div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {apt.appointmentDate} · {apt.slotLabel}
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge variant={getStatusVariant(apt.status)} className="text-[11px]">
                            {apt.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Orders & Low Stock */}
        <div className="space-y-4 xl:col-span-5">
          <Card size="sm" className="rounded-xl border-border/80 bg-white shadow-2xs">
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
              <div>
                <CardTitle className="text-sm font-bold text-clinic-navy">
                  Recent COD Pharmacy Orders
                </CardTitle>
                <CardDescription className="text-xs">
                  Latest medicine orders &amp; payment status
                </CardDescription>
              </div>
              <Button asChild size="sm" variant="outline" className="rounded-lg">
                <Link href="/admin/orders">Orders</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {recentOrders.length === 0 ? (
                <div className="rounded-lg border border-dashed py-6 text-center text-xs text-muted-foreground">
                  No pharmacy orders placed yet.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {recentOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-clinic-bg/40 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-clinic-navy">
                            {ord.orderNumber}
                          </span>
                          <Badge variant={getStatusVariant(ord.orderStatus)} className="text-[10px]">
                            {ord.orderStatus}
                          </Badge>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {ord.customerName} • PIN {ord.pincode}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-sm font-bold text-clinic-navy tabular-nums">
                          ₹{ord.totalAmount.toLocaleString("en-IN")}
                        </div>
                        <div className="text-[10px] font-medium text-muted-foreground">
                          {ord.paymentStatus}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card size="sm" className="rounded-xl border-border/80 bg-white shadow-2xs">
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-sm font-bold text-clinic-navy">
                  <Package className="h-4 w-4 text-primary" />
                  Low-Stock Watchlist
                </CardTitle>
                <CardDescription className="text-xs">
                  Active medicines at or below 30 units
                </CardDescription>
              </div>
              <Button asChild size="sm" variant="outline" className="rounded-lg">
                <Link href="/admin/inventory">Restock</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {lowStockAlerts.length === 0 ? (
                <div className="rounded-lg border border-dashed py-5 text-center text-xs text-muted-foreground">
                  All active medicines have healthy stock levels.
                </div>
              ) : (
                <div className="space-y-2">
                  {lowStockAlerts.map((med) => (
                    <div
                      key={med.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-amber-200/80 bg-amber-50/50 px-3 py-1.5"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-clinic-navy">
                          {med.name}
                        </div>
                        <div className="font-mono text-[11px] text-muted-foreground">
                          SKU: {med.sku}
                        </div>
                      </div>
                      <Badge
                        variant={med.stockQuantity <= 10 ? "destructive" : "outline"}
                        className="shrink-0 font-mono text-xs"
                      >
                        {med.stockQuantity} left
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
