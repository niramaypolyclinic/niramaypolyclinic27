import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { requireRole } from "@/lib/permissions";
import {
  generateCsvReport,
  type ReportExportType,
} from "@/services/admin.service";

const VALID_TYPES: ReportExportType[] = [
  "appointments",
  "diagnostics",
  "orders",
  "cod-collection",
  "low-stock",
];

export async function GET(request: Request) {
  try {
    await requireRole(["ADMIN", "STAFF"]);
    const { searchParams } = new URL(request.url);
    const rawType = (searchParams.get("type") ?? "appointments") as ReportExportType;
    if (!VALID_TYPES.includes(rawType)) {
      return NextResponse.json(
        { error: "Invalid report export type." },
        { status: 400 }
      );
    }

    const { filename, csv } = await generateCsvReport(rawType);
    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
