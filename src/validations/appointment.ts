import { z } from "zod";

export const dateStringSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format.");

export const timeStringSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Time must be in HH:mm 24-hour format.");

export const createAppointmentSchema = z.object({
  doctorSlug: z.string().trim().min(1, "Please select a doctor."),
  appointmentDate: dateStringSchema,
  slotTime: timeStringSchema,
  patientName: z.string().trim().min(2, "Patient full name is required."),
  patientPhone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
  patientEmail: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .optional()
    .or(z.literal("")),
  patientAge: z.coerce
    .number()
    .int()
    .min(0, "Age must be 0 or higher.")
    .max(120, "Enter a valid age."),
  patientGender: z.enum(["MALE", "FEMALE", "OTHER"]),
  reason: z
    .string()
    .trim()
    .max(400, "Reason must be under 400 characters.")
    .optional()
    .or(z.literal("")),
  whatsappOptIn: z.boolean().default(true),
  isManualWalkIn: z.boolean().optional(),
});

export const updateAppointmentActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("CANCEL"),
    reason: z.string().trim().max(300).optional(),
    bypassPolicy: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("STATUS"),
    status: z.enum(["PENDING", "CONFIRMED", "COMPLETED", "NO_SHOW"]),
  }),
  z.object({
    action: z.literal("RESCHEDULE"),
    appointmentDate: dateStringSchema,
    slotTime: timeStringSchema,
  }),
  z.object({
    action: z.literal("EDIT"),
    patientName: z.string().trim().min(2, "Patient full name is required."),
    patientPhone: z
      .string()
      .trim()
      .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
    patientEmail: z
      .string()
      .trim()
      .email("Enter a valid email address.")
      .optional()
      .or(z.literal("")),
    patientAge: z.coerce.number().int().min(0).max(120),
    patientGender: z.enum(["MALE", "FEMALE", "OTHER"]),
    reason: z.string().trim().max(400).optional().or(z.literal("")),
    status: z.enum(["PENDING", "CONFIRMED", "COMPLETED", "NO_SHOW", "CANCELLED"]),
  }),
]);

export const updateDoctorScheduleSchema = z.object({
  doctorSlug: z.string().trim().min(1),
  workingDays: z.array(z.number().int().min(0).max(6)).min(1),
  shifts: z
    .array(
      z.object({
        start: timeStringSchema,
        end: timeStringSchema,
      })
    )
    .min(1),
  breaks: z.array(
    z.object({
      start: timeStringSchema,
      end: timeStringSchema,
    })
  ),
  slotDurationMinutes: z.coerce.number().int().min(10).max(60),
  maxDailyAppointments: z.coerce.number().int().min(1).max(100),
  leaveDates: z.array(dateStringSchema),
  requiresManualApproval: z.boolean(),
});
