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
import { Textarea } from "@/components/ui/textarea";
import type { PublicDepartment, PublicDoctor } from "@/types/public";

export default function AdminDoctorsPage() {
  const [doctors, setDoctors] = useState<PublicDoctor[]>([]);
  const [departments, setDepartments] = useState<PublicDepartment[]>([]);
  const [selected, setSelected] = useState<PublicDoctor | null>(null);
  const [editing, setEditing] = useState<PublicDoctor | null>(null);
  const [editForm, setEditForm] = useState({
    fullName: "",
    qualification: "",
    specialization: "",
    departmentSlug: "",
    experienceYears: "8",
    consultationFee: "650",
    workingHoursLabel: "10:00 AM - 2:00 PM",
    slotDurationMinutes: "15",
    biography: "",
    isActive: true,
  });
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingTarget, setDeletingTarget] = useState<PublicDoctor | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState({
    fullName: "",
    qualification: "",
    specialization: "",
    departmentSlug: "",
    experienceYears: "8",
    consultationFee: "650",
    workingHoursLabel: "10:00 AM - 2:00 PM",
    biography: "",
  });

  const refresh = useCallback(async () => {
    const [dRes, deptRes] = await Promise.all([
      fetch("/api/admin/doctors", { cache: "no-store" }),
      fetch("/api/admin/departments", { cache: "no-store" }),
    ]);
    const dJson = await dRes.json();
    const deptJson = await deptRes.json();
    setDoctors(dJson.doctors ?? []);
    setDepartments(deptJson.departments ?? []);
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch("/api/admin/doctors", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/admin/departments", { cache: "no-store" }).then((r) =>
        r.json()
      ),
    ])
      .then(([dJson, deptJson]) => {
        if (cancelled) return;
        setDoctors(dJson.doctors ?? []);
        const depts: PublicDepartment[] = deptJson.departments ?? [];
        setDepartments(depts);
        setForm((p) => ({
          ...p,
          departmentSlug: p.departmentSlug || depts[0]?.slug || "",
        }));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/doctors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        experienceYears: Number(form.experienceYears),
        consultationFee: Number(form.consultationFee),
        availableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
        slotDurationMinutes: 15,
        isFeatured: true,
        isActive: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Unable to add doctor.");
      return;
    }
    toast.success(`Added ${data.doctor.fullName} with default schedule.`);
    setForm((p) => ({
      ...p,
      fullName: "",
      qualification: "",
      specialization: "",
      biography: "",
    }));
    await refresh();
  };

  const toggleActive = async (doc: PublicDoctor) => {
    const res = await fetch("/api/admin/doctors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...doc, isActive: !doc.isActive }),
    });
    if (res.ok) {
      toast.success(
        `${doc.fullName} ${doc.isActive ? "deactivated" : "activated"}.`
      );
      await refresh();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-clinic-navy">
          Doctors Management
        </h1>
        <p className="text-sm text-muted-foreground">
          Add unlimited specialist doctors, assign departments, configure fees,
          or deactivate profiles.
        </p>
      </div>

      <Card className="border-border bg-white shadow-xs">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base text-clinic-navy">
            <Plus className="h-4 w-4 text-primary" />
            Add New Doctor
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Full Name</Label>
              <Input
                required
                value={form.fullName}
                onChange={(e) =>
                  setForm((p) => ({ ...p, fullName: e.target.value }))
                }
                placeholder="Dr. Ananya Roy"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Qualification</Label>
              <Input
                required
                value={form.qualification}
                onChange={(e) =>
                  setForm((p) => ({ ...p, qualification: e.target.value }))
                }
                placeholder="MBBS, MD (Dermatology)"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Specialization</Label>
              <Input
                required
                value={form.specialization}
                onChange={(e) =>
                  setForm((p) => ({ ...p, specialization: e.target.value }))
                }
                placeholder="Consultant Dermatologist"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Department</Label>
              <Select
                value={form.departmentSlug}
                onValueChange={(v) =>
                  setForm((p) => ({ ...p, departmentSlug: v }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {departments.map((d) => (
                    <SelectItem key={d.id} value={d.slug}>
                      {d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Experience (Years)</Label>
              <Input
                type="number"
                required
                value={form.experienceYears}
                onChange={(e) =>
                  setForm((p) => ({ ...p, experienceYears: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>Consultation Fee (INR)</Label>
              <Input
                type="number"
                required
                value={form.consultationFee}
                onChange={(e) =>
                  setForm((p) => ({ ...p, consultationFee: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5 sm:col-span-3">
              <Label>Clinical Biography</Label>
              <Textarea
                required
                rows={2}
                value={form.biography}
                onChange={(e) =>
                  setForm((p) => ({ ...p, biography: e.target.value }))
                }
                placeholder="Experience, clinical focus areas, and patient approach..."
              />
            </div>
            <div>
              <Button type="submit">Add Doctor</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {doctors.map((doc) => (
          <Card key={doc.id} className="border-border bg-white shadow-xs">
            <CardContent className="flex items-start justify-between gap-4 p-5">
              <div className="space-y-1 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-clinic-navy">
                    {doc.fullName}
                  </span>
                  <Badge variant={doc.isActive ? "default" : "secondary"}>
                    {doc.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
                <div className="text-xs text-primary font-medium">
                  {doc.departmentName} • {doc.specialization}
                </div>
                <div className="text-xs text-muted-foreground">
                  {doc.qualification} • {doc.experienceYears} yrs • ₹
                  {doc.consultationFee}
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setSelected(doc)}
                >
                  <Eye className="mr-1.5 h-3.5 w-3.5" />
                  Details
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setEditing(doc);
                    setEditForm({
                      fullName: doc.fullName,
                      qualification: doc.qualification,
                      specialization: doc.specialization,
                      departmentSlug: doc.departmentSlug,
                      experienceYears: String(doc.experienceYears),
                      consultationFee: String(doc.consultationFee),
                      workingHoursLabel: doc.workingHoursLabel,
                      slotDurationMinutes: String(doc.slotDurationMinutes),
                      biography: doc.biography,
                      isActive: doc.isActive,
                    });
                  }}
                >
                  <Pencil className="mr-1.5 h-3.5 w-3.5" />
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => toggleActive(doc)}
                >
                  {doc.isActive ? "Deactivate" : "Activate"}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => setDeletingTarget(doc)}
                  aria-label={`Delete ${doc.fullName}`}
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
        title={selected?.fullName ?? "Doctor Details"}
        subtitle={`${selected?.specialization ?? ""} • ${selected?.departmentName ?? ""}`}
        badges={
          selected
            ? [
                { label: selected.isActive ? "Active" : "Inactive", variant: selected.isActive ? "default" : "secondary" },
                { label: `${selected.experienceYears} yrs experience`, variant: "outline" },
                { label: `₹${selected.consultationFee} OPD Fee`, variant: "secondary" },
              ]
            : []
        }
        fields={
          selected
            ? [
                { label: "Qualification", value: selected.qualification },
                { label: "Department", value: selected.departmentName },
                { label: "Working Hours", value: selected.workingHoursLabel },
                { label: "Available Days", value: selected.availableDays.join(", ") },
                { label: "Slot Duration", value: `${selected.slotDurationMinutes} minutes` },
                { label: "Break Time", value: selected.breakTimeLabel || "None" },
                { label: "Languages", value: selected.languages.join(", "), fullWidth: true },
                { label: "Biography", value: selected.biography, fullWidth: true },
              ]
            : []
        }
      />

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white">
          <DialogHeader className="text-left">
            <DialogTitle className="text-clinic-navy">
              Edit Doctor Profile
            </DialogTitle>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!editing) return;
              setSavingEdit(true);
              const res = await fetch("/api/admin/doctors", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  ...editing,
                  ...editForm,
                  experienceYears: Number(editForm.experienceYears),
                  consultationFee: Number(editForm.consultationFee),
                  slotDurationMinutes: Number(editForm.slotDurationMinutes),
                }),
              });
              const data = await res.json();
              setSavingEdit(false);
              if (!res.ok) {
                toast.error(data.error || "Unable to update doctor.");
                return;
              }
              toast.success(`Updated ${data.doctor.fullName}.`);
              setEditing(null);
              await refresh();
            }}
            className="grid gap-3.5 sm:grid-cols-2"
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
              <Label>Qualification</Label>
              <Input
                required
                value={editForm.qualification}
                onChange={(e) => setEditForm((p) => ({ ...p, qualification: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Specialization</Label>
              <Input
                required
                value={editForm.specialization}
                onChange={(e) => setEditForm((p) => ({ ...p, specialization: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Department</Label>
              <Select
                value={editForm.departmentSlug}
                onValueChange={(v) => setEditForm((p) => ({ ...p, departmentSlug: v }))}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {departments.map((d) => (
                    <SelectItem key={d.id} value={d.slug}>{d.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Experience (Years)</Label>
              <Input
                type="number"
                required
                value={editForm.experienceYears}
                onChange={(e) => setEditForm((p) => ({ ...p, experienceYears: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Consultation Fee (₹)</Label>
              <Input
                type="number"
                required
                value={editForm.consultationFee}
                onChange={(e) => setEditForm((p) => ({ ...p, consultationFee: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Working Hours</Label>
              <Input
                required
                value={editForm.workingHoursLabel}
                onChange={(e) => setEditForm((p) => ({ ...p, workingHoursLabel: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Slot Duration (min)</Label>
              <Input
                type="number"
                min={10}
                max={60}
                value={editForm.slotDurationMinutes}
                onChange={(e) => setEditForm((p) => ({ ...p, slotDurationMinutes: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Biography</Label>
              <Textarea
                rows={3}
                required
                value={editForm.biography}
                onChange={(e) => setEditForm((p) => ({ ...p, biography: e.target.value }))}
              />
            </div>
            <DialogFooter className="sm:col-span-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingEdit}>
                {savingEdit ? "Saving..." : "Save Doctor"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AdminDeleteDialog
        open={Boolean(deletingTarget)}
        onOpenChange={(open) => !open && setDeletingTarget(null)}
        title="Delete Doctor Profile"
        itemName={deletingTarget?.fullName}
        description="Unreferenced doctor profiles and their schedules will be permanently removed."
        deleting={deleting}
        onConfirm={async () => {
          if (!deletingTarget) return;
          setDeleting(true);
          const res = await fetch(
            `/api/admin/doctors?id=${encodeURIComponent(deletingTarget.id)}`,
            { method: "DELETE" }
          );
          const data = await res.json();
          setDeleting(false);
          if (!res.ok) {
            toast.error(data.error || "Unable to delete doctor.");
            return;
          }
          toast.success(`Deleted ${deletingTarget.fullName}.`);
          setDeletingTarget(null);
          await refresh();
        }}
      />
    </div>
  );
}
