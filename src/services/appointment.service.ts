import { Prisma } from "@prisma/client";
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
  hoursUntilSlotIST,
  parseTimeToMinutes,
} from "@/lib/timezone";
import {
  notifyAppointmentEvent,
  upsertNotificationConsent,
} from "@/services/notification.service";
import type {
  AppointmentRecord,
  AppointmentSlot,
  AppointmentStatus,
  DoctorScheduleConfig,
  TimeRange,
} from "@/types/operations";

const ACTIVE_BOOKING_STATUSES: AppointmentStatus[] = ["PENDING", "CONFIRMED"];

function getDoctorFromStoreOrThrow(doctorSlug: string) {
  const doctor = Array.from(getOperationsStore().doctors.values()).find(
    (doc) => doc.isActive && doc.slug === doctorSlug
  );
  if (!doctor) {
    throw new NotFoundError(`Doctor "${doctorSlug}" was not found.`);
  }
  return doctor;
}

function buildActiveSlotKey(
  doctorId: string,
  dateStr: string,
  slotTime: string
): string {
  return `${doctorId}::${dateStr}::${slotTime}`;
}

function computeDoctorSlots(params: {
  doctorName: string;
  doctorSlug: string;
  dateStr: string;
  schedule: DoctorScheduleConfig;
  bookedSlotTimes: Set<string>;
  activeBookingCount: number;
  now: Date;
}) {
  const {
    doctorName,
    doctorSlug,
    dateStr,
    schedule,
    bookedSlotTimes,
    activeBookingCount,
    now,
  } = params;

  const todayIST = getTodayIST(now);
  if (dateStr < todayIST) {
    return {
      doctorSlug,
      date: dateStr,
      timezone: "Asia/Kolkata" as const,
      isAvailableDay: false,
      unavailableReason: "Cannot book appointments in the past.",
      dailyBookingsCount: 0,
      maxDailyAppointments: schedule.maxDailyAppointments,
      slots: [] as AppointmentSlot[],
    };
  }

  if (schedule.leaveDates.includes(dateStr)) {
    return {
      doctorSlug,
      date: dateStr,
      timezone: "Asia/Kolkata" as const,
      isAvailableDay: false,
      unavailableReason: `${doctorName} is on scheduled leave on ${dateStr}.`,
      dailyBookingsCount: 0,
      maxDailyAppointments: schedule.maxDailyAppointments,
      slots: [] as AppointmentSlot[],
    };
  }

  const specialShifts = schedule.specialHoursByDate[dateStr];
  const dayOfWeek = getDayOfWeekIST(dateStr);

  if (!specialShifts && !schedule.workingDays.includes(dayOfWeek)) {
    return {
      doctorSlug,
      date: dateStr,
      timezone: "Asia/Kolkata" as const,
      isAvailableDay: false,
      unavailableReason: `${doctorName} does not hold regular OPD on this day.`,
      dailyBookingsCount: 0,
      maxDailyAppointments: schedule.maxDailyAppointments,
      slots: [] as AppointmentSlot[],
    };
  }

  const capReached = activeBookingCount >= schedule.maxDailyAppointments;
  const nowMinutesIST = getNowMinutesIST(now);
  const isToday = dateStr === todayIST;

  const shifts = specialShifts ?? schedule.shifts;
  const slots: AppointmentSlot[] = [];

  for (const shift of shifts) {
    const startMin = parseTimeToMinutes(shift.start);
    const endMin = parseTimeToMinutes(shift.end);

    for (
      let current = startMin;
      current + schedule.slotDurationMinutes <= endMin;
      current += schedule.slotDurationMinutes
    ) {
      const slotEnd = current + schedule.slotDurationMinutes;
      const inBreak = schedule.breaks.some((brk) => {
        const bStart = parseTimeToMinutes(brk.start);
        const bEnd = parseTimeToMinutes(brk.end);
        return current < bEnd && slotEnd > bStart;
      });

      if (inBreak) continue;

      const hhmm = formatMinutesToHHmm(current);
      const label = formatTime12Hour(hhmm);

      if (bookedSlotTimes.has(hhmm)) {
        slots.push({ time: hhmm, label, available: false, reason: "BOOKED" });
      } else if (isToday && current <= nowMinutesIST + 10) {
        slots.push({ time: hhmm, label, available: false, reason: "PAST" });
      } else if (capReached) {
        slots.push({ time: hhmm, label, available: false, reason: "DAILY_CAP" });
      } else {
        slots.push({ time: hhmm, label, available: true });
      }
    }
  }

  return {
    doctorSlug,
    date: dateStr,
    timezone: "Asia/Kolkata" as const,
    isAvailableDay: !capReached,
    unavailableReason: capReached
      ? "Maximum daily appointments reached for this date."
      : undefined,
    dailyBookingsCount: activeBookingCount,
    maxDailyAppointments: schedule.maxDailyAppointments,
    slots,
  };
}

