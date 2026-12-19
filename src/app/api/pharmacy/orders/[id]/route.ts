import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { ForbiddenError } from "@/lib/errors";
import { requireRole } from "@/lib/permissions";
import {
  deleteOrder,
  editOrderDetails,
  markOrderCodPaid,
  updateOrderStatus,
  verifyOrderPrescription,
} from "@/services/pharmacy.service";
import { updateOrderActionSchema } from "@/validations/pharmacy";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireRole(["ADMIN", "STAFF", "PATIENT"]);
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateOrderActionSchema.parse(body);

    if (
      session?.user.role === "PATIENT" &&
      (parsed.action !== "UPDATE_STATUS" || parsed.orderStatus !== "CANCELLED")
    ) {
      throw new ForbiddenError("Patients may only cancel eligible orders.");
    }

    if (parsed.action === "VERIFY_PRESCRIPTION") {
      const order = await verifyOrderPrescription(
        id,
        parsed.decision,
        parsed.note
      );
      revalidateTag("clinic-catalog", { expire: 0 });
      return NextResponse.json({ order });
    }

    if (parsed.action === "MARK_COD_PAID") {
      const order = await markOrderCodPaid(id);
      return NextResponse.json({ order });
    }

    if (parsed.action === "EDIT_DETAILS") {
      if (session?.user.role === "PATIENT") {
        throw new ForbiddenError("Only clinic staff or admin may edit order details.");
      }
      const order = await editOrderDetails(id, parsed);
      revalidateTag("clinic-catalog", { expire: 0 });
      return NextResponse.json({ order });
    }

    const order = await updateOrderStatus(
      id,
      parsed.orderStatus,
      parsed.reason,
      new Date(),
      session?.user
        ? {
            role: session.user.role,
            userId: session.user.id,
            phone: session.user.phone,
            email: session.user.email,
          }
        : undefined
    );
    revalidateTag("clinic-catalog", { expire: 0 });
    return NextResponse.json({ order });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole(["ADMIN", "STAFF"]);
    const { id } = await context.params;
    await deleteOrder(id);
    revalidateTag("clinic-catalog", { expire: 0 });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
