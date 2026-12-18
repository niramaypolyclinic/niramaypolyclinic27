import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { requireRole } from "@/lib/permissions";
import {
  createMedicineCategory,
  deleteMedicine,
  deleteMedicineCategory,
  listAdminCategories,
  listAdminMedicines,
  updateMedicineCategory,
  upsertMedicine,
} from "@/services/admin.service";
import {
  createMedicineCategorySchema,
  updateMedicineCategorySchema,
  upsertMedicineSchema,
} from "@/validations/admin";

export async function GET() {
  try {
    await requireRole(["ADMIN", "STAFF"]);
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
    await requireRole(["ADMIN", "STAFF"]);
    const body = await request.json();
    if (body?.mode === "CREATE_CATEGORY") {
      const parsed = createMedicineCategorySchema.parse(body);
      const category = await createMedicineCategory(parsed);
      revalidateTag("clinic-catalog", { expire: 0 });
      return NextResponse.json({ category }, { status: 201 });
    }

    if (body?.mode === "UPDATE_CATEGORY") {
      const parsed = updateMedicineCategorySchema.parse(body);
      const category = await updateMedicineCategory(parsed);
      revalidateTag("clinic-catalog", { expire: 0 });
      return NextResponse.json({ category }, { status: 200 });
    }

    const parsed = upsertMedicineSchema.parse(body);
    const medicine = await upsertMedicine(parsed);
    revalidateTag("clinic-catalog", { expire: 0 });
    return NextResponse.json({ medicine }, { status: parsed.id ? 200 : 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    await requireRole(["ADMIN", "STAFF"]);
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id")?.trim() ?? "";
    const type = searchParams.get("type")?.trim() ?? "medicine";
    if (!id) {
      return NextResponse.json({ error: "id is required." }, { status: 400 });
    }
    if (type === "category") {
      await deleteMedicineCategory(id);
    } else {
      await deleteMedicine(id);
    }
    revalidateTag("clinic-catalog", { expire: 0 });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
