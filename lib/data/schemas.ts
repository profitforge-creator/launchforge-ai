import { z } from 'zod';

const num = (min: number, max: number) => z.number().finite().min(min).max(max).nullable();
const int = (min: number, max: number) => z.number().int().min(min).max(max).nullable();
const text = (max: number) => z.string().trim().max(max).nullable().transform((v) => (v ? v : null));
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** Validation mirrors the database checks so bad input fails here with a readable message, not as a 400. */
export const dailySchema = z
  .object({
    log_date: day,
    sleep_hrs: num(0, 24),
    wake_time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/).nullable(),
    weight_lb: num(50, 500),
    protein_g: int(0, 1000),
    calories: int(0, 15000),
    water_l: num(0, 20),
    steps: int(0, 200000),
    deep_work_hrs: num(0, 24),
    posts_shipped: int(0, 200),
    user_convos: int(0, 500),
    chess_min: int(0, 1440),
    puzzles_correct: int(0, 10000),
    puzzles_attempted: int(0, 10000),
    reading_min: int(0, 1440),
    screen_hrs: num(0, 24),
    training_type: text(60),
    training_rpe: int(1, 10),
    fight_micro_min: int(0, 600),
    sunlight_min: int(0, 600),
    skincare_am: z.boolean().nullable(),
    skincare_pm: z.boolean().nullable(),
    mood: int(1, 5),
    energy: int(1, 5),
    top3_done: int(0, 3),
    whole_foods: z.array(z.string().max(40)).max(60),
    notes: text(4000),
  })
  .refine((d) => d.puzzles_correct === null || d.puzzles_attempted === null || d.puzzles_correct <= d.puzzles_attempted, {
    message: 'Puzzles solved can’t be more than puzzles tried.',
  });

export const weeklySchema = z.object({
  week_start: day,
  mrr: num(0, 1e10), revenue: num(0, 1e10), signups: int(0, 1e9), activated: int(0, 1e9), paying_users: int(0, 1e9),
  churn: int(0, 1e9), ad_spend: num(0, 1e10), views: int(0, 2e9),
  game_ccu_avg: int(0, 1e8), game_ccu_peak: int(0, 1e8), session_len_min: num(0, 1440), d1_retention_pct: num(0, 100), robux_earned: int(0, 2e9),
  avg_weight: num(50, 500), waist_in: num(15, 80),
  pullup_reps: int(0, 200), run_time: text(20), fight_classes: int(0, 30),
  chess_elo: int(0, 4000), puzzle_rating: int(0, 4000), puzzle_accuracy: num(0, 100),
  sat_score: int(400, 1600), sat_miss_types: text(500), pages_read: int(0, 10000), missing_work: int(0, 500),
  community_members: int(0, 1e9), community_active: int(0, 1e9),
  money_in: num(0, 1e10), money_out: num(0, 1e10),
  what_worked: text(2000), what_died: text(2000), next_bet: text(2000),
});

export const journalSchema = z.object({
  entry_date: day,
  shipped: text(1000),
  learned: text(1000),
  tomorrow_top3: z.array(z.string().trim().max(140)).max(3),
  chess_lesson: text(500),
  book_idea: text(500),
});

export const projectSchema = z.object({
  name: z.string().trim().min(1, 'Give it a name.').max(80),
  track: z.enum(['business', 'game', 'app', 'community', 'school', 'body', 'other']),
  status: z.enum(['active', 'blocked', 'paused', 'shipped']),
  next_step: text(280),
});

export function firstIssue(err: z.ZodError): string {
  const i = err.issues[0];
  if (!i) return 'Something in the form isn’t valid.';
  const field = i.path.join('.').replace(/_/g, ' ');
  return field ? `${field}: ${i.message}` : i.message;
}

export const profileSchema = z.object({
  display_name: text(40),
  height_in: num(48, 96),
  weight_lb: num(50, 500),
  goal: z.enum(['recomp', 'cut', 'lean_gain']),
  theme: z.enum(['wayne', 'cave']),
  background: z.enum(['none', 'grid', 'skyline', 'carbon', 'custom']),
  background_path: z.string().max(300).nullable(),
  texture: z.number().min(0).max(1),
  dim: z.number().min(0).max(0.95),
});

export const ideaSchema = z.object({
  track: z.enum(['devmint', 'game', 'community', 'body', 'mind', 'life']),
  title: z.string().trim().min(1, 'Give the idea a title.').max(120),
  body: text(2000),
  status: z.enum(['idea', 'next', 'doing', 'done']),
});
