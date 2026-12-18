"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Eye, Link2, PackageCheck, Search, Truck } from "lucide-react";
import { toast } from "sonner";
import { AdminDetailsDialog } from "@/components/admin/admin-details-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import type { OrderStatus, PharmacyOrderRecord } from "@/types/operations";

const COD_STEPS: OrderStatus[] = [
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
];

function getStepIndex(status: OrderStatus): number {
  if (status === "PENDING") return -1;
  return COD_STEPS.indexOf(status);
}

export default function PatientOrdersPage() {
  const [orders, setOrders] = useState<PharmacyOrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<PharmacyOrderRecord | null>(null);
  const [claimOrderNumber, setClaimOrderNumber] = useState("");
  const [claimPhone, setClaimPhone] = useState("");
  const [claiming, setClaiming] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/pharmacy/orders", { cache: "no-store" });
      const data = await res.json();
      setOrders(data.orders ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/pharmacy/orders", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) {
          setOrders(data.orders ?? []);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleCancel = async (id: string) => {
    const res = await fetch(`/api/pharmacy/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "UPDATE_STATUS",
        orderStatus: "CANCELLED",
        reason: "Cancelled by customer",
      }),
    });
    const data = await res.json();
    if (res.ok) {
      toast.success("Order cancelled and stock restored.");
      await load();
    } else {
      toast.error(data.error || "Unable to cancel order.");
    }
  };

  const handleClaimOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setClaiming(true);
    try {
      const res = await fetch("/api/pharmacy/orders/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderNumber: claimOrderNumber.trim(),
          phone: claimPhone.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not find matching order.");
        return;
      }
      toast.success(`Order ${data.order.orderNumber} linked to your account.`);
      setClaimOrderNumber("");
      setClaimPhone("");
      await load();
    } catch {
      toast.error("Network error while linking order.");
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-clinic-navy">
            My Pharmacy Orders (COD)
          </h1>
          <p className="text-sm text-muted-foreground">
            Track Cash on Delivery status, prescription verification, and item
            snapshots.
          </p>
        </div>
        <Button asChild>
          <Link href="/pharmacy">Order Medicines</Link>
        </Button>
      </div>

      {/* Claim / Track Guest or Alternate-Phone Order */}
      <Card className="border-border bg-white shadow-xs">
        <CardContent className="p-4">
          <form
            onSubmit={handleClaimOrder}
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            <div className="flex-1 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-clinic-navy">
                <Search className="h-3.5 w-3.5 text-primary" />
                Order Missing? Link by Order Number &amp; Delivery Mobile
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <Input
                  required
                  placeholder="Order Number (e.g., ORD-519685)"
                  value={claimOrderNumber}
                  onChange={(e) => setClaimOrderNumber(e.target.value)}
                />
                <Input
                  required
                  placeholder="10-Digit Mobile (e.g., 7578898060)"
                  value={claimPhone}
                  onChange={(e) => setClaimPhone(e.target.value)}
                />
              </div>
            </div>
            <Button type="submit" variant="outline" disabled={claiming}>
              <Link2 className="mr-1.5 h-4 w-4" />
              {claiming ? "Linking..." : "Track & Link Order"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-36 w-full rounded-2xl" />
          <Skeleton className="h-36 w-full rounded-2xl" />
        </div>
      ) : orders.length === 0 ? (
        <Card className="border-dashed border-border bg-white">
          <CardContent className="p-10 text-center space-y-3">
            <PackageCheck className="mx-auto h-10 w-10 text-muted-foreground/60" />
            <div className="text-base font-semibold text-clinic-navy">
              No pharmacy orders linked to your account yet
            </div>
            <p className="mx-auto max-w-md text-xs text-muted-foreground">
              If you placed a Cash on Delivery order using a different mobile
              number, enter your Order Number and mobile above to view live
              tracking here.
            </p>
            <Button asChild size="sm">
              <Link href="/pharmacy">Browse Pharmacy</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {orders.map((order) => {
            const activeStep = getStepIndex(order.orderStatus);
            const isTerminalNegative =
              order.orderStatus === "CANCELLED" ||
              order.orderStatus === "RETURNED";

            return (
              <Card key={order.id} className="border-border bg-white shadow-xs">
                <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-2">
                  <div>
                    <span className="text-xs font-mono text-muted-foreground">
                      {order.orderNumber} • PIN {order.pincode}
                    </span>
                    <CardTitle className="text-base text-clinic-navy">
                      {order.customerName} — ₹
                      {order.totalAmount.toLocaleString("en-IN")} (COD)
                    </CardTitle>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge
                      variant={isTerminalNegative ? "destructive" : "default"}
                    >
                      {order.orderStatus.replaceAll("_", " ")}
                    </Badge>
                    <Badge
                      variant={
                        order.paymentStatus === "PAID" ? "secondary" : "outline"
                      }
                    >
                      COD: {order.paymentStatus}
                    </Badge>
                    {order.prescriptionRequired && (
                      <Badge variant="secondary">
                        Rx: {order.prescriptionStatus}
                      </Badge>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="space-y-3.5 text-sm">
                  {!isTerminalNegative && (
                    <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border/70 bg-clinic-bg/60 px-3 py-2 text-[11px]">
                      <Truck className="mr-1 h-3.5 w-3.5 text-primary shrink-0" />
                      {COD_STEPS.map((step, i) => {
                        const reached = activeStep >= i;
                        return (
                          <span
                            key={step}
                            className={
                              reached
                                ? "inline-flex items-center gap-1 font-semibold text-primary"
                                : "text-muted-foreground"
                            }
                          >
                            {reached && (
                              <CheckCircle2 className="h-3 w-3 text-success" />
                            )}
                            {step.replaceAll("_", " ")}
                            {i < COD_STEPS.length - 1 && (
                              <span className="mx-1 text-border">→</span>
                            )}
                          </span>
                        );
                      })}
                    </div>
                  )}

                  <div className="text-xs text-muted-foreground">
                    Deliver to: {order.deliveryAddress}
                    {order.landmark ? ` (Landmark: ${order.landmark})` : ""} •{" "}
                    {order.customerPhone}
                  </div>

                  <div className="rounded-lg bg-clinic-bg p-3 space-y-1 text-xs">
                    {order.items.map((item) => (
                      <div
                        key={item.medicineId}
                        className="flex justify-between gap-2"
                      >
                        <span>
                          {item.medicineNameSnapshot} ({item.packSizeSnapshot}) ×{" "}
                          {item.quantity}
                        </span>
                        <span className="font-semibold">
                          ₹{item.lineTotal.toLocaleString("en-IN")}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setSelected(order)}
                    >
                      <Eye className="mr-1.5 h-3.5 w-3.5" />
                      Order Details
                    </Button>
                    {(order.orderStatus === "PENDING" ||
                      order.orderStatus === "CONFIRMED") && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-destructive border-destructive/40"
                        onClick={() => handleCancel(order.id)}
                      >
                        Cancel Order
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <AdminDetailsDialog
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelected(null)}
        title={`Order ${selected?.orderNumber ?? ""}`}
        subtitle={`Placed on ${
          selected
            ? new Date(selected.createdAt).toLocaleString("en-IN", {
                timeZone: "Asia/Kolkata",
              })
            : ""
        }`}
        badges={
          selected
            ? [
                {
                  label: selected.orderStatus.replaceAll("_", " "),
                  variant:
                    selected.orderStatus === "CANCELLED"
                      ? "destructive"
                      : "default",
                },
                {
                  label: `COD Payment: ${selected.paymentStatus}`,
                  variant:
                    selected.paymentStatus === "PAID" ? "secondary" : "outline",
                },
              ]
            : []
        }
        fields={
          selected
            ? [
                { label: "Customer Name", value: selected.customerName },
                { label: "Mobile Number", value: selected.customerPhone },
                { label: "Delivery PIN", value: selected.pincode },
                { label: "Payment Method", value: "Cash on Delivery (COD)" },
                {
                  label: "Delivery Address",
                  value: `${selected.deliveryAddress}${selected.landmark ? ` (${selected.landmark})` : ""}`,
                  fullWidth: true,
                },
                {
                  label: "Items Subtotal",
                  value: `₹${selected.itemsSubtotal.toLocaleString("en-IN")}`,
                },
                {
                  label: "Delivery Charge",
                  value:
                    selected.deliveryCharge === 0
                      ? "Free Delivery"
                      : `₹${selected.deliveryCharge.toLocaleString("en-IN")}`,
                },
                {
                  label: "Total Payable (COD)",
                  value: `₹${selected.totalAmount.toLocaleString("en-IN")}`,
                  fullWidth: true,
                },
              ]
            : []
        }
      />
    </div>
  );
}
