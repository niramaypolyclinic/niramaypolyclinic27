"use client";

import Image from "next/image";
import Link from "next/link";
import { FileWarning, ShoppingCart } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { useCart } from "@/components/pharmacy/cart-provider";
import type { PublicMedicine } from "@/types/public";

function formatPriceINR(amount: number) {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function MedicineCard({ medicine }: { medicine: PublicMedicine }) {
  const { addItem } = useCart();
  const effectivePrice = medicine.discountedPrice ?? medicine.price;
  const hasDiscount =
    typeof medicine.discountedPrice === "number" &&
    medicine.discountedPrice < medicine.price;
  const inStock = medicine.stockQuantity > 0;

  return (
    <Card className="group flex h-full flex-col overflow-hidden border-border/80 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
      <Link
        href={`/pharmacy/${medicine.slug}`}
        className="relative block h-44 w-full bg-clinic-bg"
      >
        <Image
          src={medicine.imageUrl}
          alt={medicine.name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-contain p-4 transition-transform group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {medicine.prescriptionRequired ? (
            <Badge className="bg-amber-600 text-white hover:bg-amber-600">
              <FileWarning className="mr-1 h-3 w-3" />
              Rx Required
            </Badge>
          ) : (
            <Badge variant="secondary" className="text-clinic-navy">
              OTC
            </Badge>
          )}
        </div>
        {!inStock && (
          <Badge variant="destructive" className="absolute right-3 top-3">
            Out of Stock
          </Badge>
        )}
      </Link>

      <CardContent className="flex flex-1 flex-col gap-2 p-4">
        <div className="text-xs font-medium text-primary">
          {medicine.categoryName}
        </div>
        <Link
          href={`/pharmacy/${medicine.slug}`}
          className="text-base font-bold text-clinic-navy hover:text-primary transition-colors line-clamp-2"
        >
          {medicine.name}
        </Link>
        <p className="text-xs text-muted-foreground">
          {medicine.brand} • {medicine.packSize}
        </p>
        <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
          {medicine.composition}
        </p>
      </CardContent>

      <CardFooter className="flex items-center justify-between gap-2 border-t border-border/60 bg-clinic-bg/50 px-4 py-3">
        <div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-lg font-bold text-clinic-navy">
              {formatPriceINR(effectivePrice)}
            </span>
            {hasDiscount && (
              <span className="text-xs text-muted-foreground line-through">
                {formatPriceINR(medicine.price)}
              </span>
            )}
          </div>
          <span
            className={
              inStock
                ? "text-[11px] font-medium text-success"
                : "text-[11px] font-medium text-destructive"
            }
          >
            {inStock ? "In Stock (COD)" : "Unavailable"}
          </span>
        </div>

        <Button
          size="sm"
          disabled={!inStock}
          onClick={() => addItem(medicine, 1)}
          aria-label={`Add ${medicine.name} to cart`}
        >
          <ShoppingCart className="mr-1.5 h-3.5 w-3.5" />
          Add
        </Button>
      </CardFooter>
    </Card>
  );
}
