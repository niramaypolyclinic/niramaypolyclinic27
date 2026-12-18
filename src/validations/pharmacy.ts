import { z } from "zod";
import { dateStringSchema } from "@/validations/appointment";

export const ALLOWED_PRESCRIPTION_EXTENSIONS = ["jpg", "jpeg", "png", "pdf"];
export const MAX_PRESCRIPTION_BYTES = 5 * 1024 * 1024; // 5 MB

export const createCodOrderSchema = z.object({
  customerName: z.string().trim().min(2, "Full name is required."),
  customerPhone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
  customerEmail: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .optional()
    .or(z.literal("")),
  deliveryAddress: z
    .string()
    .trim()
    .min(10, "Enter complete delivery address."),
  pincode: z.string().trim().regex(/^\d{6}$/, "Enter a valid 6-digit PIN code."),
  landmark: z.string().trim().max(150).optional().or(z.literal("")),
  items: z
    .array(
      z.object({
        medicineId: z.string().trim().min(1),
        slug: z.string().trim().optional(),
        quantity: z.coerce.number().int().min(1).max(20),
      })
    )
    .min(1, "Your cart is empty."),
  prescriptionFileName: z.string().trim().optional().or(z.literal("")),
  prescriptionFileSizeBytes: z.coerce.number().int().nonnegative().optional(),
  idempotencyKey: z.string().trim().max(100).optional(),
});

export const updateOrderActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("VERIFY_PRESCRIPTION"),
    decision: z.enum(["APPROVED", "REJECTED"]),
    note: z.string().trim().max(300).optional(),
  }),
  z.object({
    action: z.literal("UPDATE_STATUS"),
    orderStatus: z.enum([
      "CONFIRMED",
      "PROCESSING",
      "SHIPPED",
      "OUT_FOR_DELIVERY",
      "DELIVERED",
      "CANCELLED",
      "RETURNED",
    ]),
    reason: z.string().trim().max(300).optional(),
  }),
  z.object({
    action: z.literal("MARK_COD_PAID"),
  }),
  z.object({
    action: z.literal("EDIT_DETAILS"),
    customerName: z.string().trim().min(2, "Customer name is required."),
    customerPhone: z
      .string()
      .trim()
      .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
    customerEmail: z
      .string()
      .trim()
      .email("Enter a valid email address.")
      .optional()
      .or(z.literal("")),
    deliveryAddress: z
      .string()
      .trim()
      .min(5, "Delivery address must be at least 5 characters."),
    pincode: z.string().trim().regex(/^\d{6}$/, "Enter a valid 6-digit PIN code."),
    landmark: z.string().trim().max(150).optional().or(z.literal("")),
    orderStatus: z.enum([
      "PENDING",
      "CONFIRMED",
      "PROCESSING",
      "SHIPPED",
      "OUT_FOR_DELIVERY",
      "DELIVERED",
      "CANCELLED",
      "RETURNED",
    ]),
    paymentStatus: z.enum(["UNPAID", "PAID", "REFUNDED"]),
  }),
]);

export const addMedicineBatchSchema = z.object({
  medicineId: z.string().trim().min(1),
  batchNumber: z.string().trim().min(2, "Batch number is required."),
  expiryDate: dateStringSchema,
  quantity: z.coerce.number().int().min(1, "Quantity must be at least 1."),
  costPrice: z.coerce.number().nonnegative(),
  supplierName: z.string().trim().optional(),
});

export const updateMedicineBatchSchema = z.object({
  batchId: z.string().trim().min(1, "Batch ID is required."),
  batchNumber: z.string().trim().min(2, "Batch number is required."),
  expiryDate: dateStringSchema,
  availableQuantity: z.coerce.number().int().min(0, "Quantity cannot be negative."),
  costPrice: z.coerce.number().nonnegative(),
  supplierName: z.string().trim().optional().or(z.literal("")),
});

export const adjustMedicineStockSchema = z.object({
  medicineId: z.string().trim().min(1),
  batchId: z.string().trim().optional(),
  delta: z.coerce.number().int().refine((v) => v !== 0, "Delta cannot be zero."),
  type: z.enum(["MANUAL_ADJUST", "EXPIRED_WRITEOFF"]),
  note: z.string().trim().min(3, "Provide a reason for stock adjustment."),
});
