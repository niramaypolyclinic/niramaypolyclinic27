import { randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";
import { PREVIEW_CLINIC_SETTINGS, PREVIEW_MEDICINES } from "@/lib/clinic-seed-preview";
import { isDatabaseConfigured } from "@/lib/db-mode";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  PolicyError,
  ValidationError,
} from "@/lib/errors";
import { getOperationsStore, nextSequenceId } from "@/lib/operations-store";
import { prisma } from "@/lib/prisma";
import { getTodayIST } from "@/lib/timezone";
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

const PRISMA_TX_OPTIONS = {
  maxWait: 10_000,
  timeout: 20_000,
} as const;

function generateOrderNumber(): string {
  const timePart = Date.now().toString(36).toUpperCase().slice(-4);
  const randPart = randomBytes(2).toString("hex").toUpperCase();
  return `ORD-${timePart}${randPart}`;
}

export interface CreateCodOrderInput {
  userId?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  deliveryAddress: string;
  pincode: string;
  landmark?: string;
  items: { medicineId: string; slug?: string; quantity: number }[];
  prescriptionFileName?: string;
  prescriptionFileSizeBytes?: number;
  idempotencyKey?: string;
}

function mapPrismaOrder(row: {
  id: string;
  orderNumber: string;
  userId: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  deliveryAddress: string;
  pincode: string;
  landmark: string | null;
  paymentMethod: string;
  paymentStatus: "UNPAID" | "PAID" | "REFUNDED";
  orderStatus: OrderStatus;
  prescriptionRequired: boolean;
  prescriptionStatus: "NOT_REQUIRED" | "PENDING_REVIEW" | "APPROVED" | "REJECTED";
  prescriptionFileName: string | null;
  prescriptionReviewNote: string | null;
  itemsSubtotal: Prisma.Decimal;
  deliveryCharge: Prisma.Decimal;
  totalAmount: Prisma.Decimal;
  cancellationReason: string | null;
  createdAt: Date;
  updatedAt: Date;
  items: {
    medicineId: string;
    skuSnapshot: string;
    medicineNameSnapshot: string;
    brandSnapshot: string;
    packSizeSnapshot: string;
    unitPriceSnapshot: Prisma.Decimal;
    quantity: number;
    lineTotal: Prisma.Decimal;
    prescriptionRequired: boolean;
    batchAllocationsJson: Prisma.JsonValue;
    medicine?: { slug: string } | null;
  }[];
}): PharmacyOrderRecord {
  return {
    id: row.id,
    orderNumber: row.orderNumber,
    userId: row.userId ?? undefined,
    customerName: row.customerName,
    customerPhone: row.customerPhone,
    customerEmail: row.customerEmail ?? undefined,
    deliveryAddress: row.deliveryAddress,
    pincode: row.pincode,
    landmark: row.landmark ?? undefined,
    paymentMethod: "COD",
    paymentStatus: row.paymentStatus,
    orderStatus: row.orderStatus,
    prescriptionRequired: row.prescriptionRequired,
    prescriptionStatus: row.prescriptionStatus,
    prescriptionFileName: row.prescriptionFileName ?? undefined,
    prescriptionReviewNote: row.prescriptionReviewNote ?? undefined,
    itemsSubtotal: Number(row.itemsSubtotal),
    deliveryCharge: Number(row.deliveryCharge),
    totalAmount: Number(row.totalAmount),
    cancellationReason: row.cancellationReason ?? undefined,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    items: row.items.map((item) => ({
      medicineId: item.medicineId,
      slug: item.medicine?.slug ?? "",
      sku: item.skuSnapshot,
      medicineNameSnapshot: item.medicineNameSnapshot,
      brandSnapshot: item.brandSnapshot,
      packSizeSnapshot: item.packSizeSnapshot,
      unitPriceSnapshot: Number(item.unitPriceSnapshot),
      quantity: item.quantity,
      lineTotal: Number(item.lineTotal),
      prescriptionRequired: item.prescriptionRequired,
      batchAllocations:
        (item.batchAllocationsJson as unknown as OrderItemSnapshot["batchAllocations"]) ??
        [],
    })),
  };
}

