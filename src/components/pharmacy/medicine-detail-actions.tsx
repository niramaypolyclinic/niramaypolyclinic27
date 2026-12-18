"use client";

import Link from "next/link";
import { useState } from "react";
import { Minus, Plus, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/components/pharmacy/cart-provider";
import type { PublicMedicine } from "@/types/public";

export function MedicineDetailActions({
  medicine,
}: {
  medicine: PublicMedicine;
}) {
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const inStock = medicine.stockQuantity > 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex items-center rounded-xl border border-border bg-white">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            disabled={!inStock || quantity <= 1}
            aria-label="Decrease quantity"
          >
            <Minus className="h-4 w-4" />
          </Button>
          <span className="w-10 text-center text-sm font-semibold text-clinic-navy">
            {quantity}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() =>
              setQuantity((q) => Math.min(medicine.stockQuantity, q + 1))
            }
            disabled={!inStock || quantity >= medicine.stockQuantity}
            aria-label="Increase quantity"
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>

        <Button
          size="lg"
          disabled={!inStock}
          onClick={() => addItem(medicine, quantity)}
          className="flex-1 min-w-[180px]"
        >
          <ShoppingCart className="mr-2 h-4.5 w-4.5" />
          {inStock ? "Add to Cart" : "Out of Stock"}
        </Button>

        <Button asChild variant="outline" size="lg">
          <Link href="/cart">Go to Cart</Link>
        </Button>
      </div>
    </div>
  );
}
