import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "ClinicCare",
    timezone: process.env.CLINIC_TIMEZONE || "Asia/Kolkata",
    timestamp: new Date().toISOString(),
  });
}
