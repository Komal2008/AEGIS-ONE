import { PrismaNeon } from '@prisma/adapter-neon';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.js';

const prismaGlobal = globalThis as typeof globalThis & {
  aegisPrisma?: PrismaClient;
};

export function getRuntimeDatabaseUrl(env: NodeJS.ProcessEnv = process.env): string {
  const connectionString = env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error('DATABASE_URL is not configured.');
  }
  return connectionString;
}

export function getPrismaClient(): PrismaClient {
  if (!prismaGlobal.aegisPrisma) {
    const connectionString = getRuntimeDatabaseUrl();
    const adapter = process.env.NODE_ENV === 'production'
      ? new PrismaNeon({ connectionString })
      : new PrismaPg({ connectionString });
    prismaGlobal.aegisPrisma = new PrismaClient({ adapter });
  }

  return prismaGlobal.aegisPrisma;
}

export async function disconnectPrisma(): Promise<void> {
  if (!prismaGlobal.aegisPrisma) return;

  await prismaGlobal.aegisPrisma.$disconnect();
  delete prismaGlobal.aegisPrisma;
}
