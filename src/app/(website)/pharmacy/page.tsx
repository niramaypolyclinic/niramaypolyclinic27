import type { Metadata } from "next";
import { ShieldCheck, Truck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PharmacyCatalogue } from "@/components/pharmacy/pharmacy-catalogue";
import {
  getClinicSettings,
  getMedicineCategories,
  getMedicines,
} from "@/services/public-catalog.service";

export const metadata: Metadata = {
  title: "Online Pharmacy (Cash on Delivery)",
  description:
    "Order genuine OTC and prescription medicines from ClinicCare's licensed pharmacy with Cash on Delivery.",
};

export default async function PharmacyPage() {
  const [medicines, categories, settings] = await Promise.all([
    getMedicines(),
    getMedicineCategories(),
    getClinicSettings(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div className="max-w-2xl space-y-3">
          <Badge variant="secondary" className="text-primary font-semibold">
            ClinicCare Pharmacy
          </Badge>
          <h1 className="text-3xl font-extrabold tracking-tight text-clinic-navy sm:text-4xl">
            Online Medicine Catalogue
          </h1>
          <p className="text-base text-muted-foreground">
            Browse verified medicines stocked directly at our clinic pharmacy.
            Cash on Delivery available across serviceable PIN codes (
            {settings.serviceablePincodes.join(", ")}).
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-3.5 py-2 font-medium text-clinic-navy">
            <Truck className="h-4 w-4 text-primary" />
            Free delivery above ₹{settings.freeDeliveryThreshold}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-3.5 py-2 font-medium text-clinic-navy">
            <ShieldCheck className="h-4 w-4 text-success" />
            Pharmacist Rx Verification
          </span>
        </div>
      </div>

      <PharmacyCatalogue medicines={medicines} categories={categories} />
    </div>
  );
}
