import type { MetadataRoute } from "next";
import {
  getActiveDepartments,
  getActiveDoctors,
  getMedicines,
} from "@/services/public-catalog.service";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  const [departments, doctors, medicines] = await Promise.all([
    getActiveDepartments(),
    getActiveDoctors(),
    getMedicines(),
  ]);

  const staticRoutes = [
    "",
    "/about",
    "/doctors",
    "/departments",
    "/diagnostics",
    "/diagnostics/xray",
    "/diagnostics/blood-tests",
    "/pharmacy",
    "/contact",
    "/book-appointment",
    "/privacy-policy",
    "/terms",
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    changeFrequency: "weekly" as const,
    priority: route === "" ? 1 : 0.8,
  }));

  const doctorRoutes = doctors.map((doc) => ({
    url: `${baseUrl}/doctors/${doc.slug}`,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const departmentRoutes = departments.map((dept) => ({
    url: `${baseUrl}/departments/${dept.slug}`,
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  const medicineRoutes = medicines.map((med) => ({
    url: `${baseUrl}/pharmacy/${med.slug}`,
    changeFrequency: "daily" as const,
    priority: 0.7,
  }));

  return [
    ...staticRoutes,
    ...doctorRoutes,
    ...departmentRoutes,
    ...medicineRoutes,
  ];
}
