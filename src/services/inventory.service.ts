import { isDatabaseConfigured } from "@/lib/db-mode";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { getOperationsStore, nextSequenceId } from "@/lib/operations-store";
import { prisma } from "@/lib/prisma";
import { addDaysIST, getTodayIST } from "@/lib/timezone";
import type {
  InventoryMovementType,
  InventoryTransactionRecord,
  MedicineBatchRecord,
} from "@/types/operations";
import type { PublicMedicine } from "@/types/public";

const LOW_STOCK_THRESHOLD = 30;
const EXPIRING_SOON_DAYS = 60;

export function syncMedicineStockFromBatches(
  medicineId: string,
  todayStr: string = getTodayIST()
): number {
  const store = getOperationsStore();
  const medicine = store.medicines.get(medicineId);
  if (!medicine) {
    throw new NotFoundError(`Medicine "${medicineId}" not found.`);
  }

  const sellableQty = Array.from(store.batches.values())
    .filter(
      (b) =>
        b.medicineId === medicineId &&
        b.availableQuantity > 0 &&
        b.expiryDate >= todayStr
    )
    .reduce((sum, b) => sum + b.availableQuantity, 0);

  store.medicines.set(medicineId, {
    ...medicine,
    stockQuantity: sellableQty,
  });

  return sellableQty;
}

