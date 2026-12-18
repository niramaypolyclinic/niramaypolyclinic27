import { isDatabaseConfigured } from "@/lib/db-mode";
import { getOperationsStore } from "@/lib/operations-store";
import { prisma } from "@/lib/prisma";
import type {
  ClinicPublicSettings,
  DiagnosticCategoryType,
  PublicDepartment,
  PublicDiagnosticService,
  PublicDoctor,
  PublicMedicine,
  PublicMedicineCategory,
} from "@/types/public";

async function withCatalogFallback<T>(
  context: string,
  dbQuery: () => Promise<T>,
  fallback: () => T
): Promise<T> {
  if (!isDatabaseConfigured()) {
    return fallback();
  }

  try {
    return await dbQuery();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(`[catalog-fallback:${context}]`, message.split("\n")[0]);
    return fallback();
  }
}

/**
 * Service layer for the public clinic website and storefront.
 * Queries PostgreSQL via Prisma when `DATABASE_URL` is configured, and falls back
 * gracefully to `OperationsStore` when database credentials are unset or temporarily unreachable.
 */
export async function getClinicSettings(): Promise<ClinicPublicSettings> {
  return withCatalogFallback(
    "getClinicSettings",
    async () => {
      const row = await prisma.clinicSetting.findUnique({
        where: { id: "default" },
      });
      if (!row) {
        return getOperationsStore().clinicSettings;
      }
      return {
        clinicName: row.clinicName,
        tagline: row.tagline,
        phone: row.phone,
        emergencyPhone: row.emergencyPhone,
        whatsappNumber: row.whatsappNumber,
        email: row.email,
        address: row.address,
        city: row.city,
        state: row.state,
        pincode: row.pincode,
        timezone: row.timezone,
        openingHours: row.openingHoursJson as ClinicPublicSettings["openingHours"],
        mapEmbedUrl: row.mapEmbedUrl,
        mapDirectionsUrl: row.mapDirectionsUrl,
        deliveryCharge: Number(row.deliveryCharge),
        freeDeliveryThreshold: Number(row.freeDeliveryThreshold),
        serviceablePincodes: row.serviceablePincodes,
        cancellationPolicyHours: row.cancellationPolicyHours,
        socialLinks: row.socialLinksJson as ClinicPublicSettings["socialLinks"],
      };
    },
    () => getOperationsStore().clinicSettings
  );
}

export async function getActiveDepartments(): Promise<
  (PublicDepartment & { doctorCount: number })[]
