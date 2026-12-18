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
import type { PublicDiagnosticService } from "@/types/public";

export default function AdminDiagnosticServicesPage() {
  const [services, setServices] = useState<PublicDiagnosticService[]>([]);
  const [selected, setSelected] = useState<PublicDiagnosticService | null>(null);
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
                  onClick={() => toggleActive(srv)}
                >
                  {srv.isActive ? "Deactivate" : "Activate"}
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
    </div>
  );
}
