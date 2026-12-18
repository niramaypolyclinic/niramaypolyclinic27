import { z } from "zod";
import { dateStringSchema, timeStringSchema } from "@/validations/appointment";

export const createDiagnosticBookingSchema = z.object({
  serviceSlug: z.string().trim().min(1, "Please select a diagnostic test."),
  bookingDate: dateStringSchema,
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
  patientAge: z.coerce.number().int().min(0).max(120),
  patientGender: z.enum(["MALE", "FEMALE", "OTHER"]),
  notes: z.string().trim().max(400).optional().or(z.literal("")),
});

export const updateDiagnosticBookingSchema = z.object({
  status: z.enum([
    "PENDING",
    "CONFIRMED",
    "SAMPLE_COLLECTED",
    "COMPLETED",
    "CANCELLED",
  ]),
  patientName: z.string().trim().min(2).optional(),
  patientPhone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number.")
    .optional(),
  patientEmail: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .optional()
    .or(z.literal("")),
  bookingDate: dateStringSchema.optional(),
  slotTime: timeStringSchema.optional(),
  notes: z.string().trim().max(400).optional().or(z.literal("")),
});
