import { ConflictError, NotFoundError, PolicyError, ValidationError } from "@/lib/errors";
import { getOperationsStore, nextSequenceId } from "@/lib/operations-store";
import { notifyDiagnosticBookingConfirmation } from "@/services/notification.service";
import {
  formatMinutesToHHmm,
  formatTime12Hour,
  getDayOfWeekIST,
  getNowMinutesIST,
  getTodayIST,
} from "@/lib/timezone";
import type {
  DiagnosticBookingRecord,
  DiagnosticBookingStatus,
} from "@/types/operations";
import type { DiagnosticCategoryType } from "@/types/public";

const DIAGNOSTIC_SLOT_CAPACITY = 3;
const ACTIVE_DIAGNOSTIC_STATUSES: DiagnosticBookingStatus[] = [
  "PENDING",
  "CONFIRMED",
  "SAMPLE_COLLECTED",
];

function getDiagnosticServiceOrThrow(serviceSlug: string) {
  const service = Array.from(
    getOperationsStore().diagnosticServices.values()
  ).find((item) => item.isActive && item.slug === serviceSlug);
  if (!service) {
    throw new NotFoundError(`Diagnostic service "${serviceSlug}" not found.`);
  }
  return service;
}

export async function getDiagnosticSlots(
  serviceSlug: string,
  dateStr: string,
  now: Date = new Date()
) {
  const service = getDiagnosticServiceOrThrow(serviceSlug);
  const store = getOperationsStore();
  const todayIST = getTodayIST(now);

  if (dateStr < todayIST) {
    return {
      serviceSlug,
      date: dateStr,
      isAvailableDay: false,
      unavailableReason: "Cannot book diagnostic tests for past dates.",
      slots: [],
    };
  }

  const dayOfWeek = getDayOfWeekIST(dateStr);
  if (service.category === "X_RAY" && dayOfWeek === 0) {
    return {
      serviceSlug,
      date: dateStr,
      isAvailableDay: false,
      unavailableReason: "Digital X-Ray unit is closed on Sundays (Mon–Sat 8:00 AM – 7:30 PM).",
      slots: [],
    };
  }

  const startMinutes =
    service.category === "X_RAY"
      ? 8 * 60
      : dayOfWeek === 0
      ? 8 * 60
      : 7 * 60 + 30;
  const endMinutes =
    service.category === "X_RAY"
      ? 19 * 60 + 30
      : dayOfWeek === 0
      ? 12 * 60 + 30
      : 19 * 60;

  const activeBookings = Array.from(store.diagnosticBookings.values()).filter(
    (b) =>
      b.serviceId === service.id &&
      b.bookingDate === dateStr &&
      ACTIVE_DIAGNOSTIC_STATUSES.includes(b.status)
  );

  const countBySlot = new Map<string, number>();
  for (const b of activeBookings) {
    countBySlot.set(b.slotTime, (countBySlot.get(b.slotTime) ?? 0) + 1);
  }

  const isToday = dateStr === todayIST;
  const nowMinutesIST = getNowMinutesIST(now);

  const slots: {
    time: string;
    label: string;
    available: boolean;
    remainingCapacity: number;
  }[] = [];

  for (let mins = startMinutes; mins < endMinutes; mins += 30) {
    const hhmm = formatMinutesToHHmm(mins);
    const used = countBySlot.get(hhmm) ?? 0;
    const remaining = Math.max(0, DIAGNOSTIC_SLOT_CAPACITY - used);
    const isPast = isToday && mins <= nowMinutesIST + 15;

    slots.push({
      time: hhmm,
      label: formatTime12Hour(hhmm),
      available: !isPast && remaining > 0,
      remainingCapacity: isPast ? 0 : remaining,
    });
  }

  return {
    serviceSlug,
    date: dateStr,
    isAvailableDay: true,
    slots,
  };
}

export async function bookDiagnosticService(
  input: {
    serviceSlug: string;
    bookingDate: string;
    slotTime: string;
    patientName: string;
    patientPhone: string;
    patientEmail?: string;
    patientAge: number;
    patientGender: "MALE" | "FEMALE" | "OTHER";
    notes?: string;
  },
  now: Date = new Date()
): Promise<DiagnosticBookingRecord> {
  const service = getDiagnosticServiceOrThrow(input.serviceSlug);
  const store = getOperationsStore();

  const slotData = await getDiagnosticSlots(
    input.serviceSlug,
    input.bookingDate,
    now
  );
  const matched = slotData.slots.find((s) => s.time === input.slotTime);
  if (!matched) {
    throw new ValidationError("Selected diagnostic time slot is invalid.");
  }
  if (!matched.available) {
    throw new ConflictError(
      `Diagnostic slot ${matched.label} on ${input.bookingDate} is no longer available.`
    );
  }

  const id = nextSequenceId("diag");
  const prefix = service.category === "X_RAY" ? "XRY" : "LAB";
  const bookingCode = `${prefix}-${id.split("-")[1]}`;
  const nowIso = now.toISOString();

  const record: DiagnosticBookingRecord = {
    id,
    bookingCode,
    serviceId: service.id,
    serviceSlug: service.slug,
    serviceName: service.name,
    category: service.category,
    priceSnapshot: service.discountedPrice ?? service.price,
    bookingDate: input.bookingDate,
    slotTime: input.slotTime,
    slotLabel: matched.label,
    patientName: input.patientName,
    patientPhone: input.patientPhone,
    patientEmail: input.patientEmail || undefined,
    patientAge: input.patientAge,
    patientGender: input.patientGender,
    notes: input.notes || undefined,
    status: "CONFIRMED",
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  store.diagnosticBookings.set(record.id, record);

  try {
    await notifyDiagnosticBookingConfirmation(record);
  } catch {
    // Non-blocking notification
  }

  return record;
}

export async function listDiagnosticBookings(filters?: {
  category?: DiagnosticCategoryType;
  serviceSlug?: string;
  query?: string;
  phone?: string;
}): Promise<DiagnosticBookingRecord[]> {
  const store = getOperationsStore();
  const q = filters?.query?.trim().toLowerCase() ?? "";

  return Array.from(store.diagnosticBookings.values())
    .filter((booking) => {
      if (filters?.category && booking.category !== filters.category) return false;
      if (filters?.serviceSlug && booking.serviceSlug !== filters.serviceSlug) {
        return false;
      }
      if (filters?.phone && booking.patientPhone !== filters.phone) return false;
      if (q) {
        const text = `${booking.bookingCode} ${booking.patientName} ${booking.patientPhone} ${booking.serviceName}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) =>
      `${b.bookingDate} ${b.slotTime}`.localeCompare(
        `${a.bookingDate} ${a.slotTime}`
      )
    );
}

export async function updateDiagnosticBookingStatus(
  id: string,
  status: DiagnosticBookingStatus
): Promise<DiagnosticBookingRecord> {
  const store = getOperationsStore();
  const existing = store.diagnosticBookings.get(id);
  if (!existing) {
    throw new NotFoundError("Diagnostic booking not found.");
  }
  if (existing.status === "CANCELLED" && status !== "CANCELLED") {
    throw new PolicyError("Cancelled diagnostic bookings cannot be reopened.");
  }

  const updated: DiagnosticBookingRecord = {
    ...existing,
    status,
    updatedAt: new Date().toISOString(),
  };
  store.diagnosticBookings.set(id, updated);
  return updated;
}
