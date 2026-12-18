import { z } from "zod";

export const upsertDepartmentSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Department name is required."),
  shortDescription: z
    .string()
    .trim()
    .min(10, "Short description must be at least 10 characters."),
  description: z
    .string()
    .trim()
    .min(15, "Description must be at least 15 characters."),
  iconName: z
    .enum([
      "Stethoscope",
      "HeartPulse",
      "Bone",
      "Sparkles",
      "Baby",
      "Activity",
      "Ear",
    ])
    .default("Stethoscope"),
  highlights: z.array(z.string().trim().min(1)).default([]),
  isActive: z.boolean().default(true),
});

export const upsertDoctorSchema = z.object({
  id: z.string().optional(),
  fullName: z.string().trim().min(3, "Doctor full name is required."),
  qualification: z.string().trim().min(2, "Qualification is required."),
  specialization: z.string().trim().min(2, "Specialization is required."),
  departmentSlug: z.string().trim().min(1, "Department is required."),
  experienceYears: z.coerce.number().int().min(0).max(70),
  consultationFee: z.coerce.number().min(0).max(50000),
  biography: z.string().trim().min(15, "Biography is required."),
  availableDays: z.array(z.string().trim().min(1)).min(1),
  workingHoursLabel: z.string().trim().min(3),
  slotDurationMinutes: z.coerce.number().int().min(10).max(60).default(15),
  breakTimeLabel: z.string().trim().default("1:00 PM - 1:15 PM"),
  languages: z.array(z.string().trim().min(1)).default(["English", "Hindi"]),
  imageUrl: z.string().trim().default("/images/doctors/dr-rahul-sharma.svg"),
  isFeatured: z.boolean().default(true),
  isActive: z.boolean().default(true),
});

export const upsertDiagnosticServiceSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Service name is required."),
  category: z.enum(["X_RAY", "BLOOD_TEST"]),
  price: z.coerce.number().positive(),
  discountedPrice: z.coerce.number().positive().optional(),
  shortDescription: z.string().trim().min(8),
  description: z.string().trim().min(10),
  preparationInstructions: z.string().trim().min(4),
  reportTurnaround: z.string().trim().min(3),
  operatingHours: z.string().trim().min(3),
  isActive: z.boolean().default(true),
});

export const createMedicineCategorySchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Category name is required."),
  description: z.string().trim().min(4),
});

export const updateMedicineCategorySchema = z.object({
  id: z.string().trim().min(1, "Category ID is required."),
  name: z.string().trim().min(2, "Category name is required."),
  description: z.string().trim().min(4, "Description must be at least 4 characters."),
});

export const upsertMedicineSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Medicine name is required."),
  brand: z.string().trim().min(2, "Brand is required."),
  categorySlug: z.string().trim().min(1, "Category is required."),
  composition: z.string().trim().min(2),
  description: z.string().trim().min(8),
  packSize: z.string().trim().min(2),
  price: z.coerce.number().positive(),
  discountedPrice: z.coerce.number().positive().optional(),
  sku: z.string().trim().min(2),
  prescriptionRequired: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export const createStaffSchema = z.object({
  fullName: z.string().trim().min(2),
  email: z.string().trim().email(),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/),
  role: z.enum(["ADMIN", "STAFF", "DOCTOR"]),
  departmentName: z.string().trim().optional(),
});

export const updateStaffSchema = z.object({
  id: z.string().trim().min(1, "Staff ID is required."),
  fullName: z.string().trim().min(2, "Full name is required.").optional(),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number.")
    .optional(),
  role: z.enum(["ADMIN", "STAFF", "DOCTOR"]).optional(),
  isActive: z.boolean().optional(),
});

export const updatePatientSchema = z.object({
  originalPhone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Valid original phone number is required."),
  fullName: z.string().trim().min(2, "Patient full name is required."),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
  email: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .optional()
    .or(z.literal("")),
});

export const updateClinicSettingsSchema = z.object({
  clinicName: z.string().trim().min(2),
  tagline: z.string().trim().min(4),
  phone: z.string().trim().min(6),
  emergencyPhone: z.string().trim().min(6),
  whatsappNumber: z.string().trim().min(6),
  email: z.string().trim().email(),
  address: z.string().trim().min(5),
  city: z.string().trim().min(2),
  state: z.string().trim().min(2),
  pincode: z.string().trim().regex(/^\d{6}$/),
  mapEmbedUrl: z.string().trim().url(),
  mapDirectionsUrl: z.string().trim().url(),
  deliveryCharge: z.coerce.number().min(0),
  freeDeliveryThreshold: z.coerce.number().min(0),
  serviceablePincodes: z
    .array(z.string().trim().regex(/^\d{6}$/))
    .min(1, "At least one serviceable PIN code is required."),
  cancellationPolicyHours: z.coerce.number().int().min(0).max(72),
});
