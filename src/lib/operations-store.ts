import {
  PREVIEW_CLINIC_SETTINGS,
  PREVIEW_DEPARTMENTS,
  PREVIEW_DIAGNOSTIC_SERVICES,
  PREVIEW_DOCTORS,
  PREVIEW_MEDICINE_CATEGORIES,
  PREVIEW_MEDICINES,
} from "@/lib/clinic-seed-preview";
import { addDaysIST, getTodayIST } from "@/lib/timezone";
import type {
  AppointmentRecord,
  AuditLogRecord,
  DiagnosticBookingRecord,
  DoctorScheduleConfig,
  InventoryTransactionRecord,
  MedicineBatchRecord,
  NotificationConsentRecord,
  NotificationLogRecord,
  PharmacyOrderRecord,
  StaffMemberRecord,
} from "@/types/operations";
import type {
  ClinicPublicSettings,
  PublicDepartment,
  PublicDiagnosticService,
  PublicDoctor,
  PublicMedicine,
  PublicMedicineCategory,
} from "@/types/public";

export interface OperationsStore {
  clinicSettings: ClinicPublicSettings;
  departments: Map<string, PublicDepartment>;
  doctors: Map<string, PublicDoctor>;
  diagnosticServices: Map<string, PublicDiagnosticService>;
  medicineCategories: Map<string, PublicMedicineCategory>;
  schedules: Map<string, DoctorScheduleConfig>;
  appointments: Map<string, AppointmentRecord>;
  diagnosticBookings: Map<string, DiagnosticBookingRecord>;
  medicines: Map<string, PublicMedicine>;
  batches: Map<string, MedicineBatchRecord>;
  inventoryTransactions: InventoryTransactionRecord[];
  orders: Map<string, PharmacyOrderRecord>;
  notifications: NotificationLogRecord[];
  notificationConsents: Map<string, NotificationConsentRecord>;
  staffMembers: Map<string, StaffMemberRecord>;
  auditLogs: AuditLogRecord[];
  idempotencyKeys: Map<string, string>;
  sequenceCounter: number;
}

function buildInitialSchedules(): Map<string, DoctorScheduleConfig> {
  const map = new Map<string, DoctorScheduleConfig>();
  const tomorrow = addDaysIST(getTodayIST(), 10);

  map.set("dr-rahul-sharma", {
    doctorId: "doc-rahul-sharma",
    doctorSlug: "dr-rahul-sharma",
    workingDays: [1, 2, 3, 4, 5, 6],
    shifts: [{ start: "10:00", end: "14:00" }],
    breaks: [{ start: "12:00", end: "12:15" }],
    slotDurationMinutes: 15,
    maxDailyAppointments: 15,
    specialHoursByDate: {},
    leaveDates: [tomorrow],
    requiresManualApproval: false,
  });

  map.set("dr-priya-nair", {
    doctorId: "doc-priya-nair",
    doctorSlug: "dr-priya-nair",
    workingDays: [1, 2, 3, 5, 6],
    shifts: [
      { start: "09:30", end: "13:30" },
      { start: "17:00", end: "19:30" },
    ],
    breaks: [{ start: "11:30", end: "11:45" }],
    slotDurationMinutes: 15,
    maxDailyAppointments: 24,
    specialHoursByDate: {},
    leaveDates: [],
    requiresManualApproval: false,
  });

  map.set("dr-arjun-mehta", {
    doctorId: "doc-arjun-mehta",
    doctorSlug: "dr-arjun-mehta",
    workingDays: [1, 3, 4, 5, 6],
    shifts: [{ start: "16:00", end: "20:00" }],
    breaks: [{ start: "18:00", end: "18:20" }],
    slotDurationMinutes: 20,
    maxDailyAppointments: 12,
    specialHoursByDate: {},
    leaveDates: [],
    requiresManualApproval: false,
  });

  return map;
}

