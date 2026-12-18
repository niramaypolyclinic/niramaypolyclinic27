"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminDeleteDialog } from "@/components/admin/admin-delete-dialog";
import { AdminDetailsDialog } from "@/components/admin/admin-details-dialog";
import { Badge } from "@/components/ui/badge";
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
  const [selected, setSelected] = useState<DiagnosticBookingRecord | null>(null);
  const [editing, setEditing] = useState<DiagnosticBookingRecord | null>(null);
  const [editForm, setEditForm] = useState({
    patientName: "",
    patientPhone: "",
    patientEmail: "",
    bookingDate: "",
    slotTime: "",
    status: "CONFIRMED" as DiagnosticBookingStatus,
    notes: "",
  });
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingTarget, setDeletingTarget] = useState<DiagnosticBookingRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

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

      <div className="flex flex-col gap-3 rounded-xl border bg-white p-4 sm:flex-row">
        <Input
          placeholder="Search patient, phone, test, or booking code..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full sm:max-w-sm"
        />
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-full sm:w-48">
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

              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setSelected(b)}
                >
                  <Eye className="mr-1.5 h-3.5 w-3.5" />
                  Details
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setEditing(b);
                    setEditForm({
                      patientName: b.patientName,
                      patientPhone: b.patientPhone,
                      patientEmail: b.patientEmail ?? "",
                      bookingDate: b.bookingDate,
                      slotTime: b.slotTime,
                      status: b.status,
                      notes: b.notes ?? "",
                    });
                  }}
                >
                  <Pencil className="mr-1.5 h-3.5 w-3.5" />
                  Edit
                </Button>
                {b.status !== "CANCELLED" && b.status !== "COMPLETED" && (
                  <>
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
                  </>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => setDeletingTarget(b)}
                  aria-label={`Delete booking ${b.bookingCode}`}
                >
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                  Delete
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <AdminDetailsDialog
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelected(null)}
        title={selected?.serviceName ?? "Diagnostic Booking Details"}
        subtitle={`Booking Code: ${selected?.bookingCode ?? ""}`}
        badges={
          selected
            ? [
                { label: selected.category === "X_RAY" ? "Imaging / X-Ray / USG" : "Blood & Pathology", variant: "outline" },
                { label: selected.status, variant: selected.status === "CANCELLED" ? "destructive" : "default" },
              ]
            : []
        }
        fields={
          selected
            ? [
                { label: "Patient Name", value: selected.patientName },
                { label: "Mobile Number", value: selected.patientPhone },
                { label: "Email Address", value: selected.patientEmail || "Not provided" },
                { label: "Age / Gender", value: `${selected.patientAge} yrs • ${selected.patientGender}` },
                { label: "Booking Date", value: selected.bookingDate },
                { label: "IST Time Slot", value: selected.slotLabel },
                { label: "Fee Snapshot", value: `₹${selected.priceSnapshot.toLocaleString("en-IN")}` },
                { label: "Service Slug", value: selected.serviceSlug },
                { label: "Preparation / Notes", value: selected.notes || "No special notes", fullWidth: true },
              ]
            : []
        }
      />

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="sm:max-w-lg rounded-2xl bg-white">
          <DialogHeader className="text-left">
            <DialogTitle className="text-clinic-navy">
              Edit Diagnostic Booking {editing?.bookingCode}
            </DialogTitle>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!editing) return;
              setSavingEdit(true);
              const res = await fetch(`/api/diagnostics/bookings/${editing.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(editForm),
              });
              const data = await res.json();
              setSavingEdit(false);
              if (!res.ok) {
                toast.error(data.error || "Unable to update diagnostic booking.");
                return;
              }
              toast.success(`Updated booking ${editing.bookingCode}.`);
              setEditing(null);
              await load();
            }}
            className="grid gap-3.5 sm:grid-cols-2"
          >
            <div className="space-y-1.5">
              <Label>Patient Name</Label>
              <Input
                required
                value={editForm.patientName}
                onChange={(e) => setEditForm((p) => ({ ...p, patientName: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>10-Digit Mobile</Label>
              <Input
                required
                value={editForm.patientPhone}
                onChange={(e) => setEditForm((p) => ({ ...p, patientPhone: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Email (optional)</Label>
              <Input
                type="email"
                value={editForm.patientEmail}
                onChange={(e) => setEditForm((p) => ({ ...p, patientEmail: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select
                value={editForm.status}
                onValueChange={(v) =>
                  setEditForm((p) => ({ ...p, status: v as DiagnosticBookingStatus }))
                }
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="CONFIRMED">Confirmed</SelectItem>
                  <SelectItem value="SAMPLE_COLLECTED">Sample Collected</SelectItem>
                  <SelectItem value="COMPLETED">Completed</SelectItem>
                  <SelectItem value="CANCELLED">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Booking Date</Label>
              <Input
                type="date"
                required
                value={editForm.bookingDate}
                onChange={(e) => setEditForm((p) => ({ ...p, bookingDate: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Slot Time (HH:mm)</Label>
              <Input
                required
                value={editForm.slotTime}
                onChange={(e) => setEditForm((p) => ({ ...p, slotTime: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Notes</Label>
              <Input
                value={editForm.notes}
                onChange={(e) => setEditForm((p) => ({ ...p, notes: e.target.value }))}
              />
            </div>
            <DialogFooter className="sm:col-span-2 pt-2">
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
        title="Delete Diagnostic Booking"
        itemName={
          deletingTarget
            ? `${deletingTarget.bookingCode} (${deletingTarget.patientName})`
            : undefined
        }
        description="This permanently deletes the diagnostic booking record."
        deleting={deleting}
        onConfirm={async () => {
          if (!deletingTarget) return;
          setDeleting(true);
          const res = await fetch(`/api/diagnostics/bookings/${deletingTarget.id}`, {
            method: "DELETE",
          });
          const data = await res.json();
          setDeleting(false);
          if (!res.ok) {
            toast.error(data.error || "Unable to delete booking.");
            return;
          }
          toast.success(`Deleted booking ${deletingTarget.bookingCode}.`);
          setDeletingTarget(null);
          await load();
        }}
      />
    </div>
  );
}
