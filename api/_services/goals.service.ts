import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import { getDb, goalMilestones, goals, tasks, withTransaction } from '@app/database';
import type {
  CreateGoalInput,
  GoalItem,
  GoalMilestoneItem,
  UpdateGoalInput,
  UserProgress,
} from '@app/shared';
import { NotFoundError } from '../_middleware/errorHandler.js';
import { awardUserXp } from './gamification.service.js';

const MILESTONE_XP_REWARD = 30;

function mapMilestone(row: typeof goalMilestones.$inferSelect): GoalMilestoneItem {
  return {
    id: row.id,
    goalId: row.goalId,
    title: row.title,
    isCompleted: row.isCompleted,
    sortOrder: row.sortOrder,
  };
}

function buildGoalItem(
  row: typeof goals.$inferSelect,
  milestones: GoalMilestoneItem[],
  linkedTasks: Array<{ status: string }>,
): GoalItem {
  const totalUnits = milestones.length + linkedTasks.length;
  const completedUnits =
    milestones.filter((m) => m.isCompleted).length +
    linkedTasks.filter((t) => t.status === 'completed').length;

  const progressPct =
    row.status === 'completed'
      ? 100
      : totalUnits > 0
        ? Math.round((completedUnits / totalUnits) * 100)
        : 0;

  return {
    id: row.id,
    userId: row.userId,
    title: row.title,
    description: row.description,
    category: row.category,
    targetDate: row.targetDate ? row.targetDate.toISOString() : null,
    status: row.status,
    progressPct,
    linkedTaskCount: linkedTasks.length,
    completedTaskCount: linkedTasks.filter((t) => t.status === 'completed').length,
    milestones,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listGoals(userId: string): Promise<GoalItem[]> {
  const db = getDb();
  const goalRows = await db
    .select()
    .from(goals)
    .where(eq(goals.userId, userId))
    .orderBy(asc(goals.status), desc(goals.createdAt));

  if (goalRows.length === 0) {
    return [];
  }

  const goalIds = goalRows.map((g) => g.id);
  const [milestoneRows, linkedTaskRows] = await Promise.all([
    db
      .select()
      .from(goalMilestones)
      .where(inArray(goalMilestones.goalId, goalIds))
      .orderBy(asc(goalMilestones.sortOrder), asc(goalMilestones.createdAt)),
    db
      .select({ goalId: tasks.goalId, status: tasks.status })
      .from(tasks)
      .where(and(eq(tasks.userId, userId), inArray(tasks.goalId, goalIds))),
  ]);

  const milestonesMap = new Map<string, GoalMilestoneItem[]>();
  for (const row of milestoneRows) {
    const arr = milestonesMap.get(row.goalId) ?? [];
    arr.push(mapMilestone(row));
    milestonesMap.set(row.goalId, arr);
  }

  const tasksMap = new Map<string, Array<{ status: string }>>();
  for (const row of linkedTaskRows) {
    if (!row.goalId) continue;
    const arr = tasksMap.get(row.goalId) ?? [];
    arr.push({ status: row.status });
    tasksMap.set(row.goalId, arr);
  }

  return goalRows.map((row) =>
    buildGoalItem(row, milestonesMap.get(row.id) ?? [], tasksMap.get(row.id) ?? []),
  );
}

export async function createGoal(userId: string, input: CreateGoalInput): Promise<GoalItem> {
  return withTransaction(async (tx) => {
    const [created] = await tx
      .insert(goals)
      .values({
        userId,
        title: input.title.trim(),
        description: input.description?.trim() || null,
        category: input.category.trim(),
        targetDate: input.targetDate ? new Date(input.targetDate) : null,
      })
      .returning();

    if (!created) {
      throw new Error('Failed to create goal');
    }

    let milestones: GoalMilestoneItem[] = [];
    if (input.milestones && input.milestones.length > 0) {
      const inserted = await tx
        .insert(goalMilestones)
        .values(
          input.milestones.map((title, idx) => ({
            goalId: created.id,
            userId,
            title: title.trim(),
            sortOrder: idx,
          })),
        )
        .returning();
      milestones = inserted.map(mapMilestone);
    }

    return buildGoalItem(created, milestones, []);
  });
}

export async function updateGoal(
  userId: string,
  goalId: string,
  input: UpdateGoalInput,
): Promise<GoalItem> {
  const db = getDb();
  const updates: Partial<typeof goals.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (input.title !== undefined) updates.title = input.title.trim();
  if (input.description !== undefined) updates.description = input.description?.trim() ?? null;
  if (input.category !== undefined) updates.category = input.category.trim();
  if (input.targetDate !== undefined) {
    updates.targetDate = input.targetDate ? new Date(input.targetDate) : null;
  }
  if (input.status !== undefined) updates.status = input.status;

  const [updated] = await db
    .update(goals)
    .set(updates)
    .where(and(eq(goals.id, goalId), eq(goals.userId, userId)))
    .returning();

  if (!updated) {
    throw new NotFoundError('Goal not found');
  }

  const [milestonesRows, linkedTaskRows] = await Promise.all([
    db
      .select()
      .from(goalMilestones)
      .where(eq(goalMilestones.goalId, goalId))
      .orderBy(asc(goalMilestones.sortOrder)),
    db
      .select({ status: tasks.status })
      .from(tasks)
      .where(and(eq(tasks.goalId, goalId), eq(tasks.userId, userId))),
  ]);

  return buildGoalItem(updated, milestonesRows.map(mapMilestone), linkedTaskRows);
}

export async function addGoalMilestone(
  userId: string,
  goalId: string,
  title: string,
): Promise<GoalMilestoneItem> {
  const db = getDb();
  const [goal] = await db
    .select({ id: goals.id })
    .from(goals)
    .where(and(eq(goals.id, goalId), eq(goals.userId, userId)))
    .limit(1);

  if (!goal) {
    throw new NotFoundError('Goal not found');
  }

  const [created] = await db
    .insert(goalMilestones)
    .values({
      goalId,
      userId,
      title: title.trim(),
    })
    .returning();

  if (!created) {
    throw new Error('Failed to create milestone');
  }
  return mapMilestone(created);
}

export async function toggleGoalMilestone(
  userId: string,
  milestoneId: string,
): Promise<{ milestone: GoalMilestoneItem; xpEarned: number; progress: UserProgress }> {
  return withTransaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(goalMilestones)
      .where(and(eq(goalMilestones.id, milestoneId), eq(goalMilestones.userId, userId)))
      .limit(1);

    if (!existing) {
      throw new NotFoundError('Milestone not found');
    }

    const nextCompleted = !existing.isCompleted;
    const [updated] = await tx
      .update(goalMilestones)
      .set({ isCompleted: nextCompleted, updatedAt: new Date() })
      .where(eq(goalMilestones.id, milestoneId))
      .returning();

    const xpDelta = nextCompleted ? MILESTONE_XP_REWARD : -MILESTONE_XP_REWARD;
    const progress = await awardUserXp(tx, userId, xpDelta);

    return {
      milestone: mapMilestone(updated ?? existing),
      xpEarned: nextCompleted ? MILESTONE_XP_REWARD : 0,
      progress,
    };
  });
}

export async function deleteGoal(userId: string, goalId: string): Promise<void> {
  const db = getDb();
  const deleted = await db
    .delete(goals)
    .where(and(eq(goals.id, goalId), eq(goals.userId, userId)))
    .returning({ id: goals.id });

  if (deleted.length === 0) {
    throw new NotFoundError('Goal not found');
  }
}
