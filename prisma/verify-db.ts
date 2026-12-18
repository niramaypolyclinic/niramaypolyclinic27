import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

async function verify() {
  const connectionString = process.env.DATABASE_URL || process.env.DIRECT_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL / DIRECT_URL not set in .env");
  }

  const pool = new Pool({ connectionString });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

  try {
    await prisma.$queryRaw`SELECT 1`;
    const [
      departments,
      doctors,
      schedules,
      diagnosticServices,
      categories,
      medicines,
      batches,
      users,
      clinicSettings,
    ] = await Promise.all([
      prisma.department.count(),
      prisma.doctor.count(),
      prisma.doctorSchedule.count(),
      prisma.diagnosticService.count(),
      prisma.medicineCategory.count(),
      prisma.medicine.count(),
      prisma.medicineBatch.count(),
      prisma.user.count(),
      prisma.clinicSetting.count(),
    ]);

    console.log("Supabase PostgreSQL live verification:", {
      departments,
      doctors,
      schedules,
      diagnosticServices,
      categories,
      medicines,
      batches,
      users,
      clinicSettings,
    });

    if (
      departments < 7 ||
      doctors < 3 ||
      schedules < 3 ||
      diagnosticServices < 8 ||
      medicines < 10 ||
      users < 6 ||
      clinicSettings < 1
    ) {
      throw new Error("Seeded counts below expected minimum!");
    }
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

verify().catch((err) => {
  console.error("DB verification failed:", err);
  process.exit(1);
});
