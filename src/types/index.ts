export const CLINIC_TIMEZONE = "Asia/Kolkata";

export type UserRole = "ADMIN" | "STAFF" | "DOCTOR" | "PATIENT";

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: "Administrator",
  STAFF: "Clinic Staff / Pharmacist",
  DOCTOR: "Doctor",
  PATIENT: "Patient",
};
