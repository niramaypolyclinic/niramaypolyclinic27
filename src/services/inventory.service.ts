import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { getOperationsStore, nextSequenceId } from "@/lib/operations-store";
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
  const store = getOperationsStore();
  const todayStr = getTodayIST(now);
  const expiringCutoff = addDaysIST(todayStr, EXPIRING_SOON_DAYS);

  const medicines: PublicMedicine[] = Array.from(store.medicines.values());
  const batches: MedicineBatchRecord[] = Array.from(store.batches.values()).sort(
    (a, b) => a.expiryDate.localeCompare(b.expiryDate)
  );

  const lowStockMedicines = medicines.filter(
    (m) => m.isActive && m.stockQuantity <= LOW_STOCK_THRESHOLD
  );
  const expiringSoonBatches = batches.filter(
    (b) =>
      b.availableQuantity > 0 &&
      b.expiryDate >= todayStr &&
      b.expiryDate <= expiringCutoff
  );
  const expiredBatches = batches.filter(
    (b) => b.availableQuantity > 0 && b.expiryDate < todayStr
  );

  return {
    medicines,
    batches,
    lowStockMedicines,
    expiringSoonBatches,
    expiredBatches,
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
  const store = getOperationsStore();
  const medicine = store.medicines.get(input.medicineId);
  if (!medicine) {
    throw new NotFoundError("Medicine not found.");
  }

  const todayStr = getTodayIST(now);
  if (input.expiryDate <= todayStr) {
    throw new ValidationError("Cannot receive an already expired medicine batch.");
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

  const todayStr = getTodayIST(now);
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
