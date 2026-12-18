import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import {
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
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateOrderActionSchema.parse(body);

    if (parsed.action === "VERIFY_PRESCRIPTION") {
      const order = await verifyOrderPrescription(
        id,
        parsed.decision,
        parsed.note
      );
      return NextResponse.json({ order });
    }

    if (parsed.action === "MARK_COD_PAID") {
      const order = await markOrderCodPaid(id);
      return NextResponse.json({ order });
    }

    const order = await updateOrderStatus(
      id,
      parsed.orderStatus,
      parsed.reason
    );
    return NextResponse.json({ order });
  } catch (error) {
    return handleApiError(error);
  }
}
