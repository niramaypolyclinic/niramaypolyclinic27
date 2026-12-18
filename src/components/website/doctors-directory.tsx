"use client";

import { useMemo, useState } from "react";
import { Search, Stethoscope } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DoctorCard } from "@/components/website/doctor-card";
import type { PublicDepartment, PublicDoctor } from "@/types/public";

export function DoctorsDirectory({
  doctors,
  departments,
  initialDepartment = "",
}: {
  doctors: PublicDoctor[];
  departments: (PublicDepartment & { doctorCount?: number })[];
  initialDepartment?: string;
}) {
  const [selectedDept, setSelectedDept] = useState(initialDepartment);
  const [query, setQuery] = useState("");

  const filteredDoctors = useMemo(() => {
    const q = query.trim().toLowerCase();
    return doctors.filter((doc) => {
      if (selectedDept && doc.departmentSlug !== selectedDept) return false;
      if (q) {
        const text = `${doc.fullName} ${doc.specialization} ${doc.departmentName} ${doc.qualification}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [doctors, selectedDept, query]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-white p-4 shadow-xs md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search doctor name, specialty, or qualification..."
            className="pl-9"
            aria-label="Search doctors"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant={selectedDept === "" ? "default" : "outline"}
            onClick={() => setSelectedDept("")}
          >
            All Departments
          </Button>
          {departments
            .filter((dept) => (dept.doctorCount ?? 0) > 0 || selectedDept === dept.slug)
            .map((dept) => (
              <Button
                key={dept.id}
                type="button"
                size="sm"
                variant={selectedDept === dept.slug ? "default" : "outline"}
                onClick={() => setSelectedDept(dept.slug)}
              >
                {dept.name}
              </Button>
            ))}
        </div>
      </div>

      {filteredDoctors.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-white p-12 text-center">
          <Stethoscope className="mx-auto h-10 w-10 text-muted-foreground/60" />
          <h3 className="mt-3 text-lg font-semibold text-clinic-navy">
            No matching doctors found
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Try clearing your department filter or searching with another term.
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => {
              setSelectedDept("");
              setQuery("");
            }}
          >
            Reset Filters
          </Button>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredDoctors.map((doctor) => (
            <DoctorCard key={doctor.id} doctor={doctor} />
          ))}
        </div>
      )}
    </div>
  );
}