function createInitialStore(): OperationsStore {
  const today = getTodayIST();
  const tomorrow = addDaysIST(today, 1);
  const nowIso = new Date().toISOString();

  const clinicSettings: ClinicPublicSettings = structuredClone(
    PREVIEW_CLINIC_SETTINGS
  );
  const departments = new Map<string, PublicDepartment>(
    PREVIEW_DEPARTMENTS.map((d) => [d.id, structuredClone(d)])
  );
  const doctors = new Map<string, PublicDoctor>(
    PREVIEW_DOCTORS.map((d) => [d.id, structuredClone(d)])
  );
  const diagnosticServices = new Map<string, PublicDiagnosticService>(
    PREVIEW_DIAGNOSTIC_SERVICES.map((s) => [s.id, structuredClone(s)])
  );
  const medicineCategories = new Map<string, PublicMedicineCategory>(
    PREVIEW_MEDICINE_CATEGORIES.map((c) => [c.id, structuredClone(c)])
  );

  const schedules = buildInitialSchedules();
  const appointments = new Map<string, AppointmentRecord>();
  const diagnosticBookings = new Map<string, DiagnosticBookingRecord>();
  const medicines = new Map<string, PublicMedicine>();
  const batches = new Map<string, MedicineBatchRecord>();
  const inventoryTransactions: InventoryTransactionRecord[] = [];
  const orders = new Map<string, PharmacyOrderRecord>();

  const docRahul = PREVIEW_DOCTORS[0];
  const docPriya = PREVIEW_DOCTORS[1];

  appointments.set("apt-seed-1", {
    id: "apt-seed-1",
    bookingCode: "APT-1001",
    departmentSlug: docRahul.departmentSlug,
    departmentName: docRahul.departmentName,
    doctorId: docRahul.id,
    doctorSlug: docRahul.slug,
    doctorName: docRahul.fullName,
    consultationFee: docRahul.consultationFee,
    appointmentDate: tomorrow,
    slotTime: "10:00",
    slotLabel: "10:00 AM",
    patientName: "Anirban Chatterjee",
    patientPhone: "9830123456",
    patientEmail: "anirban@example.com",
    patientAge: 52,
    patientGender: "MALE",
    reason: "Routine blood pressure & lipid review",
    whatsappOptIn: true,
    status: "CONFIRMED",
    createdAt: nowIso,
    updatedAt: nowIso,
  });

  appointments.set("apt-seed-2", {
    id: "apt-seed-2",
    bookingCode: "APT-1002",
    departmentSlug: docPriya.departmentSlug,
    departmentName: docPriya.departmentName,
    doctorId: docPriya.id,
    doctorSlug: docPriya.slug,
    doctorName: docPriya.fullName,
    consultationFee: docPriya.consultationFee,
    appointmentDate: tomorrow,
    slotTime: "09:30",
    slotLabel: "9:30 AM",
    patientName: "Moumita Das",
    patientPhone: "9874512345",
    patientEmail: "moumita@example.com",
    patientAge: 34,
    patientGender: "FEMALE",
    reason: "Seasonal fever & fatigue consultation",
    whatsappOptIn: true,
    status: "CONFIRMED",
    createdAt: nowIso,
    updatedAt: nowIso,
  });

  const cbc = PREVIEW_DIAGNOSTIC_SERVICES.find(
    (s) => s.slug === "complete-blood-count-cbc"
  )!;
  const chestXray = PREVIEW_DIAGNOSTIC_SERVICES.find(
    (s) => s.slug === "chest-xray-pa-view"
  )!;

  diagnosticBookings.set("diag-seed-1", {
    id: "diag-seed-1",
    bookingCode: "LAB-2001",
    serviceId: cbc.id,
    serviceSlug: cbc.slug,
    serviceName: cbc.name,
    category: cbc.category,
    priceSnapshot: cbc.discountedPrice ?? cbc.price,
    bookingDate: tomorrow,
    slotTime: "08:00",
    slotLabel: "8:00 AM",
    patientName: "Anirban Chatterjee",
    patientPhone: "9830123456",
    patientEmail: "anirban@example.com",
    patientAge: 52,
    patientGender: "MALE",
    notes: "Fasting morning sample",
    status: "CONFIRMED",
    createdAt: nowIso,
    updatedAt: nowIso,
  });

  diagnosticBookings.set("diag-seed-2", {
    id: "diag-seed-2",
    bookingCode: "XRY-2002",
    serviceId: chestXray.id,
    serviceSlug: chestXray.slug,
    serviceName: chestXray.name,
    category: chestXray.category,
    priceSnapshot: chestXray.discountedPrice ?? chestXray.price,
    bookingDate: tomorrow,
    slotTime: "10:30",
    slotLabel: "10:30 AM",
    patientName: "Suman Ghosh",
    patientPhone: "9831198765",
    patientAge: 41,
    patientGender: "MALE",
    status: "PENDING",
    createdAt: nowIso,
    updatedAt: nowIso,
  });

  PREVIEW_MEDICINES.forEach((med, idx) => {
    const clone = { ...med };
    medicines.set(clone.id, clone);

    const expirySoon =
      idx === 9 ? addDaysIST(today, 35) : addDaysIST(today, 365 + idx * 30);
    const batchId = `batch-seed-${idx + 1}`;
    const batchNum = `CC26-${String(idx + 101)}`;
    batches.set(batchId, {
      id: batchId,
      medicineId: clone.id,
      medicineName: clone.name,
      batchNumber: batchNum,
      expiryDate: expirySoon,
      availableQuantity: clone.stockQuantity,
      costPrice: Math.round((clone.discountedPrice ?? clone.price) * 0.72),
      supplierName: "MedPlus Wholesale Kolkata",
      receivedAt: nowIso,
    });

    inventoryTransactions.push({
      id: `inv-seed-${idx + 1}`,
      medicineId: clone.id,
      medicineName: clone.name,
      batchId,
      batchNumber: batchNum,
      type: "PURCHASE_IN",
      quantityDelta: clone.stockQuantity,
      balanceAfter: clone.stockQuantity,
      note: "Initial opening clinic pharmacy stock",
      createdAt: nowIso,
    });
  });

  const dolo = PREVIEW_MEDICINES[0];
  orders.set("ord-seed-1", {
    id: "ord-seed-1",
    orderNumber: "ORD-3001",
    customerName: "Anirban Chatterjee",
    customerPhone: "9830123456",
    customerEmail: "anirban@example.com",
    deliveryAddress: "Ward 4, Tumni Kawahagi Bazar, South Salmara, Assam",
    pincode: "783127",
    landmark: "Near Tumni Kawahagi Bazar Main Chowk",
    paymentMethod: "COD",
    paymentStatus: "UNPAID",
    orderStatus: "CONFIRMED",
    prescriptionRequired: false,
    prescriptionStatus: "NOT_REQUIRED",
    itemsSubtotal: 60,
    deliveryCharge: 40,
    totalAmount: 100,
    items: [
      {
        medicineId: dolo.id,
        slug: dolo.slug,
        sku: dolo.sku,
        medicineNameSnapshot: dolo.name,
        brandSnapshot: dolo.brand,
        packSizeSnapshot: dolo.packSize,
        unitPriceSnapshot: dolo.discountedPrice ?? dolo.price,
        quantity: 2,
        lineTotal: 60,
        prescriptionRequired: false,
        batchAllocations: [
          {
            batchId: "batch-seed-1",
            batchNumber: "CC26-101",
            quantity: 2,
          },
        ],
      },
    ],
    createdAt: nowIso,
    updatedAt: nowIso,
  });

  const notificationConsents = new Map<string, NotificationConsentRecord>();
  notificationConsents.set("9830123456", {
    phone: "9830123456",
    email: "anirban@example.com",
    whatsappOptIn: true,
    emailOptIn: true,
    updatedAt: nowIso,
  });
  notificationConsents.set("9874512345", {
    phone: "9874512345",
    email: "moumita@example.com",
    whatsappOptIn: true,
    emailOptIn: true,
    updatedAt: nowIso,
  });

  const staffMembers = new Map<string, StaffMemberRecord>([
    [
      "staff-admin-1",
      {
        id: "staff-admin-1",
        fullName: "Subhajit Mukherjee",
        email: "admin@cliniccare.in",
        phone: "9830041250",
        role: "ADMIN",
        departmentName: "Administration",
        isActive: true,
        createdAt: nowIso,
      },
    ],
    [
      "staff-pharm-1",
      {
        id: "staff-pharm-1",
        fullName: "Ritu Roy (Registered Pharmacist)",
        email: "pharmacy@cliniccare.in",
        phone: "9830041255",
        role: "STAFF",
        departmentName: "Pharmacy & Diagnostics Desk",
        isActive: true,
        createdAt: nowIso,
      },
    ],
    [
      "staff-doc-1",
      {
        id: "staff-doc-1",
        fullName: "Dr. Rahul Sharma",
        email: "rahul.sharma@cliniccare.in",
        phone: "9830041261",
        role: "DOCTOR",
        departmentName: "Cardiology",
        isActive: true,
        createdAt: nowIso,
      },
    ],
  ]);

  const auditLogs: AuditLogRecord[] = [
    {
      id: "audit-seed-1",
      actorName: "System Initialization",
      actorRole: "SYSTEM",
      action: "INIT_CLINIC_DATA",
      entityType: "ClinicSetting",
      entityId: "default",
      summary: "Loaded Niramay Polyclinic initial clinic, 3 doctors, diagnostics, and pharmacy inventory.",
      createdAt: nowIso,
    },
  ];

  return {
    clinicSettings,
    departments,
    doctors,
    diagnosticServices,
    medicineCategories,
    schedules,
    appointments,
    diagnosticBookings,
    medicines,
    batches,
    inventoryTransactions,
    orders,
    notifications: [],
    notificationConsents,
    staffMembers,
    auditLogs,
    idempotencyKeys: new Map<string, string>(),
    sequenceCounter: 4000,
  };
}

const globalForStore = globalThis as unknown as {
  __clinicCareStore?: OperationsStore;
};

export function getOperationsStore(): OperationsStore {
  if (!globalForStore.__clinicCareStore) {
    globalForStore.__clinicCareStore = createInitialStore();
  }
  return globalForStore.__clinicCareStore;
}

export function resetOperationsStore(): OperationsStore {
  globalForStore.__clinicCareStore = createInitialStore();
  return globalForStore.__clinicCareStore;
}

export function nextSequenceId(prefix: string): string {
  const store = getOperationsStore();
  store.sequenceCounter += 1;
  return `${prefix}-${store.sequenceCounter}`;
}
