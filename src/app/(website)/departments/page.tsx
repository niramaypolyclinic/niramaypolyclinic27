import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { DepartmentCard } from "@/components/website/department-card";
import { getActiveDepartments } from "@/services/public-catalog.service";

export const metadata: Metadata = {
  title: "Medical Departments",
  description:
    "Explore ClinicCare medical departments including General Medicine, Cardiology, Orthopedics, Dermatology, Pediatrics, Gynecology, and ENT.",
};

export default async function DepartmentsPage() {
  const departments = await getActiveDepartments();

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="max-w-2xl space-y-3">
        <Badge variant="secondary" className="text-primary font-semibold">
          Multispecialty Care
        </Badge>
        <h1 className="text-3xl font-extrabold tracking-tight text-clinic-navy sm:text-4xl">
          Medical Departments
        </h1>
        <p className="text-base text-muted-foreground">
          Discover our outpatient specialties, clinical focus areas, and the
          doctors assigned to each department.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {departments.map((dept) => (
          <DepartmentCard key={dept.id} department={dept} />
        ))}
      </div>
    </div>
  );
}
