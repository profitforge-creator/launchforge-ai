'use client';
import { supabase } from '../supabase/client';
import type { DailyLog, GroceryWeek, HabitCheck, JournalEntry, Project, WeeklyReview } from '../types';
import { dailySchema, firstIssue, journalSchema, projectSchema, weeklySchema } from './schemas';
import type { z } from 'zod';

export class DataError extends Error {}

function fail(action: string, message: string): never {
  throw new DataError(`${action}: ${message}`);
}

const DAILY_COLS =
  'log_date,sleep_hrs,wake_time,weight_lb,protein_g,calories,water_l,steps,deep_work_hrs,posts_shipped,user_convos,chess_min,puzzles_correct,puzzles_attempted,reading_min,screen_hrs,training_type,training_rpe,fight_micro_min,sunlight_min,skincare_am,skincare_pm,mood,energy,top3_done,whole_foods,notes';

/** Postgres numerics arrive as strings; normalise so charts and maths get numbers. */
function numeric<T extends object>(row: T): T {
  const out = { ...row } as Record<string, unknown>;
  for (const [k, v] of Object.entries(out)) {
    if (typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v) && !k.endsWith('_date') && k !== 'week_start' && k !== 'run_time') out[k] = Number(v);
  }
  return out as T;
}

export interface Snapshot {
  logs: DailyLog[];
  habits: HabitCheck[];
  reviews: WeeklyReview[];
  journal: JournalEntry[];
  projects: Project[];
  grocery: GroceryWeek | null;
}

export async function loadAll(since: string, groceryWeek: string): Promise<Snapshot> {
  const db = supabase();
  const [logs, habits, reviews, journal, projects, grocery] = await Promise.all([
    db.from('daily_logs').select(DAILY_COLS).gte('log_date', since).order('log_date'),
    db.from('habit_checks').select('check_date,done').gte('check_date', since).order('check_date'),
    db.from('weekly_reviews').select('*').order('week_start').limit(60),
    db.from('journal_entries').select('entry_date,shipped,learned,tomorrow_top3,chess_lesson,book_idea').gte('entry_date', since).order('entry_date'),
    db.from('projects').select('id,name,track,status,next_step,sort,updated_at').order('sort'),
    db.from('grocery_weeks').select('week_start,checked').eq('week_start', groceryWeek).maybeSingle(),
  ]);
  for (const [name, r] of [['logs', logs], ['habits', habits], ['weekly reviews', reviews], ['journal', journal], ['projects', projects], ['groceries', grocery]] as const) {
    if (r.error) fail(`Loading ${name}`, r.error.message);
  }
  return {
    logs: (logs.data ?? []).map((r) => numeric(r as DailyLog)),
    habits: (habits.data ?? []) as HabitCheck[],
    reviews: (reviews.data ?? []).map((r) => numeric(r as WeeklyReview)),
    journal: (journal.data ?? []) as JournalEntry[],
    projects: (projects.data ?? []) as Project[],
    grocery: (grocery.data as GroceryWeek | null) ?? null,
  };
}

function parse<S extends z.ZodTypeAny>(schema: S, value: unknown): z.output<S> {
  const r = schema.safeParse(value);
  if (!r.success) throw new DataError(firstIssue(r.error));
  return r.data;
}

export async function saveDaily(log: DailyLog): Promise<DailyLog> {
  const row = parse(dailySchema, log);
  const { data, error } = await supabase().from('daily_logs').upsert(row, { onConflict: 'user_id,log_date' }).select(DAILY_COLS).single();
  if (error) fail('Saving the log', error.message);
  return numeric(data as DailyLog);
}

export async function saveHabits(check_date: string, done: string[]): Promise<HabitCheck> {
  const { data, error } = await supabase()
    .from('habit_checks')
    .upsert({ check_date, done: [...new Set(done)] }, { onConflict: 'user_id,check_date' })
    .select('check_date,done')
    .single();
  if (error) fail('Saving habits', error.message);
  return data as HabitCheck;
}

export async function saveWeekly(review: WeeklyReview): Promise<WeeklyReview> {
  const row = parse(weeklySchema, review);
  const { data, error } = await supabase().from('weekly_reviews').upsert(row, { onConflict: 'user_id,week_start' }).select('*').single();
  if (error) fail('Saving the weekly review', error.message);
  return numeric(data as WeeklyReview);
}

export async function saveJournal(entry: JournalEntry): Promise<JournalEntry> {
  const row = parse(journalSchema, { ...entry, tomorrow_top3: entry.tomorrow_top3.filter((t) => t.trim()) });
  const { data, error } = await supabase()
    .from('journal_entries')
    .upsert(row, { onConflict: 'user_id,entry_date' })
    .select('entry_date,shipped,learned,tomorrow_top3,chess_lesson,book_idea')
    .single();
  if (error) fail('Saving the journal', error.message);
  return data as JournalEntry;
}

export type ProjectInput = Pick<Project, 'name' | 'track' | 'status' | 'next_step'>;

export async function upsertProject(input: ProjectInput, id?: string, sort = 0): Promise<Project> {
  const row = parse(projectSchema, input);
  const q = id
    ? supabase().from('projects').update(row).eq('id', id)
    : supabase().from('projects').insert({ ...row, sort });
  const { data, error } = await q.select('id,name,track,status,next_step,sort,updated_at').single();
  if (error) fail('Saving the project', error.message);
  return data as Project;
}

export async function deleteProject(id: string): Promise<void> {
  const { error } = await supabase().from('projects').delete().eq('id', id);
  if (error) fail('Removing the project', error.message);
}

export async function saveGrocery(week_start: string, checked: string[]): Promise<GroceryWeek> {
  const { data, error } = await supabase()
    .from('grocery_weeks')
    .upsert({ week_start, checked: [...new Set(checked)] }, { onConflict: 'user_id,week_start' })
    .select('week_start,checked')
    .single();
  if (error) fail('Saving groceries', error.message);
  return data as GroceryWeek;
}