function validatePrescriptionAttachment(
  prescriptionRequired: boolean,
  fileName?: string,
  fileSizeBytes?: number
) {
  if (!prescriptionRequired) return;
  if (!fileName) {
    throw new ValidationError(
      "A valid doctor prescription file (.jpg, .png, or .pdf) is required for prescription medicines."
    );
  }
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
  if (!ALLOWED_PRESCRIPTION_EXTENSIONS.includes(ext)) {
    throw new ValidationError(
      "Prescription must be a JPG, JPEG, PNG, or PDF file."
    );
  }
  if (
    typeof fileSizeBytes === "number" &&
    fileSizeBytes > MAX_PRESCRIPTION_BYTES
  ) {
    throw new ValidationError("Prescription file size must not exceed 5 MB.");
  }
}

export async function createCodOrder(
  input: CreateCodOrderInput,
  now: Date = new Date()
): Promise<PharmacyOrderRecord> {
  const requestedLines = new Map<
    string,
    { medicineId: string; slug?: string; quantity: number }
  >();
  for (const line of input.items) {
    const key = `${line.medicineId}::${line.slug ?? ""}`;
    const prev = requestedLines.get(key);
    requestedLines.set(key, {
      medicineId: line.medicineId,
      slug:
        line.slug ||
        PREVIEW_MEDICINES.find((m) => m.id === line.medicineId)?.slug,
      quantity: (prev?.quantity ?? 0) + line.quantity,
    });
  }

  if (isDatabaseConfigured()) {
    if (input.idempotencyKey) {
      const existing = await prisma.order.findUnique({
        where: { idempotencyKey: input.idempotencyKey },
        include: { items: { include: { medicine: { select: { slug: true } } } } },
      });
      if (existing) {
        return mapPrismaOrder(existing);
      }
    }

    const todayStr = getTodayIST(now);
    const orderNumber = generateOrderNumber();
    const requestedList = Array.from(requestedLines.values());
    const medIds = Array.from(new Set(requestedList.map((l) => l.medicineId)));
    const slugs = Array.from(
      new Set(requestedList.map((l) => l.slug).filter((s): s is string => Boolean(s)))
    );

    let createdOrder: PharmacyOrderRecord;
    try {
      createdOrder = await prisma.$transaction(async (tx) => {
        const [setting, candidateMedicines, matchedUser] = await Promise.all([
          tx.clinicSetting.findUnique({ where: { id: "default" } }),
          tx.medicine.findMany({
            where: {
              OR: [
                { id: { in: medIds } },
                ...(slugs.length > 0 ? [{ slug: { in: slugs } }] : []),
              ],
            },
          }),
          input.userId
            ? Promise.resolve(null)
            : tx.user.findFirst({
                where: {
                  OR: [
                    { phone: input.customerPhone },
                    ...(input.customerEmail
                      ? [{ email: input.customerEmail.toLowerCase() }]
                      : []),
                  ],
                },
                select: { id: true },
              }),
        ]);

        const serviceablePincodes =
          setting?.serviceablePincodes ??
          PREVIEW_CLINIC_SETTINGS.serviceablePincodes;
        const deliveryFee = Number(
          setting?.deliveryCharge ?? PREVIEW_CLINIC_SETTINGS.deliveryCharge
        );
        const freeThreshold = Number(
          setting?.freeDeliveryThreshold ??
            PREVIEW_CLINIC_SETTINGS.freeDeliveryThreshold
        );

        if (!serviceablePincodes.includes(input.pincode)) {
          throw new PolicyError(
            `PIN code ${input.pincode} is outside our Cash on Delivery zone (${serviceablePincodes.join(", ")}).`
          );
        }

        // Resolve cart entries by ID or fallback slug so stale preview IDs in browser carts work seamlessly
        const byId = new Map(candidateMedicines.map((m) => [m.id, m]));
        const bySlug = new Map(candidateMedicines.map((m) => [m.slug, m]));

        const resolvedQtyByMedId = new Map<
          string,
          {
            med: (typeof candidateMedicines)[number];
            quantity: number;
          }
        >();
        for (const line of requestedList) {
          const med =
            byId.get(line.medicineId) ??
            (line.slug ? bySlug.get(line.slug) : undefined);
          if (!med || !med.isActive) {
            throw new NotFoundError(`Medicine "${line.medicineId}" is unavailable.`);
          }
          const existingEntry = resolvedQtyByMedId.get(med.id);
          resolvedQtyByMedId.set(med.id, {
            med,
            quantity: (existingEntry?.quantity ?? 0) + line.quantity,
          });
        }

        const prescriptionRequired = Array.from(resolvedQtyByMedId.values()).some(
          ({ med }) => med.prescriptionRequired
        );
        validatePrescriptionAttachment(
          prescriptionRequired,
          input.prescriptionFileName,
          input.prescriptionFileSizeBytes
        );

        const resolvedMedIds = Array.from(resolvedQtyByMedId.keys());
        const allBatches = await tx.medicineBatch.findMany({
          where: {
            medicineId: { in: resolvedMedIds },
            availableQuantity: { gt: 0 },
            expiryDate: { gte: todayStr },
          },
          orderBy: { expiryDate: "asc" },
        });

        const batchesByMedId = new Map<string, typeof allBatches>();
        for (const batch of allBatches) {
          const list = batchesByMedId.get(batch.medicineId);
          if (list) {
            list.push(batch);
          } else {
            batchesByMedId.set(batch.medicineId, [batch]);
          }
        }

        const batchDecrements: { batchId: string; quantity: number }[] = [];
        const medStockUpdates: { medicineId: string; stockQuantity: number }[] = [];
        const inventoryTxRows: Prisma.InventoryTransactionCreateManyInput[] = [];
        const itemDrafts: {
          medicineId: string;
          skuSnapshot: string;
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
        }[] = [];

        for (const { med, quantity: qty } of resolvedQtyByMedId.values()) {
          const batches = batchesByMedId.get(med.id) ?? [];
          const totalAvailable = batches.reduce(
            (sum, b) => sum + b.availableQuantity,
            0
          );
          if (totalAvailable < qty) {
            throw new ConflictError(
              `Only ${totalAvailable} unit(s) of ${med.name} are available.`
            );
          }

          let remaining = qty;
          const allocations: {
            batchId: string;
            batchNumber: string;
            quantity: number;
          }[] = [];

          for (const batch of batches) {
            if (remaining <= 0) break;
            const take = Math.min(remaining, batch.availableQuantity);
            batchDecrements.push({ batchId: batch.id, quantity: take });
            allocations.push({
              batchId: batch.id,
              batchNumber: batch.batchNumber,
              quantity: take,
            });
            remaining -= take;
          }

          const balanceAfter = totalAvailable - qty;
          medStockUpdates.push({
            medicineId: med.id,
            stockQuantity: balanceAfter,
          });

          for (const alloc of allocations) {
            inventoryTxRows.push({
              medicineId: med.id,
              batchId: alloc.batchId,
              type: "SALE_DEDUCT",
              quantityDelta: -alloc.quantity,
              balanceAfter,
              referenceId: orderNumber,
              note: `Allocated for COD order ${orderNumber}`,
            });
          }

          const unitPrice = Number(med.discountedPrice ?? med.price);
          const lineTotal = Math.round(unitPrice * qty * 100) / 100;
          itemDrafts.push({
            medicineId: med.id,
            skuSnapshot: med.sku,
            medicineNameSnapshot: med.name,
            brandSnapshot: med.brand,
            packSizeSnapshot: med.packSize,
            unitPriceSnapshot: unitPrice,
            quantity: qty,
            lineTotal,
            prescriptionRequired: med.prescriptionRequired,
            batchAllocations: allocations,
          });
        }

        const batchUpdateResults = await Promise.all(
          batchDecrements.map((dec) =>
            tx.medicineBatch.updateMany({
              where: {
                id: dec.batchId,
                availableQuantity: { gte: dec.quantity },
              },
              data: { availableQuantity: { decrement: dec.quantity } },
            })
          )
        );
        if (batchUpdateResults.some((res) => res.count !== 1)) {
          throw new ConflictError(
            "Medicine stock changed while processing your order. Please retry."
          );
        }

        await Promise.all([
          ...medStockUpdates.map((upd) =>
            tx.medicine.update({
              where: { id: upd.medicineId },
              data: { stockQuantity: upd.stockQuantity },
            })
          ),
          tx.inventoryTransaction.createMany({
            data: inventoryTxRows,
          }),
        ]);

        const itemsSubtotal =
          Math.round(
            itemDrafts.reduce((sum, i) => sum + i.lineTotal, 0) * 100
          ) / 100;
        const deliveryCharge = itemsSubtotal >= freeThreshold ? 0 : deliveryFee;
        const resolvedUserId = input.userId ?? matchedUser?.id ?? null;

        const created = await tx.order.create({
          data: {
            orderNumber,
            userId: resolvedUserId,
            customerName: input.customerName,
            customerPhone: input.customerPhone,
            customerEmail: input.customerEmail?.toLowerCase() || null,
            deliveryAddress: input.deliveryAddress,
            pincode: input.pincode,
            landmark: input.landmark || null,
            paymentMethod: "COD",
            paymentStatus: "UNPAID",
            orderStatus: prescriptionRequired ? "PENDING" : "CONFIRMED",
            prescriptionRequired,
            prescriptionStatus: prescriptionRequired
              ? "PENDING_REVIEW"
              : "NOT_REQUIRED",
            prescriptionFileName: input.prescriptionFileName || null,
            itemsSubtotal,
            deliveryCharge,
            totalAmount: Math.round((itemsSubtotal + deliveryCharge) * 100) / 100,
            idempotencyKey: input.idempotencyKey || null,
            items: {
              create: itemDrafts.map((d) => ({
                medicineId: d.medicineId,
                skuSnapshot: d.skuSnapshot,
                medicineNameSnapshot: d.medicineNameSnapshot,
                brandSnapshot: d.brandSnapshot,
                packSizeSnapshot: d.packSizeSnapshot,
                unitPriceSnapshot: d.unitPriceSnapshot,
                quantity: d.quantity,
                lineTotal: d.lineTotal,
                prescriptionRequired: d.prescriptionRequired,
                batchAllocationsJson:
                  d.batchAllocations as unknown as Prisma.InputJsonValue,
              })),
            },
          },
          include: {
            items: { include: { medicine: { select: { slug: true } } } },
          },
        });

        return mapPrismaOrder(created);
      }, PRISMA_TX_OPTIONS);
    } catch (error) {
      if (
        input.idempotencyKey &&
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        const existing = await prisma.order.findUnique({
          where: { idempotencyKey: input.idempotencyKey },
          include: {
            items: { include: { medicine: { select: { slug: true } } } },
          },
        });
        if (existing) {
          return mapPrismaOrder(existing);
        }
      }
      throw error;
    }

    try {
      await notifyPharmacyOrderEvent(createdOrder, "CONFIRMATION");
    } catch {
      // Non-blocking notification
    }
    return createdOrder;
  }

  const store = getOperationsStore();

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

  if (!settings.serviceablePincodes.includes(input.pincode)) {
    throw new PolicyError(
      `PIN code ${input.pincode} is outside our Cash on Delivery zone (${settings.serviceablePincodes.join(", ")}).`
    );
  }

  let prescriptionRequired = false;
  const resolvedStoreQtyMap = new Map<string, number>();
  for (const line of requestedLines.values()) {
    const med =
      store.medicines.get(line.medicineId) ??
      (line.slug
        ? Array.from(store.medicines.values()).find((m) => m.slug === line.slug)
        : undefined);
    if (!med || !med.isActive) {
      throw new NotFoundError(`Medicine "${line.medicineId}" is unavailable.`);
    }
    resolvedStoreQtyMap.set(
      med.id,
      (resolvedStoreQtyMap.get(med.id) ?? 0) + line.quantity
    );
  }

  for (const [medicineId, qty] of resolvedStoreQtyMap.entries()) {
    const med = store.medicines.get(medicineId)!;
    if (med.stockQuantity < qty) {
      throw new ConflictError(
        `Only ${med.stockQuantity} unit(s) of ${med.name} are available.`
      );
    }
    if (med.prescriptionRequired) {
      prescriptionRequired = true;
    }
  }

  validatePrescriptionAttachment(
    prescriptionRequired,
    input.prescriptionFileName,
    input.prescriptionFileSizeBytes
  );

  const orderId = nextSequenceId("ord");
  const orderNumber = `ORD-${orderId.split("-")[1]}`;
  const nowIso = now.toISOString();

  const allocatedSnapshots: OrderItemSnapshot[] = [];
  try {
    for (const [medicineId, qty] of resolvedStoreQtyMap.entries()) {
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
    userId: input.userId,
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

async function restorePrismaOrderBatches(
  tx: Prisma.TransactionClient,
  order: PharmacyOrderRecord,
  reason: string,
  todayStr: string
) {
  await Promise.all(
    order.items.flatMap((item) =>
      item.batchAllocations.map((alloc) =>
        tx.medicineBatch.updateMany({
          where: { id: alloc.batchId },
          data: { availableQuantity: { increment: alloc.quantity } },
        })
      )
    )
  );

  const uniqueMedicineIds = Array.from(
    new Set(order.items.map((item) => item.medicineId))
  );
  const sellableRows = await tx.medicineBatch.groupBy({
    by: ["medicineId"],
    where: {
      medicineId: { in: uniqueMedicineIds },
      availableQuantity: { gt: 0 },
      expiryDate: { gte: todayStr },
    },
    _sum: { availableQuantity: true },
  });
  const stockByMed = new Map(
    sellableRows.map((r) => [r.medicineId, r._sum.availableQuantity ?? 0])
  );

  const txRows: Prisma.InventoryTransactionCreateManyInput[] = order.items.map(
    (item) => {
      const balanceAfter = stockByMed.get(item.medicineId) ?? 0;
      const restoredQty = item.batchAllocations.reduce(
        (sum, a) => sum + a.quantity,
        0
      );
      return {
        medicineId: item.medicineId,
        batchId: item.batchAllocations[0]?.batchId ?? null,
        type: "CANCEL_RESTORE",
        quantityDelta: restoredQty,
        balanceAfter,
        referenceId: order.orderNumber,
        note: `Stock restored for ${order.orderNumber}: ${reason}`,
      };
    }
  );

  await Promise.all([
    ...uniqueMedicineIds.map((medicineId) =>
      tx.medicine.update({
        where: { id: medicineId },
        data: { stockQuantity: stockByMed.get(medicineId) ?? 0 },
      })
    ),
    tx.inventoryTransaction.createMany({ data: txRows }),
  ]);
}

export async function verifyOrderPrescription(
  orderId: string,
  decision: "APPROVED" | "REJECTED",
  note?: string,
  now: Date = new Date()
): Promise<PharmacyOrderRecord> {
  if (isDatabaseConfigured()) {
    const todayStr = getTodayIST(now);
    const updatedOrder = await prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({
        where: { id: orderId },
        include: { items: { include: { medicine: { select: { slug: true } } } } },
      });
      if (!existing) throw new NotFoundError("Pharmacy order not found.");
      if (!existing.prescriptionRequired) {
        throw new PolicyError(
          "This order does not require prescription verification."
        );
      }
      if (existing.orderStatus === "CANCELLED") {
        throw new PolicyError("Cancelled orders cannot be reviewed.");
      }

      const mapped = mapPrismaOrder(existing);
      if (decision === "REJECTED") {
        await restorePrismaOrderBatches(
          tx,
          mapped,
          note || "Prescription rejected by pharmacist",
          todayStr
        );
        const rejected = await tx.order.update({
          where: { id: orderId },
          data: {
            prescriptionStatus: "REJECTED",
            prescriptionReviewNote:
              note || "Invalid or unreadable prescription.",
            orderStatus: "CANCELLED",
            cancellationReason: note || "Prescription rejected by pharmacist",
          },
          include: {
            items: { include: { medicine: { select: { slug: true } } } },
          },
        });
        return mapPrismaOrder(rejected);
      }

      const approved = await tx.order.update({
        where: { id: orderId },
        data: {
          prescriptionStatus: "APPROVED",
          prescriptionReviewNote: note || "Verified by clinic pharmacist.",
          orderStatus:
            existing.orderStatus === "PENDING"
              ? "CONFIRMED"
              : existing.orderStatus,
        },
        include: { items: { include: { medicine: { select: { slug: true } } } } },
      });
      return mapPrismaOrder(approved);
    }, PRISMA_TX_OPTIONS);

    try {
      await notifyPharmacyOrderEvent(updatedOrder, "UPDATE");
    } catch {
      // Non-blocking
    }
    return updatedOrder;
  }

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
  now: Date = new Date(),
  actor?: {
    role?: string;
    userId?: string;
    phone?: string | null;
    email?: string | null;
  }
): Promise<PharmacyOrderRecord> {
  const isPatientActor = actor?.role === "PATIENT";

  if (isDatabaseConfigured()) {
    const todayStr = getTodayIST(now);
    const updatedOrder = await prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({
        where: { id: orderId },
        include: { items: { include: { medicine: { select: { slug: true } } } } },
      });
      if (!existing) throw new NotFoundError("Pharmacy order not found.");

      if (isPatientActor) {
        const ownsOrder =
          (actor.userId && existing.userId === actor.userId) ||
          (actor.phone && existing.customerPhone === actor.phone) ||
          (actor.email &&
            existing.customerEmail?.toLowerCase() === actor.email.toLowerCase());
        if (!ownsOrder) {
          throw new ForbiddenError("You can only manage your own pharmacy orders.");
        }
        if (
          nextStatus === "CANCELLED" &&
          existing.orderStatus !== "PENDING" &&
          existing.orderStatus !== "CONFIRMED"
        ) {
          throw new PolicyError(
            "Orders can only be cancelled before processing or dispatch."
          );
        }
      }

      if (existing.orderStatus === "CANCELLED" && nextStatus !== "CANCELLED") {
        throw new PolicyError(
          "Cancelled orders cannot be moved to active fulfillment."
        );
      }
      if (
        nextStatus !== "CANCELLED" &&
        nextStatus !== "RETURNED" &&
        existing.prescriptionRequired &&
        existing.prescriptionStatus !== "APPROVED"
      ) {
        throw new PolicyError(
          "Prescription-required orders must be approved by a pharmacist before fulfillment."
        );
      }

      if (nextStatus === "CANCELLED" && existing.orderStatus !== "CANCELLED") {
        await restorePrismaOrderBatches(
          tx,
          mapPrismaOrder(existing),
          reason || "Order cancelled",
          todayStr
        );
      }

      const updated = await tx.order.update({
        where: { id: orderId },
        data: {
          orderStatus: nextStatus,
          ...(nextStatus === "CANCELLED"
            ? { cancellationReason: reason || "Cancelled by request" }
            : {}),
          ...(nextStatus === "RETURNED" && existing.paymentStatus === "PAID"
            ? { paymentStatus: "REFUNDED" }
            : {}),
        },
        include: { items: { include: { medicine: { select: { slug: true } } } } },
      });
      return mapPrismaOrder(updated);
    }, PRISMA_TX_OPTIONS);

    try {
      await notifyPharmacyOrderEvent(updatedOrder, "UPDATE");
    } catch {
      // Non-blocking
    }
    return updatedOrder;
  }

  const store = getOperationsStore();
  const order = store.orders.get(orderId);
  if (!order) {
    throw new NotFoundError("Pharmacy order not found.");
  }

  if (isPatientActor) {
    const ownsOrder =
      (actor.userId && order.userId === actor.userId) ||
      (actor.phone && order.customerPhone === actor.phone) ||
      (actor.email &&
        order.customerEmail?.toLowerCase() === actor.email.toLowerCase());
    if (!ownsOrder) {
      throw new ForbiddenError("You can only manage your own pharmacy orders.");
    }
    if (
      nextStatus === "CANCELLED" &&
      order.orderStatus !== "PENDING" &&
      order.orderStatus !== "CONFIRMED"
    ) {
      throw new PolicyError(
        "Orders can only be cancelled before processing or dispatch."
      );
    }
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
  if (isDatabaseConfigured()) {
    const existing = await prisma.order.findUnique({ where: { id: orderId } });
    if (!existing) throw new NotFoundError("Pharmacy order not found.");
    if (
      existing.orderStatus === "CANCELLED" ||
      existing.orderStatus === "RETURNED"
    ) {
      throw new PolicyError(
        "Cannot collect COD payment for a cancelled or returned order."
      );
    }
    const updated = await prisma.order.update({
      where: { id: orderId },
      data: { paymentStatus: "PAID" },
      include: { items: { include: { medicine: { select: { slug: true } } } } },
    });
    return mapPrismaOrder(updated);
  }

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
  return updated;
}

