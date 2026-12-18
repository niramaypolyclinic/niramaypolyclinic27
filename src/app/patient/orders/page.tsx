"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { PharmacyOrderRecord } from "@/types/operations";

export default function PatientOrdersPage() {
  const [orders, setOrders] = useState<PharmacyOrderRecord[]>([]);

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

      <div className="grid gap-4">
        {orders.map((order) => (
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
                  variant={
                    order.orderStatus === "CANCELLED"
                      ? "destructive"
                      : "default"
                  }
                >
                  {order.orderStatus}
                </Badge>
                <Badge variant="outline">
                  Payment: {order.paymentStatus}
                </Badge>
                {order.prescriptionRequired && (
                  <Badge variant="secondary">
                    Rx: {order.prescriptionStatus}
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="text-xs text-muted-foreground">
                Deliver to: {order.deliveryAddress}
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
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
