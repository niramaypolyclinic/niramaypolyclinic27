"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileWarning,
  Info,
  Loader2,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCart } from "@/components/pharmacy/cart-provider";
import type { PharmacyOrderRecord } from "@/types/operations";
import type { ClinicPublicSettings } from "@/types/public";

export function CheckoutClient({
  settings,
}: {
  settings: ClinicPublicSettings;
}) {
  const { items, subtotal, hasPrescriptionItems, hydrated, clearCart } =
    useCart();
  const [form, setForm] = useState({
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    deliveryAddress: "",
    pincode: "",
    landmark: "",
  });
  const [rxFile, setRxFile] = useState<File | null>(null);
  const [uploadedRx, setUploadedRx] = useState<{
    file: File;
    objectPath: string;
    size: number;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<PharmacyOrderRecord | null>(
    null
  );
  const idempotencyKeyRef = useRef<string | null>(null);

  useEffect(() => {
    idempotencyKeyRef.current = null;
  }, [items]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/session", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((session) => {
        if (cancelled || !session?.user) return;
        setForm((prev) => ({
          ...prev,
          customerName: prev.customerName || session.user.name || "",
          customerPhone: prev.customerPhone || session.user.phone || "",
          customerEmail: prev.customerEmail || session.user.email || "",
        }));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (!hydrated) {
    return (
      <div className="rounded-2xl border border-border bg-white p-10 text-center text-sm text-muted-foreground">
        Preparing checkout...
      </div>
    );
  }

  if (createdOrder) {
    return (
      <Card className="border-success/40 bg-white shadow-md">
        <CardContent className="p-8 space-y-6">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-success/15 text-success">
              <CheckCircle2 className="h-7 w-7" />
            </span>
            <div>
              <div className="flex flex-wrap gap-2">
                <Badge className="bg-primary text-white">
                  Order {createdOrder.orderStatus}
                </Badge>
                <Badge variant="outline">
                  Payment: {createdOrder.paymentMethod} ({createdOrder.paymentStatus})
                </Badge>
              </div>
              <h2 className="mt-2 text-2xl font-bold text-clinic-navy">
                Order Placed — {createdOrder.orderNumber}
              </h2>
              <p className="text-sm text-muted-foreground">
                {createdOrder.prescriptionRequired
                  ? "Your order includes prescription medicines and is queued for pharmacist verification before dispatch."
                  : "Your Cash on Delivery order is confirmed and stock has been allocated."}
              </p>
            </div>
          </div>

          <div className="grid gap-4 rounded-2xl border border-border bg-clinic-bg p-5 text-sm sm:grid-cols-2">
            <div>
              <div className="text-xs text-muted-foreground">Deliver To</div>
              <div className="font-semibold text-clinic-navy">
                {createdOrder.customerName} ({createdOrder.customerPhone})
              </div>
              <div className="text-xs text-muted-foreground">
                {createdOrder.deliveryAddress}, PIN {createdOrder.pincode}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">
                Cash Payable on Delivery
              </div>
              <div className="text-xl font-bold text-clinic-navy">
                ₹{createdOrder.totalAmount.toLocaleString("en-IN")}
              </div>
              <div className="text-xs text-muted-foreground">
                Items ₹{createdOrder.itemsSubtotal} + Delivery ₹
                {createdOrder.deliveryCharge}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/patient/orders">Track Order in Patient Portal</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/pharmacy">Continue Shopping</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (items.length === 0) {
    return (
      <Card className="border-dashed border-border bg-white p-12 text-center shadow-xs">
        <ShoppingBag className="mx-auto h-12 w-12 text-muted-foreground/60" />
        <h2 className="mt-4 text-xl font-bold text-clinic-navy">
          No medicines in your cart
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Add medicines from the pharmacy catalogue before checking out.
        </p>
        <Button asChild className="mt-6">
          <Link href="/pharmacy">Visit Pharmacy</Link>
        </Button>
      </Card>
    );
  }

  const deliveryCharge =
    subtotal >= settings.freeDeliveryThreshold ? 0 : settings.deliveryCharge;
  const grandTotal = subtotal + deliveryCharge;
  const pincodeChecked = /^\d{6}$/.test(form.pincode.trim());
  const isPincodeServiceable =
    pincodeChecked &&
    settings.serviceablePincodes.includes(form.pincode.trim());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const trimmedName = form.customerName.trim();
    const trimmedPhone = form.customerPhone.trim();
    const trimmedPincode = form.pincode.trim();
    const trimmedAddress = form.deliveryAddress.trim();
    const trimmedEmail = form.customerEmail.trim();
    const trimmedLandmark = form.landmark.trim();

    if (trimmedName.length < 2) {
      const msg = "Please enter your full name (at least 2 characters).";
      setSubmitError(msg);
      toast.error(msg);
      return;
    }
    if (!/^[6-9]\d{9}$/.test(trimmedPhone)) {
      const msg = "Enter a valid 10-digit Indian mobile number.";
      setSubmitError(msg);
      toast.error(msg);
      return;
    }
    if (!/^\d{6}$/.test(trimmedPincode)) {
      const msg = "Enter a valid 6-digit PIN code.";
      setSubmitError(msg);
      toast.error(msg);
      return;
    }
    if (!settings.serviceablePincodes.includes(trimmedPincode)) {
      const msg = `PIN code ${trimmedPincode} is outside our Cash on Delivery zone (${settings.serviceablePincodes.join(", ")}).`;
      setSubmitError(msg);
      toast.error(msg);
      return;
    }
    if (trimmedAddress.length < 10) {
      const msg = "Enter complete delivery address (at least 10 characters).";
      setSubmitError(msg);
      toast.error(msg);
      return;
    }
    if (hasPrescriptionItems) {
      if (!rxFile) {
        const msg =
          "A valid doctor prescription file (.jpg, .png, or .pdf) is required for prescription medicines.";
        setSubmitError(msg);
        toast.error(msg);
        return;
      }
      const ext = rxFile.name.split(".").pop()?.toLowerCase() ?? "";
      if (!["jpg", "jpeg", "png", "pdf"].includes(ext)) {
        const msg = "Prescription must be a JPG, JPEG, PNG, or PDF file.";
        setSubmitError(msg);
        toast.error(msg);
        return;
      }
      if (rxFile.size <= 0 || rxFile.size > 5 * 1024 * 1024) {
        const msg = "Prescription file size must be between 1 byte and 5 MB.";
        setSubmitError(msg);
        toast.error(msg);
        return;
      }
    }

    setSubmitting(true);

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = crypto.randomUUID();
    }

    try {
      let storedPrescriptionName = "";
      let storedPrescriptionSize = 0;

      if (hasPrescriptionItems && rxFile) {
        if (uploadedRx && uploadedRx.file === rxFile) {
          storedPrescriptionName = uploadedRx.objectPath;
          storedPrescriptionSize = uploadedRx.size;
        } else {
          const uploadData = new FormData();
          uploadData.append("bucket", "prescriptions");
          uploadData.append("file", rxFile);
          const uploadRes = await fetch("/api/uploads", {
            method: "POST",
            body: uploadData,
          });
          const uploadJson = await uploadRes.json().catch(() => null);
          if (!uploadRes.ok) {
            const msg = uploadJson?.error || "Prescription upload failed.";
            setSubmitError(msg);
            toast.error(msg);
            return;
          }
          storedPrescriptionName = uploadJson?.objectPath || rxFile.name;
          storedPrescriptionSize = rxFile.size;
          setUploadedRx({
            file: rxFile,
            objectPath: storedPrescriptionName,
            size: storedPrescriptionSize,
          });
        }
      }

      const res = await fetch("/api/pharmacy/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: trimmedName,
          customerPhone: trimmedPhone,
          customerEmail: trimmedEmail,
          deliveryAddress: trimmedAddress,
          pincode: trimmedPincode,
          landmark: trimmedLandmark,
          items: items.map((item) => ({
            medicineId: item.medicineId,
            slug: item.slug,
            quantity: item.quantity,
          })),
          prescriptionFileName: storedPrescriptionName,
          prescriptionFileSizeBytes: storedPrescriptionSize,
          idempotencyKey: idempotencyKeyRef.current,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.order) {
        const msg =
          data?.error ||
          `Unable to place order (HTTP ${res.status}). Please try again.`;
        setSubmitError(msg);
        toast.error(msg);
        return;
      }

      clearCart();
      setCreatedOrder(data.order);
      toast.success(`COD Order ${data.order.orderNumber} placed!`);
    } catch {
      const msg = "Network error while placing COD order. Please check your connection and retry.";
      setSubmitError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <form onSubmit={handleSubmit} className="space-y-6 lg:col-span-7">
        <Card className="border-border bg-white shadow-sm">
          <CardHeader>
            <CardTitle className="text-clinic-navy">
              Delivery Information (Cash on Delivery)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="checkout-name">Full Name *</Label>
                <Input
                  id="checkout-name"
                  required
                  value={form.customerName}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      customerName: e.target.value,
                    }))
                  }
                  placeholder="e.g., Ananya Sen"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="checkout-phone">Mobile Number *</Label>
                <Input
                  id="checkout-phone"
                  required
                  value={form.customerPhone}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      customerPhone: e.target.value,
                    }))
                  }
                  placeholder="10-digit mobile number"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="checkout-email">Email (Optional)</Label>
                <Input
                  id="checkout-email"
                  type="email"
                  value={form.customerEmail}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      customerEmail: e.target.value,
                    }))
                  }
                  placeholder="name@example.com"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="checkout-pincode">PIN Code *</Label>
                <Input
                  id="checkout-pincode"
                  required
                  value={form.pincode}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, pincode: e.target.value }))
                  }
                  placeholder="e.g., 783127"
                  maxLength={6}
                />
                {pincodeChecked && (
                  <p
                    className={
                      isPincodeServiceable
                        ? "text-xs font-medium text-success"
                        : "text-xs font-medium text-destructive"
                    }
                  >
                    {isPincodeServiceable
                      ? "Serviceable PIN code for Niramay Polyclinic COD delivery."
                      : `Outside delivery zone (${settings.serviceablePincodes.join(", ")}).`}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="checkout-address">Delivery Address *</Label>
              <Textarea
                id="checkout-address"
                required
                rows={3}
                value={form.deliveryAddress}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    deliveryAddress: e.target.value,
                  }))
                }
                placeholder="Flat/House No., Street, Sector, City"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="checkout-landmark">Landmark (Optional)</Label>
              <Input
                id="checkout-landmark"
                value={form.landmark}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, landmark: e.target.value }))
                }
                placeholder="Near park, metro station, or school"
              />
            </div>

            {hasPrescriptionItems && (
              <div className="space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-4">
                <Label
                  htmlFor="checkout-rx"
                  className="flex items-center gap-2 text-amber-900"
                >
                  <FileWarning className="h-4 w-4" />
                  Upload Doctor Prescription (JPG, PNG, or PDF, max 5 MB) *
                </Label>
                <Input
                  id="checkout-rx"
                  type="file"
                  accept=".jpg,.jpeg,.png,.pdf"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    setRxFile(file ?? null);
                    setUploadedRx(null);
                  }}
                  className="bg-white"
                />
                {rxFile && (
                  <p className="text-xs font-medium text-clinic-navy">
                    Attached: {rxFile.name} ({Math.ceil(rxFile.size / 1024)} KB)
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border bg-white shadow-sm">
          <CardHeader>
            <CardTitle className="text-clinic-navy">Payment Method</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between rounded-xl border-2 border-primary bg-secondary/40 p-4">
              <div className="flex items-center gap-3">
                <Truck className="h-5 w-5 text-primary" />
                <div>
                  <div className="font-semibold text-clinic-navy">
                    Cash on Delivery (COD) Only
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Pay ₹{grandTotal.toLocaleString("en-IN")} in cash when your
                    order arrives.
                  </div>
                </div>
              </div>
              <Badge>Selected</Badge>
            </div>
          </CardContent>
        </Card>

        {submitError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Cannot Place Order</AlertTitle>
            <AlertDescription>{submitError}</AlertDescription>
          </Alert>
        )}

        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={submitting}
        >
          {submitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Processing Order & Stock...
            </>
          ) : (
            `Place Cash on Delivery Order (₹${grandTotal.toLocaleString("en-IN")})`
          )}
        </Button>
      </form>

      <div className="lg:col-span-5">
        <Card className="sticky top-28 border-border bg-white shadow-sm">
          <CardHeader>
            <CardTitle className="text-clinic-navy">Order Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {items.map((item) => (
                <div
                  key={item.medicineId}
                  className="flex items-start justify-between gap-2 border-b border-border/60 pb-2.5"
                >
                  <div>
                    <div className="font-medium text-clinic-navy">
                      {item.name} × {item.quantity}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {item.packSize}
                    </div>
                  </div>
                  <div className="font-semibold text-clinic-navy">
                    ₹{(item.unitPrice * item.quantity).toLocaleString("en-IN")}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2 pt-1">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Medicine Subtotal</span>
                <span>₹{subtotal.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Delivery Charge</span>
                <span>
                  {deliveryCharge === 0 ? "FREE" : `₹${deliveryCharge}`}
                </span>
              </div>
              <div className="flex justify-between border-t border-border pt-3 text-base font-bold text-clinic-navy">
                <span>Total Cash on Delivery</span>
                <span>₹{grandTotal.toLocaleString("en-IN")}</span>
              </div>
            </div>

            <Alert className="border-border bg-clinic-bg">
              <Info className="h-4 w-4 text-primary" />
              <AlertDescription className="text-xs text-muted-foreground">
                Serviceable PINs: {settings.serviceablePincodes.join(", ")}.
                Inventory is deducted atomically in FEFO batch order.
              </AlertDescription>
            </Alert>

            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <ShieldCheck className="h-4 w-4 text-success" />
              <span>COD orders are verified & fulfilled by clinic pharmacy staff.</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
