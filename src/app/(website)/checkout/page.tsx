import type { Metadata } from "next";
import { CheckoutClient } from "@/components/pharmacy/checkout-client";
import { getClinicSettings } from "@/services/public-catalog.service";

export const metadata: Metadata = {
  title: "Checkout — Cash on Delivery",
  description:
    "Complete your ClinicCare pharmacy order with Cash on Delivery.",
};

export default async function CheckoutPage() {
  const settings = await getClinicSettings();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-clinic-navy">
          Pharmacy Checkout
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Enter your delivery address and PIN code to review your Cash on
          Delivery order.
        </p>
      </div>

      <CheckoutClient settings={settings} />
    </div>
  );
}