function mapPrismaAppointment(row: {
  id: string;
  bookingCode: string;
  doctorId: string;
  appointmentDate: string;
  slotTime: string;
  slotLabel: string;
  consultationFeeSnapshot: Prisma.Decimal;
  patientName: string;
  patientPhone: string;
  patientEmail: string | null;
  patientAge: number;
  patientGender: "MALE" | "FEMALE" | "OTHER";
  reason: string | null;
  whatsappOptIn: boolean;
  status: AppointmentStatus;
  cancellationReason: string | null;
  createdAt: Date;
  updatedAt: Date;
  doctor: { slug: string; fullName: string };
  department: { slug: string; name: string };
}): AppointmentRecord {
  return {
    id: row.id,
    bookingCode: row.bookingCode,
    departmentSlug: row.department.slug,
    departmentName: row.department.name,
    doctorId: row.doctorId,
    doctorSlug: row.doctor.slug,
    doctorName: row.doctor.fullName,
    consultationFee: Number(row.consultationFeeSnapshot),
    appointmentDate: row.appointmentDate,
    slotTime: row.slotTime,
    slotLabel: row.slotLabel,
    patientName: row.patientName,
    patientPhone: row.patientPhone,
    patientEmail: row.patientEmail ?? undefined,
    patientAge: row.patientAge,
    patientGender: row.patientGender,
    reason: row.reason ?? undefined,
    whatsappOptIn: row.whatsappOptIn,
    status: row.status,
    cancellationReason: row.cancellationReason ?? undefined,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function getDoctorSchedule(
  doctorSlug: string
): Promise<DoctorScheduleConfig> {
  if (isDatabaseConfigured()) {
    const doc = await prisma.doctor.findFirst({
      where: { slug: doctorSlug, isActive: true },
      include: { schedule: true, leaves: true },
    });
    if (!doc || !doc.schedule) {
      throw new NotFoundError(`Schedule for "${doctorSlug}" is not configured.`);
    }
    return {
      doctorId: doc.id,
      doctorSlug: doc.slug,
      workingDays: doc.schedule.workingDays,
      shifts: doc.schedule.shiftsJson as unknown as TimeRange[],
      breaks: doc.schedule.breaksJson as unknown as TimeRange[],
      slotDurationMinutes: doc.schedule.slotDurationMinutes,
      maxDailyAppointments: doc.schedule.maxDailyAppointments,
      specialHoursByDate:
        (doc.schedule.specialHoursJson as unknown as Record<
          string,
          TimeRange[]
        >) ?? {},
      leaveDates: doc.leaves.map((l) => l.leaveDate).sort(),
      requiresManualApproval: doc.schedule.requiresManualApproval,
    };
  }

  getDoctorFromStoreOrThrow(doctorSlug);
  const schedule = getOperationsStore().schedules.get(doctorSlug);
  if (!schedule) {
    throw new NotFoundError(`Schedule for "${doctorSlug}" is not configured.`);
  }
  return schedule;
}

export async function updateDoctorSchedule(
  input: Omit<DoctorScheduleConfig, "doctorId" | "specialHoursByDate"> & {
    specialHoursByDate?: DoctorScheduleConfig["specialHoursByDate"];
  }
): Promise<DoctorScheduleConfig> {
  for (const shift of input.shifts) {
    if (parseTimeToMinutes(shift.end) <= parseTimeToMinutes(shift.start)) {
      throw new ValidationError("Shift closing time must be after opening time.");
    }
  }

  if (isDatabaseConfigured()) {
    const doc = await prisma.doctor.findFirst({
      where: { slug: input.doctorSlug, isActive: true },
      include: { schedule: true },
    });
    if (!doc) {
      throw new NotFoundError(`Doctor "${input.doctorSlug}" was not found.`);
    }

    const workingDays = [...new Set(input.workingDays)].sort((a, b) => a - b);
    const leaveDates = [...new Set(input.leaveDates)].sort();

    await prisma.$transaction(async (tx) => {
      await tx.doctorSchedule.upsert({
        where: { doctorId: doc.id },
        update: {
          workingDays,
          shiftsJson: input.shifts as unknown as Prisma.InputJsonValue,
          breaksJson: input.breaks as unknown as Prisma.InputJsonValue,
          slotDurationMinutes: input.slotDurationMinutes,
          maxDailyAppointments: input.maxDailyAppointments,
          ...(input.specialHoursByDate
            ? {
                specialHoursJson:
                  input.specialHoursByDate as unknown as Prisma.InputJsonValue,
              }
            : {}),
          requiresManualApproval: input.requiresManualApproval,
        },
        create: {
          doctorId: doc.id,
          workingDays,
          shiftsJson: input.shifts as unknown as Prisma.InputJsonValue,
          breaksJson: input.breaks as unknown as Prisma.InputJsonValue,
          slotDurationMinutes: input.slotDurationMinutes,
          maxDailyAppointments: input.maxDailyAppointments,
          specialHoursJson:
            (input.specialHoursByDate as unknown as Prisma.InputJsonValue) ??
            {},
          requiresManualApproval: input.requiresManualApproval,
        },
      });

      await tx.doctorLeave.deleteMany({ where: { doctorId: doc.id } });
      if (leaveDates.length > 0) {
        await tx.doctorLeave.createMany({
          data: leaveDates.map((leaveDate) => ({
            doctorId: doc.id,
            leaveDate,
          })),
        });
      }
    });

    return getDoctorSchedule(doc.slug);
  }

  const doctor = getDoctorFromStoreOrThrow(input.doctorSlug);
  const store = getOperationsStore();
  const existing = store.schedules.get(input.doctorSlug);

  const updated: DoctorScheduleConfig = {
    doctorId: doctor.id,
    doctorSlug: doctor.slug,
    workingDays: [...new Set(input.workingDays)].sort((a, b) => a - b),
    shifts: input.shifts,
    breaks: input.breaks,
    slotDurationMinutes: input.slotDurationMinutes,
    maxDailyAppointments: input.maxDailyAppointments,
    specialHoursByDate:
      input.specialHoursByDate ?? existing?.specialHoursByDate ?? {},
    leaveDates: [...new Set(input.leaveDates)].sort(),
    requiresManualApproval: input.requiresManualApproval,
  };

  store.schedules.set(doctor.slug, updated);
  return updated;
}

export async function getAvailableSlots(
  doctorSlug: string,
  dateStr: string,
  now: Date = new Date()
) {
  if (isDatabaseConfigured()) {
    const doc = await prisma.doctor.findFirst({
      where: { slug: doctorSlug, isActive: true },
    });
    if (!doc) {
      throw new NotFoundError(`Doctor "${doctorSlug}" was not found.`);
    }
    const schedule = await getDoctorSchedule(doctorSlug);
    const activeBookings = await prisma.appointment.findMany({
      where: {
        doctorId: doc.id,
        appointmentDate: dateStr,
        status: { in: ACTIVE_BOOKING_STATUSES },
      },
      select: { slotTime: true },
    });

    return computeDoctorSlots({
      doctorName: doc.fullName,
      doctorSlug,
      dateStr,
      schedule,
      bookedSlotTimes: new Set(activeBookings.map((b) => b.slotTime)),
      activeBookingCount: activeBookings.length,
      now,
    });
  }

  const doctor = getDoctorFromStoreOrThrow(doctorSlug);
  const schedule = await getDoctorSchedule(doctorSlug);
  const store = getOperationsStore();

  const activeBookings = Array.from(store.appointments.values()).filter(
    (apt) =>
      apt.doctorId === doctor.id &&
      apt.appointmentDate === dateStr &&
      ACTIVE_BOOKING_STATUSES.includes(apt.status)
  );

  return computeDoctorSlots({
    doctorName: doctor.fullName,
    doctorSlug,
    dateStr,
    schedule,
    bookedSlotTimes: new Set(activeBookings.map((apt) => apt.slotTime)),
    activeBookingCount: activeBookings.length,
    now,
  });
}

export interface BookAppointmentInput {
  patientId?: string;
  doctorSlug: string;
  appointmentDate: string;
  slotTime: string;
  patientName: string;
  patientPhone: string;
  patientEmail?: string;
  patientAge: number;
  patientGender: "MALE" | "FEMALE" | "OTHER";
  reason?: string;
  whatsappOptIn?: boolean;
}

export async function bookAppointment(
  input: BookAppointmentInput,
  now: Date = new Date()
): Promise<AppointmentRecord> {
  if (isDatabaseConfigured()) {
    const doctor = await prisma.doctor.findFirst({
      where: { slug: input.doctorSlug, isActive: true },
      include: { department: true },
    });
    if (!doctor) {
      throw new NotFoundError(`Doctor "${input.doctorSlug}" was not found.`);
    }

    const schedule = await getDoctorSchedule(input.doctorSlug);
    const slotReport = await getAvailableSlots(
      input.doctorSlug,
      input.appointmentDate,
      now
    );

    const matchingSlot = slotReport.slots.find((s) => s.time === input.slotTime);
    if (!matchingSlot) {
      throw new ValidationError(
        `Time slot ${input.slotTime} is not part of ${doctor.fullName}'s schedule on ${input.appointmentDate}.`
      );
    }
    if (!matchingSlot.available) {
      if (matchingSlot.reason === "BOOKED") {
        throw new ConflictError(
          `Slot ${matchingSlot.label} on ${input.appointmentDate} was just booked by another patient.`
        );
      }
      if (matchingSlot.reason === "DAILY_CAP") {
        throw new PolicyError(
          `Daily appointment limit (${schedule.maxDailyAppointments}) reached for ${input.appointmentDate}.`
        );
      }
      throw new ValidationError(
        `Slot ${matchingSlot.label} on ${input.appointmentDate} is unavailable.`
      );
    }

    const bookingCode = `APT-${Date.now().toString().slice(-6)}`;
    const activeSlotKey = buildActiveSlotKey(
      doctor.id,
      input.appointmentDate,
      input.slotTime
    );

    let createdRecord: AppointmentRecord;
    try {
      const row = await prisma.$transaction(async (tx) => {
        const patient = await tx.patient.upsert({
          where: { phone: input.patientPhone },
          update: {
            fullName: input.patientName,
            ...(input.patientEmail ? { email: input.patientEmail } : {}),
            age: input.patientAge,
            gender: input.patientGender,
          },
          create: {
            fullName: input.patientName,
            phone: input.patientPhone,
            email: input.patientEmail || null,
            age: input.patientAge,
            gender: input.patientGender,
          },
        });

        return tx.appointment.create({
          data: {
            bookingCode,
            doctorId: doctor.id,
            departmentId: doctor.departmentId,
            patientId: input.patientId ?? patient.id,
            appointmentDate: input.appointmentDate,
            slotTime: input.slotTime,
            slotLabel: matchingSlot.label,
            consultationFeeSnapshot: doctor.consultationFee,
            patientName: input.patientName,
            patientPhone: input.patientPhone,
            patientEmail: input.patientEmail || null,
            patientAge: input.patientAge,
            patientGender: input.patientGender,
            reason: input.reason || null,
            whatsappOptIn: input.whatsappOptIn ?? true,
            status: schedule.requiresManualApproval ? "PENDING" : "CONFIRMED",
            activeSlotKey,
          },
          include: { doctor: true, department: true },
        });
      });

      createdRecord = mapPrismaAppointment(row);
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2002"
      ) {
        throw new ConflictError(
          `Slot ${matchingSlot.label} on ${input.appointmentDate} was just booked by another patient.`
        );
      }
      throw err;
    }

    try {
      await upsertNotificationConsent({
        phone: createdRecord.patientPhone,
        email: createdRecord.patientEmail,
        whatsappOptIn: createdRecord.whatsappOptIn,
      });
      await notifyAppointmentEvent(createdRecord, "CONFIRMATION");
    } catch {
      // Non-blocking notification
    }

    return createdRecord;
  }

  const doctor = getDoctorFromStoreOrThrow(input.doctorSlug);
  const schedule = await getDoctorSchedule(input.doctorSlug);
  const store = getOperationsStore();

  const slotReport = await getAvailableSlots(
    input.doctorSlug,
    input.appointmentDate,
    now
  );

  const matchingSlot = slotReport.slots.find((s) => s.time === input.slotTime);
  if (!matchingSlot) {
    throw new ValidationError(
      `Time slot ${input.slotTime} is not part of ${doctor.fullName}'s schedule on ${input.appointmentDate}.`
    );
  }

  if (!matchingSlot.available) {
    if (matchingSlot.reason === "BOOKED") {
      throw new ConflictError(
        `Slot ${matchingSlot.label} on ${input.appointmentDate} was just booked by another patient. Please pick another slot.`
      );
    }
    if (matchingSlot.reason === "DAILY_CAP") {
      throw new PolicyError(
        `Daily appointment limit (${schedule.maxDailyAppointments}) reached for ${input.appointmentDate}.`
      );
    }
    throw new ValidationError(
      `Slot ${matchingSlot.label} on ${input.appointmentDate} is no longer available.`
    );
  }

  const duplicate = Array.from(store.appointments.values()).find(
    (apt) =>
      apt.doctorId === doctor.id &&
      apt.appointmentDate === input.appointmentDate &&
      apt.slotTime === input.slotTime &&
      ACTIVE_BOOKING_STATUSES.includes(apt.status)
  );
  if (duplicate) {
    throw new ConflictError(
      `Duplicate booking prevented for ${doctor.fullName} at ${matchingSlot.label}.`
    );
  }

  const nowIso = now.toISOString();
  const id = nextSequenceId("apt");
  const bookingCode = `APT-${id.split("-")[1]}`;

  const record: AppointmentRecord = {
    id,
    bookingCode,
    departmentSlug: doctor.departmentSlug,
    departmentName: doctor.departmentName,
    doctorId: doctor.id,
    doctorSlug: doctor.slug,
    doctorName: doctor.fullName,
    consultationFee: doctor.consultationFee,
    appointmentDate: input.appointmentDate,
    slotTime: input.slotTime,
    slotLabel: matchingSlot.label,
    patientName: input.patientName,
    patientPhone: input.patientPhone,
    patientEmail: input.patientEmail || undefined,
    patientAge: input.patientAge,
    patientGender: input.patientGender,
    reason: input.reason || undefined,
    whatsappOptIn: input.whatsappOptIn ?? true,
    status: schedule.requiresManualApproval ? "PENDING" : "CONFIRMED",
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  store.appointments.set(record.id, record);

  try {
    await upsertNotificationConsent({
      phone: record.patientPhone,
      email: record.patientEmail,
      whatsappOptIn: record.whatsappOptIn,
    });
    await notifyAppointmentEvent(record, "CONFIRMATION");
  } catch {
    // Non-blocking notification
  }

  return record;
}

export async function cancelAppointment(
  appointmentId: string,
  options?: { reason?: string; bypassPolicy?: boolean; now?: Date }
): Promise<AppointmentRecord> {
  const now = options?.now ?? new Date();

  if (isDatabaseConfigured()) {
    const existing = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: { doctor: true, department: true },
    });
    if (!existing) throw new NotFoundError("Appointment not found.");
    if (existing.status === "CANCELLED") {
      throw new PolicyError("Appointment is already cancelled.");
    }
    if (existing.status === "COMPLETED" || existing.status === "NO_SHOW") {
      throw new PolicyError(
        `Cannot cancel an appointment marked as ${existing.status}.`
      );
    }

    const setting = await prisma.clinicSetting.findUnique({
      where: { id: "default" },
      select: { cancellationPolicyHours: true },
    });
    const policyHours = setting?.cancellationPolicyHours ?? 4;
    const hoursRemaining = hoursUntilSlotIST(
      existing.appointmentDate,
      existing.slotTime,
      now
    );

    if (!options?.bypassPolicy && hoursRemaining < policyHours) {
      throw new PolicyError(
        `Online cancellation is permitted at least ${policyHours} hours before the appointment slot.`
      );
    }

    const updated = await prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        status: "CANCELLED",
        activeSlotKey: null, // Releases DB uniqueness constraint immediately
        cancellationReason: options?.reason || "Cancelled by request",
      },
      include: { doctor: true, department: true },
    });

    const mapped = mapPrismaAppointment(updated);
    try {
      await notifyAppointmentEvent(mapped, "CANCELLATION");
    } catch {
      // Non-blocking
    }
    return mapped;
  }

  const store = getOperationsStore();
  const existing = store.appointments.get(appointmentId);
  if (!existing) throw new NotFoundError("Appointment not found.");
  if (existing.status === "CANCELLED") {
    throw new PolicyError("Appointment is already cancelled.");
  }
  if (existing.status === "COMPLETED" || existing.status === "NO_SHOW") {
    throw new PolicyError(
      `Cannot cancel an appointment marked as ${existing.status}.`
    );
  }

  const policyHours = store.clinicSettings.cancellationPolicyHours;
  const hoursRemaining = hoursUntilSlotIST(
    existing.appointmentDate,
    existing.slotTime,
    now
  );

  if (!options?.bypassPolicy && hoursRemaining < policyHours) {
    throw new PolicyError(
      `Online cancellation is permitted at least ${policyHours} hours before the appointment slot. Please call clinic reception.`
    );
  }

  const updated: AppointmentRecord = {
    ...existing,
    status: "CANCELLED",
    cancellationReason: options?.reason || "Cancelled by request",
    updatedAt: now.toISOString(),
  };

  store.appointments.set(updated.id, updated);

  try {
    await notifyAppointmentEvent(updated, "CANCELLATION");
  } catch {
    // Non-blocking notification
  }

  return updated;
}

