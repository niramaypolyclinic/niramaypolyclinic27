"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminDeleteDialog } from "@/components/admin/admin-delete-dialog";
import { AdminDetailsDialog } from "@/components/admin/admin-details-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import type { PublicDiagnosticService } from "@/types/public";

export default function AdminDiagnosticServicesPage() {
  const [services, setServices] = useState<PublicDiagnosticService[]>([]);
  const [selected, setSelected] = useState<PublicDiagnosticService | null>(null);
  const [editing, setEditing] = useState<PublicDiagnosticService | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    category: "BLOOD_TEST" as "X_RAY" | "BLOOD_TEST",
    price: "450",
    discountedPrice: "",
    shortDescription: "",
    preparationInstructions: "",
    reportTurnaround: "",
    operatingHours: "",
  });
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingTarget, setDeletingTarget] = useState<PublicDiagnosticService | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState({
    name: "",
    category: "BLOOD_TEST" as "X_RAY" | "BLOOD_TEST",
    price: "450",
    shortDescription: "",
    preparationInstructions: "No special fasting required.",
    reportTurnaround: "Same-day report (6 hours)",
  });

  const refresh = useCallback(async () => {
    const res = await fetch("/api/admin/diagnostic-services", {
      cache: "no-store",
    });
    const data = await res.json();
    setServices(data.services ?? []);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/diagnostic-services", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) setServices(data.services ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/diagnostic-services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        price: Number(form.price),
        description: form.shortDescription,
        operatingHours: "7:30 AM - 7:30 PM (Mon - Sat)",
        isActive: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Unable to add diagnostic service.");
      return;
    }
    toast.success(`Added "${data.service.name}".`);
    setForm((p) => ({ ...p, name: "", shortDescription: "" }));
    await refresh();
  };

  const toggleActive = async (srv: PublicDiagnosticService) => {
    const res = await fetch("/api/admin/diagnostic-services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...srv, isActive: !srv.isActive }),
    });
    if (res.ok) {
      toast.success(
        `${srv.name} ${srv.isActive ? "deactivated" : "activated"}.`
      );
      await refresh();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-clinic-navy">
          Diagnostic Services Catalogue
        </h1>
        <p className="text-sm text-muted-foreground">
          Manage Digital X-Ray and Blood Test offerings, prices, and preparation
          instructions.
        </p>
      </div>

      <Card className="border-border bg-white shadow-xs">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base text-clinic-navy">
            <Plus className="h-4 w-4 text-primary" />
            Add Diagnostic Service
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Service Name</Label>
              <Input
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g., Vitamin D (25-OH)"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select
                value={form.category}
                onValueChange={(v: "X_RAY" | "BLOOD_TEST") =>
                  setForm((p) => ({ ...p, category: v }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="BLOOD_TEST">Blood Test</SelectItem>
                  <SelectItem value="X_RAY">Digital X-Ray</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Price (INR)</Label>
              <Input
                type="number"
                required
                value={form.price}
                onChange={(e) =>
                  setForm((p) => ({ ...p, price: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Description</Label>
              <Input
                required
                value={form.shortDescription}
                onChange={(e) =>
                  setForm((p) => ({ ...p, shortDescription: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>Prep Instructions</Label>
              <Input
                required
                value={form.preparationInstructions}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    preparationInstructions: e.target.value,
                  }))
                }
              />
            </div>
            <div>
              <Button type="submit">Add Diagnostic Service</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {services.map((srv) => (
          <Card key={srv.id} className="border-border bg-white shadow-xs">
            <CardContent className="flex items-start justify-between gap-4 p-5">
              <div className="space-y-1 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-clinic-navy">{srv.name}</span>
                  <Badge variant="outline">
                    {srv.category === "X_RAY" ? "X-Ray" : "Blood Test"}
                  </Badge>
                  <Badge variant={srv.isActive ? "default" : "secondary"}>
                    {srv.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
                <div className="text-xs text-muted-foreground">
                  ₹{srv.discountedPrice ?? srv.price} • {srv.reportTurnaround}
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setSelected(srv)}
                >
                  <Eye className="mr-1.5 h-3.5 w-3.5" />
                  Details
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setEditing(srv);
                    setEditForm({
                      name: srv.name,
                      category: srv.category,
                      price: String(srv.price),
                      discountedPrice: srv.discountedPrice ? String(srv.discountedPrice) : "",
                      shortDescription: srv.shortDescription,
                      preparationInstructions: srv.preparationInstructions,
                      reportTurnaround: srv.reportTurnaround,
                      operatingHours: srv.operatingHours,
                    });
                  }}
                >
                  <Pencil className="mr-1.5 h-3.5 w-3.5" />
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => toggleActive(srv)}
                >
                  {srv.isActive ? "Deactivate" : "Activate"}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => setDeletingTarget(srv)}
                  aria-label={`Delete ${srv.name}`}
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
        title={selected?.name ?? "Diagnostic Service Details"}
        subtitle={`Slug: ${selected?.slug ?? ""}`}
        badges={
          selected
            ? [
                { label: selected.category === "X_RAY" ? "Imaging / X-Ray / USG" : "Blood & Pathology", variant: "outline" },
                { label: selected.isActive ? "Active" : "Inactive", variant: selected.isActive ? "default" : "secondary" },
              ]
            : []
        }
        fields={
          selected
            ? [
                { label: "Standard Price", value: `₹${selected.price.toLocaleString("en-IN")}` },
                {
                  label: "Discounted Price",
                  value: selected.discountedPrice
                    ? `₹${selected.discountedPrice.toLocaleString("en-IN")}`
                    : "No discount",
                },
                { label: "Report Turnaround", value: selected.reportTurnaround },
                { label: "Operating Hours", value: selected.operatingHours },
                { label: "Short Summary", value: selected.shortDescription, fullWidth: true },
                { label: "Full Description", value: selected.description, fullWidth: true },
                {
                  label: "Preparation Instructions",
                  value: selected.preparationInstructions,
                  fullWidth: true,
                },
              ]
            : []
        }
      />

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white">
          <DialogHeader className="text-left">
            <DialogTitle className="text-clinic-navy">
              Edit Diagnostic Service
            </DialogTitle>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!editing) return;
              setSavingEdit(true);
              const res = await fetch("/api/admin/diagnostic-services", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  id: editing.id,
                  name: editForm.name,
                  category: editForm.category,
                  price: Number(editForm.price),
                  discountedPrice: editForm.discountedPrice
                    ? Number(editForm.discountedPrice)
                    : undefined,
                  shortDescription: editForm.shortDescription,
                  description: editForm.shortDescription,
                  preparationInstructions: editForm.preparationInstructions,
                  reportTurnaround: editForm.reportTurnaround,
                  operatingHours: editForm.operatingHours,
                  isActive: editing.isActive,
                }),
              });
              const data = await res.json();
              setSavingEdit(false);
              if (!res.ok) {
                toast.error(data.error || "Unable to update service.");
                return;
              }
              toast.success(`Updated "${data.service.name}".`);
              setEditing(null);
              await refresh();
            }}
            className="grid gap-3.5 sm:grid-cols-2"
          >
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Service Name</Label>
              <Input
                required
                value={editForm.name}
                onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select
                value={editForm.category}
                onValueChange={(v) =>
                  setEditForm((p) => ({ ...p, category: v as "X_RAY" | "BLOOD_TEST" }))
                }
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="BLOOD_TEST">Blood Test</SelectItem>
                  <SelectItem value="X_RAY">Digital X-Ray / USG / ECG</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Standard Price (₹)</Label>
              <Input
                type="number"
                required
                value={editForm.price}
                onChange={(e) => setEditForm((p) => ({ ...p, price: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Discounted Price (₹, optional)</Label>
              <Input
                type="number"
                value={editForm.discountedPrice}
                onChange={(e) => setEditForm((p) => ({ ...p, discountedPrice: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Report Turnaround</Label>
              <Input
                required
                value={editForm.reportTurnaround}
                onChange={(e) => setEditForm((p) => ({ ...p, reportTurnaround: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Operating Hours</Label>
              <Input
                required
                value={editForm.operatingHours}
                onChange={(e) => setEditForm((p) => ({ ...p, operatingHours: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Summary</Label>
              <Input
                required
                value={editForm.shortDescription}
                onChange={(e) => setEditForm((p) => ({ ...p, shortDescription: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Preparation Instructions</Label>
              <Input
                required
                value={editForm.preparationInstructions}
                onChange={(e) =>
                  setEditForm((p) => ({ ...p, preparationInstructions: e.target.value }))
                }
              />
            </div>
            <DialogFooter className="sm:col-span-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingEdit}>
                {savingEdit ? "Saving..." : "Save Service"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AdminDeleteDialog
        open={Boolean(deletingTarget)}
        onOpenChange={(open) => !open && setDeletingTarget(null)}
        title="Delete Diagnostic Service"
        itemName={deletingTarget?.name}
        description="Unreferenced diagnostic test offerings will be permanently removed."
        deleting={deleting}
        onConfirm={async () => {
          if (!deletingTarget) return;
          setDeleting(true);
          const res = await fetch(
            `/api/admin/diagnostic-services?id=${encodeURIComponent(deletingTarget.id)}`,
            { method: "DELETE" }
          );
          const data = await res.json();
          setDeleting(false);
          if (!res.ok) {
            toast.error(data.error || "Unable to delete diagnostic service.");
            return;
          }
          toast.success(`Deleted "${deletingTarget.name}".`);
          setDeletingTarget(null);
          await refresh();
        }}
      />
    </div>
  );
}
