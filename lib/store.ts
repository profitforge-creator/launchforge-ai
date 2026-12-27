'use client';
import { create } from 'zustand';
import { toast } from 'sonner';
import { addDays, isoDay, weekStart } from './dates';
import * as api from './data/api';
import { DEFAULT_PROFILE, emptyDaily, type DailyLog, type GroceryWeek, type HabitCheck, type Idea, type JournalEntry, type Profile, type Project, type WeeklyReview } from './types';

export type Tab = 'home' | 'ops' | 'levels' | 'body' | 'brain';
/** Screens pushed over the tabs, with a back button. */
export type Screen = 'log' | 'habits' | 'settings' | null;

interface LifeState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  error: string | null;
  today: string;
  tab: Tab;
  screen: Screen;
  logs: DailyLog[];
  habits: HabitCheck[];
  reviews: WeeklyReview[];
  journal: JournalEntry[];
  projects: Project[];
  grocery: GroceryWeek | null;
  profile: Profile;
  checks: string[];
  ideas: Idea[];
  setTab: (t: Tab) => void;
  open: (s: Screen) => void;
  saveProfile: (p: Partial<Profile>) => Promise<boolean>;
  weighIn: (lb: number) => Promise<boolean>;
  toggleMission: (key: string) => Promise<void>;
  saveIdea: (input: api.IdeaInput, id?: string) => Promise<boolean>;
  removeIdea: (id: string) => Promise<void>;
  load: () => Promise<void>;
  reset: () => void;
  saveDaily: (log: DailyLog) => Promise<boolean>;
  toggleHabit: (day: string, key: string) => Promise<void>;
  saveWeekly: (r: WeeklyReview) => Promise<boolean>;
  saveJournal: (j: JournalEntry) => Promise<boolean>;
  saveProject: (input: api.ProjectInput, id?: string) => Promise<boolean>;
  removeProject: (id: string) => Promise<void>;
  toggleGrocery: (key: string) => Promise<void>;
  toggleFood: (day: string, key: string) => Promise<void>;
}

const message = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong. Try again.');

function upsertBy<T, K extends keyof T>(list: T[], item: T, key: K): T[] {
  const i = list.findIndex((x) => x[key] === item[key]);
  const next = i === -1 ? [...list, item] : list.map((x, j) => (j === i ? item : x));
  return next.sort((a, b) => String(a[key]).localeCompare(String(b[key])));
}

/** Days loaded on open: enough for 8-week heatmaps and streaks without paging. */
const WINDOW = 120;

