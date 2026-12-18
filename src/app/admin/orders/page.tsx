"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Eye, FileWarning, IndianRupee, Pencil, Trash2, XCircle } from "lucide-react";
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
import type { OrderStatus, PharmacyOrderRecord } from "@/types/operations";

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<PharmacyOrderRecord[]>([]);
  const [selected, setSelected] = useState<PharmacyOrderRecord | null>(null);
  const [editing, setEditing] = useState<PharmacyOrderRecord | null>(null);
  const [editForm, setEditForm] = useState({
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    deliveryAddress: "",
    pincode: "",
    landmark: "",
    orderStatus: "CONFIRMED" as OrderStatus,
    paymentStatus: "UNPAID" as PharmacyOrderRecord["paymentStatus"],
  });
  const [deletingTarget, setDeletingTarget] = useState<PharmacyOrderRecord | null>(null);
  const [busyOrder, setBusyOrder] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/pharmacy/orders", { cache: "no-store" });
    const data = await res.json();
    setOrders(data.orders ?? []);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/pharmacy/orders", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) setOrders(data.orders ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const callOrderPatch = async (
    id: string,
    payload: Record<string, unknown>,
    successMsg: string
  ) => {
    const res = await fetch(`/api/pharmacy/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Order update failed.");
      return;
    }
    toast.success(successMsg);
    await load();
  };

  const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
    CONFIRMED: "PROCESSING",
    PROCESSING: "SHIPPED",
    SHIPPED: "OUT_FOR_DELIVERY",
    OUT_FOR_DELIVERY: "DELIVERED",
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-clinic-navy">
          Pharmacy COD Orders & Rx Verification
        </h1>
        <p className="text-sm text-muted-foreground">
          Verify prescriptions before dispatch, advance COD fulfillment status,
          and confirm cash collection separately.
        </p>
      </div>

      <div className="grid gap-4">
        {orders.map((order) => {
          const nextStep = NEXT_STATUS[order.orderStatus];
          return (
            <Card key={order.id} className="border-border bg-white shadow-xs">
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-2">
                <div>
                  <span className="font-mono text-xs text-muted-foreground">
                    {order.orderNumber} • PIN {order.pincode}
                  </span>
                  <CardTitle className="text-base text-clinic-navy">
                    {order.customerName} ({order.customerPhone}) — ₹
                    {order.totalAmount.toLocaleString("en-IN")} COD
                  </CardTitle>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge
                    variant={
                      order.orderStatus === "CANCELLED"
                        ? "destructive"
                        : "default"
                    }
                  >
                    {order.orderStatus}
                  </Badge>
                  <Badge
                    variant={
                      order.paymentStatus === "PAID" ? "secondary" : "outline"
                    }
                  >
                    COD: {order.paymentStatus}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <div className="text-xs text-muted-foreground">
                  Address: {order.deliveryAddress}
                </div>

                <div className="rounded-lg bg-clinic-bg p-3 space-y-1 text-xs">
                  {order.items.map((item) => (
                    <div
                      key={item.medicineId}
                      className="flex justify-between gap-2"
                    >
                      <span>
                        {item.medicineNameSnapshot} × {item.quantity} (Batches:{" "}
                        {item.batchAllocations
                          .map((a) => `${a.batchNumber}:${a.quantity}`)
                          .join(", ")}
                        )
                      </span>
                      <span className="font-semibold">
                        ₹{item.lineTotal.toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))}
                </div>

                {order.prescriptionRequired && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs">
                    <div className="flex items-center gap-2 text-amber-900">
                      <FileWarning className="h-4 w-4 shrink-0" />
                      <span>
                        Rx File:{" "}
                        <strong>
                          {order.prescriptionFileName || "Not provided"}
                        </strong>{" "}
                        • Status: <strong>{order.prescriptionStatus}</strong>
                      </span>
                    </div>
                    {order.prescriptionStatus === "PENDING_REVIEW" &&
                      order.orderStatus !== "CANCELLED" && (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() =>
                              callOrderPatch(
                                order.id,
                                {
                                  action: "VERIFY_PRESCRIPTION",
                                  decision: "APPROVED",
                                },
                                "Prescription approved and order confirmed."
                              )
                            }
                          >
                            <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                            Approve Rx
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() =>
                              callOrderPatch(
                                order.id,
                                {
                                  action: "VERIFY_PRESCRIPTION",
                                  decision: "REJECTED",
                                  note: "Prescription unreadable or expired",
                                },
                                "Prescription rejected; order cancelled & stock restored."
                              )
                            }
                          >
                            <XCircle className="mr-1 h-3.5 w-3.5" />
                            Reject Rx
                          </Button>
                        </div>
                      )}
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setSelected(order)}
                  >
                    <Eye className="mr-1.5 h-3.5 w-3.5" />
                    Details
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditing(order);
                      setEditForm({
                        customerName: order.customerName,
                        customerPhone: order.customerPhone,
                        customerEmail: order.customerEmail ?? "",
                        deliveryAddress: order.deliveryAddress,
                        pincode: order.pincode,
                        landmark: order.landmark ?? "",
                        orderStatus: order.orderStatus,
                        paymentStatus: order.paymentStatus,
                      });
                    }}
                  >
                    <Pencil className="mr-1.5 h-3.5 w-3.5" />
                    Edit
                  </Button>
                  {nextStep && (
                    <Button
                      size="sm"
                      onClick={() =>
                        callOrderPatch(
                          order.id,
                          { action: "UPDATE_STATUS", orderStatus: nextStep },
                          `Order moved to ${nextStep}.`
                        )
                      }
                    >
                      Move to {nextStep.replaceAll("_", " ")}
                    </Button>
                  )}

                  {order.paymentStatus === "UNPAID" &&
                    order.orderStatus !== "CANCELLED" &&
                    order.orderStatus !== "RETURNED" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          callOrderPatch(
                            order.id,
                            { action: "MARK_COD_PAID" },
                            "COD cash collection marked PAID."
                          )
                        }
                      >
                        <IndianRupee className="mr-1 h-3.5 w-3.5" />
                        Confirm COD Cash Paid
                      </Button>
                    )}

                  {order.orderStatus !== "CANCELLED" &&
                    order.orderStatus !== "DELIVERED" &&
                    order.orderStatus !== "RETURNED" && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-destructive border-destructive/40"
                        onClick={() =>
                          callOrderPatch(
                            order.id,
                            {
                              action: "UPDATE_STATUS",
                              orderStatus: "CANCELLED",
                              reason: "Cancelled by pharmacy admin",
                            },
                            "Order cancelled and batch stock restored."
                          )
                        }
                      >
                        Cancel & Restore Stock
                      </Button>
                    )}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => setDeletingTarget(order)}
                    aria-label={`Delete order ${order.orderNumber}`}
                  >
                    <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <AdminDetailsDialog
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelected(null)}
        title={`Order ${selected?.orderNumber ?? ""}`}
        subtitle={`${selected?.customerName ?? ""} • ${selected?.customerPhone ?? ""}`}
        badges={
          selected
            ? [
                {
                  label: selected.orderStatus,
                  variant: selected.orderStatus === "CANCELLED" ? "destructive" : "default",
                },
                {
                  label: `COD: ${selected.paymentStatus}`,
                  variant: selected.paymentStatus === "PAID" ? "secondary" : "outline",
                },
                {
                  label: `Rx: ${selected.prescriptionStatus}`,
                  variant: "outline",
                },
              ]
            : []
        }
        fields={
          selected
            ? [
                { label: "Customer Name", value: selected.customerName },
                { label: "Mobile Number", value: selected.customerPhone },
                { label: "Email", value: selected.customerEmail || "Not provided" },
                { label: "PIN Code", value: selected.pincode },
                {
                  label: "Delivery Address",
                  value: `${selected.deliveryAddress}${selected.landmark ? ` (Landmark: ${selected.landmark})` : ""}`,
                  fullWidth: true,
                },
                {
                  label: "Items Subtotal",
                  value: `₹${selected.itemsSubtotal.toLocaleString("en-IN")}`,
                },
                {
                  label: "Delivery + Total COD",
                  value: `₹${selected.deliveryCharge} delivery → ₹${selected.totalAmount.toLocaleString("en-IN")} Total`,
                },
                ...(selected.prescriptionFileName
                  ? [
                      {
                        label: "Prescription File",
                        value: `${selected.prescriptionFileName} (${selected.prescriptionStatus})`,
                        fullWidth: true,
                      },
                    ]
                  : []),
              ]
            : []
        }
        extra={
          selected ? (
            <div className="rounded-xl border border-border/70 bg-clinic-bg/60 p-3.5 space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Ordered Items &amp; Batch Allocations
              </div>
              {selected.items.map((item) => (
                <div
                  key={item.medicineId}
                  className="flex flex-wrap items-center justify-between gap-2 text-xs border-b border-border/40 pb-1.5 last:border-none last:pb-0"
                >
                  <div>
                    <div className="font-semibold text-clinic-navy">
                      {item.medicineNameSnapshot} × {item.quantity}
                    </div>
                    <div className="text-muted-foreground">
                      SKU: {item.sku} • Batches:{" "}
                      {item.batchAllocations
                        .map((b) => `${b.batchNumber} (${b.quantity})`)
                        .join(", ")}
                    </div>
                  </div>
                  <span className="font-bold text-clinic-navy">
                    ₹{item.lineTotal.toLocaleString("en-IN")}
                  </span>
                </div>
              ))}
            </div>
          ) : null
        }
      />

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white">
          <DialogHeader className="text-left">
            <DialogTitle className="text-clinic-navy">
              Edit Order {editing?.orderNumber}
            </DialogTitle>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!editing) return;
              setBusyOrder(true);
              const res = await fetch(`/api/pharmacy/orders/${editing.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "EDIT_DETAILS", ...editForm }),
              });
              const data = await res.json();
              setBusyOrder(false);
              if (!res.ok) {
                toast.error(data.error || "Unable to update order.");
                return;
              }
              toast.success(`Updated order ${editing.orderNumber}.`);
              setEditing(null);
              await load();
            }}
            className="grid gap-3.5 sm:grid-cols-2"
          >
            <div className="space-y-1.5">
              <Label>Customer Name</Label>
              <Input
                required
                value={editForm.customerName}
                onChange={(e) => setEditForm((p) => ({ ...p, customerName: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>10-Digit Mobile</Label>
              <Input
                required
                value={editForm.customerPhone}
                onChange={(e) => setEditForm((p) => ({ ...p, customerPhone: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Email (optional)</Label>
              <Input
                type="email"
                value={editForm.customerEmail}
                onChange={(e) => setEditForm((p) => ({ ...p, customerEmail: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>PIN Code</Label>
              <Input
                required
                value={editForm.pincode}
                onChange={(e) => setEditForm((p) => ({ ...p, pincode: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Delivery Address</Label>
              <Input
                required
                value={editForm.deliveryAddress}
                onChange={(e) => setEditForm((p) => ({ ...p, deliveryAddress: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Landmark</Label>
              <Input
                value={editForm.landmark}
                onChange={(e) => setEditForm((p) => ({ ...p, landmark: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Order Status</Label>
              <Select
                value={editForm.orderStatus}
                onValueChange={(v) => setEditForm((p) => ({ ...p, orderStatus: v as OrderStatus }))}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="CONFIRMED">Confirmed</SelectItem>
                  <SelectItem value="PROCESSING">Processing</SelectItem>
                  <SelectItem value="SHIPPED">Shipped</SelectItem>
                  <SelectItem value="OUT_FOR_DELIVERY">Out for Delivery</SelectItem>
                  <SelectItem value="DELIVERED">Delivered</SelectItem>
                  <SelectItem value="CANCELLED">Cancelled</SelectItem>
                  <SelectItem value="RETURNED">Returned</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>COD Payment Status</Label>
              <Select
                value={editForm.paymentStatus}
                onValueChange={(v) =>
                  setEditForm((p) => ({
                    ...p,
                    paymentStatus: v as PharmacyOrderRecord["paymentStatus"],
                  }))
                }
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="UNPAID">Unpaid (COD Pending)</SelectItem>
                  <SelectItem value="PAID">Paid (COD Collected)</SelectItem>
                  <SelectItem value="REFUNDED">Refunded</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter className="sm:col-span-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={busyOrder}>
                {busyOrder ? "Saving..." : "Save Order"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AdminDeleteDialog
        open={Boolean(deletingTarget)}
        onOpenChange={(open) => !open && setDeletingTarget(null)}
        title="Delete Pharmacy Order"
        itemName={
          deletingTarget
            ? `${deletingTarget.orderNumber} (${deletingTarget.customerName})`
            : undefined
        }
        description="If the order is active, its batch quantities will be safely restored before deleting."
        deleting={busyOrder}
        onConfirm={async () => {
          if (!deletingTarget) return;
          setBusyOrder(true);
          const res = await fetch(`/api/pharmacy/orders/${deletingTarget.id}`, {
            method: "DELETE",
          });
          const data = await res.json();
          setBusyOrder(false);
          if (!res.ok) {
            toast.error(data.error || "Unable to delete order.");
            return;
          }
          toast.success(`Deleted order ${deletingTarget.orderNumber}.`);
          setDeletingTarget(null);
          await load();
        }}
      />
    </div>
  );
}