export async function getInventoryOverview(now: Date = new Date()) {
  const todayStr = getTodayIST(now);
  const expiringCutoff = addDaysIST(todayStr, EXPIRING_SOON_DAYS);

  if (isDatabaseConfigured()) {
    const [medRows, batchRows, txRows] = await Promise.all([
      prisma.medicine.findMany({
        include: { category: true },
        orderBy: { name: "asc" },
      }),
      prisma.medicineBatch.findMany({
        include: { medicine: { select: { name: true } } },
        orderBy: { expiryDate: "asc" },
      }),
      prisma.inventoryTransaction.findMany({
        include: {
          medicine: { select: { name: true } },
          batch: { select: { batchNumber: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
    ]);

    const medicines: PublicMedicine[] = medRows.map((m) => ({
      id: m.id,
      slug: m.slug,
      name: m.name,
      brand: m.brand,
      categorySlug: m.category.slug,
      categoryName: m.category.name,
      composition: m.composition,
      description: m.description,
      packSize: m.packSize,
      price: Number(m.price),
      discountedPrice: m.discountedPrice ? Number(m.discountedPrice) : undefined,
      stockQuantity: m.stockQuantity,
      sku: m.sku,
      prescriptionRequired: m.prescriptionRequired,
      imageUrl: m.imageUrl,
      isFeatured: m.isFeatured,
      isActive: m.isActive,
    }));

    const batches: MedicineBatchRecord[] = batchRows.map((b) => ({
      id: b.id,
      medicineId: b.medicineId,
      medicineName: b.medicine.name,
      batchNumber: b.batchNumber,
      expiryDate: b.expiryDate,
      availableQuantity: b.availableQuantity,
      costPrice: Number(b.costPrice),
      supplierName: b.supplierName ?? undefined,
      receivedAt: b.receivedAt.toISOString(),
    }));

    const transactions: InventoryTransactionRecord[] = txRows.map((t) => ({
      id: t.id,
      medicineId: t.medicineId,
      medicineName: t.medicine.name,
      batchId: t.batchId ?? undefined,
      batchNumber: t.batch?.batchNumber ?? undefined,
      type: t.type,
      quantityDelta: t.quantityDelta,
      balanceAfter: t.balanceAfter,
      referenceId: t.referenceId ?? undefined,
      note: t.note,
      createdAt: t.createdAt.toISOString(),
    }));

    return {
      medicines,
      batches,
      lowStockMedicines: medicines.filter(
        (m) => m.isActive && m.stockQuantity <= LOW_STOCK_THRESHOLD
      ),
      expiringSoonBatches: batches.filter(
        (b) =>
          b.availableQuantity > 0 &&
          b.expiryDate >= todayStr &&
          b.expiryDate <= expiringCutoff
      ),
      expiredBatches: batches.filter(
        (b) => b.availableQuantity > 0 && b.expiryDate < todayStr
      ),
      transactions,
      lowStockThreshold: LOW_STOCK_THRESHOLD,
    };
  }

  const store = getOperationsStore();
  const medicines: PublicMedicine[] = Array.from(store.medicines.values());
  const batches: MedicineBatchRecord[] = Array.from(store.batches.values()).sort(
    (a, b) => a.expiryDate.localeCompare(b.expiryDate)
  );

  return {
    medicines,
    batches,
    lowStockMedicines: medicines.filter(
      (m) => m.isActive && m.stockQuantity <= LOW_STOCK_THRESHOLD
    ),
    expiringSoonBatches: batches.filter(
      (b) =>
        b.availableQuantity > 0 &&
        b.expiryDate >= todayStr &&
        b.expiryDate <= expiringCutoff
    ),
    expiredBatches: batches.filter(
      (b) => b.availableQuantity > 0 && b.expiryDate < todayStr
    ),
    transactions: [...store.inventoryTransactions].reverse(),
    lowStockThreshold: LOW_STOCK_THRESHOLD,
  };
}

export async function addMedicineBatch(
  input: {
    medicineId: string;
    batchNumber: string;
    expiryDate: string;
    quantity: number;
    costPrice: number;
    supplierName?: string;
  },
  now: Date = new Date()
): Promise<{ batch: MedicineBatchRecord; newStockQuantity: number }> {
  const todayStr = getTodayIST(now);
  if (input.expiryDate <= todayStr) {
    throw new ValidationError("Cannot receive an already expired medicine batch.");
  }

  if (isDatabaseConfigured()) {
    return prisma.$transaction(async (tx) => {
      const medicine = await tx.medicine.findUnique({
        where: { id: input.medicineId },
      });
      if (!medicine) throw new NotFoundError("Medicine not found.");

      const batch = await tx.medicineBatch.create({
        data: {
          medicineId: medicine.id,
          batchNumber: input.batchNumber,
          expiryDate: input.expiryDate,
          availableQuantity: input.quantity,
          costPrice: input.costPrice,
          supplierName: input.supplierName || "Clinic Direct Purchase",
        },
      });

      const sellable = await tx.medicineBatch.aggregate({
        where: {
          medicineId: medicine.id,
          availableQuantity: { gt: 0 },
          expiryDate: { gte: todayStr },
        },
        _sum: { availableQuantity: true },
      });
      const newStockQuantity = sellable._sum.availableQuantity ?? 0;

      await tx.medicine.update({
        where: { id: medicine.id },
        data: { stockQuantity: newStockQuantity },
      });

      await tx.inventoryTransaction.create({
        data: {
          medicineId: medicine.id,
          batchId: batch.id,
          type: "PURCHASE_IN",
          quantityDelta: input.quantity,
          balanceAfter: newStockQuantity,
          note: `Received batch ${batch.batchNumber} (exp ${batch.expiryDate})`,
        },
      });

      return {
        batch: {
          id: batch.id,
          medicineId: batch.medicineId,
          medicineName: medicine.name,
          batchNumber: batch.batchNumber,
          expiryDate: batch.expiryDate,
          availableQuantity: batch.availableQuantity,
          costPrice: Number(batch.costPrice),
          supplierName: batch.supplierName ?? undefined,
          receivedAt: batch.receivedAt.toISOString(),
        },
        newStockQuantity,
      };
    });
  }

  const store = getOperationsStore();
  const medicine = store.medicines.get(input.medicineId);
  if (!medicine) {
    throw new NotFoundError("Medicine not found.");
  }

  const nowIso = now.toISOString();
  const batch: MedicineBatchRecord = {
    id: nextSequenceId("batch"),
    medicineId: medicine.id,
    medicineName: medicine.name,
    batchNumber: input.batchNumber,
    expiryDate: input.expiryDate,
    availableQuantity: input.quantity,
    costPrice: input.costPrice,
    supplierName: input.supplierName || "Clinic Direct Purchase",
    receivedAt: nowIso,
  };

  store.batches.set(batch.id, batch);
  const newStockQuantity = syncMedicineStockFromBatches(medicine.id, todayStr);

  const tx: InventoryTransactionRecord = {
    id: nextSequenceId("inv"),
    medicineId: medicine.id,
    medicineName: medicine.name,
    batchId: batch.id,
    batchNumber: batch.batchNumber,
    type: "PURCHASE_IN",
    quantityDelta: input.quantity,
    balanceAfter: newStockQuantity,
    note: `Received batch ${batch.batchNumber} (exp ${batch.expiryDate})`,
    createdAt: nowIso,
  };
  store.inventoryTransactions.push(tx);

  return { batch, newStockQuantity };
}

export async function adjustMedicineStock(
  input: {
    medicineId: string;
    batchId?: string;
    delta: number;
    type: Extract<InventoryMovementType, "MANUAL_ADJUST" | "EXPIRED_WRITEOFF">;
    note: string;
  },
  now: Date = new Date()
) {
  const todayStr = getTodayIST(now);

  if (isDatabaseConfigured()) {
    return prisma.$transaction(async (tx) => {
      const medicine = await tx.medicine.findUnique({
        where: { id: input.medicineId },
      });
      if (!medicine) throw new NotFoundError("Medicine not found.");

      const batches = await tx.medicineBatch.findMany({
        where: input.batchId
          ? { id: input.batchId }
          : { medicineId: medicine.id },
        orderBy: { expiryDate: "asc" },
      });
      if (batches.length === 0) {
        throw new NotFoundError("No medicine batch found to adjust.");
      }

      const target = batches[0];
      const nextQty = target.availableQuantity + input.delta;
      if (nextQty < 0) {
        throw new ConflictError(
          `Batch ${target.batchNumber} only has ${target.availableQuantity} units available.`
        );
      }

      const updatedBatch = await tx.medicineBatch.update({
        where: { id: target.id },
        data: { availableQuantity: nextQty },
      });

      const sellable = await tx.medicineBatch.aggregate({
        where: {
          medicineId: medicine.id,
          availableQuantity: { gt: 0 },
          expiryDate: { gte: todayStr },
        },
        _sum: { availableQuantity: true },
      });
      const newStockQuantity = sellable._sum.availableQuantity ?? 0;

      await tx.medicine.update({
        where: { id: medicine.id },
        data: { stockQuantity: newStockQuantity },
      });

      await tx.inventoryTransaction.create({
        data: {
          medicineId: medicine.id,
          batchId: target.id,
          type: input.type,
          quantityDelta: input.delta,
          balanceAfter: newStockQuantity,
          note: input.note,
        },
      });

      return {
        batch: {
          id: updatedBatch.id,
          medicineId: updatedBatch.medicineId,
          medicineName: medicine.name,
          batchNumber: updatedBatch.batchNumber,
          expiryDate: updatedBatch.expiryDate,
          availableQuantity: updatedBatch.availableQuantity,
          costPrice: Number(updatedBatch.costPrice),
          supplierName: updatedBatch.supplierName ?? undefined,
          receivedAt: updatedBatch.receivedAt.toISOString(),
        },
        newStockQuantity,
      };
    });
  }

  const store = getOperationsStore();
  const medicine = store.medicines.get(input.medicineId);
  if (!medicine) {
    throw new NotFoundError("Medicine not found.");
  }

  const candidateBatches = Array.from(store.batches.values())
    .filter((b) =>
      input.batchId ? b.id === input.batchId : b.medicineId === medicine.id
    )
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));

  if (candidateBatches.length === 0) {
    throw new NotFoundError("No medicine batch found to adjust.");
  }

  const targetBatch = candidateBatches[0];
  const nextBatchQty = targetBatch.availableQuantity + input.delta;
  if (nextBatchQty < 0) {
    throw new ConflictError(
      `Batch ${targetBatch.batchNumber} only has ${targetBatch.availableQuantity} units available.`
    );
  }

  store.batches.set(targetBatch.id, {
    ...targetBatch,
    availableQuantity: nextBatchQty,
  });

  const newStockQuantity = syncMedicineStockFromBatches(medicine.id, todayStr);

  const tx: InventoryTransactionRecord = {
    id: nextSequenceId("inv"),
    medicineId: medicine.id,
    medicineName: medicine.name,
    batchId: targetBatch.id,
    batchNumber: targetBatch.batchNumber,
    type: input.type,
    quantityDelta: input.delta,
    balanceAfter: newStockQuantity,
    note: input.note,
    createdAt: now.toISOString(),
  };
  store.inventoryTransactions.push(tx);

  return { batch: store.batches.get(targetBatch.id)!, newStockQuantity };
}

/**
 * Atomically reserves/deducts stock in First-Expiring-First-Out (FEFO) order,
 * ignoring expired batches so expired stock is never dispensed.
 */
export function allocateStockFEFO(
  medicineId: string,
  quantity: number,
  referenceId: string,
  now: Date = new Date()
): { batchId: string; batchNumber: string; quantity: number }[] {
  const store = getOperationsStore();
  const medicine = store.medicines.get(medicineId);
  if (!medicine || !medicine.isActive) {
    throw new NotFoundError(`Medicine "${medicineId}" is unavailable.`);
  }

  const todayStr = getTodayIST(now);
  const sellableBatches = Array.from(store.batches.values())
    .filter(
      (b) =>
        b.medicineId === medicineId &&
        b.availableQuantity > 0 &&
        b.expiryDate >= todayStr
    )
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));

  const totalAvailable = sellableBatches.reduce(
    (sum, b) => sum + b.availableQuantity,
    0
  );

  if (totalAvailable < quantity) {
    throw new ConflictError(
      `Insufficient stock for ${medicine.name}. Requested ${quantity}, available ${totalAvailable}.`
    );
  }

  let remaining = quantity;
  const allocations: { batchId: string; batchNumber: string; quantity: number }[] =
    [];
  const nowIso = now.toISOString();

  for (const batch of sellableBatches) {
    if (remaining <= 0) break;
    const take = Math.min(remaining, batch.availableQuantity);
    store.batches.set(batch.id, {
      ...batch,
      availableQuantity: batch.availableQuantity - take,
    });
    allocations.push({
      batchId: batch.id,
      batchNumber: batch.batchNumber,
      quantity: take,
    });
    remaining -= take;
  }

  const balanceAfter = syncMedicineStockFromBatches(medicineId, todayStr);

  for (const alloc of allocations) {
    store.inventoryTransactions.push({
      id: nextSequenceId("inv"),
      medicineId,
      medicineName: medicine.name,
      batchId: alloc.batchId,
      batchNumber: alloc.batchNumber,
      type: "SALE_DEDUCT",
      quantityDelta: -alloc.quantity,
      balanceAfter,
      referenceId,
      note: `Allocated for COD order ${referenceId}`,
      createdAt: nowIso,
    });
  }

  return allocations;
}

export function restoreAllocatedBatches(
  medicineId: string,
  allocations: { batchId: string; batchNumber: string; quantity: number }[],
  referenceId: string,
  reason: string,
  now: Date = new Date()
) {
  const store = getOperationsStore();
  const medicine = store.medicines.get(medicineId);
  if (!medicine) return;

  const nowIso = now.toISOString();
  const todayStr = getTodayIST(now);

  for (const alloc of allocations) {
    const batch = store.batches.get(alloc.batchId);
    if (batch) {
      store.batches.set(batch.id, {
        ...batch,
        availableQuantity: batch.availableQuantity + alloc.quantity,
      });
    }
  }

  const balanceAfter = syncMedicineStockFromBatches(medicineId, todayStr);
  const totalRestored = allocations.reduce((sum, a) => sum + a.quantity, 0);

  store.inventoryTransactions.push({
    id: nextSequenceId("inv"),
    medicineId,
    medicineName: medicine.name,
    batchId: allocations[0]?.batchId,
    batchNumber: allocations[0]?.batchNumber,
    type: "CANCEL_RESTORE",
    quantityDelta: totalRestored,
    balanceAfter,
    referenceId,
    note: `Stock restored for ${referenceId}: ${reason}`,
    createdAt: nowIso,
  });
}
