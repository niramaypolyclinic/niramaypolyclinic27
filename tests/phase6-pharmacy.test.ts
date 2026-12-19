import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  ConflictError,
  ForbiddenError,
  PolicyError,
  ValidationError,
} from "../src/lib/errors";
import { getOperationsStore, resetOperationsStore } from "../src/lib/operations-store";
import { addDaysIST, getTodayIST } from "../src/lib/timezone";
import {
  addMedicineBatch,
  getInventoryOverview,
} from "../src/services/inventory.service";
import {
  createCodOrder,
  markOrderCodPaid,
  updateOrderStatus,
  verifyOrderPrescription,
} from "../src/services/pharmacy.service";

describe("Phase 6 online pharmacy, FEFO inventory & COD order engine", () => {
  beforeEach(() => {
    resetOperationsStore();
  });

  it("rejects unserviceable PIN codes and prevents overselling", async () => {
    await assert.rejects(
      createCodOrder({
        customerName: "Out of Zone",
        customerPhone: "9830011111",
        deliveryAddress: "123 Outside Road, Howrah",
        pincode: "711101",
        items: [{ medicineId: "med-dolo-650", quantity: 1 }],
      }),
      PolicyError
    );

    await assert.rejects(
      createCodOrder({
        customerName: "Too Many Units",
        customerPhone: "9830011111",
        deliveryAddress: "Ward 4, Tumni Kawahagi Bazar, South Salmara, Assam",
        pincode: "783127",
        items: [{ medicineId: "med-digital-thermometer", quantity: 50 }],
      }),
      ConflictError
    );
  });

  it("enforces prescription upload and pharmacist approval before fulfillment", async () => {
    await assert.rejects(
      createCodOrder({
        customerName: "Rx Missing",
        customerPhone: "9830011111",
        deliveryAddress: "Ward 4, Tumni Kawahagi Bazar, South Salmara, Assam",
        pincode: "783127",
        items: [{ medicineId: "med-telma-40", quantity: 1 }],
      }),
      ValidationError
    );

    const rxOrder = await createCodOrder({
      customerName: "Rx Patient",
      customerPhone: "9830011111",
      deliveryAddress: "Ward 4, Tumni Kawahagi Bazar, South Salmara, Assam",
      pincode: "783127",
      items: [{ medicineId: "med-telma-40", quantity: 2 }],
      prescriptionFileName: "rx-cardio.pdf",
      prescriptionFileSizeBytes: 240_000,
    });

    assert.equal(rxOrder.orderStatus, "PENDING");
    assert.equal(rxOrder.prescriptionStatus, "PENDING_REVIEW");
    assert.equal(rxOrder.paymentMethod, "COD");
    assert.equal(rxOrder.paymentStatus, "UNPAID");

    // Cannot ship before pharmacist approves Rx
    await assert.rejects(
      updateOrderStatus(rxOrder.id, "SHIPPED"),
      PolicyError
    );

    const approved = await verifyOrderPrescription(rxOrder.id, "APPROVED");
    assert.equal(approved.prescriptionStatus, "APPROVED");
    assert.equal(approved.orderStatus, "CONFIRMED");

    const delivered = await updateOrderStatus(rxOrder.id, "DELIVERED");
    assert.equal(delivered.orderStatus, "DELIVERED");
    assert.equal(delivered.paymentStatus, "UNPAID");

    const paid = await markOrderCodPaid(rxOrder.id);
    assert.equal(paid.paymentStatus, "PAID");
  });

  it("allocates batches in FEFO order and restores stock on cancellation", async () => {
    const earlierExpiry = addDaysIST(getTodayIST(), 45);
    await addMedicineBatch({
      medicineId: "med-dolo-650",
      batchNumber: "EARLY-EXP-01",
      expiryDate: earlierExpiry,
      quantity: 5,
      costPrice: 20,
    });

    const beforeStock = getOperationsStore().medicines.get("med-dolo-650")!.stockQuantity;
    assert.equal(beforeStock, 125);

    const order = await createCodOrder({
      customerName: "FEFO Buyer",
      customerPhone: "9830077777",
      deliveryAddress: "Main Road, Tumni Kawahagi Bazar, South Salmara, Assam",
      pincode: "783127",
      items: [{ medicineId: "med-dolo-650", quantity: 7 }],
      idempotencyKey: "dup-check-1",
    });

    // Duplicate call with same idempotencyKey returns same order without double-deducting
    const duplicateOrder = await createCodOrder({
      customerName: "FEFO Buyer",
      customerPhone: "9830077777",
      deliveryAddress: "Main Road, Tumni Kawahagi Bazar, South Salmara, Assam",
      pincode: "783127",
      items: [{ medicineId: "med-dolo-650", quantity: 7 }],
      idempotencyKey: "dup-check-1",
    });
    assert.equal(duplicateOrder.id, order.id);

    // Verify FEFO took all 5 from EARLY-EXP-01 first, then 2 from seed batch
    assert.equal(order.items[0].batchAllocations[0].batchNumber, "EARLY-EXP-01");
    assert.equal(order.items[0].batchAllocations[0].quantity, 5);
    assert.equal(order.items[0].batchAllocations[1].quantity, 2);
    assert.equal(
      getOperationsStore().medicines.get("med-dolo-650")!.stockQuantity,
      118
    );

    // Cancel restores exact stock and creates CANCEL_RESTORE ledger entry
    const cancelled = await updateOrderStatus(order.id, "CANCELLED", "Customer cancelled");
    assert.equal(cancelled.orderStatus, "CANCELLED");
    assert.equal(
      getOperationsStore().medicines.get("med-dolo-650")!.stockQuantity,
      125
    );

    const inv = await getInventoryOverview();
    assert.ok(inv.transactions.some((t) => t.type === "CANCEL_RESTORE"));
  });

  it("resolves medicines by slug when cart holds stale or legacy IDs", async () => {
    const order = await createCodOrder({
      customerName: "Slug Fallback Buyer",
      customerPhone: "9830088888",
      deliveryAddress: "Main Road, Tumni Kawahagi Bazar, South Salmara, Assam",
      pincode: "783127",
      items: [
        {
          medicineId: "stale-id-volini",
          slug: "volini-pain-relief-gel-75g",
          quantity: 1,
        },
      ],
    });
    assert.equal(order.orderStatus, "CONFIRMED");
    assert.equal(order.items[0].medicineId, "med-volini-gel");
  });

  it("enforces patient ownership and pre-dispatch rules on order cancellation", async () => {
    const order = await createCodOrder({
      userId: "user-patient-1",
      customerName: "Owned Order Patient",
      customerPhone: "9830099999",
      deliveryAddress: "Main Road, Tumni Kawahagi Bazar, South Salmara, Assam",
      pincode: "783127",
      items: [{ medicineId: "med-dolo-650", quantity: 1 }],
    });

    await assert.rejects(
      updateOrderStatus(order.id, "CANCELLED", "Unauthorized attempt", new Date(), {
        role: "PATIENT",
        userId: "user-other",
        phone: "9830000000",
        email: "other@example.com",
      }),
      ForbiddenError
    );

    const processing = await updateOrderStatus(order.id, "PROCESSING");
    assert.equal(processing.orderStatus, "PROCESSING");

    await assert.rejects(
      updateOrderStatus(order.id, "CANCELLED", "Too late", new Date(), {
        role: "PATIENT",
        userId: "user-patient-1",
        phone: "9830099999",
      }),
      PolicyError
    );
  });
});