export async function rescheduleAppointment(
  appointmentId: string,
  newDate: string,
  newSlotTime: string,
  now: Date = new Date()
): Promise<AppointmentRecord> {
  if (isDatabaseConfigured()) {
    const existing = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: { doctor: true, department: true },
    });
    if (!existing) throw new NotFoundError("Appointment not found.");
    if (!ACTIVE_BOOKING_STATUSES.includes(existing.status)) {
      throw new PolicyError(
        "Only pending or confirmed appointments can be rescheduled."
      );
    }

    const slotReport = await getAvailableSlots(
      existing.doctor.slug,
      newDate,
      now
    );
    const targetSlot = slotReport.slots.find((s) => s.time === newSlotTime);
    if (!targetSlot) {
      throw new ValidationError("Selected reschedule time slot is invalid.");
    }
    if (!targetSlot.available) {
      throw new ConflictError(
        `Target slot ${targetSlot.label} on ${newDate} is unavailable.`
      );
    }

    try {
      const updated = await prisma.appointment.update({
        where: { id: appointmentId },
        data: {
          appointmentDate: newDate,
          slotTime: newSlotTime,
          slotLabel: targetSlot.label,
          activeSlotKey: buildActiveSlotKey(
            existing.doctorId,
            newDate,
            newSlotTime
          ),
        },
        include: { doctor: true, department: true },
      });
      return mapPrismaAppointment(updated);
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2002"
      ) {
        throw new ConflictError(
          `Target slot ${targetSlot.label} on ${newDate} is unavailable.`
        );
      }
      throw err;
    }
  }

  const store = getOperationsStore();
  const existing = store.appointments.get(appointmentId);
  if (!existing) throw new NotFoundError("Appointment not found.");

  if (!ACTIVE_BOOKING_STATUSES.includes(existing.status)) {
    throw new PolicyError("Only pending or confirmed appointments can be rescheduled.");
  }

  const slotReport = await getAvailableSlots(existing.doctorSlug, newDate, now);
  const targetSlot = slotReport.slots.find((s) => s.time === newSlotTime);

  if (!targetSlot) {
    throw new ValidationError("Selected reschedule time slot is invalid.");
  }
  if (!targetSlot.available) {
    throw new ConflictError(
      `Target slot ${targetSlot.label} on ${newDate} is unavailable.`
    );
  }

  const updated: AppointmentRecord = {
    ...existing,
    appointmentDate: newDate,
    slotTime: newSlotTime,
    slotLabel: targetSlot.label,
    updatedAt: now.toISOString(),
  };

  store.appointments.set(updated.id, updated);
  return updated;
}

