import { ConflictError, NotFoundError, PolicyError, ValidationError } from "@/lib/errors";
import { getOperationsStore, nextSequenceId } from "@/lib/operations-store";
import {
  notifyAppointmentEvent,
  upsertNotificationConsent,
} from "@/services/notification.service";
import {
  formatMinutesToHHmm,
  formatTime12Hour,
  getDayOfWeekIST,
  getNowMinutesIST,
  getTodayIST,
  hoursUntilSlotIST,
  parseTimeToMinutes,
} from "@/lib/timezone";
import type {
  AppointmentRecord,
  AppointmentSlot,
  AppointmentStatus,
  DoctorScheduleConfig,
} from "@/types/operations";

const ACTIVE_BOOKING_STATUSES: AppointmentStatus[] = ["PENDING", "CONFIRMED"];

function getDoctorOrThrow(doctorSlug: string) {
  const doctor = Array.from(getOperationsStore().doctors.values()).find(
    (doc) => doc.isActive && doc.slug === doctorSlug
  );
  if (!doctor) {
    throw new NotFoundError(`Doctor "${doctorSlug}" was not found.`);
  }
  return doctor;
}

export async function getDoctorSchedule(
  doctorSlug: string
): Promise<DoctorScheduleConfig> {
  getDoctorOrThrow(doctorSlug);
  const store = getOperationsStore();
  const schedule = store.schedules.get(doctorSlug);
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
  const doctor = getDoctorOrThrow(input.doctorSlug);
  const store = getOperationsStore();
  const existing = store.schedules.get(input.doctorSlug);

  for (const shift of input.shifts) {
    if (parseTimeToMinutes(shift.end) <= parseTimeToMinutes(shift.start)) {
      throw new ValidationError("Shift closing time must be after opening time.");
    }
  }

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
): Promise<{
  doctorSlug: string;
  date: string;
  timezone: "Asia/Kolkata";
  isAvailableDay: boolean;
  unavailableReason?: string;
  dailyBookingsCount: number;
  maxDailyAppointments: number;
  slots: AppointmentSlot[];
}> {
  const doctor = getDoctorOrThrow(doctorSlug);
  const schedule = await getDoctorSchedule(doctorSlug);
  const store = getOperationsStore();

  const todayIST = getTodayIST(now);
  if (dateStr < todayIST) {
    return {
      doctorSlug,
      date: dateStr,
      timezone: "Asia/Kolkata",
      isAvailableDay: false,
      unavailableReason: "Cannot book appointments in the past.",
      dailyBookingsCount: 0,
      maxDailyAppointments: schedule.maxDailyAppointments,
      slots: [],
    };
  }

  if (schedule.leaveDates.includes(dateStr)) {
    return {
      doctorSlug,
      date: dateStr,
      timezone: "Asia/Kolkata",
      isAvailableDay: false,
      unavailableReason: `${doctor.fullName} is on scheduled leave on ${dateStr}.`,
      dailyBookingsCount: 0,
      maxDailyAppointments: schedule.maxDailyAppointments,
      slots: [],
    };
  }

  const specialShifts = schedule.specialHoursByDate[dateStr];
  const dayOfWeek = getDayOfWeekIST(dateStr);

  if (!specialShifts && !schedule.workingDays.includes(dayOfWeek)) {
    return {
      doctorSlug,
      date: dateStr,
      timezone: "Asia/Kolkata",
      isAvailableDay: false,
      unavailableReason: `${doctor.fullName} does not hold regular OPD on this day.`,
      dailyBookingsCount: 0,
      maxDailyAppointments: schedule.maxDailyAppointments,
      slots: [],
    };
  }

  const activeBookings = Array.from(store.appointments.values()).filter(
    (apt) =>
      apt.doctorId === doctor.id &&
      apt.appointmentDate === dateStr &&
      ACTIVE_BOOKING_STATUSES.includes(apt.status)
  );

  const bookedTimes = new Set(activeBookings.map((apt) => apt.slotTime));
  const capReached = activeBookings.length >= schedule.maxDailyAppointments;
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

      if (inBreak) {
        continue;
      }

      const hhmm = formatMinutesToHHmm(current);
      const label = formatTime12Hour(hhmm);

      if (bookedTimes.has(hhmm)) {
        slots.push({ time: hhmm, label, available: false, reason: "BOOKED" });
      } else if (isToday && current <= nowMinutesIST + 10) {
        slots.push({ time: hhmm, label, available: false, reason: "PAST" });
      } else if (capReached) {
        slots.push({
          time: hhmm,
          label,
          available: false,
          reason: "DAILY_CAP",
        });
      } else {
        slots.push({ time: hhmm, label, available: true });
      }
    }
  }

  return {
    doctorSlug,
    date: dateStr,
    timezone: "Asia/Kolkata",
    isAvailableDay: !capReached,
    unavailableReason: capReached
      ? "Maximum daily appointments reached for this date."
      : undefined,
    dailyBookingsCount: activeBookings.length,
    maxDailyAppointments: schedule.maxDailyAppointments,
    slots,
  };
}

