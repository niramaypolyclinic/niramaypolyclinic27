"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye, Plus } from "lucide-react";
import { toast } from "sonner";
import { AdminDetailsDialog } from "@/components/admin/admin-details-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
                  onClick={() => toggleActive(doc)}
                >
                  {doc.isActive ? "Deactivate" : "Activate"}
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
    </div>
  );
}
