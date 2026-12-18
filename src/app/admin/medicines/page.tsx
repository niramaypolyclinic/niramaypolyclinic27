"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminDeleteDialog } from "@/components/admin/admin-delete-dialog";
import { AdminDetailsDialog } from "@/components/admin/admin-details-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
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
import type { PublicMedicine, PublicMedicineCategory } from "@/types/public";

export default function AdminMedicinesPage() {
  const [medicines, setMedicines] = useState<PublicMedicine[]>([]);
  const [categories, setCategories] = useState<PublicMedicineCategory[]>([]);
  const [selected, setSelected] = useState<PublicMedicine | null>(null);
  const [editingCat, setEditingCat] = useState<PublicMedicineCategory | null>(null);
  const [editCatForm, setEditCatForm] = useState({ name: "", description: "" });
  const [deletingCat, setDeletingCat] = useState<PublicMedicineCategory | null>(null);
  const [editingMed, setEditingMed] = useState<PublicMedicine | null>(null);
  const [editMedForm, setEditMedForm] = useState({
    name: "",
    brand: "",
    categorySlug: "",
    composition: "",
    packSize: "",
    price: "",
    discountedPrice: "",
    sku: "",
    prescriptionRequired: false,
    description: "",
  });
  const [deletingMed, setDeletingMed] = useState<PublicMedicine | null>(null);
  const [busyAction, setBusyAction] = useState(false);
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

            {categories.length > 0 && (
              <div className="mt-5 space-y-2 border-t border-border/70 pt-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Existing Categories ({categories.length})
                </div>
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {categories.map((cat) => (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-clinic-bg/40 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-clinic-navy truncate">{cat.name}</div>
                        <div className="truncate text-[11px] text-muted-foreground">
                          {cat.description}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          type="button"
                          size="xs"
                          variant="outline"
                          onClick={() => {
                            setEditingCat(cat);
                            setEditCatForm({ name: cat.name, description: cat.description });
                          }}
                          aria-label={`Edit category ${cat.name}`}
                        >
                          <Pencil className="h-3 w-3" />
                        </Button>
                        <Button
                          type="button"
                          size="xs"
                          variant="ghost"
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => setDeletingCat(cat)}
                          aria-label={`Delete category ${cat.name}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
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
                  onClick={() => {
                    setEditingMed(med);
                    setEditMedForm({
                      name: med.name,
                      brand: med.brand,
                      categorySlug: med.categorySlug,
                      composition: med.composition,
                      packSize: med.packSize,
                      price: String(med.price),
                      discountedPrice: med.discountedPrice ? String(med.discountedPrice) : "",
                      sku: med.sku,
                      prescriptionRequired: med.prescriptionRequired,
                      description: med.description,
                    });
                  }}
                >
                  <Pencil className="mr-1.5 h-3.5 w-3.5" />
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => toggleActive(med)}
                >
                  {med.isActive ? "Deactivate" : "Activate"}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => setDeletingMed(med)}
                  aria-label={`Delete ${med.name}`}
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

      <Dialog open={Boolean(editingCat)} onOpenChange={(open) => !open && setEditingCat(null)}>
        <DialogContent className="sm:max-w-md rounded-2xl bg-white">
          <DialogHeader className="text-left">
            <DialogTitle className="text-clinic-navy">Edit Category</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!editingCat) return;
              setBusyAction(true);
              const res = await fetch("/api/admin/medicines", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  mode: "UPDATE_CATEGORY",
                  id: editingCat.id,
                  name: editCatForm.name,
                  description: editCatForm.description,
                }),
              });
              const data = await res.json();
              setBusyAction(false);
              if (!res.ok) {
                toast.error(data.error || "Unable to update category.");
                return;
              }
              toast.success(`Updated category "${data.category.name}".`);
              setEditingCat(null);
              await refresh();
            }}
            className="space-y-3.5"
          >
            <div className="space-y-1.5">
              <Label>Category Name</Label>
              <Input
                required
                value={editCatForm.name}
                onChange={(e) => setEditCatForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Input
                required
                value={editCatForm.description}
                onChange={(e) =>
                  setEditCatForm((p) => ({ ...p, description: e.target.value }))
                }
              />
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setEditingCat(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={busyAction}>
                {busyAction ? "Saving..." : "Save Category"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(editingMed)} onOpenChange={(open) => !open && setEditingMed(null)}>
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white">
          <DialogHeader className="text-left">
            <DialogTitle className="text-clinic-navy">Edit Medicine Product</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!editingMed) return;
              setBusyAction(true);
              const res = await fetch("/api/admin/medicines", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  id: editingMed.id,
                  name: editMedForm.name,
                  brand: editMedForm.brand,
                  categorySlug: editMedForm.categorySlug,
                  composition: editMedForm.composition,
                  packSize: editMedForm.packSize,
                  price: Number(editMedForm.price),
                  discountedPrice: editMedForm.discountedPrice
                    ? Number(editMedForm.discountedPrice)
                    : undefined,
                  sku: editMedForm.sku,
                  prescriptionRequired: editMedForm.prescriptionRequired,
                  description: editMedForm.description,
                  isFeatured: editingMed.isFeatured,
                  isActive: editingMed.isActive,
                }),
              });
              const data = await res.json();
              setBusyAction(false);
              if (!res.ok) {
                toast.error(data.error || "Unable to update medicine.");
                return;
              }
              toast.success(`Updated "${data.medicine.name}".`);
              setEditingMed(null);
              await refresh();
            }}
            className="grid gap-3.5 sm:grid-cols-2"
          >
            <div className="space-y-1.5">
              <Label>Medicine Name</Label>
              <Input
                required
                value={editMedForm.name}
                onChange={(e) => setEditMedForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Brand</Label>
              <Input
                required
                value={editMedForm.brand}
                onChange={(e) => setEditMedForm((p) => ({ ...p, brand: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select
                value={editMedForm.categorySlug}
                onValueChange={(v) => setEditMedForm((p) => ({ ...p, categorySlug: v }))}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.slug}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>SKU</Label>
              <Input
                required
                value={editMedForm.sku}
                onChange={(e) => setEditMedForm((p) => ({ ...p, sku: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Composition</Label>
              <Input
                required
                value={editMedForm.composition}
                onChange={(e) => setEditMedForm((p) => ({ ...p, composition: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Pack Size</Label>
              <Input
                required
                value={editMedForm.packSize}
                onChange={(e) => setEditMedForm((p) => ({ ...p, packSize: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>MRP (₹)</Label>
              <Input
                type="number"
                required
                value={editMedForm.price}
                onChange={(e) => setEditMedForm((p) => ({ ...p, price: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Selling Price (₹, optional)</Label>
              <Input
                type="number"
                value={editMedForm.discountedPrice}
                onChange={(e) =>
                  setEditMedForm((p) => ({ ...p, discountedPrice: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Description</Label>
              <Input
                required
                value={editMedForm.description}
                onChange={(e) => setEditMedForm((p) => ({ ...p, description: e.target.value }))}
              />
            </div>
            <div className="flex items-center gap-2 sm:col-span-2">
              <Checkbox
                id="edit-med-rx"
                checked={editMedForm.prescriptionRequired}
                onCheckedChange={(c) =>
                  setEditMedForm((p) => ({ ...p, prescriptionRequired: c === true }))
                }
              />
              <Label htmlFor="edit-med-rx">Prescription Required (Rx)</Label>
            </div>
            <DialogFooter className="sm:col-span-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setEditingMed(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={busyAction}>
                {busyAction ? "Saving..." : "Save Medicine"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AdminDeleteDialog
        open={Boolean(deletingCat)}
        onOpenChange={(open) => !open && setDeletingCat(null)}
        title="Delete Category"
        itemName={deletingCat?.name}
        description="Categories with no medicines assigned will be permanently deleted."
        deleting={busyAction}
        onConfirm={async () => {
          if (!deletingCat) return;
          setBusyAction(true);
          const res = await fetch(
            `/api/admin/medicines?type=category&id=${encodeURIComponent(deletingCat.id)}`,
            { method: "DELETE" }
          );
          const data = await res.json();
          setBusyAction(false);
          if (!res.ok) {
            toast.error(data.error || "Unable to delete category.");
            return;
          }
          toast.success(`Deleted category "${deletingCat.name}".`);
          setDeletingCat(null);
          await refresh();
        }}
      />

      <AdminDeleteDialog
        open={Boolean(deletingMed)}
        onOpenChange={(open) => !open && setDeletingMed(null)}
        title="Delete Medicine"
        itemName={deletingMed?.name}
        description="Unreferenced medicines and their stock batches will be permanently deleted."
        deleting={busyAction}
        onConfirm={async () => {
          if (!deletingMed) return;
          setBusyAction(true);
          const res = await fetch(
            `/api/admin/medicines?id=${encodeURIComponent(deletingMed.id)}`,
            { method: "DELETE" }
          );
          const data = await res.json();
          setBusyAction(false);
          if (!res.ok) {
            toast.error(data.error || "Unable to delete medicine.");
            return;
          }
          toast.success(`Deleted "${deletingMed.name}".`);
          setDeletingMed(null);
          await refresh();
        }}
      />
    </div>
  );
}
