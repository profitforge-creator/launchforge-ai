'use client';
import { supabase } from '../supabase/client';
import { DEFAULT_PROFILE, type DailyLog, type GroceryWeek, type HabitCheck, type Idea, type JournalEntry, type Profile, type Project, type WeeklyReview } from '../types';
import { dailySchema, firstIssue, ideaSchema, journalSchema, profileSchema, projectSchema, weeklySchema } from './schemas';
import type { z } from 'zod';

export class DataError extends Error {}

function fail(action: string, message: string): never {
  throw new DataError(`${action}: ${message}`);
}

const PROFILE_COLS = 'display_name,height_in,weight_lb,goal,theme,background,background_path,texture,dim';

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
  profile: Profile;
  checks: string[];
  ideas: Idea[];
}

export async function loadAll(since: string, groceryWeek: string): Promise<Snapshot> {
  const db = supabase();
  const [logs, habits, reviews, journal, projects, grocery, profile, checks, ideas] = await Promise.all([
    db.from('daily_logs').select(DAILY_COLS).gte('log_date', since).order('log_date'),
    db.from('habit_checks').select('check_date,done').gte('check_date', since).order('check_date'),
    db.from('weekly_reviews').select('*').order('week_start').limit(60),
    db.from('journal_entries').select('entry_date,shipped,learned,tomorrow_top3,chess_lesson,book_idea').gte('entry_date', since).order('entry_date'),
    db.from('projects').select('id,name,track,status,next_step,sort,updated_at').order('sort'),
    db.from('grocery_weeks').select('week_start,checked').eq('week_start', groceryWeek).maybeSingle(),
    db.from('profiles').select(PROFILE_COLS).maybeSingle(),
    db.from('mission_checks').select('mission_key'),
    db.from('ideas').select('id,track,title,body,status,created_at').order('created_at', { ascending: false }),
  ]);
  for (const [name, r] of [['logs', logs], ['habits', habits], ['weekly reviews', reviews], ['journal', journal], ['projects', projects], ['groceries', grocery], ['profile', profile], ['missions', checks], ['ideas', ideas]] as const) {
    if (r.error) fail(`Loading ${name}`, r.error.message);
  }
  return {
    logs: (logs.data ?? []).map((r) => numeric(r as DailyLog)),
    habits: (habits.data ?? []) as HabitCheck[],
    reviews: (reviews.data ?? []).map((r) => numeric(r as WeeklyReview)),
    journal: (journal.data ?? []) as JournalEntry[],
    projects: (projects.data ?? []) as Project[],
    grocery: (grocery.data as GroceryWeek | null) ?? null,
    profile: profile.data ? { ...DEFAULT_PROFILE, ...numeric(profile.data as Profile) } : DEFAULT_PROFILE,
    checks: (checks.data ?? []).map((c) => (c as { mission_key: string }).mission_key),
    ideas: (ideas.data ?? []) as Idea[],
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

export async function saveProfile(profile: Profile): Promise<Profile> {
  const row = parse(profileSchema, profile);
  const { data, error } = await supabase().from('profiles').upsert(row, { onConflict: 'user_id' }).select(PROFILE_COLS).single();
  if (error) fail('Saving settings', error.message);
  return { ...DEFAULT_PROFILE, ...numeric(data as Profile) };
}

export async function setMission(key: string, done: boolean): Promise<void> {
  const db = supabase().from('mission_checks');
  const { error } = done ? await db.upsert({ mission_key: key }, { onConflict: 'user_id,mission_key' }) : await db.delete().eq('mission_key', key);
  if (error) fail('Saving the mission', error.message);
}

export type IdeaInput = Pick<Idea, 'track' | 'title' | 'body' | 'status'>;

export async function upsertIdea(input: IdeaInput, id?: string): Promise<Idea> {
  const row = parse(ideaSchema, input);
  const q = id ? supabase().from('ideas').update(row).eq('id', id) : supabase().from('ideas').insert(row);
  const { data, error } = await q.select('id,track,title,body,status,created_at').single();
  if (error) fail('Saving the idea', error.message);
  return data as Idea;
}

export async function deleteIdea(id: string): Promise<void> {
  const { error } = await supabase().from('ideas').delete().eq('id', id);
  if (error) fail('Removing the idea', error.message);
}

const BG_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/** Custom background goes to the private bucket under his own folder; returns its storage path. */
export async function uploadBackground(userId: string, file: File): Promise<string> {
  if (!BG_TYPES.includes(file.type)) throw new DataError('Use a JPG, PNG or WebP image.');
  if (file.size > 8 * 1024 * 1024) throw new DataError('That image is over 8 MB.');
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const path = `${userId}/background-${Date.now()}.${ext}`;
  const { error } = await supabase().storage.from('backgrounds').upload(path, file, { contentType: file.type, upsert: false });
  if (error) fail('Uploading the background', error.message);
  return path;
}

/** Private bucket, so the image is served through a short-lived signed URL. */
export async function backgroundUrl(path: string): Promise<string | null> {
  const { data, error } = await supabase().storage.from('backgrounds').createSignedUrl(path, 60 * 60 * 12);
  if (error) return null;
  return data.signedUrl;
}
