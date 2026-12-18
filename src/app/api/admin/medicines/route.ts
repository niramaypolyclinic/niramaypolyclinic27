import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import {
  createMedicineCategory,
  listAdminCategories,
  listAdminMedicines,
  upsertMedicine,
} from "@/services/admin.service";
import {
  createMedicineCategorySchema,
  upsertMedicineSchema,
} from "@/validations/admin";

export async function GET() {
  try {
    const [medicines, categories] = await Promise.all([
      listAdminMedicines(),
      listAdminCategories(),
    ]);
    return NextResponse.json({ medicines, categories });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (body?.mode === "CREATE_CATEGORY") {
      const parsed = createMedicineCategorySchema.parse(body);
      const category = await createMedicineCategory(parsed);
      return NextResponse.json({ category }, { status: 201 });
    }

    const parsed = upsertMedicineSchema.parse(body);
    const medicine = await upsertMedicine(parsed);
    return NextResponse.json({ medicine }, { status: parsed.id ? 200 : 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
