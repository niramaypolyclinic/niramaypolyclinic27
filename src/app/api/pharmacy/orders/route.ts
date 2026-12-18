import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { requireRole } from "@/lib/permissions";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { createCodOrder, listPharmacyOrders } from "@/services/pharmacy.service";
import type { OrderStatus } from "@/types/operations";
import { createCodOrderSchema } from "@/validations/pharmacy";

export async function GET(request: Request) {
  try {
    const session = await requireRole(["ADMIN", "STAFF", "PATIENT"]);
    const { searchParams } = new URL(request.url);
    const status = (searchParams.get("status") as OrderStatus) || undefined;
    const phone =
      session?.user.role === "PATIENT" && session.user.phone
        ? session.user.phone
        : searchParams.get("phone") ?? undefined;

    const orders = await listPharmacyOrders({
      status,
      phone,
      query: searchParams.get("query") ?? undefined,
    });
    return NextResponse.json({ orders });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const rate = checkRateLimit({
      key: `cod-order:${getClientIp(request)}`,
      limit: 15,
      windowMs: 60_000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many order requests. Please wait a minute." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = createCodOrderSchema.parse(body);
    const order = await createCodOrder(parsed);
    revalidateTag("clinic-catalog", { expire: 0 });
    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
