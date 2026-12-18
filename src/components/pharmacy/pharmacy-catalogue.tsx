"use client";

import { useMemo, useState } from "react";
import { Pill, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MedicineCard } from "@/components/pharmacy/medicine-card";
import type { PublicMedicine, PublicMedicineCategory } from "@/types/public";

export function PharmacyCatalogue({
  medicines,
  categories,
}: {
  medicines: PublicMedicine[];
  categories: PublicMedicineCategory[];
}) {
  const [selectedCategory, setSelectedCategory] = useState("");
  const [rxFilter, setRxFilter] = useState<"ALL" | "OTC" | "RX">("ALL");
  const [query, setQuery] = useState("");

  const filteredMedicines = useMemo(() => {
    const q = query.trim().toLowerCase();
    return medicines.filter((med) => {
      if (selectedCategory && med.categorySlug !== selectedCategory) return false;
      if (rxFilter === "OTC" && med.prescriptionRequired) return false;
      if (rxFilter === "RX" && !med.prescriptionRequired) return false;
      if (q) {
        const text = `${med.name} ${med.brand} ${med.composition} ${med.categoryName}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [medicines, selectedCategory, rxFilter, query]);

  return (
    <div className="space-y-7">
      <div className="space-y-4 rounded-2xl border border-border bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 max-w-lg">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search medicine name, composition, or brand..."
              className="pl-9"
              aria-label="Search medicines"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { value: "ALL", label: "All Products" },
                { value: "OTC", label: "OTC Only" },
                { value: "RX", label: "Prescription (Rx)" },
              ] as const
            ).map((opt) => (
              <Button
                key={opt.value}
                type="button"
                size="sm"
                variant={rxFilter === opt.value ? "default" : "outline"}
                onClick={() => setRxFilter(opt.value)}
              >
                {opt.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 border-t border-border/70 pt-3">
          <Button
            type="button"
            size="sm"
            variant={selectedCategory === "" ? "secondary" : "ghost"}
            onClick={() => setSelectedCategory("")}
          >
            All Categories
          </Button>
          {categories.map((cat) => (
            <Button
              key={cat.id}
              type="button"
              size="sm"
              variant={selectedCategory === cat.slug ? "secondary" : "ghost"}
              onClick={() => setSelectedCategory(cat.slug)}
            >
              {cat.name}
            </Button>
          ))}
        </div>
      </div>

      {filteredMedicines.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-white p-12 text-center">
          <Pill className="mx-auto h-10 w-10 text-muted-foreground/60" />
          <h3 className="mt-3 text-lg font-semibold text-clinic-navy">
            No medicines match your search
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Try resetting the category or prescription filter.
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => {
              setSelectedCategory("");
              setRxFilter("ALL");
              setQuery("");
            }}
          >
            Clear All Filters
          </Button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredMedicines.map((medicine) => (
            <MedicineCard key={medicine.id} medicine={medicine} />
          ))}
        </div>
      )}
    </div>
  );
}
