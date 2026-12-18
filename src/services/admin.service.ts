import bcrypt from "bcryptjs";
import { isDatabaseConfigured } from "@/lib/db-mode";
import { ConflictError, NotFoundError, PolicyError } from "@/lib/errors";
import { getOperationsStore, nextSequenceId } from "@/lib/operations-store";
import { prisma } from "@/lib/prisma";
import { getTodayIST } from "@/lib/timezone";
import {
  getActiveDepartments,
  getClinicSettings,
} from "@/services/public-catalog.service";
import { listAppointments } from "@/services/appointment.service";
import { listDiagnosticBookings } from "@/services/diagnostic.service";
import { listPharmacyOrders } from "@/services/pharmacy.service";
import type {
  AuditLogRecord,
  StaffMemberRecord,
  StaffRoleType,
} from "@/types/operations";
import type {
  ClinicPublicSettings,
  PublicDepartment,
  PublicDiagnosticService,
  PublicDoctor,
  PublicMedicine,
  PublicMedicineCategory,
} from "@/types/public";

function toSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function recordAuditLog(entry: {
  actorName?: string;
  actorRole?: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
}) {
  if (isDatabaseConfigured()) {
    const created = await prisma.auditLog.create({
      data: {
        actorName: entry.actorName ?? "Clinic Administrator",
        actorRole: entry.actorRole ?? "ADMIN",
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId,
        summary: entry.summary,
      },
    });
    return {
      id: created.id,
      actorName: created.actorName,
      actorRole: created.actorRole,
      action: created.action,
      entityType: created.entityType,
      entityId: created.entityId,
      summary: created.summary,
      createdAt: created.createdAt.toISOString(),
    };
  }

  const log: AuditLogRecord = {
    id: nextSequenceId("audit"),
    actorName: entry.actorName ?? "Clinic Administrator",
    actorRole: entry.actorRole ?? "ADMIN",
    action: entry.action,
    entityType: entry.entityType,
    entityId: entry.entityId,
    summary: entry.summary,
    createdAt: new Date().toISOString(),
  };
  getOperationsStore().auditLogs.push(log);
  return log;
}

export async function listAuditLogs(): Promise<AuditLogRecord[]> {
  if (isDatabaseConfigured()) {
    const rows = await prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return rows.map((r) => ({
      id: r.id,
      actorName: r.actorName,
      actorRole: r.actorRole,
      action: r.action,
      entityType: r.entityType,
      entityId: r.entityId,
      summary: r.summary,
      createdAt: r.createdAt.toISOString(),
    }));
  }
  return [...getOperationsStore().auditLogs].reverse();
}

// ============================================================================
// DEPARTMENTS CRUD
// ============================================================================

export async function listAdminDepartments(): Promise<
  (PublicDepartment & { doctorCount: number })[]
