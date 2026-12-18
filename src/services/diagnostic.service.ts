import { isDatabaseConfigured } from "@/lib/db-mode";
import { ConflictError, NotFoundError, PolicyError, ValidationError } from "@/lib/errors";
import { getOperationsStore, nextSequenceId } from "@/lib/operations-store";
import { prisma } from "@/lib/prisma";
import {
  formatMinutesToHHmm,
  formatTime12Hour,
  getDayOfWeekIST,
  getNowMinutesIST,
  getTodayIST,
} from "@/lib/timezone";
import { notifyDiagnosticBookingConfirmation } from "@/services/notification.service";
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

function computeDiagnosticSlots(params: {
  serviceSlug: string;
  category: DiagnosticCategoryType;
  dateStr: string;
  countBySlot: Map<string, number>;
  now: Date;
}) {
  const { serviceSlug, category, dateStr, countBySlot, now } = params;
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
  if (category === "X_RAY" && dayOfWeek === 0) {
    return {
      serviceSlug,
      date: dateStr,
      isAvailableDay: false,
      unavailableReason:
        "Digital X-Ray unit is closed on Sundays (Mon–Sat 8:00 AM – 7:30 PM).",
      slots: [],
    };
  }

  const startMinutes =
    category === "X_RAY" ? 8 * 60 : dayOfWeek === 0 ? 8 * 60 : 7 * 60 + 30;
  const endMinutes =
    category === "X_RAY"
      ? 19 * 60 + 30
      : dayOfWeek === 0
      ? 12 * 60 + 30
      : 19 * 60;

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

export async function getDiagnosticSlots(
  serviceSlug: string,
  dateStr: string,
  now: Date = new Date()
) {
  if (isDatabaseConfigured()) {
    const service = await prisma.diagnosticService.findFirst({
      where: { slug: serviceSlug, isActive: true },
    });
    if (!service) {
      throw new NotFoundError(`Diagnostic service "${serviceSlug}" not found.`);
    }
    const active = await prisma.diagnosticBooking.findMany({
      where: {
        serviceId: service.id,
        bookingDate: dateStr,
        status: { in: ACTIVE_DIAGNOSTIC_STATUSES },
      },
      select: { slotTime: true },
    });
    const countBySlot = new Map<string, number>();
    for (const b of active) {
      countBySlot.set(b.slotTime, (countBySlot.get(b.slotTime) ?? 0) + 1);
    }
    return computeDiagnosticSlots({
      serviceSlug,
      category: service.category,
      dateStr,
      countBySlot,
      now,
    });
  }

  const store = getOperationsStore();
  const service = Array.from(store.diagnosticServices.values()).find(
    (item) => item.isActive && item.slug === serviceSlug
  );
  if (!service) {
    throw new NotFoundError(`Diagnostic service "${serviceSlug}" not found.`);
  }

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

  return computeDiagnosticSlots({
    serviceSlug,
    category: service.category,
    dateStr,
    countBySlot,
    now,
  });
}

export async function bookDiagnosticService(
  input: {
    patientId?: string;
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
  if (isDatabaseConfigured()) {
    const service = await prisma.diagnosticService.findFirst({
      where: { slug: input.serviceSlug, isActive: true },
    });
    if (!service) {
      throw new NotFoundError(
        `Diagnostic service "${input.serviceSlug}" not found.`
      );
    }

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

    const prefix = service.category === "X_RAY" ? "XRY" : "LAB";
    const bookingCode = `${prefix}-${Date.now().toString().slice(-6)}`;

    const created = await prisma.$transaction(async (tx) => {
      const count = await tx.diagnosticBooking.count({
        where: {
          serviceId: service.id,
          bookingDate: input.bookingDate,
          slotTime: input.slotTime,
          status: { in: ACTIVE_DIAGNOSTIC_STATUSES },
        },
      });
      if (count >= DIAGNOSTIC_SLOT_CAPACITY) {
        throw new ConflictError(
          `Diagnostic slot ${matched.label} on ${input.bookingDate} just reached full capacity.`
        );
      }

      const patient = await tx.patient.upsert({
        where: { phone: input.patientPhone },
        update: { fullName: input.patientName },
        create: {
          fullName: input.patientName,
          phone: input.patientPhone,
          email: input.patientEmail || null,
          age: input.patientAge,
          gender: input.patientGender,
        },
      });

      return tx.diagnosticBooking.create({
        data: {
          bookingCode,
          serviceId: service.id,
          patientId: input.patientId ?? patient.id,
          category: service.category,
          priceSnapshot: service.discountedPrice ?? service.price,
          bookingDate: input.bookingDate,
          slotTime: input.slotTime,
          slotLabel: matched.label,
          patientName: input.patientName,
          patientPhone: input.patientPhone,
          patientEmail: input.patientEmail || null,
          patientAge: input.patientAge,
          patientGender: input.patientGender,
          notes: input.notes || null,
          status: "CONFIRMED",
        },
      });
    });

    const record: DiagnosticBookingRecord = {
      id: created.id,
      bookingCode: created.bookingCode,
      serviceId: created.serviceId,
      serviceSlug: service.slug,
      serviceName: service.name,
      category: created.category,
      priceSnapshot: Number(created.priceSnapshot),
      bookingDate: created.bookingDate,
      slotTime: created.slotTime,
      slotLabel: created.slotLabel,
      patientName: created.patientName,
      patientPhone: created.patientPhone,
      patientEmail: created.patientEmail ?? undefined,
      patientAge: created.patientAge,
      patientGender: created.patientGender,
      notes: created.notes ?? undefined,
      status: created.status,
      createdAt: created.createdAt.toISOString(),
      updatedAt: created.updatedAt.toISOString(),
    };

    try {
      await notifyDiagnosticBookingConfirmation(record);
    } catch {
      // Non-blocking notification
    }
    return record;
  }

  const store = getOperationsStore();
  const service = Array.from(store.diagnosticServices.values()).find(
    (item) => item.isActive && item.slug === input.serviceSlug
  );
  if (!service) {
    throw new NotFoundError(
      `Diagnostic service "${input.serviceSlug}" not found.`
    );
  }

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
  patientId?: string;
  phone?: string;
  email?: string;
}): Promise<DiagnosticBookingRecord[]> {
  if (isDatabaseConfigured()) {
    const q = filters?.query?.trim();
    const ownershipConditions = [];
    if (filters?.patientId) ownershipConditions.push({ patientId: filters.patientId });
    if (filters?.phone) ownershipConditions.push({ patientPhone: filters.phone });
    if (filters?.email) {
      ownershipConditions.push({
        patientEmail: { equals: filters.email, mode: "insensitive" as const },
      });
    }

    const rows = await prisma.diagnosticBooking.findMany({
      where: {
        ...(filters?.category ? { category: filters.category } : {}),
        ...(filters?.serviceSlug
          ? { service: { slug: filters.serviceSlug } }
          : {}),
        ...(ownershipConditions.length > 0 ? { OR: ownershipConditions } : {}),
        ...(q
          ? {
              AND: [
                {
                  OR: [
                    { bookingCode: { contains: q, mode: "insensitive" } },
                    { patientName: { contains: q, mode: "insensitive" } },
                    { patientPhone: { contains: q, mode: "insensitive" } },
                    { service: { name: { contains: q, mode: "insensitive" } } },
                  ],
                },
              ],
            }
          : {}),
      },
      include: { service: true },
      orderBy: [{ bookingDate: "desc" }, { slotTime: "desc" }],
    });

    return rows.map((row) => ({
      id: row.id,
      bookingCode: row.bookingCode,
      serviceId: row.serviceId,
      serviceSlug: row.service.slug,
      serviceName: row.service.name,
      category: row.category,
      priceSnapshot: Number(row.priceSnapshot),
      bookingDate: row.bookingDate,
      slotTime: row.slotTime,
      slotLabel: row.slotLabel,
      patientName: row.patientName,
      patientPhone: row.patientPhone,
      patientEmail: row.patientEmail ?? undefined,
      patientAge: row.patientAge,
      patientGender: row.patientGender,
      notes: row.notes ?? undefined,
      status: row.status,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }));
  }

  const store = getOperationsStore();
  const q = filters?.query?.trim().toLowerCase() ?? "";

  return Array.from(store.diagnosticBookings.values())
    .filter((booking) => {
      if (filters?.category && booking.category !== filters.category)
        return false;
      if (filters?.serviceSlug && booking.serviceSlug !== filters.serviceSlug) {
        return false;
      }
      if (filters?.phone || filters?.email) {
        const matchesPhone = Boolean(
          filters?.phone && booking.patientPhone === filters.phone
        );
        const matchesEmail = Boolean(
          filters?.email &&
            booking.patientEmail?.toLowerCase() === filters.email.toLowerCase()
        );
        if (!matchesPhone && !matchesEmail) return false;
      }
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
  if (isDatabaseConfigured()) {
    const existing = await prisma.diagnosticBooking.findUnique({
      where: { id },
      include: { service: true },
    });
    if (!existing) throw new NotFoundError("Diagnostic booking not found.");
    if (existing.status === "CANCELLED" && status !== "CANCELLED") {
      throw new PolicyError("Cancelled diagnostic bookings cannot be reopened.");
    }

    const updated = await prisma.diagnosticBooking.update({
      where: { id },
      data: { status },
      include: { service: true },
    });

    return {
      id: updated.id,
      bookingCode: updated.bookingCode,
      serviceId: updated.serviceId,
      serviceSlug: updated.service.slug,
      serviceName: updated.service.name,
      category: updated.category,
      priceSnapshot: Number(updated.priceSnapshot),
      bookingDate: updated.bookingDate,
      slotTime: updated.slotTime,
      slotLabel: updated.slotLabel,
      patientName: updated.patientName,
      patientPhone: updated.patientPhone,
      patientEmail: updated.patientEmail ?? undefined,
      patientAge: updated.patientAge,
      patientGender: updated.patientGender,
      notes: updated.notes ?? undefined,
      status: updated.status,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    };
  }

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

export async function editDiagnosticBooking(
  id: string,
  updates: {
    status: DiagnosticBookingStatus;
    patientName?: string;
    patientPhone?: string;
    patientEmail?: string;
    bookingDate?: string;
    slotTime?: string;
    notes?: string;
  }
): Promise<DiagnosticBookingRecord> {
  const slotLabel = updates.slotTime
    ? formatTime12Hour(updates.slotTime)
    : undefined;

  if (isDatabaseConfigured()) {
    const existing = await prisma.diagnosticBooking.findUnique({
      where: { id },
      include: { service: true },
    });
    if (!existing) throw new NotFoundError("Diagnostic booking not found.");

    const updated = await prisma.diagnosticBooking.update({
      where: { id },
      data: {
        status: updates.status,
        ...(updates.patientName ? { patientName: updates.patientName } : {}),
        ...(updates.patientPhone ? { patientPhone: updates.patientPhone } : {}),
        ...(updates.patientEmail !== undefined
          ? { patientEmail: updates.patientEmail.trim() || null }
          : {}),
        ...(updates.bookingDate ? { bookingDate: updates.bookingDate } : {}),
        ...(updates.slotTime ? { slotTime: updates.slotTime, slotLabel } : {}),
        ...(updates.notes !== undefined
          ? { notes: updates.notes.trim() || null }
          : {}),
      },
      include: { service: true },
    });

    return {
      id: updated.id,
      bookingCode: updated.bookingCode,
      serviceId: updated.serviceId,
      serviceSlug: updated.service.slug,
      serviceName: updated.service.name,
      category: updated.category,
      priceSnapshot: Number(updated.priceSnapshot),
      bookingDate: updated.bookingDate,
      slotTime: updated.slotTime,
      slotLabel: updated.slotLabel,
      patientName: updated.patientName,
      patientPhone: updated.patientPhone,
      patientEmail: updated.patientEmail ?? undefined,
      patientAge: updated.patientAge,
      patientGender: updated.patientGender,
      notes: updated.notes ?? undefined,
      status: updated.status,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    };
  }

  const store = getOperationsStore();
  const existing = store.diagnosticBookings.get(id);
  if (!existing) throw new NotFoundError("Diagnostic booking not found.");

  const updated: DiagnosticBookingRecord = {
    ...existing,
    status: updates.status,
    patientName: updates.patientName ?? existing.patientName,
    patientPhone: updates.patientPhone ?? existing.patientPhone,
    patientEmail:
      updates.patientEmail !== undefined
        ? updates.patientEmail.trim() || undefined
        : existing.patientEmail,
    bookingDate: updates.bookingDate ?? existing.bookingDate,
    slotTime: updates.slotTime ?? existing.slotTime,
    slotLabel: slotLabel ?? existing.slotLabel,
    notes:
      updates.notes !== undefined
        ? updates.notes.trim() || undefined
        : existing.notes,
    updatedAt: new Date().toISOString(),
  };
  store.diagnosticBookings.set(id, updated);
  return updated;
}

export async function deleteDiagnosticBooking(id: string): Promise<void> {
  if (isDatabaseConfigured()) {
    const existing = await prisma.diagnosticBooking.findUnique({
      where: { id },
    });
    if (!existing) throw new NotFoundError("Diagnostic booking not found.");
    await prisma.diagnosticBooking.delete({ where: { id } });
    return;
  }

  const store = getOperationsStore();
  if (!store.diagnosticBookings.has(id)) {
    throw new NotFoundError("Diagnostic booking not found.");
  }
  store.diagnosticBookings.delete(id);
}
