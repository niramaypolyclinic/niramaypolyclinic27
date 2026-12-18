import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  ArrowLeft,
  CheckCircle2,
  FileWarning,
  Package,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { MedicineDetailActions } from "@/components/pharmacy/medicine-detail-actions";
import {
  formatINR,
  getMedicineBySlug,
  getMedicines,
} from "@/lib/cached-public-catalog";

export async function generateStaticParams() {
  const medicines = await getMedicines();
  return medicines.map((med) => ({ slug: med.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const medicine = await getMedicineBySlug(slug);
  if (!medicine) {
    return { title: "Medicine Not Found" };
  }
  return {
    title: `${medicine.name} — ${medicine.brand}`,
    description: `${medicine.name} (${medicine.composition}) by ${medicine.brand}. Order with Cash on Delivery from ClinicCare Pharmacy.`,
  };
}

export default async function MedicineDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const medicine = await getMedicineBySlug(slug);

  if (!medicine) {
    notFound();
  }

  const effectivePrice = medicine.discountedPrice ?? medicine.price;
  const hasDiscount =
    typeof medicine.discountedPrice === "number" &&
    medicine.discountedPrice < medicine.price;
  const inStock = medicine.stockQuantity > 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <Link
        href="/pharmacy"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Pharmacy Catalogue
      </Link>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-3xl border border-border bg-white p-8 shadow-sm">
            <Image
              src={medicine.imageUrl}
              alt={medicine.name}
              fill
              sizes="(max-width: 1024px) 100vw, 40vw"
              className="object-contain p-8"
              priority
            />
          </div>
        </div>

        <div className="space-y-5 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="text-primary font-semibold">
              {medicine.categoryName}
            </Badge>
            {medicine.prescriptionRequired ? (
              <Badge className="bg-amber-600 text-white hover:bg-amber-600">
                <FileWarning className="mr-1 h-3.5 w-3.5" />
                Prescription Required
              </Badge>
            ) : (
              <Badge variant="outline" className="border-success/40 text-success">
                Over-the-Counter (OTC)
              </Badge>
            )}
          </div>

          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-clinic-navy">
              {medicine.name}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Manufactured / Marketed by{" "}
              <strong className="text-clinic-navy">{medicine.brand}</strong> •{" "}
              {medicine.packSize} • SKU: {medicine.sku}
            </p>
          </div>

          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-extrabold text-clinic-navy">
              {formatINR(effectivePrice)}
            </span>
            {hasDiscount && (
              <span className="text-base text-muted-foreground line-through">
                {formatINR(medicine.price)}
              </span>
            )}
            <span
              className={
                inStock
                  ? "ml-2 text-sm font-semibold text-success"
                  : "ml-2 text-sm font-semibold text-destructive"
              }
            >
              {inStock
                ? `In Stock (${medicine.stockQuantity} units available)`
                : "Currently Out of Stock"}
            </span>
          </div>

          <Card className="border-border bg-white shadow-xs">
            <CardContent className="space-y-3 p-5 text-sm">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Active Composition
                </div>
                <div className="mt-1 font-medium text-clinic-navy">
                  {medicine.composition}
                </div>
              </div>
              <div className="border-t border-border/70 pt-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Product Information
                </div>
                <p className="mt-1 leading-relaxed text-muted-foreground">
                  {medicine.description}
                </p>
              </div>
            </CardContent>
          </Card>

          {medicine.prescriptionRequired && (
            <Alert className="border-amber-300 bg-amber-50">
              <FileWarning className="h-4 w-4 text-amber-700" />
              <AlertTitle className="text-amber-900">
                Valid Doctor Prescription Required
              </AlertTitle>
              <AlertDescription className="text-amber-800">
                You will be required to upload a clear photo or PDF of a valid
                medical prescription at checkout. Our licensed pharmacist
                verifies every Rx order before dispatch.
              </AlertDescription>
            </Alert>
          )}

          <MedicineDetailActions medicine={medicine} />

          <div className="grid gap-3 pt-2 sm:grid-cols-3 text-xs text-muted-foreground">
            <div className="flex items-center gap-2 rounded-xl border border-border bg-white p-3">
              <Truck className="h-4 w-4 shrink-0 text-primary" />
              <span>Cash on Delivery Only</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-border bg-white p-3">
              <Package className="h-4 w-4 shrink-0 text-primary" />
              <span>Batch & Expiry Verified</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-border bg-white p-3">
              <ShieldCheck className="h-4 w-4 shrink-0 text-success" />
              <span>Genuine Clinic Stock</span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <CheckCircle2 className="h-4 w-4 text-primary" />
            <span>
              Consult a registered medical practitioner before starting or
              changing any prescription therapy.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