export interface BookAppointmentInput {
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
  const doctor = getDoctorOrThrow(input.doctorSlug);
  const schedule = await getDoctorSchedule(input.doctorSlug);
  const store = getOperationsStore();

  // Atomic check inside single JS event loop turn; maps to Prisma $transaction + unique constraint in Phase 2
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

  // Secondary uniqueness guard mirroring DB constraint (doctorId, appointmentDate, slotTime) for active statuses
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
    // Non-blocking: booking remains committed even if notification provider fails
  }

  return record;
}

export async function cancelAppointment(
  appointmentId: string,
  options?: { reason?: string; bypassPolicy?: boolean; now?: Date }
): Promise<AppointmentRecord> {
  const store = getOperationsStore();
  const existing = store.appointments.get(appointmentId);
  if (!existing) {
    throw new NotFoundError("Appointment not found.");
  }

  if (existing.status === "CANCELLED") {
    throw new PolicyError("Appointment is already cancelled.");
  }
  if (existing.status === "COMPLETED" || existing.status === "NO_SHOW") {
    throw new PolicyError(
      `Cannot cancel an appointment marked as ${existing.status}.`
    );
  }

  const now = options?.now ?? new Date();
  const policyHours = getOperationsStore().clinicSettings.cancellationPolicyHours;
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
  const store = getOperationsStore();
  const existing = store.appointments.get(appointmentId);
  if (!existing) {
    throw new NotFoundError("Appointment not found.");
  }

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

  try {
    await notifyAppointmentEvent(updated, "CANCELLATION");
  } catch {
    // Non-blocking notification
  }

  return updated;
}

export async function updateAppointmentStatus(
  appointmentId: string,
  status: Exclude<AppointmentStatus, "CANCELLED">
): Promise<AppointmentRecord> {
  const store = getOperationsStore();
  const existing = store.appointments.get(appointmentId);
  if (!existing) {
    throw new NotFoundError("Appointment not found.");
  }
  if (existing.status === "CANCELLED") {
    throw new PolicyError("Cancelled appointments cannot be reopened directly.");
  }

  const updated: AppointmentRecord = {
    ...existing,
    status,
    updatedAt: new Date().toISOString(),
  };
  store.appointments.set(updated.id, updated);

  try {
    await notifyAppointmentEvent(updated, "CANCELLATION");
  } catch {
    // Non-blocking notification
  }

  return updated;
}

export async function listAppointments(filters?: {
  doctorSlug?: string;
  departmentSlug?: string;
  date?: string;
  phone?: string;
  query?: string;
}): Promise<AppointmentRecord[]> {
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
      if (filters?.phone && apt.patientPhone !== filters.phone) {
        return false;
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
  const store = getOperationsStore();
  const today = getTodayIST(now);
  const all = Array.from(store.appointments.values());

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