> {
  return withCatalogFallback(
    "getActiveDepartments",
    async () => {
      const rows = await prisma.department.findMany({
        where: { isActive: true },
        include: {
          _count: { select: { doctors: { where: { isActive: true } } } },
        },
        orderBy: { name: "asc" },
      });
      return rows.map((row) => ({
        id: row.id,
        slug: row.slug,
        name: row.name,
        shortDescription: row.shortDescription,
        description: row.description,
        imageUrl: row.imageUrl,
        iconName: row.iconName as PublicDepartment["iconName"],
        highlights: row.highlights,
        isActive: row.isActive,
        doctorCount: row._count.doctors,
      }));
    },
    () => {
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
  );
}

export async function getDepartmentBySlug(slug: string): Promise<{
  department: PublicDepartment;
  doctors: PublicDoctor[];
} | null> {
  return withCatalogFallback(
    "getDepartmentBySlug",
    async () => {
      const row = await prisma.department.findFirst({
        where: { slug, isActive: true },
        include: {
          doctors: { where: { isActive: true } },
        },
      });
      if (!row) return null;

      return {
        department: {
          id: row.id,
          slug: row.slug,
          name: row.name,
          shortDescription: row.shortDescription,
          description: row.description,
          imageUrl: row.imageUrl,
          iconName: row.iconName as PublicDepartment["iconName"],
          highlights: row.highlights,
          isActive: row.isActive,
        },
        doctors: row.doctors.map((d) => ({
          id: d.id,
          slug: d.slug,
          fullName: d.fullName,
          qualification: d.qualification,
          specialization: d.specialization,
          departmentSlug: row.slug,
          departmentName: row.name,
          experienceYears: d.experienceYears,
          consultationFee: Number(d.consultationFee),
          biography: d.biography,
          availableDays: d.availableDays,
          workingHoursLabel: d.workingHoursLabel,
          slotDurationMinutes: d.slotDurationMinutes,
          breakTimeLabel: d.breakTimeLabel,
          languages: d.languages,
          imageUrl: d.imageUrl,
          isFeatured: d.isFeatured,
          isActive: d.isActive,
        })),
      };
    },
    () => {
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
  );
}

export async function getActiveDoctors(filters?: {
  departmentSlug?: string;
}): Promise<PublicDoctor[]> {
  return withCatalogFallback(
    "getActiveDoctors",
    async () => {
      const rows = await prisma.doctor.findMany({
        where: {
          isActive: true,
          ...(filters?.departmentSlug
            ? { department: { slug: filters.departmentSlug } }
            : {}),
        },
        include: { department: true },
        orderBy: { fullName: "asc" },
      });
      return rows.map((d) => ({
        id: d.id,
        slug: d.slug,
        fullName: d.fullName,
        qualification: d.qualification,
        specialization: d.specialization,
        departmentSlug: d.department.slug,
        departmentName: d.department.name,
        experienceYears: d.experienceYears,
        consultationFee: Number(d.consultationFee),
        biography: d.biography,
        availableDays: d.availableDays,
        workingHoursLabel: d.workingHoursLabel,
        slotDurationMinutes: d.slotDurationMinutes,
        breakTimeLabel: d.breakTimeLabel,
        languages: d.languages,
        imageUrl: d.imageUrl,
        isFeatured: d.isFeatured,
        isActive: d.isActive,
      }));
    },
    () => {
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
  );
}

export async function getDoctorBySlug(
  slug: string
): Promise<PublicDoctor | null> {
  return withCatalogFallback(
    "getDoctorBySlug",
    async () => {
      const d = await prisma.doctor.findFirst({
        where: { slug, isActive: true },
        include: { department: true },
      });
      if (!d) return null;
      return {
        id: d.id,
        slug: d.slug,
        fullName: d.fullName,
        qualification: d.qualification,
        specialization: d.specialization,
        departmentSlug: d.department.slug,
        departmentName: d.department.name,
        experienceYears: d.experienceYears,
        consultationFee: Number(d.consultationFee),
        biography: d.biography,
        availableDays: d.availableDays,
        workingHoursLabel: d.workingHoursLabel,
        slotDurationMinutes: d.slotDurationMinutes,
        breakTimeLabel: d.breakTimeLabel,
        languages: d.languages,
        imageUrl: d.imageUrl,
        isFeatured: d.isFeatured,
        isActive: d.isActive,
      };
    },
    () => {
      const store = getOperationsStore();
      return (
        Array.from(store.doctors.values()).find(
          (doc) => doc.isActive && doc.slug === slug
        ) ?? null
      );
    }
  );
}

export async function getDiagnosticServices(
  category?: DiagnosticCategoryType
): Promise<PublicDiagnosticService[]> {
  return withCatalogFallback(
    "getDiagnosticServices",
    async () => {
      const rows = await prisma.diagnosticService.findMany({
        where: { isActive: true, ...(category ? { category } : {}) },
        orderBy: { name: "asc" },
      });
      return rows.map((s) => ({
        id: s.id,
        slug: s.slug,
        name: s.name,
        category: s.category,
        price: Number(s.price),
        discountedPrice: s.discountedPrice ? Number(s.discountedPrice) : undefined,
        shortDescription: s.shortDescription,
        description: s.description,
        preparationInstructions: s.preparationInstructions,
        reportTurnaround: s.reportTurnaround,
        operatingHours: s.operatingHours,
        imageUrl: s.imageUrl,
        isActive: s.isActive,
      }));
    },
    () => {
      const store = getOperationsStore();
      return Array.from(store.diagnosticServices.values()).filter((service) => {
        if (!service.isActive) return false;
        if (category && service.category !== category) return false;
        return true;
      });
    }
  );
}

export async function getMedicineCategories(): Promise<PublicMedicineCategory[]> {
  return withCatalogFallback(
    "getMedicineCategories",
    () =>
      prisma.medicineCategory.findMany({
        select: { id: true, slug: true, name: true, description: true },
        orderBy: { name: "asc" },
      }),
    () => Array.from(getOperationsStore().medicineCategories.values())
  );
}

export async function getMedicines(filters?: {
  categorySlug?: string;
  query?: string;
  prescriptionOnly?: boolean;
}): Promise<PublicMedicine[]> {
  const normalizedQuery = filters?.query?.trim().toLowerCase() ?? "";

  return withCatalogFallback(
    "getMedicines",
    async () => {
      const rows = await prisma.medicine.findMany({
        where: {
          isActive: true,
          ...(filters?.categorySlug
            ? { category: { slug: filters.categorySlug } }
            : {}),
          ...(typeof filters?.prescriptionOnly === "boolean"
            ? { prescriptionRequired: filters.prescriptionOnly }
            : {}),
        },
        include: { category: true },
        orderBy: { name: "asc" },
      });
      return rows
        .map((m) => ({
          id: m.id,
          slug: m.slug,
          name: m.name,
          brand: m.brand,
          categorySlug: m.category.slug,
          categoryName: m.category.name,
          composition: m.composition,
          description: m.description,
          packSize: m.packSize,
          price: Number(m.price),
          discountedPrice: m.discountedPrice
            ? Number(m.discountedPrice)
            : undefined,
          stockQuantity: m.stockQuantity,
          sku: m.sku,
          prescriptionRequired: m.prescriptionRequired,
          imageUrl: m.imageUrl,
          isFeatured: m.isFeatured,
          isActive: m.isActive,
        }))
        .filter((med) => {
          if (!normalizedQuery) return true;
          const searchable = `${med.name} ${med.brand} ${med.composition} ${med.categoryName}`.toLowerCase();
          return searchable.includes(normalizedQuery);
        });
    },
    () => {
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
  );
}

export async function getMedicineBySlug(
  slug: string
): Promise<PublicMedicine | null> {
  return withCatalogFallback(
    "getMedicineBySlug",
    async () => {
      const m = await prisma.medicine.findFirst({
        where: { slug, isActive: true },
        include: { category: true },
      });
      if (!m) return null;
      return {
        id: m.id,
        slug: m.slug,
        name: m.name,
        brand: m.brand,
        categorySlug: m.category.slug,
        categoryName: m.category.name,
        composition: m.composition,
        description: m.description,
        packSize: m.packSize,
        price: Number(m.price),
        discountedPrice: m.discountedPrice
          ? Number(m.discountedPrice)
          : undefined,
        stockQuantity: m.stockQuantity,
        sku: m.sku,
        prescriptionRequired: m.prescriptionRequired,
        imageUrl: m.imageUrl,
        isFeatured: m.isFeatured,
        isActive: m.isActive,
      };
    },
    () => {
      const storeMedicines = Array.from(getOperationsStore().medicines.values());
      return (
        storeMedicines.find((med) => med.isActive && med.slug === slug) ?? null
      );
    }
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

export { formatINR } from "@/lib/format";
