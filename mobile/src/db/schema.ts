import * as SQLite from 'expo-sqlite';
import type { MascotId } from '@/store/useCompanionStore';

export const DATABASE_NAME = 'tadstep.db';
export const SCHEMA_VERSION = 2;

export type BreakdownSource = 'default' | 'cache' | 'ai';

export interface MicroStep {
  id: string;
  label: string;
  estimatedMinutes: number;
}

export interface FocusSessionRecord {
  id: string;
  taskTitle: string;
  activeStep: string | null;
  mascotId: MascotId;
  plannedMinutes: number;
  actualMinutes: number;
  acornsEarned: number;
  endedEarly: boolean;
  startedAt: string;
  completedAt: string;
}

export interface NewFocusSessionInput {
  id: string;
  taskTitle: string;
  activeStep?: string | null;
  mascotId: MascotId;
  plannedMinutes: number;
  actualMinutes: number;
  acornsEarned: number;
  endedEarly?: boolean;
  startedAt: string;
  completedAt: string;
}

export interface CachedTaskBreakdown {
  taskKey: string;
  rawTask: string;
  steps: MicroStep[];
  source: BreakdownSource;
  createdAt: string;
  lastUsedAt: string;
}

export type WeeklyDayState = 'active' | 'rest';

export interface WeeklyRhythmDay {
  dateKey: string;
  label: string;
  state: WeeklyDayState;
  isToday: boolean;
}

export interface WeeklyFocusSummary {
  totalMinutes: number;
  completedSessions: number;
  activeDays: number;
  dayStates: WeeklyRhythmDay[];
}

interface FocusSessionRow {
  id: string;
  task_title: string;
  active_step: string | null;
  mascot_id: MascotId;
  planned_minutes: number;
  actual_minutes: number;
  acorns_earned: number;
  ended_early: number;
  started_at: string;
  completed_at: string;
}

interface TaskBreakdownCacheRow {
  task_key: string;
  raw_task: string;
  steps_json: string;
  source: BreakdownSource;
  created_at: string;
  last_used_at: string;
}

