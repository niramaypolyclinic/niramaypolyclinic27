import { getOperationsStore } from "@/lib/operations-store";
import type {
  ClinicPublicSettings,
  DiagnosticCategoryType,
  PublicDepartment,
  PublicDiagnosticService,
  PublicDoctor,
  PublicMedicine,
  PublicMedicineCategory,
} from "@/types/public";

/**
 * Service layer for the public clinic website and storefront.
 * Reads from OperationsStore (which maps 1-to-1 to PostgreSQL/Prisma in Phase 2)
 * so Admin CRUD & Settings edits immediately reflect across public pages.
 */
export async function getClinicSettings(): Promise<ClinicPublicSettings> {
  return getOperationsStore().clinicSettings;
}

export async function getActiveDepartments(): Promise<
  (PublicDepartment & { doctorCount: number })[]
> {
  const store = getOperationsStore();
  const activeDoctors = Array.from(store.doctors.values()).filter(
    (doc) => doc.isActive
  );
  return Array.from(store.departments.values())
    .filter((dept) => dept.isActive)
    .map((dept) => ({
      ...dept,
      doctorCount: activeDoctors.filter((d) => d.departmentSlug === dept.slug)
        .length,
    }));
}

export async function getDepartmentBySlug(slug: string): Promise<{
  department: PublicDepartment;
  doctors: PublicDoctor[];
} | null> {
  const store = getOperationsStore();
  const department = Array.from(store.departments.values()).find(
    (dept) => dept.isActive && dept.slug === slug
  );
  if (!department) return null;

  const doctors = Array.from(store.doctors.values()).filter(
    (doc) => doc.isActive && doc.departmentSlug === slug
  );
  return { department, doctors };
}

export async function getActiveDoctors(filters?: {
  departmentSlug?: string;
}): Promise<PublicDoctor[]> {
  const store = getOperationsStore();
  return Array.from(store.doctors.values()).filter((doc) => {
    if (!doc.isActive) return false;
    if (
      filters?.departmentSlug &&
      doc.departmentSlug !== filters.departmentSlug
    ) {
      return false;
    }
    return true;
  });
}

export async function getDoctorBySlug(
  slug: string
): Promise<PublicDoctor | null> {
  const store = getOperationsStore();
  return (
    Array.from(store.doctors.values()).find(
      (doc) => doc.isActive && doc.slug === slug
    ) ?? null
  );
}

export async function getDiagnosticServices(
  category?: DiagnosticCategoryType
): Promise<PublicDiagnosticService[]> {
  const store = getOperationsStore();
  return Array.from(store.diagnosticServices.values()).filter((service) => {
    if (!service.isActive) return false;
    if (category && service.category !== category) return false;
    return true;
  });
}

export async function getMedicineCategories(): Promise<PublicMedicineCategory[]> {
  return Array.from(getOperationsStore().medicineCategories.values());
}

export async function getMedicines(filters?: {
  categorySlug?: string;
  query?: string;
  prescriptionOnly?: boolean;
}): Promise<PublicMedicine[]> {
  const normalizedQuery = filters?.query?.trim().toLowerCase() ?? "";
  const storeMedicines = Array.from(getOperationsStore().medicines.values());

  return storeMedicines.filter((med) => {
    if (!med.isActive) return false;
    if (filters?.categorySlug && med.categorySlug !== filters.categorySlug) {
      return false;
    }
    if (
      typeof filters?.prescriptionOnly === "boolean" &&
      med.prescriptionRequired !== filters.prescriptionOnly
    ) {
      return false;
    }
    if (normalizedQuery) {
      const searchable = `${med.name} ${med.brand} ${med.composition} ${med.categoryName}`.toLowerCase();
      if (!searchable.includes(normalizedQuery)) return false;
    }
    return true;
  });
}

export async function getMedicineBySlug(
  slug: string
): Promise<PublicMedicine | null> {
  const storeMedicines = Array.from(getOperationsStore().medicines.values());
  return (
    storeMedicines.find((med) => med.isActive && med.slug === slug) ?? null
  );
}

export async function getFeaturedHomepageData() {
  const [settings, departments, doctors, xrays, bloodTests, medicines] =
    await Promise.all([
      getClinicSettings(),
      getActiveDepartments(),
      getActiveDoctors(),
      getDiagnosticServices("X_RAY"),
      getDiagnosticServices("BLOOD_TEST"),
      getMedicines(),
    ]);

  return {
    settings,
    departments,
    featuredDoctors: doctors.filter((doc) => doc.isFeatured),
    xrayServices: xrays,
    bloodTestServices: bloodTests,
    featuredMedicines: medicines.filter((med) => med.isFeatured),
  };
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}
