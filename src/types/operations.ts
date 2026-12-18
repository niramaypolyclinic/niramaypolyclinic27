import type { DiagnosticCategoryType } from "@/types/public";

export type AppointmentStatus =
  | "PENDING"
  | "CONFIRMED"
  | "COMPLETED"
  | "NO_SHOW"
  | "CANCELLED";

export type DiagnosticBookingStatus =
  | "PENDING"
  | "CONFIRMED"
  | "SAMPLE_COLLECTED"
  | "COMPLETED"
  | "CANCELLED";

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PROCESSING"
  | "SHIPPED"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED"
  | "RETURNED";

export type PaymentStatus = "UNPAID" | "PAID" | "REFUNDED";

export type PrescriptionReviewStatus =
  | "NOT_REQUIRED"
  | "PENDING_REVIEW"
  | "APPROVED"
  | "REJECTED";

export type InventoryMovementType =
  | "PURCHASE_IN"
  | "SALE_DEDUCT"
  | "CANCEL_RESTORE"
  | "EXPIRED_WRITEOFF"
  | "MANUAL_ADJUST";

export interface TimeRange {
  start: string; // HH:mm (24h)
  end: string; // HH:mm (24h)
}

export interface DoctorScheduleConfig {
  doctorId: string;
  doctorSlug: string;
  workingDays: number[]; // 0 = Sun ... 6 = Sat
  shifts: TimeRange[]; // e.g. [{ start: "10:00", end: "14:00" }]
  breaks: TimeRange[]; // e.g. [{ start: "12:00", end: "12:15" }]
  slotDurationMinutes: number;
  maxDailyAppointments: number;
  specialHoursByDate: Record<string, TimeRange[]>;
  leaveDates: string[]; // YYYY-MM-DD
  requiresManualApproval: boolean;
}

export interface AppointmentSlot {
  time: string; // HH:mm
  label: string; // 10:00 AM
  available: boolean;
  reason?: "BOOKED" | "PAST" | "BREAK" | "DAILY_CAP";
}

export interface AppointmentRecord {
  id: string;
  bookingCode: string;
  departmentSlug: string;
  departmentName: string;
  doctorId: string;
  doctorSlug: string;
  doctorName: string;
  consultationFee: number;
  appointmentDate: string; // YYYY-MM-DD (Asia/Kolkata)
  slotTime: string; // HH:mm (24h)
  slotLabel: string; // 10:00 AM
  patientName: string;
  patientPhone: string;
  patientEmail?: string;
  patientAge: number;
  patientGender: "MALE" | "FEMALE" | "OTHER";
  reason?: string;
  whatsappOptIn: boolean;
  status: AppointmentStatus;
  cancellationReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DiagnosticBookingRecord {
  id: string;
  bookingCode: string;
  serviceId: string;
  serviceSlug: string;
  serviceName: string;
  category: DiagnosticCategoryType;
  priceSnapshot: number;
  bookingDate: string; // YYYY-MM-DD
  slotTime: string; // HH:mm
  slotLabel: string;
  patientName: string;
  patientPhone: string;
  patientEmail?: string;
  patientAge: number;
  patientGender: "MALE" | "FEMALE" | "OTHER";
  notes?: string;
  status: DiagnosticBookingStatus;
  createdAt: string;
  updatedAt: string;
}

export interface MedicineBatchRecord {
  id: string;
  medicineId: string;
  medicineName: string;
  batchNumber: string;
  expiryDate: string; // YYYY-MM-DD
  availableQuantity: number;
  costPrice: number;
  supplierName?: string;
  receivedAt: string;
}

export interface InventoryTransactionRecord {
  id: string;
  medicineId: string;
  medicineName: string;
  batchId?: string;
  batchNumber?: string;
  type: InventoryMovementType;
  quantityDelta: number;
  balanceAfter: number;
  referenceId?: string;
  note: string;
  createdAt: string;
}

export interface OrderItemSnapshot {
  medicineId: string;
  slug: string;
  sku: string;
  medicineNameSnapshot: string;
  brandSnapshot: string;
  packSizeSnapshot: string;
  unitPriceSnapshot: number;
  quantity: number;
  lineTotal: number;
  prescriptionRequired: boolean;
  batchAllocations: {
    batchId: string;
    batchNumber: string;
    quantity: number;
  }[];
}

export interface PharmacyOrderRecord {
  id: string;
  orderNumber: string;
  userId?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  deliveryAddress: string;
  pincode: string;
  landmark?: string;
  paymentMethod: "COD";
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  prescriptionRequired: boolean;
  prescriptionStatus: PrescriptionReviewStatus;
  prescriptionFileName?: string;
  prescriptionReviewNote?: string;
  itemsSubtotal: number;
  deliveryCharge: number;
  totalAmount: number;
  items: OrderItemSnapshot[];
  cancellationReason?: string;
  createdAt: string;
  updatedAt: string;
}

export type NotificationChannel = "EMAIL" | "WHATSAPP";

export type NotificationDeliveryStatus =
  | "SENT"
  | "TEST_MODE_LOGGED"
  | "SKIPPED_NO_CONSENT"
  | "FAILED";

export type NotificationTemplateKey =
  | "APPOINTMENT_CONFIRMATION"
  | "APPOINTMENT_CANCELLATION"
  | "APPOINTMENT_REMINDER"
  | "DIAGNOSTIC_CONFIRMATION"
  | "PHARMACY_ORDER_CONFIRMATION"
  | "PHARMACY_ORDER_UPDATE";

export interface NotificationLogRecord {
  id: string;
  channel: NotificationChannel;
  providerMode: "RESEND" | "META_WHATSAPP" | "TEST_MODE";
  templateKey: NotificationTemplateKey;
  recipient: string;
  recipientName: string;
  subject?: string;
  messagePreview: string;
  referenceCode?: string;
  status: NotificationDeliveryStatus;
  attempts: number;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationConsentRecord {
  phone: string;
  email?: string;
  whatsappOptIn: boolean;
  emailOptIn: boolean;
  updatedAt: string;
}

export type StaffRoleType = "ADMIN" | "STAFF" | "DOCTOR";

export interface StaffMemberRecord {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: StaffRoleType;
  departmentName?: string;
  isActive: boolean;
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  createdAt: string;
}
