import { ConflictError, NotFoundError, PolicyError } from "@/lib/errors";
import { getOperationsStore, nextSequenceId } from "@/lib/operations-store";
import { getTodayIST } from "@/lib/timezone";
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

export function recordAuditLog(entry: {
  actorName?: string;
  actorRole?: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
}) {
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
  return [...getOperationsStore().auditLogs].reverse();
}

// ============================================================================
// DEPARTMENTS CRUD
// ============================================================================

export async function listAdminDepartments(): Promise<
  (PublicDepartment & { doctorCount: number })[]
> {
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
  const store = getOperationsStore();
  const slug = toSlug(input.name);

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
    recordAuditLog({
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
  recordAuditLog({
    action: "CREATE_DEPARTMENT",
    entityType: "Department",
    entityId: created.id,
    summary: `Created department ${created.name}.`,
  });
  return created;
}

export async function deleteDepartment(id: string): Promise<void> {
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
  recordAuditLog({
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
    recordAuditLog({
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

  // Ensure new doctor immediately has a working schedule config for slot generation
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

  recordAuditLog({
    action: "CREATE_DOCTOR",
    entityType: "Doctor",
    entityId: created.id,
    summary: `Added doctor ${created.fullName} (${dept.name}).`,
  });
  return created;
}

// ============================================================================
// DIAGNOSTIC SERVICES CRUD
// ============================================================================

export async function listAdminDiagnosticServices(): Promise<
  PublicDiagnosticService[]
> {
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
  const store = getOperationsStore();
  const imageUrl =
    input.category === "X_RAY"
      ? "/images/diagnostics/xray.svg"
      : "/images/diagnostics/blood-test.svg";

  if (input.id) {
    const existing = store.diagnosticServices.get(input.id);
    if (!existing) throw new NotFoundError("Diagnostic service not found.");
    const updated: PublicDiagnosticService = {
      ...existing,
      ...input,
      imageUrl,
    };
    store.diagnosticServices.set(updated.id, updated);
    recordAuditLog({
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
  recordAuditLog({
    action: "CREATE_DIAGNOSTIC_SERVICE",
    entityType: "DiagnosticService",
    entityId: created.id,
    summary: `Added diagnostic service ${created.name} (${created.category}).`,
  });
  return created;
}

// ============================================================================
// PHARMACY CATEGORIES & MEDICINES CRUD
// ============================================================================

export async function listAdminCategories(): Promise<PublicMedicineCategory[]> {
  return Array.from(getOperationsStore().medicineCategories.values());
}

export async function createMedicineCategory(input: {
  name: string;
  description: string;
}): Promise<PublicMedicineCategory> {
  const store = getOperationsStore();
  const slug = toSlug(input.name);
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
  recordAuditLog({
    action: "CREATE_PHARMACY_CATEGORY",
    entityType: "MedicineCategory",
    entityId: created.id,
    summary: `Added pharmacy category ${created.name}.`,
  });
  return created;
}

export async function listAdminMedicines(): Promise<PublicMedicine[]> {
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
    recordAuditLog({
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
    stockQuantity: 0, // Must receive batch in Inventory to add sellable stock
    imageUrl: "/images/medicines/medicine-box.svg",
  };
  store.medicines.set(created.id, created);
  recordAuditLog({
    action: "CREATE_MEDICINE",
    entityType: "Medicine",
    entityId: created.id,
    summary: `Added medicine ${created.name} (SKU ${created.sku}). Receive a batch to add stock.`,
  });
  return created;
}

// ============================================================================
// PATIENTS, CUSTOMERS, STAFF & SETTINGS
// ============================================================================

export async function getPatientsAndCustomersDirectory() {
  const store = getOperationsStore();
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

  for (const apt of store.appointments.values()) {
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

  for (const diag of store.diagnosticBookings.values()) {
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

  for (const ord of store.orders.values()) {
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

export async function listStaffMembers(): Promise<StaffMemberRecord[]> {
  return Array.from(getOperationsStore().staffMembers.values());
}

export async function createStaffMember(input: {
  fullName: string;
  email: string;
  phone: string;
  role: StaffRoleType;
  departmentName?: string;
}): Promise<StaffMemberRecord> {
  const store = getOperationsStore();
  const duplicate = Array.from(store.staffMembers.values()).find(
    (s) => s.email.toLowerCase() === input.email.toLowerCase()
  );
  if (duplicate) {
    throw new ConflictError(`Staff member with email "${input.email}" already exists.`);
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
  recordAuditLog({
    action: "CREATE_STAFF",
    entityType: "StaffMember",
    entityId: created.id,
    summary: `Added ${created.fullName} with role ${created.role}.`,
  });
  return created;
}

export async function updateStaffMember(
  id: string,
  updates: { role?: StaffRoleType; isActive?: boolean }
): Promise<StaffMemberRecord> {
  const store = getOperationsStore();
  const existing = store.staffMembers.get(id);
  if (!existing) throw new NotFoundError("Staff member not found.");

  const updated: StaffMemberRecord = {
    ...existing,
    role: updates.role ?? existing.role,
    isActive: updates.isActive ?? existing.isActive,
  };
  store.staffMembers.set(id, updated);
  recordAuditLog({
    action: "UPDATE_STAFF",
    entityType: "StaffMember",
    entityId: id,
    summary: `Updated ${updated.fullName} (role=${updated.role}, active=${updated.isActive}).`,
  });
  return updated;
}

export async function getClinicSettingsAdmin(): Promise<ClinicPublicSettings> {
  return getOperationsStore().clinicSettings;
}

export async function updateClinicSettingsAdmin(
  updates: Partial<ClinicPublicSettings>
): Promise<ClinicPublicSettings> {
  const store = getOperationsStore();
  store.clinicSettings = {
    ...store.clinicSettings,
    ...updates,
  };
  recordAuditLog({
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
  const store = getOperationsStore();
  const today = getTodayIST(now);
  const appointments = Array.from(store.appointments.values());
  const diagnostics = Array.from(store.diagnosticBookings.values());
  const orders = Array.from(store.orders.values());
  const medicines = Array.from(store.medicines.values());
  const doctors = Array.from(store.doctors.values());
  const patients = await getPatientsAndCustomersDirectory();

  const activeOrders = orders.filter(
    (o) => o.orderStatus !== "CANCELLED" && o.orderStatus !== "RETURNED"
  );
  const paidOrders = orders.filter((o) => o.paymentStatus === "PAID");

  // Chart 1: Appointment trends by date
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

  // Chart 2: Department-wise bookings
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

  // Chart 3: Pharmacy sales by date
  const salesMap = new Map<string, number>();
  for (const ord of activeOrders) {
    const day = ord.createdAt.slice(0, 10);
    salesMap.set(day, (salesMap.get(day) ?? 0) + ord.totalAmount);
  }
  const pharmacySalesTrend = Array.from(salesMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, revenue]) => ({ date, revenue }));

  // Chart 4: Order status distribution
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
  const store = getOperationsStore();
  const today = getTodayIST();

  if (type === "appointments") {
    const rows = Array.from(store.appointments.values()).map((a) => [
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
    const rows = Array.from(store.diagnosticBookings.values()).map((d) => [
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
    const orders = Array.from(store.orders.values()).filter((o) =>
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

  const lowStockRows = Array.from(store.medicines.values())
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
