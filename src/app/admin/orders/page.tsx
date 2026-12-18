"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Eye, FileWarning, IndianRupee, XCircle } from "lucide-react";
import { toast } from "sonner";
import { AdminDetailsDialog } from "@/components/admin/admin-details-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { OrderStatus, PharmacyOrderRecord } from "@/types/operations";

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<PharmacyOrderRecord[]>([]);
  const [selected, setSelected] = useState<PharmacyOrderRecord | null>(null);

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
    </div>
  );
}
