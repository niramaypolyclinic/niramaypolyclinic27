"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  FileWarning,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useCart } from "@/components/pharmacy/cart-provider";

const DELIVERY_FEE = 40;
const FREE_DELIVERY_THRESHOLD = 500;

export default function CartPage() {
  const {
    items,
    totalItems,
    subtotal,
    hasPrescriptionItems,
    hydrated,
    updateQuantity,
    removeItem,
  } = useCart();

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-border bg-white p-10 text-center text-sm text-muted-foreground">
          Loading your pharmacy cart...
        </div>
      </div>
    );
  }

  const deliveryCharge =
    items.length === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
  const grandTotal = subtotal + deliveryCharge;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-clinic-navy">
          Shopping Cart
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review your selected medicines before proceeding to Cash on Delivery
          checkout.
        </p>
      </div>

      {items.length === 0 ? (
        <Card className="border-dashed border-border bg-white p-12 text-center shadow-xs">
          <ShoppingBag className="mx-auto h-12 w-12 text-muted-foreground/60" />
          <h2 className="mt-4 text-xl font-bold text-clinic-navy">
            Your cart is empty
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Browse our pharmacy catalogue to add OTC or prescription medicines.
          </p>
          <Button asChild className="mt-6">
            <Link href="/pharmacy">Browse Medicines</Link>
          </Button>
        </Card>
      ) : (
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            {hasPrescriptionItems && (
              <Alert className="border-amber-300 bg-amber-50">
                <FileWarning className="h-4 w-4 text-amber-700" />
                <AlertTitle className="text-amber-900">
                  Prescription Upload Required at Checkout
                </AlertTitle>
                <AlertDescription className="text-amber-800">
                  One or more items in your cart require a valid doctor&apos;s
                  prescription before pharmacist approval and dispatch.
                </AlertDescription>
              </Alert>
            )}

            {items.map((item) => (
              <Card key={item.medicineId} className="border-border bg-white shadow-xs">
                <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-4">
                    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-border bg-clinic-bg">
                      <Image
                        src={item.imageUrl}
                        alt={item.name}
                        fill
                        sizes="80px"
                        className="object-contain p-2"
                      />
                    </div>
                    <div>
                      <Link
                        href={`/pharmacy/${item.slug}`}
                        className="font-bold text-clinic-navy hover:text-primary"
                      >
                        {item.name}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {item.brand} • {item.packSize}
                      </p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <span className="text-sm font-bold text-clinic-navy">
                          ₹{item.unitPrice.toLocaleString("en-IN")}
                        </span>
                        {item.prescriptionRequired && (
                          <Badge className="bg-amber-600 text-white text-[10px]">
                            Rx Required
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="inline-flex items-center rounded-lg border border-border">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() =>
                          updateQuantity(item.medicineId, item.quantity - 1)
                        }
                        aria-label={`Decrease ${item.name} quantity`}
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </Button>
                      <span className="w-8 text-center text-sm font-semibold">
                        {item.quantity}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() =>
                          updateQuantity(item.medicineId, item.quantity + 1)
                        }
                        disabled={item.quantity >= item.maxStock}
                        aria-label={`Increase ${item.name} quantity`}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </Button>
                    </div>

                    <div className="w-20 text-right font-bold text-clinic-navy">
                      ₹{(item.unitPrice * item.quantity).toLocaleString("en-IN")}
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => removeItem(item.medicineId)}
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="lg:col-span-4">
            <Card className="sticky top-28 border-border bg-white shadow-sm">
              <CardHeader>
                <CardTitle className="text-clinic-navy">Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    Items ({totalItems})
                  </span>
                  <span className="font-medium text-clinic-navy">
                    ₹{subtotal.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Delivery Charge</span>
                  <span className="font-medium text-clinic-navy">
                    {deliveryCharge === 0 ? (
                      <span className="text-success font-semibold">FREE</span>
                    ) : (
                      `₹${deliveryCharge}`
                    )}
                  </span>
                </div>
                {subtotal < FREE_DELIVERY_THRESHOLD && (
                  <p className="rounded-lg bg-secondary/50 p-2.5 text-xs text-clinic-navy">
                    Add ₹{(FREE_DELIVERY_THRESHOLD - subtotal).toLocaleString("en-IN")}{" "}
                    more for free local delivery.
                  </p>
                )}
                <div className="flex justify-between border-t border-border pt-3 text-base font-bold text-clinic-navy">
                  <span>Payable on Delivery (COD)</span>
                  <span>₹{grandTotal.toLocaleString("en-IN")}</span>
                </div>
              </CardContent>
              <CardFooter className="flex flex-col gap-2.5">
                <Button asChild size="lg" className="w-full">
                  <Link href="/checkout">
                    Proceed to COD Checkout
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" className="w-full">
                  <Link href="/pharmacy">Continue Shopping</Link>
                </Button>
              </CardFooter>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
