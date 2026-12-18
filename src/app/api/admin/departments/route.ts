import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import {
  deleteDepartment,
  listAdminDepartments,
  upsertDepartment,
} from "@/services/admin.service";
import { upsertDepartmentSchema } from "@/validations/admin";

export async function GET() {
  try {
    const departments = await listAdminDepartments();
    return NextResponse.json({ departments });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = upsertDepartmentSchema.parse(body);
    const department = await upsertDepartment(parsed);
    return NextResponse.json({ department }, { status: parsed.id ? 200 : 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id")?.trim() ?? "";
    if (!id) {
      return NextResponse.json({ error: "id is required." }, { status: 400 });
    }
    await deleteDepartment(id);
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
