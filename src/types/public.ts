export type DiagnosticCategoryType = "X_RAY" | "BLOOD_TEST";

export interface ClinicPublicSettings {
  clinicName: string;
  tagline: string;
  phone: string;
  emergencyPhone: string;
  whatsappNumber: string;
  email: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  timezone: string;
  openingHours: {
    days: string;
    hours: string;
  }[];
  mapEmbedUrl: string;
  mapDirectionsUrl: string;
  deliveryCharge: number;
  freeDeliveryThreshold: number;
  serviceablePincodes: string[];
  cancellationPolicyHours: number;
  socialLinks: {
    facebook?: string;
    instagram?: string;
    linkedin?: string;
  };
}

export interface PublicDepartment {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  imageUrl: string;
  iconName:
    | "Stethoscope"
    | "HeartPulse"
    | "Bone"
    | "Sparkles"
    | "Baby"
    | "Activity"
    | "Ear";
  highlights: string[];
  isActive: boolean;
}

export interface PublicDoctor {
  id: string;
  slug: string;
  fullName: string;
  qualification: string;
  specialization: string;
  departmentSlug: string;
  departmentName: string;
  experienceYears: number;
  consultationFee: number;
  biography: string;
  availableDays: string[];
  workingHoursLabel: string;
  slotDurationMinutes: number;
  breakTimeLabel: string;
  languages: string[];
  imageUrl: string;
  isFeatured: boolean;
  isActive: boolean;
}

export interface PublicDiagnosticService {
  id: string;
  slug: string;
  name: string;
  category: DiagnosticCategoryType;
  price: number;
  discountedPrice?: number;
  shortDescription: string;
  description: string;
  preparationInstructions: string;
  reportTurnaround: string;
  operatingHours: string;
  imageUrl: string;
  isActive: boolean;
}

export interface PublicMedicineCategory {
  id: string;
  slug: string;
  name: string;
  description: string;
}

export interface PublicMedicine {
  id: string;
  slug: string;
  name: string;
  brand: string;
  categorySlug: string;
  categoryName: string;
  composition: string;
  description: string;
  packSize: string;
  price: number;
  discountedPrice?: number;
  stockQuantity: number;
  sku: string;
  prescriptionRequired: boolean;
  imageUrl: string;
  isFeatured: boolean;
  isActive: boolean;
}

export interface CartItem {
  medicineId: string;
  slug: string;
  name: string;
  brand: string;
  packSize: string;
  unitPrice: number;
  originalPrice: number;
  quantity: number;
  maxStock: number;
  prescriptionRequired: boolean;
  imageUrl: string;
}
