import { PrismaNeon } from '@prisma/adapter-neon';
import { PrismaClient } from '../../generated/prisma/client.js';

const prismaGlobal = globalThis as typeof globalThis & {
  aegisPrisma?: PrismaClient;
};

export function getPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error('DATABASE_URL is not configured.');
  }

  if (!prismaGlobal.aegisPrisma) {
    const adapter = new PrismaNeon({ connectionString });
    prismaGlobal.aegisPrisma = new PrismaClient({ adapter });
  }

  return prismaGlobal.aegisPrisma;
}

export async function disconnectPrisma(): Promise<void> {
  if (!prismaGlobal.aegisPrisma) return;

  await prismaGlobal.aegisPrisma.$disconnect();
  delete prismaGlobal.aegisPrisma;
}