export async function listPharmacyOrders(filters?: {
  status?: OrderStatus;
  userId?: string;
  phone?: string;
  email?: string;
  query?: string;
}): Promise<PharmacyOrderRecord[]> {
  if (isDatabaseConfigured()) {
    const q = filters?.query?.trim();
    const ownershipConditions: Prisma.OrderWhereInput[] = [];
    if (filters?.userId) ownershipConditions.push({ userId: filters.userId });
    if (filters?.phone) ownershipConditions.push({ customerPhone: filters.phone });
    if (filters?.email) {
      ownershipConditions.push({
        customerEmail: { equals: filters.email, mode: "insensitive" },
      });
    }

    const rows = await prisma.order.findMany({
      where: {
        ...(filters?.status ? { orderStatus: filters.status } : {}),
        ...(ownershipConditions.length > 0 ? { OR: ownershipConditions } : {}),
        ...(q
          ? {
              AND: [
                {
                  OR: [
                    { orderNumber: { contains: q, mode: "insensitive" } },
                    { customerName: { contains: q, mode: "insensitive" } },
                    { customerPhone: { contains: q, mode: "insensitive" } },
                    { pincode: { contains: q, mode: "insensitive" } },
                  ],
                },
              ],
            }
          : {}),
      },
      include: { items: { include: { medicine: { select: { slug: true } } } } },
      orderBy: { createdAt: "desc" },
    });
    return rows.map(mapPrismaOrder);
  }

  const store = getOperationsStore();
  const q = filters?.query?.trim().toLowerCase() ?? "";

  return Array.from(store.orders.values())
    .filter((order) => {
      if (filters?.status && order.orderStatus !== filters.status) return false;
      const hasOwnershipFilter = Boolean(
        filters?.userId || filters?.phone || filters?.email
      );
      if (hasOwnershipFilter) {
        const matchesUser = Boolean(filters?.userId && order.userId === filters.userId);
        const matchesPhone = Boolean(
          filters?.phone && order.customerPhone === filters.phone
        );
        const matchesEmail = Boolean(
          filters?.email &&
            order.customerEmail?.toLowerCase() === filters.email.toLowerCase()
        );
        if (!matchesUser && !matchesPhone && !matchesEmail) return false;
      }
      if (q) {
        const text = `${order.orderNumber} ${order.customerName} ${order.customerPhone} ${order.pincode}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function claimPharmacyOrder(input: {
  orderNumber: string;
  phone: string;
  userId: string;
}): Promise<PharmacyOrderRecord> {
  const normalizedOrderNo = input.orderNumber.trim().toUpperCase();
  const normalizedPhone = input.phone.trim();

  if (isDatabaseConfigured()) {
    const existing = await prisma.order.findFirst({
      where: {
        orderNumber: { equals: normalizedOrderNo, mode: "insensitive" },
        customerPhone: normalizedPhone,
      },
      include: { items: { include: { medicine: { select: { slug: true } } } } },
    });
    if (!existing) {
      throw new NotFoundError(
        `No order found matching ${normalizedOrderNo} and mobile ${normalizedPhone}.`
      );
    }
    const updated = await prisma.order.update({
      where: { id: existing.id },
      data: { userId: input.userId },
      include: { items: { include: { medicine: { select: { slug: true } } } } },
    });
    return mapPrismaOrder(updated);
  }

  const store = getOperationsStore();
  const existing = Array.from(store.orders.values()).find(
    (o) =>
      o.orderNumber.toUpperCase() === normalizedOrderNo &&
      o.customerPhone === normalizedPhone
  );
  if (!existing) {
    throw new NotFoundError(
      `No order found matching ${normalizedOrderNo} and mobile ${normalizedPhone}.`
    );
  }
  const updated: PharmacyOrderRecord = {
    ...existing,
    userId: input.userId,
    updatedAt: new Date().toISOString(),
  };
  store.orders.set(updated.id, updated);
  return updated;
}

export async function editOrderDetails(
  orderId: string,
  updates: {
    customerName: string;
    customerPhone: string;
    customerEmail?: string;
    deliveryAddress: string;
    pincode: string;
    landmark?: string;
    orderStatus: OrderStatus;
    paymentStatus: "UNPAID" | "PAID" | "REFUNDED";
  }
): Promise<PharmacyOrderRecord> {
  if (isDatabaseConfigured()) {
    const existing = await prisma.order.findUnique({ where: { id: orderId } });
    if (!existing) throw new NotFoundError("Pharmacy order not found.");

    if (
      updates.orderStatus !== existing.orderStatus &&
      (updates.orderStatus === "CANCELLED" || updates.orderStatus === "RETURNED")
    ) {
      await updateOrderStatus(orderId, updates.orderStatus, "Updated by Admin");
    }

    const updated = await prisma.order.update({
      where: { id: orderId },
      data: {
        customerName: updates.customerName,
        customerPhone: updates.customerPhone,
        customerEmail: updates.customerEmail?.trim() || null,
        deliveryAddress: updates.deliveryAddress,
        pincode: updates.pincode,
        landmark: updates.landmark?.trim() || null,
        orderStatus: updates.orderStatus,
        paymentStatus: updates.paymentStatus,
      },
      include: { items: { include: { medicine: { select: { slug: true } } } } },
    });
    return mapPrismaOrder(updated);
  }

  const store = getOperationsStore();
  const existing = store.orders.get(orderId);
  if (!existing) throw new NotFoundError("Pharmacy order not found.");

  const updated: PharmacyOrderRecord = {
    ...existing,
    customerName: updates.customerName,
    customerPhone: updates.customerPhone,
    customerEmail: updates.customerEmail?.trim() || undefined,
    deliveryAddress: updates.deliveryAddress,
    pincode: updates.pincode,
    landmark: updates.landmark?.trim() || undefined,
    orderStatus: updates.orderStatus,
    paymentStatus: updates.paymentStatus,
    updatedAt: new Date().toISOString(),
  };
  store.orders.set(orderId, updated);
  return updated;
}

export async function deleteOrder(
  orderId: string,
  now: Date = new Date()
): Promise<void> {
  const todayStr = getTodayIST(now);

  if (isDatabaseConfigured()) {
    await prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({
        where: { id: orderId },
        include: { items: true },
      });
      if (!existing) throw new NotFoundError("Pharmacy order not found.");

      const alreadyRestored =
        existing.orderStatus === "CANCELLED" ||
        existing.orderStatus === "RETURNED";

      if (!alreadyRestored) {
        for (const item of existing.items) {
          const allocs =
            (item.batchAllocationsJson as {
              batchId: string;
              batchNumber: string;
              quantity: number;
            }[]) ?? [];
          for (const alloc of allocs) {
            await tx.medicineBatch.updateMany({
              where: { id: alloc.batchId },
              data: { availableQuantity: { increment: alloc.quantity } },
            });
          }
          const sellable = await tx.medicineBatch.aggregate({
            where: {
              medicineId: item.medicineId,
              availableQuantity: { gt: 0 },
              expiryDate: { gte: todayStr },
            },
            _sum: { availableQuantity: true },
          });
          const balanceAfter = sellable._sum.availableQuantity ?? 0;
          await tx.medicine.update({
            where: { id: item.medicineId },
            data: { stockQuantity: balanceAfter },
          });
        }
      }

      await tx.order.delete({ where: { id: orderId } });
    }, PRISMA_TX_OPTIONS);
    return;
  }

  const store = getOperationsStore();
  const existing = store.orders.get(orderId);
  if (!existing) throw new NotFoundError("Pharmacy order not found.");

  if (
    existing.orderStatus !== "CANCELLED" &&
    existing.orderStatus !== "RETURNED"
  ) {
    for (const item of existing.items) {
      restoreAllocatedBatches(
        item.medicineId,
        item.batchAllocations,
        existing.orderNumber,
        "Order deleted by admin",
        now
      );
    }
  }
  store.orders.delete(orderId);
}