export async function updateAppointmentStatus(
  appointmentId: string,
  status: Exclude<AppointmentStatus, "CANCELLED">
): Promise<AppointmentRecord> {
  if (isDatabaseConfigured()) {
    const existing = await prisma.appointment.findUnique({
      where: { id: appointmentId },
    });
    if (!existing) throw new NotFoundError("Appointment not found.");
    if (existing.status === "CANCELLED") {
      throw new PolicyError("Cancelled appointments cannot be reopened directly.");
    }
    const updated = await prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        status,
        ...(status === "COMPLETED" || status === "NO_SHOW"
          ? { activeSlotKey: null }
          : {}),
      },
      include: { doctor: true, department: true },
    });
    return mapPrismaAppointment(updated);
  }

  const store = getOperationsStore();
  const existing = store.appointments.get(appointmentId);
  if (!existing) throw new NotFoundError("Appointment not found.");
  if (existing.status === "CANCELLED") {
    throw new PolicyError("Cancelled appointments cannot be reopened directly.");
  }

  const updated: AppointmentRecord = {
    ...existing,
    status,
    updatedAt: new Date().toISOString(),
  };
  store.appointments.set(updated.id, updated);
  return updated;
}

export async function listAppointments(filters?: {
  doctorSlug?: string;
  departmentSlug?: string;
  date?: string;
  patientId?: string;
  phone?: string;
  email?: string;
  query?: string;
}): Promise<AppointmentRecord[]> {
  if (isDatabaseConfigured()) {
    const q = filters?.query?.trim();
    const ownershipConditions: Prisma.AppointmentWhereInput[] = [];
    if (filters?.patientId) ownershipConditions.push({ patientId: filters.patientId });
    if (filters?.phone) ownershipConditions.push({ patientPhone: filters.phone });
    if (filters?.email) {
      ownershipConditions.push({
        patientEmail: { equals: filters.email, mode: "insensitive" },
      });
    }

    const rows = await prisma.appointment.findMany({
      where: {
        ...(filters?.doctorSlug ? { doctor: { slug: filters.doctorSlug } } : {}),
        ...(filters?.departmentSlug
          ? { department: { slug: filters.departmentSlug } }
          : {}),
        ...(filters?.date ? { appointmentDate: filters.date } : {}),
        ...(ownershipConditions.length > 0 ? { OR: ownershipConditions } : {}),
        ...(q
          ? {
              AND: [
                {
                  OR: [
                    { bookingCode: { contains: q, mode: "insensitive" } },
                    { patientName: { contains: q, mode: "insensitive" } },
                    { patientPhone: { contains: q, mode: "insensitive" } },
                    { doctor: { fullName: { contains: q, mode: "insensitive" } } },
                  ],
                },
              ],
            }
          : {}),
      },
      include: { doctor: true, department: true },
      orderBy: [{ appointmentDate: "desc" }, { slotTime: "desc" }],
    });
    return rows.map(mapPrismaAppointment);
  }

  const store = getOperationsStore();
  const q = filters?.query?.trim().toLowerCase() ?? "";

  return Array.from(store.appointments.values())
    .filter((apt) => {
      if (filters?.doctorSlug && apt.doctorSlug !== filters.doctorSlug) {
        return false;
      }
      if (
        filters?.departmentSlug &&
        apt.departmentSlug !== filters.departmentSlug
      ) {
        return false;
      }
      if (filters?.date && apt.appointmentDate !== filters.date) {
        return false;
      }
      if (filters?.phone || filters?.email) {
        const matchesPhone = Boolean(
          filters?.phone && apt.patientPhone === filters.phone
        );
        const matchesEmail = Boolean(
          filters?.email &&
            apt.patientEmail?.toLowerCase() === filters.email.toLowerCase()
        );
        if (!matchesPhone && !matchesEmail) return false;
      }
      if (q) {
        const text = `${apt.bookingCode} ${apt.patientName} ${apt.patientPhone} ${apt.doctorName} ${apt.departmentName}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) =>
      `${b.appointmentDate} ${b.slotTime}`.localeCompare(
        `${a.appointmentDate} ${a.slotTime}`
      )
    );
}

export async function getAppointmentStats(now: Date = new Date()) {
  const today = getTodayIST(now);
  const all = await listAppointments();

  return {
    total: all.length,
    todayCount: all.filter(
      (a) =>
        a.appointmentDate === today && ACTIVE_BOOKING_STATUSES.includes(a.status)
    ).length,
    upcomingCount: all.filter(
      (a) =>
        a.appointmentDate >= today && ACTIVE_BOOKING_STATUSES.includes(a.status)
    ).length,
    completedCount: all.filter((a) => a.status === "COMPLETED").length,
    cancelledCount: all.filter((a) => a.status === "CANCELLED").length,
  };
}

export async function editAppointment(
  appointmentId: string,
  updates: {
    patientName: string;
    patientPhone: string;
    patientEmail?: string;
    patientAge: number;
    patientGender: "MALE" | "FEMALE" | "OTHER";
    reason?: string;
    status: AppointmentStatus;
  }
): Promise<AppointmentRecord> {
  const releaseSlot =
    updates.status === "CANCELLED" ||
    updates.status === "COMPLETED" ||
    updates.status === "NO_SHOW";

  if (isDatabaseConfigured()) {
    const existing = await prisma.appointment.findUnique({
      where: { id: appointmentId },
    });
    if (!existing) throw new NotFoundError("Appointment not found.");

    const nextActiveSlotKey = releaseSlot
      ? null
      : buildActiveSlotKey(
          existing.doctorId,
          existing.appointmentDate,
          existing.slotTime
        );

    const updated = await prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        patientName: updates.patientName,
        patientPhone: updates.patientPhone,
        patientEmail: updates.patientEmail?.trim() || null,
        patientAge: updates.patientAge,
        patientGender: updates.patientGender,
        reason: updates.reason?.trim() || null,
        status: updates.status,
        activeSlotKey: nextActiveSlotKey,
      },
      include: { doctor: true, department: true },
    });
    return mapPrismaAppointment(updated);
  }

  const store = getOperationsStore();
  const existing = store.appointments.get(appointmentId);
  if (!existing) throw new NotFoundError("Appointment not found.");

  const updated: AppointmentRecord = {
    ...existing,
    patientName: updates.patientName,
    patientPhone: updates.patientPhone,
    patientEmail: updates.patientEmail?.trim() || undefined,
    patientAge: updates.patientAge,
    patientGender: updates.patientGender,
    reason: updates.reason?.trim() || undefined,
    status: updates.status,
    updatedAt: new Date().toISOString(),
  };
  store.appointments.set(updated.id, updated);
  return updated;
}

export async function deleteAppointment(appointmentId: string): Promise<void> {
  if (isDatabaseConfigured()) {
    const existing = await prisma.appointment.findUnique({
      where: { id: appointmentId },
    });
    if (!existing) throw new NotFoundError("Appointment not found.");
    await prisma.appointment.delete({ where: { id: appointmentId } });
    return;
  }

  const store = getOperationsStore();
  if (!store.appointments.has(appointmentId)) {
    throw new NotFoundError("Appointment not found.");
  }
  store.appointments.delete(appointmentId);
}