> {
  if (isDatabaseConfigured()) {
    const rows = await prisma.department.findMany({
      include: { _count: { select: { doctors: true } } },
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
  }

  const store = getOperationsStore();
  const doctors = Array.from(store.doctors.values());
  return Array.from(store.departments.values()).map((dept) => ({
    ...dept,
    doctorCount: doctors.filter((d) => d.departmentSlug === dept.slug).length,
  }));
}

export async function upsertDepartment(input: {
  id?: string;
  name: string;
  shortDescription: string;
  description: string;
  iconName: PublicDepartment["iconName"];
  highlights: string[];
  isActive: boolean;
}): Promise<PublicDepartment> {
  const slug = toSlug(input.name);

  if (isDatabaseConfigured()) {
    if (input.id) {
      const updated = await prisma.department.update({
        where: { id: input.id },
        data: {
          name: input.name,
          shortDescription: input.shortDescription,
          description: input.description,
          iconName: input.iconName,
          highlights: input.highlights,
          isActive: input.isActive,
        },
      });
      await recordAuditLog({
        action: "UPDATE_DEPARTMENT",
        entityType: "Department",
        entityId: updated.id,
        summary: `Updated department ${updated.name} (active=${updated.isActive}).`,
      });
      return {
        ...updated,
        iconName: updated.iconName as PublicDepartment["iconName"],
      };
    }

    const exists = await prisma.department.findUnique({ where: { slug } });
    if (exists) {
      throw new ConflictError(`Department "${input.name}" already exists.`);
    }

    const created = await prisma.department.create({
      data: {
        slug,
        name: input.name,
        shortDescription: input.shortDescription,
        description: input.description,
        iconName: input.iconName,
        highlights: input.highlights,
        isActive: input.isActive,
      },
    });
    await recordAuditLog({
      action: "CREATE_DEPARTMENT",
      entityType: "Department",
      entityId: created.id,
      summary: `Created department ${created.name}.`,
    });
    return {
      ...created,
      iconName: created.iconName as PublicDepartment["iconName"],
    };
  }

  const store = getOperationsStore();
  if (input.id) {
    const existing = store.departments.get(input.id);
    if (!existing) throw new NotFoundError("Department not found.");
    const updated: PublicDepartment = {
      ...existing,
      name: input.name,
      shortDescription: input.shortDescription,
      description: input.description,
      iconName: input.iconName,
      highlights: input.highlights,
      isActive: input.isActive,
    };
    store.departments.set(updated.id, updated);
    await recordAuditLog({
      action: "UPDATE_DEPARTMENT",
      entityType: "Department",
      entityId: updated.id,
      summary: `Updated department ${updated.name} (active=${updated.isActive}).`,
    });
    return updated;
  }

  const duplicate = Array.from(store.departments.values()).find(
    (d) => d.slug === slug
  );
  if (duplicate) {
    throw new ConflictError(`Department "${input.name}" already exists.`);
  }

  const created: PublicDepartment = {
    id: nextSequenceId("dept"),
    slug,
    name: input.name,
    shortDescription: input.shortDescription,
    description: input.description,
    imageUrl: "/images/departments/department-care.svg",
    iconName: input.iconName,
    highlights: input.highlights,
    isActive: input.isActive,
  };
  store.departments.set(created.id, created);
  await recordAuditLog({
    action: "CREATE_DEPARTMENT",
    entityType: "Department",
    entityId: created.id,
    summary: `Created department ${created.name}.`,
  });
  return created;
}

export async function deleteDepartment(id: string): Promise<void> {
  if (isDatabaseConfigured()) {
    const dept = await prisma.department.findUnique({
      where: { id },
      include: {
        _count: { select: { doctors: true, appointments: true } },
      },
    });
    if (!dept) throw new NotFoundError("Department not found.");
    if (dept._count.doctors > 0 || dept._count.appointments > 0) {
      throw new PolicyError(
        `Cannot delete "${dept.name}" because it is referenced by existing doctors or appointments. Deactivate it instead.`
      );
    }
    await prisma.department.delete({ where: { id } });
    await recordAuditLog({
      action: "DELETE_DEPARTMENT",
      entityType: "Department",
      entityId: id,
      summary: `Deleted unreferenced department ${dept.name}.`,
    });
    return;
  }

  const store = getOperationsStore();
  const dept = store.departments.get(id);
  if (!dept) throw new NotFoundError("Department not found.");

  const hasDoctors = Array.from(store.doctors.values()).some(
    (d) => d.departmentSlug === dept.slug
  );
  const hasAppointments = Array.from(store.appointments.values()).some(
    (a) => a.departmentSlug === dept.slug
  );

  if (hasDoctors || hasAppointments) {
    throw new PolicyError(
      `Cannot delete "${dept.name}" because it is referenced by existing doctors or appointments. Deactivate it instead.`
    );
  }

  store.departments.delete(id);
  await recordAuditLog({
    action: "DELETE_DEPARTMENT",
    entityType: "Department",
    entityId: id,
    summary: `Deleted unreferenced department ${dept.name}.`,
  });
}

// ============================================================================
// DOCTORS CRUD
// ============================================================================

export async function listAdminDoctors(): Promise<PublicDoctor[]> {
  if (isDatabaseConfigured()) {
    const rows = await prisma.doctor.findMany({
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
  }
  return Array.from(getOperationsStore().doctors.values());
}

export async function upsertDoctor(input: {
  id?: string;
  fullName: string;
  qualification: string;
  specialization: string;
  departmentSlug: string;
  experienceYears: number;
  consultationFee: number;
  biography: string;
  availableDays: string[];
  workingHoursLabel: string;
  slotDurationMinutes: number;
  breakTimeLabel: string;
  languages: string[];
  imageUrl: string;
  isFeatured: boolean;
  isActive: boolean;
}): Promise<PublicDoctor> {
  if (isDatabaseConfigured()) {
    const dept = await prisma.department.findUnique({
      where: { slug: input.departmentSlug },
    });
    if (!dept) throw new NotFoundError("Selected department does not exist.");

    if (input.id) {
      const updated = await prisma.doctor.update({
        where: { id: input.id },
        data: {
          fullName: input.fullName,
          qualification: input.qualification,
          specialization: input.specialization,
          departmentId: dept.id,
          experienceYears: input.experienceYears,
          consultationFee: input.consultationFee,
          biography: input.biography,
          availableDays: input.availableDays,
          workingHoursLabel: input.workingHoursLabel,
          slotDurationMinutes: input.slotDurationMinutes,
          breakTimeLabel: input.breakTimeLabel,
          languages: input.languages,
          imageUrl: input.imageUrl,
          isFeatured: input.isFeatured,
          isActive: input.isActive,
        },
      });
      await recordAuditLog({
        action: "UPDATE_DOCTOR",
        entityType: "Doctor",
        entityId: updated.id,
        summary: `Updated doctor ${updated.fullName} (fee ₹${input.consultationFee}, active=${updated.isActive}).`,
      });
      return {
        ...updated,
        departmentSlug: dept.slug,
        departmentName: dept.name,
        consultationFee: Number(updated.consultationFee),
      };
    }

    const baseSlug = toSlug(input.fullName);
    const exists = await prisma.doctor.findUnique({ where: { slug: baseSlug } });
    const slug = exists ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const created = await prisma.$transaction(async (tx) => {
      const doc = await tx.doctor.create({
        data: {
          slug,
          fullName: input.fullName,
          qualification: input.qualification,
          specialization: input.specialization,
          departmentId: dept.id,
          experienceYears: input.experienceYears,
          consultationFee: input.consultationFee,
          biography: input.biography,
          availableDays: input.availableDays,
          workingHoursLabel: input.workingHoursLabel,
          slotDurationMinutes: input.slotDurationMinutes,
          breakTimeLabel: input.breakTimeLabel,
          languages: input.languages,
          imageUrl: input.imageUrl,
          isFeatured: input.isFeatured,
          isActive: input.isActive,
        },
      });

      await tx.doctorSchedule.create({
        data: {
          doctorId: doc.id,
          workingDays: [1, 2, 3, 4, 5, 6],
          shiftsJson: [{ start: "10:00", end: "14:00" }],
          breaksJson: [{ start: "12:00", end: "12:15" }],
          slotDurationMinutes: input.slotDurationMinutes,
          maxDailyAppointments: 16,
        },
      });

      return doc;
    });

    await recordAuditLog({
      action: "CREATE_DOCTOR",
      entityType: "Doctor",
      entityId: created.id,
      summary: `Added doctor ${created.fullName} (${dept.name}).`,
    });

    return {
      ...created,
      departmentSlug: dept.slug,
      departmentName: dept.name,
      consultationFee: Number(created.consultationFee),
    };
  }

  const store = getOperationsStore();
  const dept = Array.from(store.departments.values()).find(
    (d) => d.slug === input.departmentSlug
  );
  if (!dept) {
    throw new NotFoundError("Selected department does not exist.");
  }

  if (input.id) {
    const existing = store.doctors.get(input.id);
    if (!existing) throw new NotFoundError("Doctor not found.");
    const updated: PublicDoctor = {
      ...existing,
      ...input,
      departmentName: dept.name,
    };
    store.doctors.set(updated.id, updated);
    await recordAuditLog({
      action: "UPDATE_DOCTOR",
      entityType: "Doctor",
      entityId: updated.id,
      summary: `Updated doctor ${updated.fullName} (fee ₹${updated.consultationFee}, active=${updated.isActive}).`,
    });
    return updated;
  }

  const baseSlug = toSlug(input.fullName);
  const slug = Array.from(store.doctors.values()).some(
    (d) => d.slug === baseSlug
  )
    ? `${baseSlug}-${Date.now().toString().slice(-4)}`
    : baseSlug;

  const created: PublicDoctor = {
    id: nextSequenceId("doc"),
    slug,
    fullName: input.fullName,
    qualification: input.qualification,
    specialization: input.specialization,
    departmentSlug: dept.slug,
    departmentName: dept.name,
    experienceYears: input.experienceYears,
    consultationFee: input.consultationFee,
    biography: input.biography,
    availableDays: input.availableDays,
    workingHoursLabel: input.workingHoursLabel,
    slotDurationMinutes: input.slotDurationMinutes,
    breakTimeLabel: input.breakTimeLabel,
    languages: input.languages,
    imageUrl: input.imageUrl,
    isFeatured: input.isFeatured,
    isActive: input.isActive,
  };
  store.doctors.set(created.id, created);

  store.schedules.set(created.slug, {
    doctorId: created.id,
    doctorSlug: created.slug,
    workingDays: [1, 2, 3, 4, 5, 6],
    shifts: [{ start: "10:00", end: "14:00" }],
    breaks: [{ start: "12:00", end: "12:15" }],
    slotDurationMinutes: created.slotDurationMinutes,
    maxDailyAppointments: 16,
    specialHoursByDate: {},
    leaveDates: [],
    requiresManualApproval: false,
  });

  await recordAuditLog({
    action: "CREATE_DOCTOR",
    entityType: "Doctor",
    entityId: created.id,
    summary: `Added doctor ${created.fullName} (${dept.name}).`,
  });
  return created;
}

export async function deleteDoctor(id: string): Promise<void> {
  if (isDatabaseConfigured()) {
    const doc = await prisma.doctor.findUnique({
      where: { id },
      include: { _count: { select: { appointments: true } } },
    });
    if (!doc) throw new NotFoundError("Doctor not found.");
    if (doc._count.appointments > 0) {
      throw new PolicyError(
        `Cannot delete "${doc.fullName}" because historical or active appointments exist. Set status to Inactive instead.`
      );
    }
    await prisma.doctor.delete({ where: { id } });
    await recordAuditLog({
      action: "DELETE_DOCTOR",
      entityType: "Doctor",
      entityId: id,
      summary: `Deleted doctor profile ${doc.fullName}.`,
    });
    return;
  }

  const store = getOperationsStore();
  const doc = store.doctors.get(id);
  if (!doc) throw new NotFoundError("Doctor not found.");
  const hasAppointments = Array.from(store.appointments.values()).some(
    (a) => a.doctorId === id || a.doctorSlug === doc.slug
  );
  if (hasAppointments) {
    throw new PolicyError(
      `Cannot delete "${doc.fullName}" because historical or active appointments exist. Set status to Inactive instead.`
    );
  }
  store.doctors.delete(id);
  store.schedules.delete(doc.slug);
  await recordAuditLog({
    action: "DELETE_DOCTOR",
    entityType: "Doctor",
    entityId: id,
    summary: `Deleted doctor profile ${doc.fullName}.`,
  });
}

// ============================================================================
// DIAGNOSTIC SERVICES CRUD
// ============================================================================

export async function listAdminDiagnosticServices(): Promise<
  PublicDiagnosticService[]
> {
  if (isDatabaseConfigured()) {
    const rows = await prisma.diagnosticService.findMany({
      orderBy: { name: "asc" },
    });
    return rows.map((s) => ({
      ...s,
      price: Number(s.price),
      discountedPrice: s.discountedPrice ? Number(s.discountedPrice) : undefined,
    }));
  }
  return Array.from(getOperationsStore().diagnosticServices.values());
}

export async function upsertDiagnosticService(input: {
  id?: string;
  name: string;
  category: "X_RAY" | "BLOOD_TEST";
  price: number;
  discountedPrice?: number;
  shortDescription: string;
  description: string;
  preparationInstructions: string;
  reportTurnaround: string;
  operatingHours: string;
  isActive: boolean;
}): Promise<PublicDiagnosticService> {
  const imageUrl =
    input.category === "X_RAY"
      ? "/images/diagnostics/xray.svg"
      : "/images/diagnostics/blood-test.svg";

  if (isDatabaseConfigured()) {
    if (input.id) {
      const updated = await prisma.diagnosticService.update({
        where: { id: input.id },
        data: { ...input, imageUrl },
      });
      await recordAuditLog({
        action: "UPDATE_DIAGNOSTIC_SERVICE",
        entityType: "DiagnosticService",
        entityId: updated.id,
        summary: `Updated ${updated.name} (₹${input.price}, active=${updated.isActive}).`,
      });
      return {
        ...updated,
        price: Number(updated.price),
        discountedPrice: updated.discountedPrice
          ? Number(updated.discountedPrice)
          : undefined,
      };
    }

    const created = await prisma.diagnosticService.create({
      data: { slug: toSlug(input.name), ...input, imageUrl },
    });
    await recordAuditLog({
      action: "CREATE_DIAGNOSTIC_SERVICE",
      entityType: "DiagnosticService",
      entityId: created.id,
      summary: `Added diagnostic service ${created.name} (${created.category}).`,
    });
    return {
      ...created,
      price: Number(created.price),
      discountedPrice: created.discountedPrice
        ? Number(created.discountedPrice)
        : undefined,
    };
  }

  const store = getOperationsStore();
  if (input.id) {
    const existing = store.diagnosticServices.get(input.id);
    if (!existing) throw new NotFoundError("Diagnostic service not found.");
    const updated: PublicDiagnosticService = {
      ...existing,
      ...input,
      imageUrl,
    };
    store.diagnosticServices.set(updated.id, updated);
    await recordAuditLog({
      action: "UPDATE_DIAGNOSTIC_SERVICE",
      entityType: "DiagnosticService",
      entityId: updated.id,
      summary: `Updated ${updated.name} (₹${updated.price}, active=${updated.isActive}).`,
    });
    return updated;
  }

  const created: PublicDiagnosticService = {
    id: nextSequenceId("diag-srv"),
    slug: toSlug(input.name),
    ...input,
    imageUrl,
  };
  store.diagnosticServices.set(created.id, created);
  await recordAuditLog({
    action: "CREATE_DIAGNOSTIC_SERVICE",
    entityType: "DiagnosticService",
    entityId: created.id,
    summary: `Added diagnostic service ${created.name} (${created.category}).`,
  });
  return created;
}

export async function deleteDiagnosticService(id: string): Promise<void> {
  if (isDatabaseConfigured()) {
    const svc = await prisma.diagnosticService.findUnique({
      where: { id },
      include: { _count: { select: { bookings: true } } },
    });
    if (!svc) throw new NotFoundError("Diagnostic service not found.");
    if (svc._count.bookings > 0) {
      throw new PolicyError(
        `Cannot delete "${svc.name}" because diagnostic bookings reference it. Set status to Inactive instead.`
      );
    }
    await prisma.diagnosticService.delete({ where: { id } });
    await recordAuditLog({
      action: "DELETE_DIAGNOSTIC_SERVICE",
      entityType: "DiagnosticService",
      entityId: id,
      summary: `Deleted diagnostic service ${svc.name}.`,
    });
    return;
  }

  const store = getOperationsStore();
  const svc = store.diagnosticServices.get(id);
  if (!svc) throw new NotFoundError("Diagnostic service not found.");
  const hasBookings = Array.from(store.diagnosticBookings.values()).some(
    (b) => b.serviceId === id || b.serviceSlug === svc.slug
  );
  if (hasBookings) {
    throw new PolicyError(
      `Cannot delete "${svc.name}" because diagnostic bookings reference it. Set status to Inactive instead.`
    );
  }
  store.diagnosticServices.delete(id);
  await recordAuditLog({
    action: "DELETE_DIAGNOSTIC_SERVICE",
    entityType: "DiagnosticService",
    entityId: id,
    summary: `Deleted diagnostic service ${svc.name}.`,
  });
}

// ============================================================================
// PHARMACY CATEGORIES & MEDICINES CRUD
// ============================================================================

export async function listAdminCategories(): Promise<PublicMedicineCategory[]> {
  if (isDatabaseConfigured()) {
    return prisma.medicineCategory.findMany({
      select: { id: true, slug: true, name: true, description: true },
      orderBy: { name: "asc" },
    });
  }
  return Array.from(getOperationsStore().medicineCategories.values());
}

export async function createMedicineCategory(input: {
  name: string;
  description: string;
}): Promise<PublicMedicineCategory> {
  const slug = toSlug(input.name);
  if (isDatabaseConfigured()) {
    const exists = await prisma.medicineCategory.findUnique({ where: { slug } });
    if (exists) {
      throw new ConflictError(`Category "${input.name}" already exists.`);
    }
    const created = await prisma.medicineCategory.create({
      data: { slug, name: input.name, description: input.description },
    });
    await recordAuditLog({
      action: "CREATE_PHARMACY_CATEGORY",
      entityType: "MedicineCategory",
      entityId: created.id,
      summary: `Added pharmacy category ${created.name}.`,
    });
    return created;
  }

  const store = getOperationsStore();
  if (
    Array.from(store.medicineCategories.values()).some((c) => c.slug === slug)
  ) {
    throw new ConflictError(`Category "${input.name}" already exists.`);
  }
  const created: PublicMedicineCategory = {
    id: nextSequenceId("cat"),
    slug,
    name: input.name,
    description: input.description,
  };
  store.medicineCategories.set(created.id, created);
  await recordAuditLog({
    action: "CREATE_PHARMACY_CATEGORY",
    entityType: "MedicineCategory",
    entityId: created.id,
    summary: `Added pharmacy category ${created.name}.`,
  });
  return created;
}

export async function updateMedicineCategory(input: {
  id: string;
  name: string;
  description: string;
}): Promise<PublicMedicineCategory> {
  if (isDatabaseConfigured()) {
    const existing = await prisma.medicineCategory.findUnique({
      where: { id: input.id },
    });
    if (!existing) throw new NotFoundError("Medicine category not found.");
    const updated = await prisma.medicineCategory.update({
      where: { id: input.id },
      data: { name: input.name, description: input.description },
      select: { id: true, slug: true, name: true, description: true },
    });
    await recordAuditLog({
      action: "UPDATE_PHARMACY_CATEGORY",
      entityType: "MedicineCategory",
      entityId: updated.id,
      summary: `Updated pharmacy category ${updated.name}.`,
    });
    return updated;
  }

  const store = getOperationsStore();
  const existing = store.medicineCategories.get(input.id);
  if (!existing) throw new NotFoundError("Medicine category not found.");
  const updated: PublicMedicineCategory = {
    ...existing,
    name: input.name,
    description: input.description,
  };
  store.medicineCategories.set(updated.id, updated);
  for (const med of store.medicines.values()) {
    if (med.categorySlug === existing.slug) {
      store.medicines.set(med.id, { ...med, categoryName: updated.name });
    }
  }
  await recordAuditLog({
    action: "UPDATE_PHARMACY_CATEGORY",
    entityType: "MedicineCategory",
    entityId: updated.id,
    summary: `Updated pharmacy category ${updated.name}.`,
  });
  return updated;
}

export async function deleteMedicineCategory(id: string): Promise<void> {
  if (isDatabaseConfigured()) {
    const cat = await prisma.medicineCategory.findUnique({
      where: { id },
      include: { _count: { select: { medicines: true } } },
    });
    if (!cat) throw new NotFoundError("Medicine category not found.");
    if (cat._count.medicines > 0) {
      throw new PolicyError(
        `Cannot delete "${cat.name}" because ${cat._count.medicines} medicine(s) belong to it.`
      );
    }
    await prisma.medicineCategory.delete({ where: { id } });
    await recordAuditLog({
      action: "DELETE_PHARMACY_CATEGORY",
      entityType: "MedicineCategory",
      entityId: id,
      summary: `Deleted pharmacy category ${cat.name}.`,
    });
    return;
  }

  const store = getOperationsStore();
  const cat = store.medicineCategories.get(id);
  if (!cat) throw new NotFoundError("Medicine category not found.");
  const hasMeds = Array.from(store.medicines.values()).some(
    (m) => m.categorySlug === cat.slug
  );
  if (hasMeds) {
    throw new PolicyError(
      `Cannot delete "${cat.name}" because medicines belong to it.`
    );
  }
  store.medicineCategories.delete(id);
  await recordAuditLog({
    action: "DELETE_PHARMACY_CATEGORY",
    entityType: "MedicineCategory",
    entityId: id,
    summary: `Deleted pharmacy category ${cat.name}.`,
  });
}

export async function listAdminMedicines(): Promise<PublicMedicine[]> {
  if (isDatabaseConfigured()) {
    const rows = await prisma.medicine.findMany({
      include: { category: true },
      orderBy: { name: "asc" },
    });
    return rows.map((m) => ({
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
      discountedPrice: m.discountedPrice ? Number(m.discountedPrice) : undefined,
      stockQuantity: m.stockQuantity,
      sku: m.sku,
      prescriptionRequired: m.prescriptionRequired,
      imageUrl: m.imageUrl,
      isFeatured: m.isFeatured,
      isActive: m.isActive,
    }));
  }
  return Array.from(getOperationsStore().medicines.values());
}

export async function upsertMedicine(input: {
  id?: string;
  name: string;
  brand: string;
  categorySlug: string;
  composition: string;
  description: string;
  packSize: string;
  price: number;
  discountedPrice?: number;
  sku: string;
  prescriptionRequired: boolean;
  isFeatured: boolean;
  isActive: boolean;
}): Promise<PublicMedicine> {
  if (isDatabaseConfigured()) {
    const cat = await prisma.medicineCategory.findUnique({
      where: { slug: input.categorySlug },
    });
    if (!cat) throw new NotFoundError("Pharmacy category not found.");

    if (input.id) {
      const updated = await prisma.medicine.update({
        where: { id: input.id },
        data: {
          name: input.name,
          brand: input.brand,
          categoryId: cat.id,
          composition: input.composition,
          description: input.description,
          packSize: input.packSize,
          price: input.price,
          discountedPrice: input.discountedPrice ?? null,
          sku: input.sku,
          prescriptionRequired: input.prescriptionRequired,
          isFeatured: input.isFeatured,
          isActive: input.isActive,
        },
      });
      await recordAuditLog({
        action: "UPDATE_MEDICINE",
        entityType: "Medicine",
        entityId: updated.id,
        summary: `Updated medicine ${updated.name} (₹${input.price}, Rx=${updated.prescriptionRequired}, active=${updated.isActive}).`,
      });
      return {
        ...updated,
        categorySlug: cat.slug,
        categoryName: cat.name,
        price: Number(updated.price),
        discountedPrice: updated.discountedPrice
          ? Number(updated.discountedPrice)
          : undefined,
      };
    }

    const created = await prisma.medicine.create({
      data: {
        slug: toSlug(input.name),
        name: input.name,
        brand: input.brand,
        categoryId: cat.id,
        composition: input.composition,
        description: input.description,
        packSize: input.packSize,
        price: input.price,
        discountedPrice: input.discountedPrice ?? null,
        sku: input.sku,
        stockQuantity: 0,
        prescriptionRequired: input.prescriptionRequired,
        isFeatured: input.isFeatured,
        isActive: input.isActive,
      },
    });
    await recordAuditLog({
      action: "CREATE_MEDICINE",
      entityType: "Medicine",
      entityId: created.id,
      summary: `Added medicine ${created.name} (SKU ${created.sku}).`,
    });
    return {
      ...created,
      categorySlug: cat.slug,
      categoryName: cat.name,
      price: Number(created.price),
      discountedPrice: created.discountedPrice
        ? Number(created.discountedPrice)
        : undefined,
    };
  }

  const store = getOperationsStore();
  const cat = Array.from(store.medicineCategories.values()).find(
    (c) => c.slug === input.categorySlug
  );
  if (!cat) {
    throw new NotFoundError("Pharmacy category not found.");
  }

  if (input.id) {
    const existing = store.medicines.get(input.id);
    if (!existing) throw new NotFoundError("Medicine not found.");
    const updated: PublicMedicine = {
      ...existing,
      ...input,
      categoryName: cat.name,
    };
    store.medicines.set(updated.id, updated);
    await recordAuditLog({
      action: "UPDATE_MEDICINE",
      entityType: "Medicine",
      entityId: updated.id,
      summary: `Updated medicine ${updated.name} (₹${updated.price}, Rx=${updated.prescriptionRequired}, active=${updated.isActive}).`,
    });
    return updated;
  }

  const created: PublicMedicine = {
    id: nextSequenceId("med"),
    slug: toSlug(input.name),
    ...input,
    categoryName: cat.name,
    stockQuantity: 0,
    imageUrl: "/images/medicines/medicine-box.svg",
  };
  store.medicines.set(created.id, created);
  await recordAuditLog({
    action: "CREATE_MEDICINE",
    entityType: "Medicine",
    entityId: created.id,
    summary: `Added medicine ${created.name} (SKU ${created.sku}). Receive a batch to add stock.`,
  });
  return created;
}

export async function deleteMedicine(id: string): Promise<void> {
  if (isDatabaseConfigured()) {
    const med = await prisma.medicine.findUnique({
      where: { id },
      include: { _count: { select: { orderItems: true } } },
    });
    if (!med) throw new NotFoundError("Medicine not found.");
    if (med._count.orderItems > 0) {
      throw new PolicyError(
        `Cannot delete "${med.name}" because historical pharmacy orders reference it. Deactivate it instead.`
      );
    }
    await prisma.medicine.delete({ where: { id } });
    await recordAuditLog({
      action: "DELETE_MEDICINE",
      entityType: "Medicine",
      entityId: id,
      summary: `Deleted medicine ${med.name} (SKU ${med.sku}).`,
    });
    return;
  }

  const store = getOperationsStore();
  const med = store.medicines.get(id);
  if (!med) throw new NotFoundError("Medicine not found.");
  const hasOrders = Array.from(store.orders.values()).some((o) =>
    o.items.some((item) => item.medicineId === id)
  );
  if (hasOrders) {
    throw new PolicyError(
      `Cannot delete "${med.name}" because historical pharmacy orders reference it. Deactivate it instead.`
    );
  }
  store.medicines.delete(id);
  for (const [bId, b] of store.batches.entries()) {
    if (b.medicineId === id) store.batches.delete(bId);
  }
  await recordAuditLog({
    action: "DELETE_MEDICINE",
    entityType: "Medicine",
    entityId: id,
    summary: `Deleted medicine ${med.name} (SKU ${med.sku}).`,
  });
}

// ============================================================================
// PATIENTS, CUSTOMERS, STAFF & SETTINGS
// ============================================================================

export async function getPatientsAndCustomersDirectory() {
  const [appointments, diagnostics, orders] = await Promise.all([
    listAppointments(),
    listDiagnosticBookings(),
    listPharmacyOrders(),
  ]);

  const patientMap = new Map<
    string,
    {
      phone: string;
      name: string;
      email?: string;
      appointmentsCount: number;
      diagnosticsCount: number;
      ordersCount: number;
      totalOrderValue: number;
      lastActivity: string;
    }
  >();

  for (const apt of appointments) {
    const cur = patientMap.get(apt.patientPhone) ?? {
      phone: apt.patientPhone,
      name: apt.patientName,
      email: apt.patientEmail,
      appointmentsCount: 0,
      diagnosticsCount: 0,
      ordersCount: 0,
      totalOrderValue: 0,
      lastActivity: apt.appointmentDate,
    };
    cur.appointmentsCount += 1;
    if (!cur.email && apt.patientEmail) cur.email = apt.patientEmail;
    patientMap.set(apt.patientPhone, cur);
  }

  for (const diag of diagnostics) {
    const cur = patientMap.get(diag.patientPhone) ?? {
      phone: diag.patientPhone,
      name: diag.patientName,
      email: diag.patientEmail,
      appointmentsCount: 0,
      diagnosticsCount: 0,
      ordersCount: 0,
      totalOrderValue: 0,
      lastActivity: diag.bookingDate,
    };
    cur.diagnosticsCount += 1;
    patientMap.set(diag.patientPhone, cur);
  }

  for (const ord of orders) {
    const cur = patientMap.get(ord.customerPhone) ?? {
      phone: ord.customerPhone,
      name: ord.customerName,
      email: ord.customerEmail,
      appointmentsCount: 0,
      diagnosticsCount: 0,
      ordersCount: 0,
      totalOrderValue: 0,
      lastActivity: ord.createdAt.slice(0, 10),
    };
    cur.ordersCount += 1;
    if (ord.orderStatus !== "CANCELLED") {
      cur.totalOrderValue += ord.totalAmount;
    }
    patientMap.set(ord.customerPhone, cur);
  }

  return Array.from(patientMap.values());
}

export async function updatePatientRecord(input: {
  originalPhone: string;
  fullName: string;
  phone: string;
  email?: string;
}): Promise<void> {
  const emailVal = input.email?.trim() || null;

  if (isDatabaseConfigured()) {
    await prisma.$transaction(async (tx) => {
      if (input.originalPhone !== input.phone) {
        const collision = await tx.patient.findUnique({
          where: { phone: input.phone },
        });
        if (collision) {
          throw new ConflictError(
            `Another patient record already uses phone ${input.phone}.`
          );
        }
      }

      await tx.patient.updateMany({
        where: { phone: input.originalPhone },
        data: { fullName: input.fullName, phone: input.phone, email: emailVal },
      });
      await tx.appointment.updateMany({
        where: { patientPhone: input.originalPhone },
        data: { patientName: input.fullName, patientPhone: input.phone, patientEmail: emailVal },
      });
      await tx.diagnosticBooking.updateMany({
        where: { patientPhone: input.originalPhone },
        data: { patientName: input.fullName, patientPhone: input.phone, patientEmail: emailVal },
      });
      await tx.order.updateMany({
        where: { customerPhone: input.originalPhone },
        data: { customerName: input.fullName, customerPhone: input.phone, customerEmail: emailVal },
      });
    });

    await recordAuditLog({
      action: "UPDATE_PATIENT",
      entityType: "Patient",
      entityId: input.phone,
      summary: `Updated patient/customer directory entry ${input.fullName} (${input.phone}).`,
    });
    return;
  }

  const store = getOperationsStore();
  for (const [id, apt] of store.appointments.entries()) {
    if (apt.patientPhone === input.originalPhone) {
      store.appointments.set(id, {
        ...apt,
        patientName: input.fullName,
        patientPhone: input.phone,
        patientEmail: emailVal ?? undefined,
      });
    }
  }
  for (const [id, diag] of store.diagnosticBookings.entries()) {
    if (diag.patientPhone === input.originalPhone) {
      store.diagnosticBookings.set(id, {
        ...diag,
        patientName: input.fullName,
        patientPhone: input.phone,
        patientEmail: emailVal ?? undefined,
      });
    }
  }
  for (const [id, ord] of store.orders.entries()) {
    if (ord.customerPhone === input.originalPhone) {
      store.orders.set(id, {
        ...ord,
        customerName: input.fullName,
        customerPhone: input.phone,
        customerEmail: emailVal ?? undefined,
      });
    }
  }
  await recordAuditLog({
    action: "UPDATE_PATIENT",
    entityType: "Patient",
    entityId: input.phone,
    summary: `Updated patient/customer directory entry ${input.fullName} (${input.phone}).`,
  });
}

export async function deletePatientRecord(phone: string): Promise<void> {
  if (isDatabaseConfigured()) {
    const [aptCount, diagCount, orderCount] = await Promise.all([
      prisma.appointment.count({ where: { patientPhone: phone } }),
      prisma.diagnosticBooking.count({ where: { patientPhone: phone } }),
      prisma.order.count({ where: { customerPhone: phone } }),
    ]);
    if (aptCount > 0 || diagCount > 0 || orderCount > 0) {
      throw new PolicyError(
        `Cannot delete patient ${phone} while appointments (${aptCount}), diagnostic bookings (${diagCount}), or orders (${orderCount}) reference this number. Delete or archive those bookings first.`
      );
    }
    const deleted = await prisma.patient.deleteMany({ where: { phone } });
    if (deleted.count === 0) {
      throw new NotFoundError("Patient record not found.");
    }
    await recordAuditLog({
      action: "DELETE_PATIENT",
      entityType: "Patient",
      entityId: phone,
      summary: `Deleted unreferenced patient profile (${phone}).`,
    });
    return;
  }

  const store = getOperationsStore();
  const hasLinks =
    Array.from(store.appointments.values()).some((a) => a.patientPhone === phone) ||
    Array.from(store.diagnosticBookings.values()).some((d) => d.patientPhone === phone) ||
    Array.from(store.orders.values()).some((o) => o.customerPhone === phone);
  if (hasLinks) {
    throw new PolicyError(
      `Cannot delete patient ${phone} while appointments, diagnostics, or orders reference this number.`
    );
  }
}

export async function listStaffMembers(): Promise<StaffMemberRecord[]> {
  if (isDatabaseConfigured()) {
    const rows = await prisma.user.findMany({
      where: { role: { in: ["ADMIN", "STAFF", "DOCTOR"] } },
      include: { doctor: { include: { department: true } } },
      orderBy: { createdAt: "desc" },
    });
    return rows.map((u) => ({
      id: u.id,
      fullName: u.name,
      email: u.email,
      phone: u.phone ?? "",
      role: u.role as StaffRoleType,
      departmentName: u.doctor?.department.name ?? "Clinic Operations",
      isActive: u.isActive,
      createdAt: u.createdAt.toISOString(),
    }));
  }
  return Array.from(getOperationsStore().staffMembers.values());
}

export async function createStaffMember(input: {
  fullName: string;
  email: string;
  phone: string;
  role: StaffRoleType;
  departmentName?: string;
}): Promise<StaffMemberRecord> {
  if (isDatabaseConfigured()) {
    const existing = await prisma.user.findUnique({
      where: { email: input.email.toLowerCase() },
    });
    if (existing) {
      throw new ConflictError(
        `Staff member with email "${input.email}" already exists.`
      );
    }

    const tempPassword =
      process.env.SEED_DEFAULT_PASSWORD || "ClinicCare@2026";
    const passwordHash = await bcrypt.hash(tempPassword, 12);

    const created = await prisma.user.create({
      data: {
        name: input.fullName,
        email: input.email.toLowerCase(),
        phone: input.phone,
        passwordHash,
        role: input.role,
      },
    });
    await recordAuditLog({
      action: "CREATE_STAFF",
      entityType: "StaffMember",
      entityId: created.id,
      summary: `Added ${created.name} with role ${created.role}.`,
    });
    return {
      id: created.id,
      fullName: created.name,
      email: created.email,
      phone: created.phone ?? "",
      role: created.role as StaffRoleType,
      departmentName: input.departmentName || "Clinic Operations",
      isActive: created.isActive,
      createdAt: created.createdAt.toISOString(),
    };
  }

  const store = getOperationsStore();
  const duplicate = Array.from(store.staffMembers.values()).find(
    (s) => s.email.toLowerCase() === input.email.toLowerCase()
  );
  if (duplicate) {
    throw new ConflictError(
      `Staff member with email "${input.email}" already exists.`
    );
  }

  const created: StaffMemberRecord = {
    id: nextSequenceId("staff"),
    fullName: input.fullName,
    email: input.email,
    phone: input.phone,
    role: input.role,
    departmentName: input.departmentName || "Clinic Operations",
    isActive: true,
    createdAt: new Date().toISOString(),
  };
  store.staffMembers.set(created.id, created);
  await recordAuditLog({
    action: "CREATE_STAFF",
    entityType: "StaffMember",
    entityId: created.id,
    summary: `Added ${created.fullName} with role ${created.role}.`,
  });
  return created;
}

export async function updateStaffMember(
  id: string,
  updates: {
    fullName?: string;
    phone?: string;
    role?: StaffRoleType;
    isActive?: boolean;
  }
): Promise<StaffMemberRecord> {
  if (isDatabaseConfigured()) {
    const updated = await prisma.user.update({
      where: { id },
      data: {
        ...(updates.fullName ? { name: updates.fullName } : {}),
        ...(updates.phone !== undefined ? { phone: updates.phone } : {}),
        ...(updates.role ? { role: updates.role } : {}),
        ...(typeof updates.isActive === "boolean"
          ? { isActive: updates.isActive }
          : {}),
      },
    });
    await recordAuditLog({
      action: "UPDATE_STAFF",
      entityType: "StaffMember",
      entityId: id,
      summary: `Updated ${updated.name} (role=${updated.role}, active=${updated.isActive}).`,
    });
    return {
      id: updated.id,
      fullName: updated.name,
      email: updated.email,
      phone: updated.phone ?? "",
      role: updated.role as StaffRoleType,
      isActive: updated.isActive,
      createdAt: updated.createdAt.toISOString(),
    };
  }

  const store = getOperationsStore();
  const existing = store.staffMembers.get(id);
  if (!existing) throw new NotFoundError("Staff member not found.");

  const updated: StaffMemberRecord = {
    ...existing,
    fullName: updates.fullName ?? existing.fullName,
    phone: updates.phone ?? existing.phone,
    role: updates.role ?? existing.role,
    isActive: updates.isActive ?? existing.isActive,
  };
  store.staffMembers.set(id, updated);
  await recordAuditLog({
    action: "UPDATE_STAFF",
    entityType: "StaffMember",
    entityId: id,
    summary: `Updated ${updated.fullName} (role=${updated.role}, active=${updated.isActive}).`,
  });
  return updated;
}

export async function deleteStaffMember(
  id: string,
  actingUserId?: string
): Promise<void> {
  if (actingUserId && actingUserId === id) {
    throw new PolicyError("You cannot delete your own active administrator account.");
  }

  if (isDatabaseConfigured()) {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundError("Staff account not found.");
    if (user.role === "ADMIN") {
      const otherAdmins = await prisma.user.count({
        where: { role: "ADMIN", isActive: true, id: { not: id } },
      });
      if (otherAdmins === 0) {
        throw new PolicyError(
          "Cannot delete the last active administrator account."
        );
      }
    }
    await prisma.user.delete({ where: { id } });
    await recordAuditLog({
      action: "DELETE_STAFF",
      entityType: "StaffMember",
      entityId: id,
      summary: `Deleted staff account ${user.name} (${user.email}).`,
    });
    return;
  }

  const store = getOperationsStore();
  const existing = store.staffMembers.get(id);
  if (!existing) throw new NotFoundError("Staff account not found.");
  if (existing.role === "ADMIN") {
    const otherAdmins = Array.from(store.staffMembers.values()).filter(
      (s) => s.role === "ADMIN" && s.isActive && s.id !== id
    );
    if (otherAdmins.length === 0) {
      throw new PolicyError(
        "Cannot delete the last active administrator account."
      );
    }
  }
  store.staffMembers.delete(id);
  await recordAuditLog({
    action: "DELETE_STAFF",
    entityType: "StaffMember",
    entityId: id,
    summary: `Deleted staff account ${existing.fullName}.`,
  });
}

export async function getClinicSettingsAdmin(): Promise<ClinicPublicSettings> {
  return getClinicSettings();
}

export async function updateClinicSettingsAdmin(
  updates: Partial<ClinicPublicSettings>
): Promise<ClinicPublicSettings> {
  if (isDatabaseConfigured()) {
    await prisma.clinicSetting.update({
      where: { id: "default" },
      data: {
        ...(updates.clinicName ? { clinicName: updates.clinicName } : {}),
        ...(updates.tagline ? { tagline: updates.tagline } : {}),
        ...(updates.phone ? { phone: updates.phone } : {}),
        ...(updates.emergencyPhone
          ? { emergencyPhone: updates.emergencyPhone }
          : {}),
        ...(updates.whatsappNumber
          ? { whatsappNumber: updates.whatsappNumber }
          : {}),
        ...(updates.email ? { email: updates.email } : {}),
        ...(updates.address ? { address: updates.address } : {}),
        ...(updates.city ? { city: updates.city } : {}),
        ...(updates.state ? { state: updates.state } : {}),
        ...(updates.pincode ? { pincode: updates.pincode } : {}),
        ...(updates.mapEmbedUrl ? { mapEmbedUrl: updates.mapEmbedUrl } : {}),
        ...(updates.mapDirectionsUrl
          ? { mapDirectionsUrl: updates.mapDirectionsUrl }
          : {}),
        ...(typeof updates.deliveryCharge === "number"
          ? { deliveryCharge: updates.deliveryCharge }
          : {}),
        ...(typeof updates.freeDeliveryThreshold === "number"
          ? { freeDeliveryThreshold: updates.freeDeliveryThreshold }
          : {}),
        ...(updates.serviceablePincodes
          ? { serviceablePincodes: updates.serviceablePincodes }
          : {}),
        ...(typeof updates.cancellationPolicyHours === "number"
          ? { cancellationPolicyHours: updates.cancellationPolicyHours }
          : {}),
      },
    });
    await recordAuditLog({
      action: "UPDATE_CLINIC_SETTINGS",
      entityType: "ClinicSetting",
      entityId: "default",
      summary: `Updated clinic & website settings.`,
    });
    return getClinicSettings();
  }

  const store = getOperationsStore();
  store.clinicSettings = {
    ...store.clinicSettings,
    ...updates,
  };
  await recordAuditLog({
    action: "UPDATE_CLINIC_SETTINGS",
    entityType: "ClinicSetting",
    entityId: "default",
    summary: `Updated clinic & website settings (${store.clinicSettings.clinicName}).`,
  });
  return store.clinicSettings;
}

// ============================================================================
// ANALYTICS & CSV REPORTING
// ============================================================================

export async function getAdminAnalytics(now: Date = new Date()) {
  const today = getTodayIST(now);
  const [appointments, diagnostics, orders, medicines, doctors, patients] =
    await Promise.all([
      listAppointments(),
      listDiagnosticBookings(),
      listPharmacyOrders(),
      listAdminMedicines(),
      listAdminDoctors(),
      getPatientsAndCustomersDirectory(),
    ]);

  // Also ensure active departments are warmed
  await getActiveDepartments();

  const activeOrders = orders.filter(
    (o) => o.orderStatus !== "CANCELLED" && o.orderStatus !== "RETURNED"
  );
  const paidOrders = orders.filter((o) => o.paymentStatus === "PAID");

  const aptDateMap = new Map<string, number>();
  for (const apt of appointments) {
    aptDateMap.set(
      apt.appointmentDate,
      (aptDateMap.get(apt.appointmentDate) ?? 0) + 1
    );
  }
  const appointmentTrends = Array.from(aptDateMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, count]) => ({ date, appointments: count }));

  const deptMap = new Map<string, number>();
  for (const apt of appointments) {
    deptMap.set(
      apt.departmentName,
      (deptMap.get(apt.departmentName) ?? 0) + 1
    );
  }
  const departmentBookings = Array.from(deptMap.entries()).map(
    ([department, count]) => ({ department, bookings: count })
  );

  const salesMap = new Map<string, number>();
  for (const ord of activeOrders) {
    const day = ord.createdAt.slice(0, 10);
    salesMap.set(day, (salesMap.get(day) ?? 0) + ord.totalAmount);
  }
  const pharmacySalesTrend = Array.from(salesMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, revenue]) => ({ date, revenue }));

  const orderStatusMap = new Map<string, number>();
  for (const ord of orders) {
    orderStatusMap.set(
      ord.orderStatus,
      (orderStatusMap.get(ord.orderStatus) ?? 0) + 1
    );
  }
  const orderStatusDistribution = Array.from(orderStatusMap.entries()).map(
    ([status, count]) => ({ status, count })
  );

  return {
    kpis: {
      totalAppointments: appointments.length,
      todayAppointments: appointments.filter(
        (a) =>
          a.appointmentDate === today &&
          (a.status === "CONFIRMED" || a.status === "PENDING")
      ).length,
      upcomingAppointments: appointments.filter(
        (a) =>
          a.appointmentDate >= today &&
          (a.status === "CONFIRMED" || a.status === "PENDING")
      ).length,
      totalDoctors: doctors.filter((d) => d.isActive).length,
      totalPatients: patients.length,
      totalDiagnosticBookings: diagnostics.length,
      totalPharmacyOrders: orders.length,
      pendingOrders: orders.filter(
        (o) => o.orderStatus === "PENDING" || o.orderStatus === "CONFIRMED"
      ).length,
      monthlyPharmacyRevenue: activeOrders.reduce(
        (sum, o) => sum + o.totalAmount,
        0
      ),
      codCollectedRevenue: paidOrders.reduce(
        (sum, o) => sum + o.totalAmount,
        0
      ),
      lowStockMedicines: medicines.filter(
        (m) => m.isActive && m.stockQuantity <= 30
      ).length,
    },
    charts: {
      appointmentTrends,
      departmentBookings,
      pharmacySalesTrend,
      orderStatusDistribution,
    },
    recentAppointments: appointments.slice(0, 5).map((a) => ({
      id: a.id,
      bookingCode: a.bookingCode,
      patientName: a.patientName,
      doctorName: a.doctorName,
      departmentName: a.departmentName,
      appointmentDate: a.appointmentDate,
      slotLabel: a.slotLabel,
      status: a.status,
      fee: a.consultationFee,
    })),
    recentOrders: orders.slice(0, 5).map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      customerName: o.customerName,
      pincode: o.pincode,
      totalAmount: o.totalAmount,
      orderStatus: o.orderStatus,
      paymentStatus: o.paymentStatus,
      createdAt: o.createdAt,
    })),
    lowStockAlerts: medicines
      .filter((m) => m.isActive && m.stockQuantity <= 30)
      .sort((a, b) => a.stockQuantity - b.stockQuantity)
      .slice(0, 5)
      .map((m) => ({
        id: m.id,
        name: m.name,
        sku: m.sku,
        stockQuantity: m.stockQuantity,
      })),
  };
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

