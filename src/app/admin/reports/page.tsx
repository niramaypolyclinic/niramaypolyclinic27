"use client";

import { useState } from "react";
import { Download, Eye, FileSpreadsheet } from "lucide-react";
import { AdminDetailsDialog } from "@/components/admin/admin-details-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface ReportMeta {
  type: string;
  title: string;
  description: string;
  columns: string[];
  format: string;
}

const REPORTS: ReportMeta[] = [
  {
    type: "appointments",
    title: "Appointments Report",
    description:
      "All doctor consultations with dates, IST slots, departments, fees, and statuses.",
    columns: ["Booking Code", "Date", "Slot", "Doctor", "Department", "Patient", "Phone", "Fee (INR)", "Status"],
    format: "RFC-4180 CSV (UTF-8)",
  },
  {
    type: "diagnostics",
    title: "Diagnostic Bookings Report",
    description:
      "Digital X-Ray, USG, ECG, and Blood Test bookings separated by category and completion status.",
    columns: ["Booking Code", "Category", "Service", "Date", "Slot", "Patient", "Phone", "Fee (INR)", "Status"],
    format: "RFC-4180 CSV (UTF-8)",
  },
  {
    type: "orders",
    title: "Pharmacy COD Orders Report",
    description:
      "Complete order summary with order status, Rx review status, PIN codes, and totals.",
    columns: ["Order Number", "Date", "Customer", "Phone", "PIN Code", "Order Status", "Rx Status", "Payment Status", "Total (INR)"],
    format: "RFC-4180 CSV (UTF-8)",
  },
  {
    type: "cod-collection",
    title: "COD Cash Collection Report",
    description:
      "Filtered report of pharmacy orders marked as cash PAID upon delivery.",
    columns: ["Order Number", "Delivered Date", "Customer", "PIN Code", "Cash Collected (INR)", "Payment Status"],
    format: "RFC-4180 CSV (UTF-8)",
  },
  {
    type: "low-stock",
    title: "Low-Stock Medicines Report",
    description:
      "Active medicines at or below reorder threshold (≤ 30 units) for restocking.",
    columns: ["SKU", "Medicine Name", "Brand", "Category", "Stock Quantity", "Selling Price (INR)"],
    format: "RFC-4180 CSV (UTF-8)",
  },
];

export default function AdminReportsPage() {
  const [selected, setSelected] = useState<ReportMeta | null>(null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-clinic-navy">
          Reports &amp; CSV Exports
        </h1>
        <p className="text-sm text-muted-foreground">
          Download operational CSV exports generated directly from live clinic,
          diagnostic, and pharmacy data.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {REPORTS.map((rep) => (
          <Card key={rep.type} className="border-border bg-white shadow-xs">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base text-clinic-navy">
                <FileSpreadsheet className="h-4.5 w-4.5 text-primary" />
                {rep.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-xs leading-relaxed text-muted-foreground">
                {rep.description}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setSelected(rep)}
                >
                  <Eye className="mr-1.5 h-3.5 w-3.5" />
                  Details
                </Button>
                <Button asChild size="sm" className="flex-1">
                  <a href={`/api/admin/reports/export?type=${rep.type}`}>
                    <Download className="mr-2 h-4 w-4" />
                    Export CSV
                  </a>
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <AdminDetailsDialog
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelected(null)}
        title={selected?.title ?? "Report Details"}
        subtitle={selected?.description}
        badges={selected ? [{ label: selected.format, variant: "secondary" }, { label: "Timezone: Asia/Kolkata", variant: "outline" }] : []}
        fields={
          selected
            ? [
                { label: "Export Key", value: selected.type },
                { label: "Endpoint", value: `/api/admin/reports/export?type=${selected.type}` },
                { label: "Included CSV Columns", value: selected.columns.join(" • "), fullWidth: true },
              ]
            : []
        }
      />
    </div>
  );
}
