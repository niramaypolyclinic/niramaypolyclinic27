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
import { Textarea } from "@/components/ui/textarea";
import type { PublicDepartment } from "@/types/public";

type AdminDept = PublicDepartment & { doctorCount: number };

export default function AdminDepartmentsPage() {
  const [departments, setDepartments] = useState<AdminDept[]>([]);
  const [selected, setSelected] = useState<AdminDept | null>(null);
  const [editing, setEditing] = useState<AdminDept | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    shortDescription: "",
    description: "",
  });
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingTarget, setDeletingTarget] = useState<AdminDept | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState({
    name: "",
    shortDescription: "",
    description: "",
  });

  const refresh = useCallback(async () => {
    const res = await fetch("/api/admin/departments", { cache: "no-store" });
    const data = await res.json();
    setDepartments(data.departments ?? []);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/departments", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) setDepartments(data.departments ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/departments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        highlights: ["Outpatient Specialist Consultation"],
        isActive: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Unable to create department.");
      return;
    }
    toast.success(`Department "${data.department.name}" created.`);
    setForm({ name: "", shortDescription: "", description: "" });
    await refresh();
  };

  const toggleActive = async (dept: AdminDept) => {
    const res = await fetch("/api/admin/departments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: dept.id,
        name: dept.name,
        shortDescription: dept.shortDescription,
        description: dept.description,
        iconName: dept.iconName,
        highlights: dept.highlights,
        isActive: !dept.isActive,
      }),
    });
    if (res.ok) {
      toast.success(
        `${dept.name} ${dept.isActive ? "deactivated" : "activated"}.`
      );
      await refresh();
    }
  };

  const handleDelete = async (dept: AdminDept) => {
    const res = await fetch(
      `/api/admin/departments?id=${encodeURIComponent(dept.id)}`,
      { method: "DELETE" }
    );
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Cannot delete department.");
      return;
    }
    toast.success(`Department "${dept.name}" deleted.`);
    await refresh();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-clinic-navy">
          Medical Departments Management
        </h1>
        <p className="text-sm text-muted-foreground">
          Create, activate/deactivate, or safely delete unreferenced clinic
          departments.
        </p>
      </div>

      <Card className="border-border bg-white shadow-xs">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base text-clinic-navy">
            <Plus className="h-4 w-4 text-primary" />
            Add Department
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Department Name</Label>
              <Input
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g., Ophthalmology"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Short Summary</Label>
              <Input
                required
                value={form.shortDescription}
                onChange={(e) =>
                  setForm((p) => ({ ...p, shortDescription: e.target.value }))
                }
                placeholder="Vision screening, cataract & glaucoma consultation"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Full Description</Label>
              <Textarea
                required
                rows={2}
                value={form.description}
                onChange={(e) =>
                  setForm((p) => ({ ...p, description: e.target.value }))
                }
              />
            </div>
            <div>
              <Button type="submit">Create Department</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {departments.map((dept) => (
          <Card key={dept.id} className="border-border bg-white shadow-xs">
            <CardContent className="flex items-start justify-between gap-4 p-5">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-clinic-navy">
                    {dept.name}
                  </span>
                  <Badge variant={dept.isActive ? "default" : "secondary"}>
                    {dept.isActive ? "Active" : "Inactive"}
                  </Badge>
                  <Badge variant="outline">{dept.doctorCount} Doctors</Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {dept.shortDescription}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setSelected(dept)}
                >
                  <Eye className="mr-1.5 h-3.5 w-3.5" />
                  Details
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setEditing(dept);
                    setEditForm({
                      name: dept.name,
                      shortDescription: dept.shortDescription,
                      description: dept.description,
                    });
                  }}
                >
                  <Pencil className="mr-1.5 h-3.5 w-3.5" />
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => toggleActive(dept)}
                >
                  {dept.isActive ? "Deactivate" : "Activate"}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => setDeletingTarget(dept)}
                  aria-label={`Delete ${dept.name}`}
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
        title={selected?.name ?? "Department Details"}
        subtitle={`URL Slug: /departments/${selected?.slug ?? ""}`}
        badges={
          selected
            ? [
                { label: selected.isActive ? "Active" : "Inactive", variant: selected.isActive ? "default" : "secondary" },
                { label: `${selected.doctorCount} Assigned Doctors`, variant: "outline" },
              ]
            : []
        }
        fields={
          selected
            ? [
                { label: "Department Name", value: selected.name },
                { label: "Icon Identifier", value: selected.iconName },
                { label: "Short Description", value: selected.shortDescription, fullWidth: true },
                { label: "Full Description", value: selected.description, fullWidth: true },
                {
                  label: "Clinical Highlights",
                  value: selected.highlights?.length ? selected.highlights.join(" • ") : "None listed",
                  fullWidth: true,
                },
              ]
            : []
        }
      />

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="sm:max-w-lg rounded-2xl bg-white">
          <DialogHeader className="text-left">
            <DialogTitle className="text-clinic-navy">Edit Department</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!editing) return;
              setSavingEdit(true);
              const res = await fetch("/api/admin/departments", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  id: editing.id,
                  name: editForm.name,
                  shortDescription: editForm.shortDescription,
                  description: editForm.description,
                  iconName: editing.iconName,
                  highlights: editing.highlights,
                  isActive: editing.isActive,
                }),
              });
              const data = await res.json();
              setSavingEdit(false);
              if (!res.ok) {
                toast.error(data.error || "Unable to update department.");
                return;
              }
              toast.success(`Updated "${data.department.name}".`);
              setEditing(null);
              await refresh();
            }}
            className="space-y-3.5"
          >
            <div className="space-y-1.5">
              <Label>Department Name</Label>
              <Input
                required
                value={editForm.name}
                onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Short Description</Label>
              <Input
                required
                value={editForm.shortDescription}
                onChange={(e) =>
                  setEditForm((p) => ({ ...p, shortDescription: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>Full Description</Label>
              <Textarea
                rows={3}
                required
                value={editForm.description}
                onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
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
        title="Delete Department"
        itemName={deletingTarget?.name}
        description="Unreferenced medical departments will be permanently removed."
        deleting={deleting}
        onConfirm={async () => {
          if (!deletingTarget) return;
          setDeleting(true);
          await handleDelete(deletingTarget);
          setDeleting(false);
          setDeletingTarget(null);
        }}
      />
    </div>
  );
}
