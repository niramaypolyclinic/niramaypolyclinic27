"use client";

import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent } from "@/components/ui/card";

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
          Patients & Pharmacy Customers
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
        className="max-w-sm bg-white"
      />

      <Card className="border-border bg-white shadow-xs">
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Appointments</TableHead>
                <TableHead>Diagnostics</TableHead>
                <TableHead>COD Orders</TableHead>
                <TableHead>Order Spend</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((entry) => (
                <TableRow key={entry.phone}>
                  <TableCell className="font-semibold text-clinic-navy">
                    {entry.name}
                  </TableCell>
                  <TableCell>{entry.phone}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {entry.email ?? "-"}
                  </TableCell>
                  <TableCell>{entry.appointmentsCount}</TableCell>
                  <TableCell>{entry.diagnosticsCount}</TableCell>
                  <TableCell>{entry.ordersCount}</TableCell>
                  <TableCell>
                    ₹{entry.totalOrderValue.toLocaleString("en-IN")}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
