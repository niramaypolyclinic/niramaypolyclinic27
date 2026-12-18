"use client";

import { Download, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const REPORTS = [
  {
    type: "appointments",
    title: "Appointments Report",
    description:
      "All doctor consultations with dates, IST slots, departments, fees, and statuses.",
  },
  {
    type: "diagnostics",
    title: "Diagnostic Bookings Report",
    description:
      "Digital X-Ray and Blood Test bookings separated by category and completion status.",
  },
  {
    type: "orders",
    title: "Pharmacy COD Orders Report",
    description:
      "Complete order summary with order status, Rx review status, PIN codes, and totals.",
  },
  {
    type: "cod-collection",
    title: "COD Cash Collection Report",
    description:
      "Filtered report of pharmacy orders marked as cash PAID upon delivery.",
  },
  {
    type: "low-stock",
    title: "Low-Stock Medicines Report",
    description:
      "Active medicines at or below reorder threshold (≤ 30 units) for restocking.",
  },
];

export default function AdminReportsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-clinic-navy">
          Reports & CSV Exports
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
              <Button asChild size="sm" variant="outline" className="w-full">
                <a href={`/api/admin/reports/export?type=${rep.type}`}>
                  <Download className="mr-2 h-4 w-4" />
                  Export CSV
                </a>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
