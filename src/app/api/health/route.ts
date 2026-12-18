import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db-mode";
import { prisma } from "@/lib/prisma";

export async function GET() {
  let database: "connected" | "not_configured" | "error" = "not_configured";

  if (isDatabaseConfigured()) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      database = "connected";
    } catch {
      database = "error";
    }
  }

  return NextResponse.json({
    status: database === "error" ? "degraded" : "ok",
    service: "Niramay Polyclinic",
    timezone: process.env.CLINIC_TIMEZONE || "Asia/Kolkata",
    database,
    timestamp: new Date().toISOString(),
  });
}
