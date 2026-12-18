"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Plus } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Medicine</TableHead>
                <TableHead>Batch</TableHead>
                <TableHead>Expiry Date</TableHead>
                <TableHead>Available Qty</TableHead>
                <TableHead>Supplier</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.batches.map((b) => (
                <TableRow key={b.id}>
                  <TableCell className="font-medium text-clinic-navy">
                    {b.medicineName}
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {b.batchNumber}
                  </TableCell>
                  <TableCell>{b.expiryDate}</TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        b.availableQuantity <= 20 ? "destructive" : "secondary"
                      }
                    >
                      {b.availableQuantity}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {b.supplierName}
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
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead>Medicine</TableHead>
                <TableHead>Batch</TableHead>
                <TableHead>Delta</TableHead>
                <TableHead>Balance</TableHead>
                <TableHead>Note</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.transactions.slice(0, 15).map((tx) => (
                <TableRow key={tx.id}>
                  <TableCell>
                    <Badge variant="outline">{tx.type}</Badge>
                  </TableCell>
                  <TableCell className="font-medium">{tx.medicineName}</TableCell>
                  <TableCell className="font-mono text-xs">
                    {tx.batchNumber ?? "-"}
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
                  <TableCell className="text-xs text-muted-foreground">
                    {tx.note}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
