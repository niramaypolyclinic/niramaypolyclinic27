import { ConflictError, NotFoundError, PolicyError, ValidationError } from "@/lib/errors";
import { getOperationsStore, nextSequenceId } from "@/lib/operations-store";
import {
  allocateStockFEFO,
  restoreAllocatedBatches,
} from "@/services/inventory.service";
import { notifyPharmacyOrderEvent } from "@/services/notification.service";
import {
  ALLOWED_PRESCRIPTION_EXTENSIONS,
  MAX_PRESCRIPTION_BYTES,
} from "@/validations/pharmacy";
import type {
  OrderItemSnapshot,
  OrderStatus,
  PharmacyOrderRecord,
} from "@/types/operations";

export interface CreateCodOrderInput {
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  deliveryAddress: string;
  pincode: string;
  landmark?: string;
  items: { medicineId: string; quantity: number }[];
  prescriptionFileName?: string;
  prescriptionFileSizeBytes?: number;
  idempotencyKey?: string;
}

export async function createCodOrder(
  input: CreateCodOrderInput,
  now: Date = new Date()
): Promise<PharmacyOrderRecord> {
  const store = getOperationsStore();

  // Duplicate order prevention via idempotency key
  if (input.idempotencyKey) {
    const existingOrderId = store.idempotencyKeys.get(input.idempotencyKey);
    if (existingOrderId) {
      const existing = store.orders.get(existingOrderId);
      if (existing) {
        return existing;
      }
    }
  }

  const settings = store.clinicSettings;

  // Serviceable PIN check
  if (!settings.serviceablePincodes.includes(input.pincode)) {
    throw new PolicyError(
      `PIN code ${input.pincode} is outside our Cash on Delivery zone (${settings.serviceablePincodes.join(", ")}).`
    );
  }

  // Merge duplicate medicineIds in request safely
  const requestedQtyMap = new Map<string, number>();
  for (const line of input.items) {
    requestedQtyMap.set(
      line.medicineId,
      (requestedQtyMap.get(line.medicineId) ?? 0) + line.quantity
    );
  }

  // Pre-validate all medicines, active status, stock, and Rx requirement before mutating batches
  let prescriptionRequired = false;
  for (const [medicineId, qty] of requestedQtyMap.entries()) {
    const med = store.medicines.get(medicineId);
    if (!med || !med.isActive) {
      throw new NotFoundError(`Medicine "${medicineId}" is unavailable.`);
    }
    if (med.stockQuantity < qty) {
      throw new ConflictError(
        `Only ${med.stockQuantity} unit(s) of ${med.name} are available.`
      );
    }
    if (med.prescriptionRequired) {
      prescriptionRequired = true;
    }
  }

  // Validate prescription upload when any item requires Rx
  if (prescriptionRequired) {
    if (!input.prescriptionFileName) {
      throw new ValidationError(
        "A valid doctor prescription file (.jpg, .png, or .pdf) is required for prescription medicines."
      );
    }
    const ext = input.prescriptionFileName.split(".").pop()?.toLowerCase() ?? "";
    if (!ALLOWED_PRESCRIPTION_EXTENSIONS.includes(ext)) {
      throw new ValidationError(
        "Prescription must be a JPG, JPEG, PNG, or PDF file."
      );
    }
    if (
      typeof input.prescriptionFileSizeBytes === "number" &&
      input.prescriptionFileSizeBytes > MAX_PRESCRIPTION_BYTES
    ) {
      throw new ValidationError("Prescription file size must not exceed 5 MB.");
    }
  }

  const orderId = nextSequenceId("ord");
  const orderNumber = `ORD-${orderId.split("-")[1]}`;
  const nowIso = now.toISOString();

  // Atomically allocate stock in FEFO order; rollback if any line fails
  const allocatedSnapshots: OrderItemSnapshot[] = [];
  try {
    for (const [medicineId, qty] of requestedQtyMap.entries()) {
      const med = store.medicines.get(medicineId)!;
      const unitPrice = med.discountedPrice ?? med.price;
      const allocations = allocateStockFEFO(medicineId, qty, orderNumber, now);

      allocatedSnapshots.push({
        medicineId: med.id,
        slug: med.slug,
        sku: med.sku,
        medicineNameSnapshot: med.name,
        brandSnapshot: med.brand,
        packSizeSnapshot: med.packSize,
        unitPriceSnapshot: unitPrice,
        quantity: qty,
        lineTotal: unitPrice * qty,
        prescriptionRequired: med.prescriptionRequired,
        batchAllocations: allocations,
      });
    }
  } catch (err) {
    for (const snap of allocatedSnapshots) {
      restoreAllocatedBatches(
        snap.medicineId,
        snap.batchAllocations,
        orderNumber,
        "Rollback failed order allocation",
        now
      );
    }
    throw err;
  }

  const itemsSubtotal = allocatedSnapshots.reduce(
    (sum, item) => sum + item.lineTotal,
    0
  );
  const deliveryCharge =
    itemsSubtotal >= settings.freeDeliveryThreshold
      ? 0
      : settings.deliveryCharge;

  const order: PharmacyOrderRecord = {
    id: orderId,
    orderNumber,
    customerName: input.customerName,
    customerPhone: input.customerPhone,
    customerEmail: input.customerEmail || undefined,
    deliveryAddress: input.deliveryAddress,
    pincode: input.pincode,
    landmark: input.landmark || undefined,
    paymentMethod: "COD",
    paymentStatus: "UNPAID",
    orderStatus: prescriptionRequired ? "PENDING" : "CONFIRMED",
    prescriptionRequired,
    prescriptionStatus: prescriptionRequired
      ? "PENDING_REVIEW"
      : "NOT_REQUIRED",
    prescriptionFileName: input.prescriptionFileName || undefined,
    itemsSubtotal,
    deliveryCharge,
    totalAmount: itemsSubtotal + deliveryCharge,
    items: allocatedSnapshots,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  store.orders.set(order.id, order);
  if (input.idempotencyKey) {
    store.idempotencyKeys.set(input.idempotencyKey, order.id);
  }

  try {
    await notifyPharmacyOrderEvent(order, "CONFIRMATION");
  } catch {
    // Non-blocking notification
  }

  return order;
}

export async function verifyOrderPrescription(
  orderId: string,
  decision: "APPROVED" | "REJECTED",
  note?: string,
  now: Date = new Date()
): Promise<PharmacyOrderRecord> {
  const store = getOperationsStore();
  const order = store.orders.get(orderId);
  if (!order) {
    throw new NotFoundError("Pharmacy order not found.");
  }
  if (!order.prescriptionRequired) {
    throw new PolicyError("This order does not require prescription verification.");
  }
  if (order.orderStatus === "CANCELLED") {
    throw new PolicyError("Cancelled orders cannot be reviewed.");
  }

  if (decision === "REJECTED") {
    for (const item of order.items) {
      restoreAllocatedBatches(
        item.medicineId,
        item.batchAllocations,
        order.orderNumber,
        note || "Prescription rejected by pharmacist",
        now
      );
    }

    const rejected: PharmacyOrderRecord = {
      ...order,
      prescriptionStatus: "REJECTED",
      prescriptionReviewNote: note || "Invalid or unreadable prescription.",
      orderStatus: "CANCELLED",
      cancellationReason: note || "Prescription rejected by pharmacist",
      updatedAt: now.toISOString(),
    };
    store.orders.set(order.id, rejected);
    try {
      await notifyPharmacyOrderEvent(rejected, "UPDATE");
    } catch {
      // Non-blocking notification
    }
    return rejected;
  }

  const approved: PharmacyOrderRecord = {
    ...order,
    prescriptionStatus: "APPROVED",
    prescriptionReviewNote: note || "Verified by clinic pharmacist.",
    orderStatus: order.orderStatus === "PENDING" ? "CONFIRMED" : order.orderStatus,
    updatedAt: now.toISOString(),
  };
  store.orders.set(order.id, approved);
  try {
    await notifyPharmacyOrderEvent(approved, "UPDATE");
  } catch {
    // Non-blocking notification
  }
  return approved;
}

export async function updateOrderStatus(
  orderId: string,
  nextStatus: Exclude<OrderStatus, "PENDING">,
  reason?: string,
  now: Date = new Date()
): Promise<PharmacyOrderRecord> {
  const store = getOperationsStore();
  const order = store.orders.get(orderId);
  if (!order) {
    throw new NotFoundError("Pharmacy order not found.");
  }

  if (order.orderStatus === "CANCELLED" && nextStatus !== "CANCELLED") {
    throw new PolicyError("Cancelled orders cannot be moved to active fulfillment.");
  }

  if (
    nextStatus !== "CANCELLED" &&
    nextStatus !== "RETURNED" &&
    order.prescriptionRequired &&
    order.prescriptionStatus !== "APPROVED"
  ) {
    throw new PolicyError(
      "Prescription-required orders must be approved by a pharmacist before fulfillment."
    );
  }

  if (nextStatus === "CANCELLED" && order.orderStatus !== "CANCELLED") {
    for (const item of order.items) {
      restoreAllocatedBatches(
        item.medicineId,
        item.batchAllocations,
        order.orderNumber,
        reason || "Order cancelled",
        now
      );
    }
  }

  const updated: PharmacyOrderRecord = {
    ...order,
    orderStatus: nextStatus,
    cancellationReason:
      nextStatus === "CANCELLED"
        ? reason || "Cancelled by request"
        : order.cancellationReason,
    paymentStatus:
      nextStatus === "RETURNED" && order.paymentStatus === "PAID"
        ? "REFUNDED"
        : order.paymentStatus,
    updatedAt: now.toISOString(),
  };

  store.orders.set(order.id, updated);
  try {
    await notifyPharmacyOrderEvent(updated, "UPDATE");
  } catch {
    // Non-blocking notification
  }
  return updated;
}

export async function markOrderCodPaid(
  orderId: string
): Promise<PharmacyOrderRecord> {
  const store = getOperationsStore();
  const order = store.orders.get(orderId);
  if (!order) {
    throw new NotFoundError("Pharmacy order not found.");
  }
  if (order.orderStatus === "CANCELLED" || order.orderStatus === "RETURNED") {
    throw new PolicyError("Cannot collect COD payment for a cancelled or returned order.");
  }

  const updated: PharmacyOrderRecord = {
    ...order,
    paymentStatus: "PAID",
    updatedAt: new Date().toISOString(),
  };
  store.orders.set(order.id, updated);
  try {
    await notifyPharmacyOrderEvent(updated, "UPDATE");
  } catch {
    // Non-blocking notification
  }
  return updated;
}

export async function listPharmacyOrders(filters?: {
  status?: OrderStatus;
  phone?: string;
  query?: string;
}): Promise<PharmacyOrderRecord[]> {
  const store = getOperationsStore();
  const q = filters?.query?.trim().toLowerCase() ?? "";

  return Array.from(store.orders.values())
    .filter((order) => {
      if (filters?.status && order.orderStatus !== filters.status) return false;
      if (filters?.phone && order.customerPhone !== filters.phone) return false;
      if (q) {
        const text = `${order.orderNumber} ${order.customerName} ${order.customerPhone} ${order.pincode}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
