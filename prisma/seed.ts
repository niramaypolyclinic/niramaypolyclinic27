import "dotenv/config";
import { PrismaClient, Role } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { Pool } from "pg";
import {
  PREVIEW_CLINIC_SETTINGS,
  PREVIEW_DEPARTMENTS,
  PREVIEW_DIAGNOSTIC_SERVICES,
  PREVIEW_DOCTORS,
  PREVIEW_MEDICINE_CATEGORIES,
  PREVIEW_MEDICINES,
} from "../src/lib/clinic-seed-preview";

function addDays(days: number): string {
  const dt = new Date(Date.now() + days * 86400_000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(dt);
}

async function main() {
  const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
  if (!connectionString || connectionString.includes("your-project.supabase.co")) {
    throw new Error(
      "Set a real DIRECT_URL / DATABASE_URL in .env before running prisma/seed.ts."
    );
  }

  const pool = new Pool({ connectionString });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  try {
    const devSeedPassword =
      process.env.SEED_DEFAULT_PASSWORD || "ClinicCare@2026";
    const passwordHash = await bcrypt.hash(devSeedPassword, 12);

    // 1. Clinic Settings
    await prisma.clinicSetting.upsert({
      where: { id: "default" },
      update: {
        clinicName: PREVIEW_CLINIC_SETTINGS.clinicName,
        tagline: PREVIEW_CLINIC_SETTINGS.tagline,
        phone: PREVIEW_CLINIC_SETTINGS.phone,
        emergencyPhone: PREVIEW_CLINIC_SETTINGS.emergencyPhone,
        whatsappNumber: PREVIEW_CLINIC_SETTINGS.whatsappNumber,
        email: PREVIEW_CLINIC_SETTINGS.email,
        address: PREVIEW_CLINIC_SETTINGS.address,
        city: PREVIEW_CLINIC_SETTINGS.city,
        state: PREVIEW_CLINIC_SETTINGS.state,
        pincode: PREVIEW_CLINIC_SETTINGS.pincode,
        timezone: PREVIEW_CLINIC_SETTINGS.timezone,
        openingHoursJson: PREVIEW_CLINIC_SETTINGS.openingHours,
        mapEmbedUrl: PREVIEW_CLINIC_SETTINGS.mapEmbedUrl,
        mapDirectionsUrl: PREVIEW_CLINIC_SETTINGS.mapDirectionsUrl,
        deliveryCharge: PREVIEW_CLINIC_SETTINGS.deliveryCharge,
        freeDeliveryThreshold: PREVIEW_CLINIC_SETTINGS.freeDeliveryThreshold,
        serviceablePincodes: PREVIEW_CLINIC_SETTINGS.serviceablePincodes,
        cancellationPolicyHours:
          PREVIEW_CLINIC_SETTINGS.cancellationPolicyHours,
        socialLinksJson: PREVIEW_CLINIC_SETTINGS.socialLinks,
      },
      create: {
        id: "default",
        clinicName: PREVIEW_CLINIC_SETTINGS.clinicName,
        tagline: PREVIEW_CLINIC_SETTINGS.tagline,
        phone: PREVIEW_CLINIC_SETTINGS.phone,
        emergencyPhone: PREVIEW_CLINIC_SETTINGS.emergencyPhone,
        whatsappNumber: PREVIEW_CLINIC_SETTINGS.whatsappNumber,
        email: PREVIEW_CLINIC_SETTINGS.email,
        address: PREVIEW_CLINIC_SETTINGS.address,
        city: PREVIEW_CLINIC_SETTINGS.city,
        state: PREVIEW_CLINIC_SETTINGS.state,
        pincode: PREVIEW_CLINIC_SETTINGS.pincode,
        timezone: PREVIEW_CLINIC_SETTINGS.timezone,
        openingHoursJson: PREVIEW_CLINIC_SETTINGS.openingHours,
        mapEmbedUrl: PREVIEW_CLINIC_SETTINGS.mapEmbedUrl,
        mapDirectionsUrl: PREVIEW_CLINIC_SETTINGS.mapDirectionsUrl,
        deliveryCharge: PREVIEW_CLINIC_SETTINGS.deliveryCharge,
        freeDeliveryThreshold: PREVIEW_CLINIC_SETTINGS.freeDeliveryThreshold,
        serviceablePincodes: PREVIEW_CLINIC_SETTINGS.serviceablePincodes,
        cancellationPolicyHours:
          PREVIEW_CLINIC_SETTINGS.cancellationPolicyHours,
        socialLinksJson: PREVIEW_CLINIC_SETTINGS.socialLinks,
      },
    });

    // 2. Staff & Demo Users
    const adminUser = await prisma.user.upsert({
      where: { email: "admin@cliniccare.in" },
      update: { name: "Clinic Administrator", role: Role.ADMIN, isActive: true },
      create: {
        name: "Clinic Administrator",
        email: "admin@cliniccare.in",
        phone: "9830041250",
        passwordHash,
        role: Role.ADMIN,
      },
    });

    await prisma.user.upsert({
      where: { email: "pharmacy@cliniccare.in" },
      update: { name: "Ritu Roy (Pharmacist)", role: Role.STAFF, isActive: true },
      create: {
        name: "Ritu Roy (Pharmacist)",
        email: "pharmacy@cliniccare.in",
        phone: "9830041255",
        passwordHash,
        role: Role.STAFF,
      },
    });

    const patientUser = await prisma.user.upsert({
      where: { email: "patient@cliniccare.in" },
      update: { name: "Anirban Chatterjee", role: Role.PATIENT, isActive: true },
      create: {
        name: "Anirban Chatterjee",
        email: "patient@cliniccare.in",
        phone: "9830123456",
        passwordHash,
        role: Role.PATIENT,
      },
    });

    const samplePatient = await prisma.patient.upsert({
      where: { phone: "9830123456" },
      update: { userId: patientUser.id, fullName: "Anirban Chatterjee" },
      create: {
        userId: patientUser.id,
        fullName: "Anirban Chatterjee",
        phone: "9830123456",
        email: "patient@cliniccare.in",
        age: 52,
        gender: "MALE",
        dpdpConsentAt: new Date(),
      },
    });

    await prisma.notificationConsent.upsert({
      where: { phone: "9830123456" },
      update: { whatsappOptIn: true, emailOptIn: true },
      create: {
        phone: "9830123456",
        email: "patient@cliniccare.in",
        whatsappOptIn: true,
        emailOptIn: true,
      },
    });

    // 3. Departments
    const deptBySlug = new Map<string, string>();
    for (const dept of PREVIEW_DEPARTMENTS) {
      const saved = await prisma.department.upsert({
        where: { slug: dept.slug },
        update: {
          name: dept.name,
          shortDescription: dept.shortDescription,
          description: dept.description,
          imageUrl: dept.imageUrl,
          iconName: dept.iconName,
          highlights: dept.highlights,
          isActive: dept.isActive,
        },
        create: {
          slug: dept.slug,
          name: dept.name,
          shortDescription: dept.shortDescription,
          description: dept.description,
          imageUrl: dept.imageUrl,
          iconName: dept.iconName,
          highlights: dept.highlights,
          isActive: dept.isActive,
        },
      });
      deptBySlug.set(saved.slug, saved.id);
    }

    // 4. Three Initial Doctors + Doctor Accounts + Schedules
    const schedulePresets: Record<
      string,
      {
        workingDays: number[];
        shiftsJson: { start: string; end: string }[];
        breaksJson: { start: string; end: string }[];
        maxDailyAppointments: number;
      }
    > = {
      "dr-rahul-sharma": {
        workingDays: [1, 2, 3, 4, 5, 6],
        shiftsJson: [{ start: "10:00", end: "14:00" }],
        breaksJson: [{ start: "12:00", end: "12:15" }],
        maxDailyAppointments: 15,
      },
      "dr-priya-nair": {
        workingDays: [1, 2, 3, 5, 6],
        shiftsJson: [
          { start: "09:30", end: "13:30" },
          { start: "17:00", end: "19:30" },
        ],
        breaksJson: [{ start: "11:30", end: "11:45" }],
        maxDailyAppointments: 24,
      },
      "dr-arjun-mehta": {
        workingDays: [1, 3, 4, 5, 6],
        shiftsJson: [{ start: "16:00", end: "20:00" }],
        breaksJson: [{ start: "18:00", end: "18:20" }],
        maxDailyAppointments: 12,
      },
    };

    for (const [index, doc] of PREVIEW_DOCTORS.entries()) {
      const departmentId = deptBySlug.get(doc.departmentSlug)!;
      const docEmail = `${doc.slug}@cliniccare.in`;
      const docUser = await prisma.user.upsert({
        where: { email: docEmail },
        update: { name: doc.fullName, role: Role.DOCTOR, isActive: true },
        create: {
          name: doc.fullName,
          email: docEmail,
          phone: `983004126${index + 1}`,
          passwordHash,
          role: Role.DOCTOR,
        },
      });

      const savedDoc = await prisma.doctor.upsert({
        where: { slug: doc.slug },
        update: {
          userId: docUser.id,
          fullName: doc.fullName,
          qualification: doc.qualification,
          specialization: doc.specialization,
          departmentId,
          experienceYears: doc.experienceYears,
          consultationFee: doc.consultationFee,
          biography: doc.biography,
          availableDays: doc.availableDays,
          workingHoursLabel: doc.workingHoursLabel,
          slotDurationMinutes: doc.slotDurationMinutes,
          breakTimeLabel: doc.breakTimeLabel,
          languages: doc.languages,
          imageUrl: doc.imageUrl,
          isFeatured: doc.isFeatured,
          isActive: doc.isActive,
        },
        create: {
          userId: docUser.id,
          slug: doc.slug,
          fullName: doc.fullName,
          qualification: doc.qualification,
          specialization: doc.specialization,
          departmentId,
          experienceYears: doc.experienceYears,
          consultationFee: doc.consultationFee,
          biography: doc.biography,
          availableDays: doc.availableDays,
          workingHoursLabel: doc.workingHoursLabel,
          slotDurationMinutes: doc.slotDurationMinutes,
          breakTimeLabel: doc.breakTimeLabel,
          languages: doc.languages,
          imageUrl: doc.imageUrl,
          isFeatured: doc.isFeatured,
          isActive: doc.isActive,
        },
      });

      const preset = schedulePresets[doc.slug];
      await prisma.doctorSchedule.upsert({
        where: { doctorId: savedDoc.id },
        update: {
          workingDays: preset.workingDays,
          shiftsJson: preset.shiftsJson,
          breaksJson: preset.breaksJson,
          slotDurationMinutes: doc.slotDurationMinutes,
          maxDailyAppointments: preset.maxDailyAppointments,
        },
        create: {
          doctorId: savedDoc.id,
          workingDays: preset.workingDays,
          shiftsJson: preset.shiftsJson,
          breaksJson: preset.breaksJson,
          slotDurationMinutes: doc.slotDurationMinutes,
          maxDailyAppointments: preset.maxDailyAppointments,
        },
      });
    }

    // 5. Diagnostic Services
    await prisma.diagnosticService.deleteMany({
      where: {
        slug: {
          in: [
            "ultrasonography-usg-color-doppler",
            "liver-kidney-function-panel",
            "hormones-vitamins-biopsy-fnac",
          ],
        },
        bookings: { none: {} },
      },
    });
    for (const srv of PREVIEW_DIAGNOSTIC_SERVICES) {
      await prisma.diagnosticService.upsert({
        where: { slug: srv.slug },
        update: {
          name: srv.name,
          category: srv.category,
          price: srv.price,
          discountedPrice: srv.discountedPrice ?? null,
          shortDescription: srv.shortDescription,
          description: srv.description,
          preparationInstructions: srv.preparationInstructions,
          reportTurnaround: srv.reportTurnaround,
          operatingHours: srv.operatingHours,
          imageUrl: srv.imageUrl,
          isActive: srv.isActive,
        },
        create: {
          slug: srv.slug,
          name: srv.name,
          category: srv.category,
          price: srv.price,
          discountedPrice: srv.discountedPrice ?? null,
          shortDescription: srv.shortDescription,
          description: srv.description,
          preparationInstructions: srv.preparationInstructions,
          reportTurnaround: srv.reportTurnaround,
          operatingHours: srv.operatingHours,
          imageUrl: srv.imageUrl,
          isActive: srv.isActive,
        },
      });
    }

    // 6. Pharmacy Categories, Medicines, Batches & Initial Ledger
    const catBySlug = new Map<string, string>();
    for (const cat of PREVIEW_MEDICINE_CATEGORIES) {
      const saved = await prisma.medicineCategory.upsert({
        where: { slug: cat.slug },
        update: { name: cat.name, description: cat.description },
        create: {
          slug: cat.slug,
          name: cat.name,
          description: cat.description,
        },
      });
      catBySlug.set(saved.slug, saved.id);
    }

    for (const [idx, med] of PREVIEW_MEDICINES.entries()) {
      const categoryId = catBySlug.get(med.categorySlug)!;
      const savedMed = await prisma.medicine.upsert({
        where: { slug: med.slug },
        update: {
          name: med.name,
          brand: med.brand,
          categoryId,
          composition: med.composition,
          description: med.description,
          packSize: med.packSize,
          price: med.price,
          discountedPrice: med.discountedPrice ?? null,
          prescriptionRequired: med.prescriptionRequired,
          imageUrl: med.imageUrl,
          isFeatured: med.isFeatured,
          isActive: med.isActive,
        },
        create: {
          slug: med.slug,
          sku: med.sku,
          name: med.name,
          brand: med.brand,
          categoryId,
          composition: med.composition,
          description: med.description,
          packSize: med.packSize,
          price: med.price,
          discountedPrice: med.discountedPrice ?? null,
          stockQuantity: med.stockQuantity,
          prescriptionRequired: med.prescriptionRequired,
          imageUrl: med.imageUrl,
          isFeatured: med.isFeatured,
          isActive: med.isActive,
        },
      });

      const batchNumber = `CC26-${String(idx + 101)}`;
      const existingBatch = await prisma.medicineBatch.findUnique({
        where: {
          medicineId_batchNumber: {
            medicineId: savedMed.id,
            batchNumber,
          },
        },
      });

      if (!existingBatch) {
        const batch = await prisma.medicineBatch.create({
          data: {
            medicineId: savedMed.id,
            batchNumber,
            expiryDate: addDays(idx === 9 ? 35 : 365 + idx * 30),
            availableQuantity: med.stockQuantity,
            costPrice: Math.round((med.discountedPrice ?? med.price) * 0.72),
            supplierName: "MedPlus Wholesale Kolkata",
          },
        });

        await prisma.inventoryTransaction.create({
          data: {
            medicineId: savedMed.id,
            batchId: batch.id,
            type: "PURCHASE_IN",
            quantityDelta: med.stockQuantity,
            balanceAfter: med.stockQuantity,
            note: "Initial seeded clinic pharmacy stock",
          },
        });
      }
    }

    await prisma.auditLog.create({
      data: {
        actorUserId: adminUser.id,
        actorName: adminUser.name,
        actorRole: adminUser.role,
        action: "SEED_DATABASE",
        entityType: "System",
        entityId: samplePatient.id,
        summary: "Seeded ClinicCare departments, 3 doctors, diagnostics, pharmacy, and roles.",
      },
    });

    console.log("ClinicCare database seeded successfully.");
    console.log("Seeded accounts (default dev password from SEED_DEFAULT_PASSWORD or ClinicCare@2026):");
    console.log(" - Admin: admin@cliniccare.in");
    console.log(" - Staff/Pharmacist: pharmacy@cliniccare.in");
    console.log(" - Doctor: dr-rahul-sharma@cliniccare.in");
    console.log(" - Patient: patient@cliniccare.in");
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
