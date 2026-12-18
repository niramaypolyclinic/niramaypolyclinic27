"use cache";

import { cacheLife, cacheTag } from "next/cache";
import * as catalogService from "@/services/public-catalog.service";
import type { DiagnosticCategoryType } from "@/types/public";

export { formatINR } from "@/lib/format";

export async function getClinicSettings() {
  cacheLife("minutes");
  cacheTag("clinic-catalog");
  return catalogService.getClinicSettings();
}

export async function getActiveDepartments() {
  cacheLife("minutes");
  cacheTag("clinic-catalog");
  return catalogService.getActiveDepartments();
}

export async function getDepartmentBySlug(slug: string) {
  cacheLife("minutes");
  cacheTag("clinic-catalog");
  return catalogService.getDepartmentBySlug(slug);
}

export async function getActiveDoctors(filters?: { departmentSlug?: string }) {
  cacheLife("minutes");
  cacheTag("clinic-catalog");
  return catalogService.getActiveDoctors(filters);
}

export async function getDoctorBySlug(slug: string) {
  cacheLife("minutes");
  cacheTag("clinic-catalog");
  return catalogService.getDoctorBySlug(slug);
}

export async function getDiagnosticServices(category?: DiagnosticCategoryType) {
  cacheLife("minutes");
  cacheTag("clinic-catalog");
  return catalogService.getDiagnosticServices(category);
}

export async function getMedicineCategories() {
  cacheLife("minutes");
  cacheTag("clinic-catalog");
  return catalogService.getMedicineCategories();
}

export async function getMedicines(filters?: {
  categorySlug?: string;
  query?: string;
  prescriptionOnly?: boolean;
}) {
  cacheLife("minutes");
  cacheTag("clinic-catalog");
  return catalogService.getMedicines(filters);
}

export async function getMedicineBySlug(slug: string) {
  cacheLife("minutes");
  cacheTag("clinic-catalog");
  return catalogService.getMedicineBySlug(slug);
}

export async function getFeaturedHomepageData() {
  cacheLife("minutes");
  cacheTag("clinic-catalog");
  return catalogService.getFeaturedHomepageData();
}
