import { getDatabase } from '@/db/schema';
import type { EnergyLevel } from '@/store/useCompanionStore';

export type TaskBucket = 'brain_dump' | 'top_3';
export type TaskStatus = 'pending' | 'done';

export interface TaskRecord {
  id: string;
  title: string;
  bucket: TaskBucket;
  status: TaskStatus;
  energyLevel: EnergyLevel;
  createdAt: string;
  completedAt: string | null;
  dayKey: string;
}

export interface NewTaskInput {
  id?: string;
  title: string;
  bucket?: TaskBucket;
  energyLevel?: EnergyLevel;
  dayKey?: string;
}

interface TaskRow {
  id: string;
  title: string;
  bucket: TaskBucket;
  status: TaskStatus;
  energy_level: EnergyLevel;
  created_at: string;
  completed_at: string | null;
  day_key: string;
}

export function getLocalDayKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function mapTaskRow(row: TaskRow): TaskRecord {
  return {
    id: row.id,
    title: row.title,
    bucket: row.bucket,
    status: row.status,
    energyLevel: row.energy_level,
    createdAt: row.created_at,
    completedAt: row.completed_at,
    dayKey: row.day_key,
  };
}

// No-Guilt Rollover: unfinished Top 3 tasks from prior days return gently to Brain Dump.
export async function rolloverUnfinishedTop3Tasks(
  todayKey = getLocalDayKey()
): Promise<number> {
  const db = await getDatabase();
  const result = await db.runAsync(
    `UPDATE tasks
     SET bucket = 'brain_dump'
     WHERE bucket = 'top_3'
       AND status = 'pending'
       AND day_key < ?;`,
    [todayKey]
  );
  return result.changes;
}

export async function listTasks(options?: {
  runRollover?: boolean;
  todayKey?: string;
}): Promise<{ tasks: TaskRecord[]; rolledOverCount: number }> {
  const todayKey = options?.todayKey ?? getLocalDayKey();
  const rolledOverCount =
    options?.runRollover === false ? 0 : await rolloverUnfinishedTop3Tasks(todayKey);

  const db = await getDatabase();
  const rows = await db.getAllAsync<TaskRow>(
    `SELECT * FROM tasks
     ORDER BY
       CASE WHEN status = 'pending' THEN 0 ELSE 1 END ASC,
       created_at DESC;`
  );

  return {
    tasks: rows.map(mapTaskRow),
    rolledOverCount,
  };
}

export async function createTask(input: NewTaskInput): Promise<TaskRecord> {
  const title = input.title.trim();
  if (!title) {
    throw new Error('Task title cannot be empty.');
  }

  const nowIso = new Date().toISOString();
  const record: TaskRecord = {
    id: input.id ?? `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    bucket: input.bucket ?? 'brain_dump',
    status: 'pending',
    energyLevel: input.energyLevel ?? 'medium',
    createdAt: nowIso,
    completedAt: null,
    dayKey: input.dayKey ?? getLocalDayKey(),
  };

  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO tasks (
      id,
      title,
      bucket,
      status,
      energy_level,
      created_at,
      completed_at,
      day_key
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      record.id,
      record.title,
      record.bucket,
      record.status,
      record.energyLevel,
      record.createdAt,
      record.completedAt,
      record.dayKey,
    ]
  );

  return record;
}

export async function moveTaskBucket(
  id: string,
  bucket: TaskBucket,
  todayKey = getLocalDayKey()
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE tasks
     SET bucket = ?, day_key = ?
     WHERE id = ?;`,
    [bucket, todayKey, id]
  );
}

export async function toggleTaskStatus(
  id: string,
  nextStatus: TaskStatus
): Promise<void> {
  const db = await getDatabase();
  const completedAt = nextStatus === 'done' ? new Date().toISOString() : null;
  await db.runAsync(
    `UPDATE tasks
     SET status = ?, completed_at = ?
     WHERE id = ?;`,
    [nextStatus, completedAt, id]
  );
}

export async function deleteTask(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(`DELETE FROM tasks WHERE id = ?;`, [id]);
}
