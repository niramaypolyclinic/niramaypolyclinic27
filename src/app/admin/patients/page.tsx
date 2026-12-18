"use client";

import { useEffect, useState } from "react";
import { Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AdminDetailsDialog } from "@/components/admin/admin-details-dialog";

interface PatientDirectoryEntry {
  phone: string;
  name: string;
  email?: string;
  appointmentsCount: number;
  diagnosticsCount: number;
  ordersCount: number;
  totalOrderValue: number;
  lastActivity: string;
}

export default function AdminPatientsPage() {
  const [directory, setDirectory] = useState<PatientDirectoryEntry[]>([]);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<PatientDirectoryEntry | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/patients", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) setDirectory(data.directory ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const q = query.trim().toLowerCase();
  const filtered = directory.filter((p) =>
    q
      ? `${p.name} ${p.phone} ${p.email ?? ""}`.toLowerCase().includes(q)
      : true
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-clinic-navy">
          Patients &amp; Pharmacy Customers
        </h1>
        <p className="text-sm text-muted-foreground">
          Unified directory derived from OPD appointments, diagnostics, and COD
          pharmacy orders.
        </p>
      </div>

      <Input
        placeholder="Search name, phone, or email..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="w-full sm:max-w-sm bg-white"
      />

      <Card className="border-border bg-white shadow-xs">
        <CardContent className="pt-6 overflow-x-auto">
          {filtered.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No patients or customers match your search.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead className="hidden md:table-cell">Email</TableHead>
                  <TableHead>Appointments</TableHead>
                  <TableHead className="hidden sm:table-cell">Diagnostics</TableHead>
                  <TableHead className="hidden sm:table-cell">COD Orders</TableHead>
                  <TableHead>Order Spend</TableHead>
                  <TableHead className="text-right">Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((entry) => (
                  <TableRow key={entry.phone}>
                    <TableCell className="font-semibold text-clinic-navy">
                      {entry.name}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{entry.phone}</TableCell>
                    <TableCell className="hidden md:table-cell text-xs text-muted-foreground">
                      {entry.email ?? "—"}
                    </TableCell>
                    <TableCell>{entry.appointmentsCount}</TableCell>
                    <TableCell className="hidden sm:table-cell">
                      {entry.diagnosticsCount}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      {entry.ordersCount}
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-medium">
                      ₹{entry.totalOrderValue.toLocaleString("en-IN")}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelected(entry)}
                      >
                        <Eye className="mr-1.5 h-3.5 w-3.5" />
                        Details
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <AdminDetailsDialog
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelected(null)}
        title={selected?.name ?? "Patient Details"}
        subtitle="Unified Patient & Pharmacy Customer Profile"
        badges={[
          { label: `${selected?.appointmentsCount ?? 0} Appointments` },
          { label: `${selected?.diagnosticsCount ?? 0} Diagnostics`, variant: "outline" },
          { label: `${selected?.ordersCount ?? 0} COD Orders`, variant: "secondary" },
        ]}
        fields={
          selected
            ? [
                { label: "Full Name", value: selected.name },
                { label: "Mobile Number", value: selected.phone },
                { label: "Email Address", value: selected.email || "Not provided" },
                {
                  label: "Total Pharmacy Spend",
                  value: `₹${selected.totalOrderValue.toLocaleString("en-IN")}`,
                },
                {
                  label: "OPD Consultations",
                  value: `${selected.appointmentsCount} booked`,
                },
                {
                  label: "Diagnostic Bookings",
                  value: `${selected.diagnosticsCount} tests`,
                },
                {
                  label: "Pharmacy COD Orders",
                  value: `${selected.ordersCount} orders`,
                },
                {
                  label: "Last Activity",
                  value: selected.lastActivity
                    ? new Date(selected.lastActivity).toLocaleString("en-IN", {
                        timeZone: "Asia/Kolkata",
                      })
                    : "—",
                },
              ]
            : []
        }
      />
    </div>
  );
}