export const useLife = create<LifeState>((set, get) => ({
  status: 'idle',
  error: null,
  today: isoDay(),
  tab: 'home',
  screen: null,
  logs: [],
  habits: [],
  reviews: [],
  journal: [],
  projects: [],
  grocery: null,
  profile: DEFAULT_PROFILE,
  checks: [],
  ideas: [],

  setTab: (tab) => set({ tab, screen: null }),
  open: (screen) => set({ screen }),

  load: async () => {
    const today = isoDay();
    set({ status: get().status === 'ready' ? 'ready' : 'loading', error: null, today });
    try {
      const snap = await api.loadAll(addDays(today, -WINDOW), weekStart(today));
      set({ ...snap, status: 'ready' });
    } catch (e) {
      set({ status: 'error', error: message(e) });
    }
  },

  reset: () => set({ status: 'idle', logs: [], habits: [], reviews: [], journal: [], projects: [], grocery: null, profile: DEFAULT_PROFILE, checks: [], ideas: [], tab: 'home', screen: null }),

  saveDaily: async (log) => {
    try {
      const saved = await api.saveDaily(log);
      set({ logs: upsertBy(get().logs, saved, 'log_date') });
      return true;
    } catch (e) {
      toast.error(message(e));
      return false;
    }
  },

  // Optimistic: a habit tap must feel instant; roll back if the write fails.
  toggleHabit: async (day, key) => {
    const prev = get().habits;
    const current = prev.find((h) => h.check_date === day)?.done ?? [];
    const done = current.includes(key) ? current.filter((k) => k !== key) : [...current, key];
    set({ habits: upsertBy(prev, { check_date: day, done }, 'check_date') });
    try {
      const saved = await api.saveHabits(day, done);
      set({ habits: upsertBy(get().habits, saved, 'check_date') });
    } catch (e) {
      set({ habits: prev });
      toast.error(message(e));
    }
  },

  saveWeekly: async (r) => {
    try {
      const saved = await api.saveWeekly(r);
      set({ reviews: upsertBy(get().reviews, saved, 'week_start') });
      return true;
    } catch (e) {
      toast.error(message(e));
      return false;
    }
  },

  saveJournal: async (j) => {
    try {
      const saved = await api.saveJournal(j);
      set({ journal: upsertBy(get().journal, saved, 'entry_date') });
      return true;
    } catch (e) {
      toast.error(message(e));
      return false;
    }
  },

  saveProject: async (input, id) => {
    try {
      const sort = id ? undefined : Math.max(0, ...get().projects.map((p) => p.sort)) + 1;
      const saved = await api.upsertProject(input, id, sort);
      const rest = get().projects.filter((p) => p.id !== saved.id);
      set({ projects: [...rest, saved].sort((a, b) => a.sort - b.sort) });
      return true;
    } catch (e) {
      toast.error(message(e));
      return false;
    }
  },

  removeProject: async (id) => {
    const prev = get().projects;
    set({ projects: prev.filter((p) => p.id !== id) });
    try {
      await api.deleteProject(id);
    } catch (e) {
      set({ projects: prev });
      toast.error(message(e));
    }
  },

  toggleGrocery: async (key) => {
    const week = weekStart(get().today);
    const prev = get().grocery;
    const current = prev?.week_start === week ? prev.checked : [];
    const checked = current.includes(key) ? current.filter((k) => k !== key) : [...current, key];
    set({ grocery: { week_start: week, checked } });
    try {
      set({ grocery: await api.saveGrocery(week, checked) });
    } catch (e) {
      set({ grocery: prev });
      toast.error(message(e));
    }
  },

  toggleFood: async (day, key) => {
    const prev = get().logs;
    const base = prev.find((l) => l.log_date === day);
    const log = base ?? emptyDaily(day);
    const whole_foods = log.whole_foods.includes(key) ? log.whole_foods.filter((k) => k !== key) : [...log.whole_foods, key];
    const next = { ...log, whole_foods };
    set({ logs: upsertBy(prev, next, 'log_date') });
    try {
      const saved = await api.saveDaily(next);
      set({ logs: upsertBy(get().logs, saved, 'log_date') });
    } catch (e) {
      set({ logs: prev });
      toast.error(message(e));
    }
  },

  // Optimistic so theme/background changes apply instantly; rolled back if the save fails.
  saveProfile: async (patch) => {
    const prev = get().profile;
    const next = { ...prev, ...patch };
    set({ profile: next });
    try {
      set({ profile: await api.saveProfile(next) });
      return true;
    } catch (e) {
      set({ profile: prev });
      toast.error(message(e));
      return false;
    }
  },

  weighIn: async (lb) => {
    const day = get().today;
    const log = get().logs.find((l) => l.log_date === day) ?? emptyDaily(day);
    const ok = await get().saveDaily({ ...log, weight_lb: lb });
    if (ok) await get().saveProfile({ weight_lb: lb });
    return ok;
  },

  toggleMission: async (key) => {
    const prev = get().checks;
    const done = !prev.includes(key);
    set({ checks: done ? [...prev, key] : prev.filter((k) => k !== key) });
    try {
      await api.setMission(key, done);
    } catch (e) {
      set({ checks: prev });
      toast.error(message(e));
    }
  },

  saveIdea: async (input, id) => {
    try {
      const saved = await api.upsertIdea(input, id);
      set({ ideas: [saved, ...get().ideas.filter((i) => i.id !== saved.id)] });
      return true;
    } catch (e) {
      toast.error(message(e));
      return false;
    }
  },

  removeIdea: async (id) => {
    const prev = get().ideas;
    set({ ideas: prev.filter((i) => i.id !== id) });
    try {
      await api.deleteIdea(id);
    } catch (e) {
      set({ ideas: prev });
      toast.error(message(e));
    }
  },
}));