const CREATE_SCHEMA_SQL = `
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS focus_sessions (
    id TEXT PRIMARY KEY NOT NULL,
    task_title TEXT NOT NULL,
    active_step TEXT,
    mascot_id TEXT NOT NULL,
    planned_minutes INTEGER NOT NULL,
    actual_minutes INTEGER NOT NULL,
    acorns_earned INTEGER NOT NULL DEFAULT 1,
    ended_early INTEGER NOT NULL DEFAULT 0,
    started_at TEXT NOT NULL,
    completed_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_focus_sessions_completed_at
    ON focus_sessions (completed_at DESC);

  CREATE TABLE IF NOT EXISTS task_breakdown_cache (
    task_key TEXT PRIMARY KEY NOT NULL,
    raw_task TEXT NOT NULL,
    steps_json TEXT NOT NULL,
    source TEXT NOT NULL DEFAULT 'ai',
    created_at TEXT NOT NULL,
    last_used_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_task_breakdown_cache_last_used
    ON task_breakdown_cache (last_used_at DESC);

  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    bucket TEXT NOT NULL CHECK (bucket IN ('brain_dump', 'top_3')),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'done')),
    energy_level TEXT NOT NULL DEFAULT 'medium' CHECK (energy_level IN ('low', 'medium', 'high')),
    created_at TEXT NOT NULL,
    completed_at TEXT,
    day_key TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_tasks_bucket_status
    ON tasks (bucket, status, created_at DESC);

  CREATE INDEX IF NOT EXISTS idx_tasks_day_key
    ON tasks (day_key);
`;

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function openAndMigrateDatabase(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
  const versionRow = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version;');
  const currentVersion = versionRow?.user_version ?? 0;

  if (currentVersion < SCHEMA_VERSION) {
    await db.execAsync(CREATE_SCHEMA_SQL);
    await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION};`);
  }

  return db;
}

export function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = openAndMigrateDatabase().catch((error) => {
      databasePromise = null;
      throw error;
    });
  }
  return databasePromise;
}

export async function initDatabase(): Promise<void> {
  await getDatabase();
}

export function normalizeTaskKey(rawTask: string): string {
  return rawTask
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ');
}

function mapSessionRow(row: FocusSessionRow): FocusSessionRecord {
  return {
    id: row.id,
    taskTitle: row.task_title,
    activeStep: row.active_step,
    mascotId: row.mascot_id,
    plannedMinutes: row.planned_minutes,
    actualMinutes: row.actual_minutes,
    acornsEarned: row.acorns_earned,
    endedEarly: row.ended_early === 1,
    startedAt: row.started_at,
    completedAt: row.completed_at,
  };
}

export async function insertFocusSession(session: NewFocusSessionInput): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO focus_sessions (
      id,
      task_title,
      active_step,
      mascot_id,
      planned_minutes,
      actual_minutes,
      acorns_earned,
      ended_early,
      started_at,
      completed_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      session.id,
      session.taskTitle.trim(),
      session.activeStep ?? null,
      session.mascotId,
      Math.max(1, Math.round(session.plannedMinutes)),
      Math.max(0, Math.round(session.actualMinutes)),
      Math.max(1, Math.round(session.acornsEarned)),
      session.endedEarly ? 1 : 0,
      session.startedAt,
      session.completedAt,
    ]
  );
}

export async function listRecentFocusSessions(limit = 30): Promise<FocusSessionRecord[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<FocusSessionRow>(
    `SELECT * FROM focus_sessions ORDER BY completed_at DESC LIMIT ?;`,
    [Math.max(1, Math.round(limit))]
  );
  return rows.map(mapSessionRow);
}

export async function getWeeklyFocusedMinutes(sinceIso: string): Promise<number> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ total_minutes: number | null }>(
    `SELECT COALESCE(SUM(actual_minutes), 0) AS total_minutes
     FROM focus_sessions
     WHERE completed_at >= ?;`,
    [sinceIso]
  );
  return row?.total_minutes ?? 0;
}

export async function getTodayFocusSessionCount(referenceDate = new Date()): Promise<number> {
  const startOfDay = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    0,
    0,
    0,
    0
  );
  const endOfDay = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() + 1,
    0,
    0,
    0,
    0
  );

  const db = await getDatabase();
  const row = await db.getFirstAsync<{ session_count: number | null }>(
    `SELECT COUNT(*) AS session_count
     FROM focus_sessions
     WHERE completed_at >= ?
       AND completed_at < ?;`,
    [startOfDay.toISOString(), endOfDay.toISOString()]
  );
  return row?.session_count ?? 0;
}

const WEEKDAY_SHORT_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;

function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export async function getWeeklyFocusSummary(
  referenceDate = new Date()
): Promise<WeeklyFocusSummary> {
  const todayStart = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    0,
    0,
    0,
    0
  );
  const windowStart = new Date(todayStart);
  windowStart.setDate(todayStart.getDate() - 6);
  const tomorrowStart = new Date(todayStart);
  tomorrowStart.setDate(todayStart.getDate() + 1);

  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    actual_minutes: number;
    completed_at: string;
  }>(
    `SELECT actual_minutes, completed_at
     FROM focus_sessions
     WHERE completed_at >= ?
       AND completed_at < ?;`,
    [windowStart.toISOString(), tomorrowStart.toISOString()]
  );

  let totalMinutes = 0;
  const activeDateKeys = new Set<string>();

  for (const row of rows) {
    totalMinutes += Math.max(0, Math.round(row.actual_minutes || 0));
    const parsedDate = new Date(row.completed_at);
    if (Number.isFinite(parsedDate.getTime())) {
      activeDateKeys.add(toLocalDateKey(parsedDate));
    }
  }

  const todayKey = toLocalDateKey(todayStart);
  const dayStates: WeeklyRhythmDay[] = [];

  for (let offset = 6; offset >= 0; offset -= 1) {
    const dayDate = new Date(todayStart);
    dayDate.setDate(todayStart.getDate() - offset);
    const dateKey = toLocalDateKey(dayDate);
    dayStates.push({
      dateKey,
      label: WEEKDAY_SHORT_LABELS[dayDate.getDay()],
      state: activeDateKeys.has(dateKey) ? 'active' : 'rest',
      isToday: dateKey === todayKey,
    });
  }

  const activeDays = dayStates.filter((day) => day.state === 'active').length;

  return {
    totalMinutes,
    completedSessions: rows.length,
    activeDays,
    dayStates,
  };
}

export async function getCachedTaskBreakdown(
  rawTask: string
): Promise<CachedTaskBreakdown | null> {
  const taskKey = normalizeTaskKey(rawTask);
  if (!taskKey) return null;

  const db = await getDatabase();
  const row = await db.getFirstAsync<TaskBreakdownCacheRow>(
    `SELECT * FROM task_breakdown_cache WHERE task_key = ? LIMIT 1;`,
    [taskKey]
  );

  if (!row) return null;

  try {
    const parsedSteps = JSON.parse(row.steps_json) as MicroStep[];
    if (!Array.isArray(parsedSteps) || parsedSteps.length === 0) {
      return null;
    }

    const nowIso = new Date().toISOString();
    await db.runAsync(
      `UPDATE task_breakdown_cache SET last_used_at = ? WHERE task_key = ?;`,
      [nowIso, taskKey]
    );

    return {
      taskKey: row.task_key,
      rawTask: row.raw_task,
      steps: parsedSteps,
      source: row.source,
      createdAt: row.created_at,
      lastUsedAt: nowIso,
    };
  } catch {
    return null;
  }
}

export async function upsertCachedTaskBreakdown(params: {
  rawTask: string;
  steps: MicroStep[];
  source?: BreakdownSource;
}): Promise<void> {
  const taskKey = normalizeTaskKey(params.rawTask);
  if (!taskKey || params.steps.length === 0) return;

  const db = await getDatabase();
  const nowIso = new Date().toISOString();

  await db.runAsync(
    `INSERT INTO task_breakdown_cache (
      task_key,
      raw_task,
      steps_json,
      source,
      created_at,
      last_used_at
    ) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(task_key) DO UPDATE SET
      raw_task = excluded.raw_task,
      steps_json = excluded.steps_json,
      source = excluded.source,
      last_used_at = excluded.last_used_at;`,
    [
      taskKey,
      params.rawTask.trim(),
      JSON.stringify(params.steps),
      params.source ?? 'ai',
      nowIso,
      nowIso,
    ]
  );
}

export async function clearAllLocalData(): Promise<void> {
  const db = await getDatabase();
  await db.execAsync(`
    DELETE FROM focus_sessions;
    DELETE FROM tasks;
    DELETE FROM task_breakdown_cache;
  `);
}
