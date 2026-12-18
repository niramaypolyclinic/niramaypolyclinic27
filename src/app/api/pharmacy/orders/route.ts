import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { auth } from "@/lib/auth";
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
    const isPatient = session?.user.role === "PATIENT";
    const orders = await listPharmacyOrders({
      status,
      userId: isPatient ? session.user.id : undefined,
      phone: isPatient
        ? session.user.phone ?? undefined
        : searchParams.get("phone") ?? undefined,
      email: isPatient ? session.user.email ?? undefined : undefined,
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

    const session = await auth().catch(() => null);
    const body = await request.json();
    const parsed = createCodOrderSchema.parse(body);
    const order = await createCodOrder({
      ...parsed,
      userId: session?.user?.id,
    });
    revalidateTag("clinic-catalog", { expire: 0 });
    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
