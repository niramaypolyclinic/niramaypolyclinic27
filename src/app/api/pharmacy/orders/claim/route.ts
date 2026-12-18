import { NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api-response";
import { requireRole } from "@/lib/permissions";
import { claimPharmacyOrder } from "@/services/pharmacy.service";

const claimSchema = z.object({
  orderNumber: z.string().trim().min(4, "Order number is required."),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter the 10-digit mobile number used on the order."),
});

export async function POST(request: Request) {
  try {
    const session = await requireRole(["PATIENT", "ADMIN", "STAFF"]);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Please sign in to link an order to your portal." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = claimSchema.parse(body);
    const order = await claimPharmacyOrder({
      orderNumber: parsed.orderNumber,
      phone: parsed.phone,
      userId: session.user.id,
    });

    return NextResponse.json({ order });
  } catch (error) {
    return handleApiError(error);
  }
}