function toCsv(headers: string[], rows: unknown[][]): string {
  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((row) => row.map(escapeCsvCell).join(",")),
  ];
  return lines.join("\r\n");
}

export type ReportExportType =
  | "appointments"
  | "diagnostics"
  | "orders"
  | "cod-collection"
  | "low-stock";

export async function generateCsvReport(type: ReportExportType): Promise<{
  filename: string;
  csv: string;
}> {
  const today = getTodayIST();

  if (type === "appointments") {
    const appointments = await listAppointments();
    const rows = appointments.map((a) => [
      a.bookingCode,
      a.appointmentDate,
      a.slotLabel,
      a.doctorName,
      a.departmentName,
      a.patientName,
      a.patientPhone,
      a.consultationFee,
      a.status,
    ]);
    return {
      filename: `cliniccare-appointments-${today}.csv`,
      csv: toCsv(
        [
          "Booking Code",
          "Date",
          "Slot",
          "Doctor",
          "Department",
          "Patient Name",
          "Phone",
          "Fee (INR)",
          "Status",
        ],
        rows
      ),
    };
  }

  if (type === "diagnostics") {
    const bookings = await listDiagnosticBookings();
    const rows = bookings.map((d) => [
      d.bookingCode,
      d.category,
      d.serviceName,
      d.bookingDate,
      d.slotLabel,
      d.patientName,
      d.patientPhone,
      d.priceSnapshot,
      d.status,
    ]);
    return {
      filename: `cliniccare-diagnostics-${today}.csv`,
      csv: toCsv(
        [
          "Booking Code",
          "Category",
          "Service",
          "Date",
          "Slot",
          "Patient Name",
          "Phone",
          "Price (INR)",
          "Status",
        ],
        rows
      ),
    };
  }

  if (type === "orders" || type === "cod-collection") {
    const orders = (await listPharmacyOrders()).filter((o) =>
      type === "cod-collection" ? o.paymentStatus === "PAID" : true
    );
    const rows = orders.map((o) => [
      o.orderNumber,
      o.createdAt.slice(0, 10),
      o.customerName,
      o.customerPhone,
      o.pincode,
      o.orderStatus,
      o.paymentStatus,
      o.prescriptionStatus,
      o.itemsSubtotal,
      o.deliveryCharge,
      o.totalAmount,
    ]);
    return {
      filename: `cliniccare-${type}-${today}.csv`,
      csv: toCsv(
        [
          "Order Number",
          "Date",
          "Customer",
          "Phone",
          "PIN Code",
          "Order Status",
          "COD Payment Status",
          "Rx Status",
          "Subtotal (INR)",
          "Delivery (INR)",
          "Total (INR)",
        ],
        rows
      ),
    };
  }

  const lowStockRows = (await listAdminMedicines())
    .filter((m) => m.stockQuantity <= 30)
    .map((m) => [
      m.sku,
      m.name,
      m.brand,
      m.categoryName,
      m.stockQuantity,
      m.discountedPrice ?? m.price,
      m.prescriptionRequired ? "YES" : "NO",
    ]);

  return {
    filename: `cliniccare-low-stock-${today}.csv`,
    csv: toCsv(
      [
        "SKU",
        "Medicine",
        "Brand",
        "Category",
        "Stock Remaining",
        "Unit Price (INR)",
        "Rx Required",
      ],
      lowStockRows
    ),
  };
}
