import type { PrismaClient } from '../../generated/prisma/client.js';

export interface AuthProfileUser {
  id: string;
  name?: string | null;
  email?: string | null;
}

type ProfilePrisma = Pick<PrismaClient, 'profile'>;

export async function syncAuthUserProfile(
  prisma: ProfilePrisma,
  user: AuthProfileUser,
): Promise<void> {
  const authUserId = user.id.trim();
  if (!authUserId) {
    throw new Error('Cannot synchronize a profile without an authenticated user ID.');
  }

  const name = user.name?.trim() || undefined;
  const email = user.email?.trim() || undefined;
  const updateData = {
    ...(name ? { name } : {}),
    ...(email ? { email } : {}),
    updatedAt: new Date(),
  };

  const existing = await prisma.profile.findUnique({
    where: { authUserId },
    select: { id: true },
  });
  if (existing) {
    await prisma.profile.update({
      where: { id: existing.id },
      data: updateData,
    });
    return;
  }

  const legacyProfile = email
    ? await findUnlinkedProfile(prisma, authUserId, email)
    : null;
  if (legacyProfile) {
    await prisma.profile.update({
      where: { id: legacyProfile.id },
      data: { ...updateData, authUserId },
    });
    return;
  }

  try {
    await prisma.profile.create({
      data: {
        authId: authUserId,
        authUserId,
        email: email ?? null,
        name: name ?? null,
      },
    });
  } catch (error) {
    if (!isUniqueConstraintViolation(error)) throw error;

    const linkedProfile = await prisma.profile.findUnique({
      where: { authUserId },
      select: { id: true },
    });
    if (linkedProfile) {
      await prisma.profile.update({
        where: { id: linkedProfile.id },
        data: updateData,
      });
      return;
    }

    const concurrentlyLinkedLegacyProfile = email
      ? await findUnlinkedProfile(prisma, authUserId, email)
      : null;
    if (concurrentlyLinkedLegacyProfile) {
      await prisma.profile.update({
        where: { id: concurrentlyLinkedLegacyProfile.id },
        data: { ...updateData, authUserId },
      });
      return;
    }

    throw error;
  }
}

async function findUnlinkedProfile(
  prisma: ProfilePrisma,
  authUserId: string,
  email: string,
): Promise<{ id: string } | null> {
  return prisma.profile.findFirst({
    where: {
      authUserId: null,
      email: { equals: email, mode: 'insensitive' },
    },
    select: { id: true },
  });
}

function isUniqueConstraintViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'P2002'
  );
}
