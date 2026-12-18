import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const globalForPrisma = globalThis as unknown as {
  __prismaClient?: PrismaClient;
  __pgPool?: Pool;
};

function getOrCreatePrismaClient(): PrismaClient {
  if (globalForPrisma.__prismaClient) {
    return globalForPrisma.__prismaClient;
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not configured. Set it in .env before initializing Prisma."
    );
  }

  const pool =
    globalForPrisma.__pgPool ??
    new Pool({
      connectionString,
      max: 10,
    });

  if (process.env.NODE_ENV !== "production") {
    globalForPrisma.__pgPool = pool;
  }

  const adapter = new PrismaPg(pool);
  const client = new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

  if (process.env.NODE_ENV !== "production") {
    globalForPrisma.__prismaClient = client;
  }

  return client;
}

/**
 * Lazy PrismaClient proxy so importing modules in tests or build-time prerendering
 * does not eagerly connect or throw before a database operation is executed.
 */
export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getOrCreatePrismaClient();
    const value = Reflect.get(client, prop, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
