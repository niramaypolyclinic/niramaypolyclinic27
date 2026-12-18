"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye, Plus } from "lucide-react";
import { toast } from "sonner";
import { AdminDetailsDialog } from "@/components/admin/admin-details-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { PublicMedicine, PublicMedicineCategory } from "@/types/public";

export default function AdminMedicinesPage() {
  const [medicines, setMedicines] = useState<PublicMedicine[]>([]);
  const [categories, setCategories] = useState<PublicMedicineCategory[]>([]);
  const [selected, setSelected] = useState<PublicMedicine | null>(null);
  const [catForm, setCatForm] = useState({ name: "", description: "" });
  const [medForm, setMedForm] = useState({
    name: "",
    brand: "",
    categorySlug: "",
    composition: "",
    packSize: "Strip of 10 Tablets",
    price: "120",
    sku: "",
    prescriptionRequired: false,
  });

  const refresh = useCallback(async () => {
    const res = await fetch("/api/admin/medicines", { cache: "no-store" });
    const data = await res.json();
    setMedicines(data.medicines ?? []);
    setCategories(data.categories ?? []);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/medicines", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        setMedicines(data.medicines ?? []);
        const cats: PublicMedicineCategory[] = data.categories ?? [];
        setCategories(cats);
        setMedForm((p) => ({
          ...p,
          categorySlug: p.categorySlug || cats[0]?.slug || "",
        }));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/medicines", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "CREATE_CATEGORY", ...catForm }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Failed to add category.");
      return;
    }
    toast.success(`Category "${data.category.name}" created.`);
    setCatForm({ name: "", description: "" });
    await refresh();
  };

  const handleAddMedicine = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/medicines", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...medForm,
        price: Number(medForm.price),
        description: `${medForm.name} (${medForm.composition}) by ${medForm.brand}.`,
        isFeatured: false,
        isActive: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Failed to add medicine.");
      return;
    }
    toast.success(
      `Medicine "${data.medicine.name}" added. Add a batch in Inventory to set sellable stock.`
    );
    setMedForm((p) => ({
      ...p,
      name: "",
      brand: "",
      composition: "",
      sku: "",
    }));
    await refresh();
  };

  const toggleActive = async (med: PublicMedicine) => {
    const res = await fetch("/api/admin/medicines", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...med, isActive: !med.isActive }),
    });
    if (res.ok) {
      toast.success(
        `${med.name} ${med.isActive ? "deactivated" : "activated"}.`
      );
      await refresh();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-clinic-navy">
          Pharmacy Medicines & Categories
        </h1>
        <p className="text-sm text-muted-foreground">
          Add pharmacy categories and medicines manually, manage Rx flags, and
          activate/deactivate listings.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="border-border bg-white shadow-xs lg:col-span-4">
          <CardHeader>
            <CardTitle className="text-base text-clinic-navy">
              Add Category
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddCategory} className="space-y-3">
              <div className="space-y-1">
                <Label>Category Name</Label>
                <Input
                  required
                  value={catForm.name}
                  onChange={(e) =>
                    setCatForm((p) => ({ ...p, name: e.target.value }))
                  }
                  placeholder="e.g., Eye & Ear Drops"
                />
              </div>
              <div className="space-y-1">
                <Label>Description</Label>
                <Input
                  required
                  value={catForm.description}
                  onChange={(e) =>
                    setCatForm((p) => ({ ...p, description: e.target.value }))
                  }
                />
              </div>
              <Button type="submit" size="sm">
                Add Category
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="border-border bg-white shadow-xs lg:col-span-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base text-clinic-navy">
              <Plus className="h-4 w-4 text-primary" />
              Add Medicine Product
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleAddMedicine}
              className="grid gap-3 sm:grid-cols-3"
            >
              <div className="space-y-1">
                <Label>Medicine Name</Label>
                <Input
                  required
                  value={medForm.name}
                  onChange={(e) =>
                    setMedForm((p) => ({ ...p, name: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1">
                <Label>Brand</Label>
                <Input
                  required
                  value={medForm.brand}
                  onChange={(e) =>
                    setMedForm((p) => ({ ...p, brand: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1">
                <Label>Category</Label>
                <Select
                  value={medForm.categorySlug}
                  onValueChange={(v) =>
                    setMedForm((p) => ({ ...p, categorySlug: v }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.slug}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Composition</Label>
                <Input
                  required
                  value={medForm.composition}
                  onChange={(e) =>
                    setMedForm((p) => ({ ...p, composition: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1">
                <Label>Price (INR)</Label>
                <Input
                  type="number"
                  required
                  value={medForm.price}
                  onChange={(e) =>
                    setMedForm((p) => ({ ...p, price: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1">
                <Label>SKU</Label>
                <Input
                  required
                  value={medForm.sku}
                  onChange={(e) =>
                    setMedForm((p) => ({ ...p, sku: e.target.value }))
                  }
                  placeholder="CC-MED-011"
                />
              </div>
              <div className="flex items-center gap-2 sm:col-span-2 pt-2">
                <Checkbox
                  id="med-rx"
                  checked={medForm.prescriptionRequired}
                  onCheckedChange={(checked) =>
                    setMedForm((p) => ({
                      ...p,
                      prescriptionRequired: checked === true,
                    }))
                  }
                />
                <Label htmlFor="med-rx">
                  Prescription Required (Rx verification mandatory)
                </Label>
              </div>
              <div className="flex justify-end">
                <Button type="submit">Add Medicine</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {medicines.map((med) => (
          <Card key={med.id} className="border-border bg-white shadow-xs">
            <CardContent className="flex items-start justify-between gap-4 p-4 text-sm">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-clinic-navy">{med.name}</span>
                  {med.prescriptionRequired && (
                    <Badge className="bg-amber-600 text-white">Rx</Badge>
                  )}
                  <Badge variant={med.isActive ? "default" : "secondary"}>
                    {med.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
                <div className="text-xs text-muted-foreground">
                  {med.brand} • {med.categoryName} • ₹
                  {med.discountedPrice ?? med.price} • Stock: {med.stockQuantity}
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setSelected(med)}
                >
                  <Eye className="mr-1.5 h-3.5 w-3.5" />
                  Details
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => toggleActive(med)}
                >
                  {med.isActive ? "Deactivate" : "Activate"}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <AdminDetailsDialog
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelected(null)}
        title={selected?.name ?? "Medicine Details"}
        subtitle={`${selected?.brand ?? ""} • ${selected?.categoryName ?? ""}`}
        badges={
          selected
            ? [
                { label: selected.prescriptionRequired ? "Rx Required" : "OTC", variant: selected.prescriptionRequired ? "default" : "secondary" },
                { label: selected.isActive ? "Active" : "Inactive", variant: selected.isActive ? "default" : "outline" },
                { label: `Stock: ${selected.stockQuantity}`, variant: selected.stockQuantity <= 10 ? "destructive" : "outline" },
              ]
            : []
        }
        fields={
          selected
            ? [
                { label: "SKU", value: selected.sku },
                { label: "Pack Size", value: selected.packSize },
                { label: "MRP", value: `₹${selected.price.toLocaleString("en-IN")}` },
                {
                  label: "Selling Price",
                  value: `₹${(selected.discountedPrice ?? selected.price).toLocaleString("en-IN")}`,
                },
                { label: "Composition", value: selected.composition, fullWidth: true },
                { label: "Description", value: selected.description, fullWidth: true },
              ]
            : []
        }
      />
    </div>
  );
}
