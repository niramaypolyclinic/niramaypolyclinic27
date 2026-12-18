"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminDeleteDialog } from "@/components/admin/admin-delete-dialog";
import { AdminDetailsDialog } from "@/components/admin/admin-details-dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { addDaysIST, getTodayIST } from "@/lib/timezone";
import type {
  InventoryTransactionRecord,
  MedicineBatchRecord,
} from "@/types/operations";
import type { PublicMedicine } from "@/types/public";

interface InventoryOverviewResponse {
  medicines: PublicMedicine[];
  batches: MedicineBatchRecord[];
  lowStockMedicines: PublicMedicine[];
  expiringSoonBatches: MedicineBatchRecord[];
  transactions: InventoryTransactionRecord[];
  lowStockThreshold: number;
}

export default function AdminInventoryPage() {
  const [data, setData] = useState<InventoryOverviewResponse | null>(null);
  const [selectedBatch, setSelectedBatch] = useState<MedicineBatchRecord | null>(null);
  const [selectedTx, setSelectedTx] = useState<InventoryTransactionRecord | null>(null);
  const [editingBatch, setEditingBatch] = useState<MedicineBatchRecord | null>(null);
  const [editBatchForm, setEditBatchForm] = useState({
    batchNumber: "",
    expiryDate: "",
    availableQuantity: "0",
    costPrice: "0",
    supplierName: "",
  });
  const [deletingBatch, setDeletingBatch] = useState<MedicineBatchRecord | null>(null);
  const [busyBatch, setBusyBatch] = useState(false);
  const [batchForm, setBatchForm] = useState({
    medicineId: "",
    batchNumber: "",
    expiryDate: "",
    quantity: "25",
    costPrice: "100",
    supplierName: "MedPlus Wholesale Kolkata",
  });

  const load = useCallback(async () => {
    const res = await fetch("/api/pharmacy/inventory", { cache: "no-store" });
    const json: InventoryOverviewResponse = await res.json();
    setData(json);
    setBatchForm((prev) => ({
      ...prev,
      medicineId: prev.medicineId || json.medicines[0]?.id || "",
    }));
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/pharmacy/inventory", { cache: "no-store" })
      .then((res) => res.json())
      .then((json: InventoryOverviewResponse) => {
        if (cancelled) return;
        setData(json);
        setBatchForm((prev) => ({
          ...prev,
          medicineId: prev.medicineId || json.medicines[0]?.id || "",
          expiryDate: prev.expiryDate || addDaysIST(getTodayIST(), 180),
        }));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleReceiveBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/pharmacy/inventory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        medicineId: batchForm.medicineId,
        batchNumber: batchForm.batchNumber,
        expiryDate: batchForm.expiryDate,
        quantity: Number(batchForm.quantity),
        costPrice: Number(batchForm.costPrice),
        supplierName: batchForm.supplierName,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json.error || "Unable to add batch.");
      return;
    }
    toast.success("Medicine batch received and stock updated.");
    setBatchForm((p) => ({ ...p, batchNumber: "" }));
    await load();
  };

  if (!data) {
    return (
      <div className="rounded-xl border bg-white p-8 text-sm text-muted-foreground">
        Loading inventory & batch records...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-clinic-navy">
          Pharmacy Inventory, Batches & Ledger
        </h1>
        <p className="text-sm text-muted-foreground">
          FEFO (First-Expiring-First-Out) batch allocation with movement ledger
          and low-stock monitoring.
        </p>
      </div>

      {(data.lowStockMedicines.length > 0 ||
        data.expiringSoonBatches.length > 0) && (
        <div className="grid gap-4 md:grid-cols-2">
          {data.lowStockMedicines.length > 0 && (
            <Alert className="border-amber-300 bg-amber-50">
              <AlertTriangle className="h-4 w-4 text-amber-700" />
              <AlertTitle className="text-amber-900">
                Low-Stock Alert ({data.lowStockMedicines.length} medicines ≤{" "}
                {data.lowStockThreshold} units)
              </AlertTitle>
              <AlertDescription className="text-xs text-amber-800">
                {data.lowStockMedicines
                  .map((m) => `${m.name} (${m.stockQuantity})`)
                  .join(", ")}
              </AlertDescription>
            </Alert>
          )}
          {data.expiringSoonBatches.length > 0 && (
            <Alert className="border-destructive/40 bg-red-50">
              <AlertTriangle className="h-4 w-4 text-destructive" />
              <AlertTitle className="text-destructive">
                Expiring Within 60 Days ({data.expiringSoonBatches.length} batch)
              </AlertTitle>
              <AlertDescription className="text-xs text-red-800">
                {data.expiringSoonBatches
                  .map(
                    (b) =>
                      `${b.medicineName} [${b.batchNumber}] exp ${b.expiryDate}`
                  )
                  .join(", ")}
              </AlertDescription>
            </Alert>
          )}
        </div>
      )}

      {/* Receive Batch Form */}
      <Card className="border-border bg-white shadow-xs">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base text-clinic-navy">
            <Plus className="h-4 w-4 text-primary" />
            Receive New Medicine Batch
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleReceiveBatch}
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5"
          >
            <div className="space-y-1.5 lg:col-span-2">
              <Label>Medicine</Label>
              <Select
                value={batchForm.medicineId}
                onValueChange={(v) =>
                  setBatchForm((p) => ({ ...p, medicineId: v }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {data.medicines.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.name} (Stock: {m.stockQuantity})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Batch Number</Label>
              <Input
                required
                value={batchForm.batchNumber}
                onChange={(e) =>
                  setBatchForm((p) => ({ ...p, batchNumber: e.target.value }))
                }
                placeholder="e.g., CC26-205"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Expiry Date</Label>
              <Input
                type="date"
                required
                value={batchForm.expiryDate}
                onChange={(e) =>
                  setBatchForm((p) => ({ ...p, expiryDate: e.target.value }))
                }
              />
            </div>
            <div className="flex items-end gap-2">
              <div className="space-y-1.5 flex-1">
                <Label>Qty</Label>
                <Input
                  type="number"
                  min={1}
                  required
                  value={batchForm.quantity}
                  onChange={(e) =>
                    setBatchForm((p) => ({ ...p, quantity: e.target.value }))
                  }
                />
              </div>
              <Button type="submit">Add</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Active Batches Table */}
      <Card className="border-border bg-white shadow-xs">
        <CardHeader>
          <CardTitle className="text-base text-clinic-navy">
            Active Medicine Batches
          </CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Medicine</TableHead>
                <TableHead>Batch</TableHead>
                <TableHead>Expiry Date</TableHead>
                <TableHead>Available Qty</TableHead>
                <TableHead className="hidden sm:table-cell">Supplier</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.batches.map((b) => (
                <TableRow key={b.id}>
                  <TableCell className="font-medium text-clinic-navy">
                    {b.medicineName}
                  </TableCell>
                  <TableCell className="font-mono text-xs whitespace-nowrap">
                    {b.batchNumber}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{b.expiryDate}</TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        b.availableQuantity <= 20 ? "destructive" : "secondary"
                      }
                    >
                      {b.availableQuantity}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell text-xs text-muted-foreground">
                    {b.supplierName}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedBatch(b)}
                      >
                        <Eye className="mr-1.5 h-3.5 w-3.5" />
                        Details
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditingBatch(b);
                          setEditBatchForm({
                            batchNumber: b.batchNumber,
                            expiryDate: b.expiryDate,
                            availableQuantity: String(b.availableQuantity),
                            costPrice: String(b.costPrice),
                            supplierName: b.supplierName ?? "",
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
                        onClick={() => setDeletingBatch(b)}
                        aria-label={`Delete batch ${b.batchNumber}`}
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
        </CardContent>
      </Card>

      {/* Inventory Movement Ledger */}
      <Card className="border-border bg-white shadow-xs">
        <CardHeader>
          <CardTitle className="text-base text-clinic-navy">
            Inventory Movement Ledger (Recent)
          </CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead>Medicine</TableHead>
                <TableHead className="hidden sm:table-cell">Batch</TableHead>
                <TableHead>Delta</TableHead>
                <TableHead>Balance</TableHead>
                <TableHead className="hidden md:table-cell">Note</TableHead>
                <TableHead className="text-right">Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.transactions.slice(0, 15).map((tx) => (
                <TableRow key={tx.id}>
                  <TableCell>
                    <Badge variant="outline">{tx.type}</Badge>
                  </TableCell>
                  <TableCell className="font-medium">{tx.medicineName}</TableCell>
                  <TableCell className="hidden sm:table-cell font-mono text-xs">
                    {tx.batchNumber ?? "—"}
                  </TableCell>
                  <TableCell
                    className={
                      tx.quantityDelta >= 0
                        ? "font-bold text-success"
                        : "font-bold text-destructive"
                    }
                  >
                    {tx.quantityDelta > 0
                      ? `+${tx.quantityDelta}`
                      : tx.quantityDelta}
                  </TableCell>
                  <TableCell>{tx.balanceAfter}</TableCell>
                  <TableCell className="hidden md:table-cell text-xs text-muted-foreground">
                    {tx.note}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setSelectedTx(tx)}
                    >
                      <Eye className="mr-1.5 h-3.5 w-3.5" />
                      Details
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <AdminDetailsDialog
        open={Boolean(selectedBatch)}
        onOpenChange={(open) => !open && setSelectedBatch(null)}
        title={selectedBatch?.medicineName ?? "Batch Details"}
        subtitle={`Batch Number: ${selectedBatch?.batchNumber ?? ""}`}
        badges={
          selectedBatch
            ? [
                {
                  label: `${selectedBatch.availableQuantity} Units Available`,
                  variant: selectedBatch.availableQuantity <= 20 ? "destructive" : "secondary",
                },
                { label: `Exp: ${selectedBatch.expiryDate}`, variant: "outline" },
              ]
            : []
        }
        fields={
          selectedBatch
            ? [
                { label: "Batch Number", value: selectedBatch.batchNumber },
                { label: "Expiry Date", value: selectedBatch.expiryDate },
                { label: "Available Quantity", value: String(selectedBatch.availableQuantity) },
                {
                  label: "Cost Price",
                  value: selectedBatch.costPrice
                    ? `₹${selectedBatch.costPrice.toLocaleString("en-IN")}`
                    : "Not specified",
                },
                { label: "Supplier", value: selectedBatch.supplierName || "Not specified", fullWidth: true },
              ]
            : []
        }
      />

      <AdminDetailsDialog
        open={Boolean(selectedTx)}
        onOpenChange={(open) => !open && setSelectedTx(null)}
        title={`Inventory Movement — ${selectedTx?.type ?? ""}`}
        subtitle={selectedTx?.medicineName ?? ""}
        badges={
          selectedTx
            ? [
                { label: selectedTx.type, variant: "outline" },
                {
                  label:
                    selectedTx.quantityDelta > 0
                      ? `+${selectedTx.quantityDelta}`
                      : String(selectedTx.quantityDelta),
                  variant: selectedTx.quantityDelta >= 0 ? "secondary" : "destructive",
                },
              ]
            : []
        }
        fields={
          selectedTx
            ? [
                { label: "Medicine", value: selectedTx.medicineName },
                { label: "Batch Number", value: selectedTx.batchNumber || "—" },
                { label: "Quantity Change", value: String(selectedTx.quantityDelta) },
                { label: "Balance After", value: String(selectedTx.balanceAfter) },
                {
                  label: "Timestamp",
                  value: new Date(selectedTx.createdAt).toLocaleString("en-IN", {
                    timeZone: "Asia/Kolkata",
                  }),
                },
                { label: "Reference / Note", value: selectedTx.note || "—", fullWidth: true },
              ]
            : []
        }
      />

      <Dialog open={Boolean(editingBatch)} onOpenChange={(open) => !open && setEditingBatch(null)}>
        <DialogContent className="sm:max-w-md rounded-2xl bg-white">
          <DialogHeader className="text-left">
            <DialogTitle className="text-clinic-navy">
              Edit Batch — {editingBatch?.medicineName}
            </DialogTitle>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!editingBatch) return;
              setBusyBatch(true);
              const res = await fetch("/api/pharmacy/inventory", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  batchId: editingBatch.id,
                  batchNumber: editBatchForm.batchNumber,
                  expiryDate: editBatchForm.expiryDate,
                  availableQuantity: Number(editBatchForm.availableQuantity),
                  costPrice: Number(editBatchForm.costPrice),
                  supplierName: editBatchForm.supplierName,
                }),
              });
              const json = await res.json();
              setBusyBatch(false);
              if (!res.ok) {
                toast.error(json.error || "Unable to update batch.");
                return;
              }
              toast.success(`Updated batch ${editBatchForm.batchNumber}.`);
              setEditingBatch(null);
              await load();
            }}
            className="grid gap-3.5 sm:grid-cols-2"
          >
            <div className="space-y-1.5">
              <Label>Batch Number</Label>
              <Input
                required
                value={editBatchForm.batchNumber}
                onChange={(e) =>
                  setEditBatchForm((p) => ({ ...p, batchNumber: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>Expiry Date</Label>
              <Input
                type="date"
                required
                value={editBatchForm.expiryDate}
                onChange={(e) =>
                  setEditBatchForm((p) => ({ ...p, expiryDate: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>Available Quantity</Label>
              <Input
                type="number"
                min={0}
                required
                value={editBatchForm.availableQuantity}
                onChange={(e) =>
                  setEditBatchForm((p) => ({ ...p, availableQuantity: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>Cost Price (₹)</Label>
              <Input
                type="number"
                min={0}
                required
                value={editBatchForm.costPrice}
                onChange={(e) =>
                  setEditBatchForm((p) => ({ ...p, costPrice: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Supplier Name</Label>
              <Input
                value={editBatchForm.supplierName}
                onChange={(e) =>
                  setEditBatchForm((p) => ({ ...p, supplierName: e.target.value }))
                }
              />
            </div>
            <DialogFooter className="sm:col-span-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setEditingBatch(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={busyBatch}>
                {busyBatch ? "Saving..." : "Save Batch"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AdminDeleteDialog
        open={Boolean(deletingBatch)}
        onOpenChange={(open) => !open && setDeletingBatch(null)}
        title="Delete Medicine Batch"
        itemName={
          deletingBatch
            ? `${deletingBatch.batchNumber} (${deletingBatch.medicineName})`
            : undefined
        }
        description="Deleting this batch permanently removes it and recalculates available sellable stock."
        deleting={busyBatch}
        onConfirm={async () => {
          if (!deletingBatch) return;
          setBusyBatch(true);
          const res = await fetch(
            `/api/pharmacy/inventory?batchId=${encodeURIComponent(deletingBatch.id)}`,
            { method: "DELETE" }
          );
          const json = await res.json();
          setBusyBatch(false);
          if (!res.ok) {
            toast.error(json.error || "Unable to delete batch.");
            return;
          }
          toast.success(`Deleted batch ${deletingBatch.batchNumber}.`);
          setDeletingBatch(null);
          await load();
        }}
      />
    </div>
  );
}
