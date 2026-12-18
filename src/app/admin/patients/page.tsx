"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminDeleteDialog } from "@/components/admin/admin-delete-dialog";
import { AdminDetailsDialog } from "@/components/admin/admin-details-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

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
  const [editing, setEditing] = useState<PatientDirectoryEntry | null>(null);
  const [editForm, setEditForm] = useState({ fullName: "", phone: "", email: "" });
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingTarget, setDeletingTarget] = useState<PatientDirectoryEntry | null>(null);
  const [deleting, setDeleting] = useState(false);

  const refresh = useCallback(async () => {
    const res = await fetch("/api/admin/patients", { cache: "no-store" });
    const data = await res.json();
    setDirectory(data.directory ?? []);
  }, []);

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
                  <TableHead className="text-right">Actions</TableHead>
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
                      <div className="flex justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setSelected(entry)}
                        >
                          <Eye className="mr-1.5 h-3.5 w-3.5" />
                          Details
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setEditing(entry);
                            setEditForm({
                              fullName: entry.name,
                              phone: entry.phone,
                              email: entry.email ?? "",
                            });
                          }}
                        >
                          <Pencil className="mr-1.5 h-3.5 w-3.5" />
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => setDeletingTarget(entry)}
                          aria-label={`Delete ${entry.name}`}
                        >
                          <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                          Delete
                        </Button>
                      </div>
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

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="sm:max-w-md rounded-2xl bg-white">
          <DialogHeader className="text-left">
            <DialogTitle className="text-clinic-navy">
              Edit Patient / Customer
            </DialogTitle>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!editing) return;
              setSavingEdit(true);
              const res = await fetch("/api/admin/patients", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  originalPhone: editing.phone,
                  fullName: editForm.fullName,
                  phone: editForm.phone,
                  email: editForm.email,
                }),
              });
              const data = await res.json();
              setSavingEdit(false);
              if (!res.ok) {
                toast.error(data.error || "Unable to update patient.");
                return;
              }
              toast.success(`Updated ${editForm.fullName}.`);
              setEditing(null);
              if (data.directory) {
                setDirectory(data.directory);
              } else {
                await refresh();
              }
            }}
            className="space-y-3.5"
          >
            <div className="space-y-1.5">
              <Label>Full Name</Label>
              <Input
                required
                value={editForm.fullName}
                onChange={(e) => setEditForm((p) => ({ ...p, fullName: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>10-Digit Mobile</Label>
              <Input
                required
                value={editForm.phone}
                onChange={(e) => setEditForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Email (optional)</Label>
              <Input
                type="email"
                value={editForm.email}
                onChange={(e) => setEditForm((p) => ({ ...p, email: e.target.value }))}
              />
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingEdit}>
                {savingEdit ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AdminDeleteDialog
        open={Boolean(deletingTarget)}
        onOpenChange={(open) => !open && setDeletingTarget(null)}
        title="Delete Patient Profile"
        itemName={
          deletingTarget ? `${deletingTarget.name} (${deletingTarget.phone})` : undefined
        }
        description="Unreferenced patient profiles with no linked bookings or orders will be deleted."
        deleting={deleting}
        onConfirm={async () => {
          if (!deletingTarget) return;
          setDeleting(true);
          const res = await fetch(
            `/api/admin/patients?phone=${encodeURIComponent(deletingTarget.phone)}`,
            { method: "DELETE" }
          );
          const data = await res.json();
          setDeleting(false);
          if (!res.ok) {
            toast.error(data.error || "Unable to delete patient.");
            return;
          }
          toast.success(`Deleted ${deletingTarget.name}.`);
          setDeletingTarget(null);
          await refresh();
        }}
      />
    </div>
  );
}
