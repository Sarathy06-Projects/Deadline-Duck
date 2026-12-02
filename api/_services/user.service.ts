import { and, asc, count, eq, ilike, ne, or } from 'drizzle-orm';
import { getDb, users } from '@app/database';
import type { PaginationMeta, UpdateProfileInput, UserPublic } from '@app/shared';
import { ConflictError, NotFoundError } from '../_middleware/errorHandler.js';
import { toPublicUser } from '../_middleware/auth.js';

export async function getUserById(userId: string): Promise<UserPublic> {
  const db = getDb();
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);

  if (!user) {
    throw new NotFoundError('User not found');
  }

  return toPublicUser(user);
}

export async function updateUserProfile(
  userId: string,
  input: UpdateProfileInput,
): Promise<UserPublic> {
  const db = getDb();
  const normalizedEmail = input.email?.trim().toLowerCase();

  if (normalizedEmail) {
    const conflicting = await db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.email, normalizedEmail), ne(users.id, userId)))
      .limit(1);

    if (conflicting.length > 0) {
      throw new ConflictError('Email address is already in use by another account');
    }
  }

  const updateFields: Partial<typeof users.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (input.name !== undefined) {
    updateFields.name = input.name.trim();
  }
  if (normalizedEmail !== undefined) {
    updateFields.email = normalizedEmail;
  }

  const [updated] = await db
    .update(users)
    .set(updateFields)
    .where(eq(users.id, userId))
    .returning();

  if (!updated) {
    throw new NotFoundError('User not found');
  }

  return toPublicUser(updated);
}

export async function listUsersPaginated(input: {
  page: number;
  limit: number;
  search?: string;
}): Promise<{ items: UserPublic[]; pagination: PaginationMeta }> {
  const db = getDb();
  const offset = (input.page - 1) * input.limit;
  const searchPattern = input.search ? `%${input.search}%` : null;

  const whereClause = searchPattern
    ? or(ilike(users.name, searchPattern), ilike(users.email, searchPattern))
    : undefined;

  const [countResult, rows] = await Promise.all([
    db.select({ total: count() }).from(users).where(whereClause),
    db
      .select()
      .from(users)
      .where(whereClause)
      .orderBy(asc(users.createdAt))
      .limit(input.limit)
      .offset(offset),
  ]);

  const total = Number(countResult[0]?.total ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / input.limit));

  return {
    items: rows.map(toPublicUser),
    pagination: {
      page: input.page,
      limit: input.limit,
      total,
      totalPages,
      hasNextPage: input.page < totalPages,
      hasPreviousPage: input.page > 1,
    },
  };
}
