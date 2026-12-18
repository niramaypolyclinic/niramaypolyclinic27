import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import {
  addMedicineBatch,
  adjustMedicineStock,
  getInventoryOverview,
} from "@/services/inventory.service";
import {
  addMedicineBatchSchema,
  adjustMedicineStockSchema,
} from "@/validations/pharmacy";

export async function GET() {
  try {
    const overview = await getInventoryOverview();
    return NextResponse.json(overview);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (body?.mode === "ADJUST") {
      const parsed = adjustMedicineStockSchema.parse(body);
      const result = await adjustMedicineStock(parsed);
      return NextResponse.json(result, { status: 201 });
    }

    const parsed = addMedicineBatchSchema.parse(body);
    const result = await addMedicineBatch(parsed);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
