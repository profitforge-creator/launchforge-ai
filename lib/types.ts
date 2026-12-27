export interface DailyLog {
  log_date: string;
  sleep_hrs: number | null;
  wake_time: string | null;
  weight_lb: number | null;
  protein_g: number | null;
  calories: number | null;
  water_l: number | null;
  steps: number | null;
  deep_work_hrs: number | null;
  posts_shipped: number | null;
  user_convos: number | null;
  chess_min: number | null;
  puzzles_correct: number | null;
  puzzles_attempted: number | null;
  reading_min: number | null;
  screen_hrs: number | null;
  training_type: string | null;
  training_rpe: number | null;
  fight_micro_min: number | null;
  sunlight_min: number | null;
  skincare_am: boolean | null;
  skincare_pm: boolean | null;
  mood: number | null;
  energy: number | null;
  top3_done: number | null;
  whole_foods: string[];
  notes: string | null;
}

export type DailyNumberKey = {
  [K in keyof DailyLog]: DailyLog[K] extends number | null ? K : never;
}[keyof DailyLog];

export interface HabitCheck {
  check_date: string;
  done: string[];
}

export interface WeeklyReview {
  week_start: string;
  mrr: number | null;
  revenue: number | null;
  signups: number | null;
  activated: number | null;
  paying_users: number | null;
  churn: number | null;
  ad_spend: number | null;
  views: number | null;
  game_ccu_avg: number | null;
  game_ccu_peak: number | null;
  session_len_min: number | null;
  d1_retention_pct: number | null;
  robux_earned: number | null;
  avg_weight: number | null;
  waist_in: number | null;
  pullup_reps: number | null;
  run_time: string | null;
  fight_classes: number | null;
  chess_elo: number | null;
  puzzle_rating: number | null;
  puzzle_accuracy: number | null;
  sat_score: number | null;
  sat_miss_types: string | null;
  pages_read: number | null;
  missing_work: number | null;
  community_members: number | null;
  community_active: number | null;
  money_in: number | null;
  money_out: number | null;
  what_worked: string | null;
  what_died: string | null;
  next_bet: string | null;
}

export interface JournalEntry {
  entry_date: string;
  shipped: string | null;
  learned: string | null;
  tomorrow_top3: string[];
  chess_lesson: string | null;
  book_idea: string | null;
}

export type ProjectTrack = 'business' | 'game' | 'app' | 'community' | 'school' | 'body' | 'other';
export type ProjectStatus = 'active' | 'blocked' | 'paused' | 'shipped';

export interface Project {
  id: string;
  name: string;
  track: ProjectTrack;
  status: ProjectStatus;
  next_step: string | null;
  sort: number;
  updated_at: string;
}

export interface GroceryWeek {
  week_start: string;
  checked: string[];
}

export function emptyDaily(log_date: string): DailyLog {
  return {
    log_date, sleep_hrs: null, wake_time: null, weight_lb: null, protein_g: null, calories: null, water_l: null, steps: null,
    deep_work_hrs: null, posts_shipped: null, user_convos: null, chess_min: null, puzzles_correct: null, puzzles_attempted: null,
    reading_min: null, screen_hrs: null, training_type: null, training_rpe: null, fight_micro_min: null, sunlight_min: null,
    skincare_am: null, skincare_pm: null, mood: null, energy: null, top3_done: null, whole_foods: [], notes: null,
  };
}

export function emptyWeekly(week_start: string): WeeklyReview {
  return {
    week_start, mrr: null, revenue: null, signups: null, activated: null, paying_users: null, churn: null, ad_spend: null, views: null,
    game_ccu_avg: null, game_ccu_peak: null, session_len_min: null, d1_retention_pct: null, robux_earned: null, avg_weight: null,
    waist_in: null, pullup_reps: null, run_time: null, fight_classes: null, chess_elo: null, puzzle_rating: null, puzzle_accuracy: null,
    sat_score: null, sat_miss_types: null, pages_read: null, missing_work: null, community_members: null, community_active: null, money_in: null, money_out: null,
    what_worked: null, what_died: null, next_bet: null,
  };
}

export function emptyJournal(entry_date: string): JournalEntry {
  return { entry_date, shipped: null, learned: null, tomorrow_top3: [], chess_lesson: null, book_idea: null };
}

export type Theme = 'wayne' | 'cave';
export type Background = 'none' | 'grid' | 'skyline' | 'carbon' | 'custom';

export interface Profile {
  display_name: string | null;
  height_in: number | null;
  weight_lb: number | null;
  goal: 'recomp' | 'cut' | 'lean_gain';
  theme: Theme;
  background: Background;
  background_path: string | null;
  texture: number;
  dim: number;
}

export const DEFAULT_PROFILE: Profile = {
  display_name: null, height_in: null, weight_lb: null, goal: 'recomp', theme: 'cave', background: 'none', background_path: null, texture: 0.6, dim: 0.55,
};

export type IdeaTrack = 'devmint' | 'game' | 'community' | 'body' | 'mind' | 'life';
export type IdeaStatus = 'idea' | 'next' | 'doing' | 'done';

export interface Idea {
  id: string;
  track: IdeaTrack;
  title: string;
  body: string | null;
  status: IdeaStatus;
  created_at: string;
}
