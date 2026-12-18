import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { createCodOrder, listPharmacyOrders } from "@/services/pharmacy.service";
import type { OrderStatus } from "@/types/operations";
import { createCodOrderSchema } from "@/validations/pharmacy";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const status = (searchParams.get("status") as OrderStatus) || undefined;
    const orders = await listPharmacyOrders({
      status,
      phone: searchParams.get("phone") ?? undefined,
      query: searchParams.get("query") ?? undefined,
    });
    return NextResponse.json({ orders });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = createCodOrderSchema.parse(body);
    const order = await createCodOrder(parsed);
    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
