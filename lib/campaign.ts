/**
 * The 2027 campaign. Eight levels, each a set of missions across his tracks. Auto missions read his own
 * logs; manual ones are ticked by him. A level clears when its required count is met, which unlocks the next.
 * Thresholds come from his pack's gates and targets; nothing here is a forecast.
 */
import type { DailyLog, HabitCheck, Project, WeeklyReview } from './types';

export type Track = 'devmint' | 'game' | 'community' | 'body' | 'mind' | 'life';

export const TRACKS: Record<Track, { label: string; code: string }> = {
  devmint: { label: 'DevMint', code: 'DM' },
  game: { label: 'Roblox', code: 'RB' },
  community: { label: 'Community', code: 'CM' },
  body: { label: 'Body', code: 'BD' },
  mind: { label: 'Mind', code: 'MN' },
  life: { label: 'Discipline', code: 'DS' },
};

export interface CampaignData {
  logs: DailyLog[];
  habits: HabitCheck[];
  reviews: WeeklyReview[];
  projects: Project[];
  checks: Set<string>;
  /** Personal protein floor (≈0.8 g/lb) for the protein mission. */
  proteinFloor?: number;
}

export interface Progress {
  value: number;
  target: number;
}

export interface Mission {
  key: string;
  track: Track;
  title: string;
  detail: string;
  xp: number;
  /** Auto missions measure themselves; manual ones are ticked. */
  measure?: (d: CampaignData) => Progress;
}

export interface Level {
  n: number;
  name: string;
  codename: string;
  window: string;
  brief: string;
  /** Missions needed to clear the level. */
  required: number;
  missions: Mission[];
}

const loggedDays = (d: CampaignData) => new Set([...d.logs.map((l) => l.log_date), ...d.habits.filter((h) => h.done.length).map((h) => h.check_date)]).size;
const habitCount = (d: CampaignData, key: string) => d.habits.filter((h) => h.done.includes(key)).length;
const sum = (d: CampaignData, f: (l: DailyLog) => number | null) => d.logs.reduce((a, l) => a + (f(l) ?? 0), 0);
const maxReview = (d: CampaignData, f: (r: WeeklyReview) => number | null) => Math.max(0, ...d.reviews.map((r) => f(r) ?? 0));
const anyReview = (d: CampaignData, f: (r: WeeklyReview) => number | null) => d.reviews.some((r) => f(r) !== null);
const sortedReviews = (d: CampaignData) => [...d.reviews].sort((a, b) => a.week_start.localeCompare(b.week_start));

/** Longest run of consecutive days where a habit was done. */
function bestRun(d: CampaignData, key: string): number {
  const days = d.habits.filter((h) => h.done.includes(key)).map((h) => h.check_date).sort();
  let best = 0;
  let run = 0;
  let prev: number | null = null;
  for (const day of days) {
    const t = Date.parse(`${day}T12:00:00Z`) / 86_400_000;
    run = prev !== null && Math.round(t - prev) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = t;
  }
  return best;
}

function waistDrop(d: CampaignData): number {
  const w = sortedReviews(d).map((r) => r.waist_in).filter((v): v is number => v !== null);
  if (w.length < 2) return 0;
  return Math.max(0, w[0]! - Math.min(...w.slice(1)));
}

function eloGain(d: CampaignData): number {
  const e = sortedReviews(d).map((r) => r.chess_elo).filter((v): v is number => v !== null);
  if (e.length < 2) return 0;
  return Math.max(0, Math.max(...e.slice(1)) - e[0]!);
}

const proteinDays = (d: CampaignData, floor: number) => d.logs.filter((l) => (l.protein_g ?? 0) >= floor).length;
const p = (value: number, target: number): Progress => ({ value: Math.min(value, target), target });
const yes = (b: boolean): Progress => ({ value: b ? 1 : 0, target: 1 });

export const LEVELS: Level[] = [
  {
    n: 1, name: 'Initiate', codename: 'BASELINE', window: 'Jan, week 1', required: 6,
    brief: 'Measure everything. Judge nothing. Seven honest days.',
    missions: [
      { key: 'l1_log7', track: 'life', title: 'Log 7 days', detail: 'Daily log or habits, seven different days.', xp: 70, measure: (d) => p(loggedDays(d), 7) },
      { key: 'l1_weigh3', track: 'body', title: 'Weigh in 3 mornings', detail: 'Same scale, after waking.', xp: 30, measure: (d) => p(d.logs.filter((l) => l.weight_lb !== null).length, 3) },
      { key: 'l1_waist', track: 'body', title: 'Waist + photos, Sunday', detail: 'Navel tape, front and side, same light.', xp: 40, measure: (d) => yes(anyReview(d, (r) => r.waist_in)) },
      { key: 'l1_elo', track: 'mind', title: 'Record your Elo baseline', detail: 'Pick rapid or blitz and stick to it.', xp: 30, measure: (d) => yes(anyReview(d, (r) => r.chess_elo)) },
      { key: 'l1_ad', track: 'devmint', title: 'Post the first DevMint ad', detail: 'Ads are the blocker before payments.', xp: 80 },
      { key: 'l1_game_plan', track: 'game', title: 'One-page plan for Survive Your Anime', detail: 'Core loop, first map, what ships first.', xp: 50 },
      { key: 'l1_community', track: 'community', title: 'Pin a welcome + rules post', detail: 'In your Discord, so new members know why they’re there.', xp: 40 },
      { key: 'l1_sat', track: 'mind', title: 'Register for the SAT', detail: 'Mar 6 test. Registration closes Feb 19.', xp: 50 },
    ],
  },
  {
    n: 2, name: 'Operative', codename: 'PAYMENTS ON', window: 'Jan', required: 6,
    brief: 'Get the first dollar. Make the habits stick.',
    missions: [
      { key: 'l2_dollar', track: 'devmint', title: 'First $1 in', detail: 'Payments live and one real sale.', xp: 200, measure: (d) => yes(d.reviews.some((r) => (r.revenue ?? 0) > 0 || (r.mrr ?? 0) > 0)) },
      { key: 'l2_posts', track: 'devmint', title: 'Ship 10 posts or ads', detail: 'Counted from your daily logs.', xp: 80, measure: (d) => p(sum(d, (l) => l.posts_shipped), 10) },
      { key: 'l2_protein', track: 'body', title: 'Hit protein 5 days', detail: 'At or above your personal floor.', xp: 50, measure: (d) => p(proteinDays(d, d.proteinFloor ?? 140), 5) },
      { key: 'l2_lights', track: 'life', title: 'Lights out 7 nights in a row', detail: 'Phone across the room by 9:30.', xp: 60, measure: (d) => p(bestRun(d, 'lights_out_1030'), 7) },
      { key: 'l2_test', track: 'game', title: 'Playtest with 5 people', detail: 'Write down where they got bored.', xp: 80 },
      { key: 'l2_members', track: 'community', title: '25 community members', detail: 'Logged in your Sunday review.', xp: 60, measure: (d) => p(maxReview(d, (r) => r.community_members), 25) },
      { key: 'l2_chess', track: 'mind', title: '7 chess sessions', detail: '10 min puzzles + a game or review.', xp: 50, measure: (d) => p(habitCount(d, 'chess'), 7) },
      { key: 'l2_satprac', track: 'mind', title: 'First full SAT practice test', detail: 'Log the score and miss types.', xp: 60, measure: (d) => yes(anyReview(d, (r) => r.sat_score)) },
    ],
  },
  {
    n: 3, name: 'Vigilante', codename: 'FIRST TEN', window: 'Feb', required: 6,
    brief: 'Ten people pay. The body starts to show it.',
    missions: [
      { key: 'l3_ten', track: 'devmint', title: '10 paying users', detail: 'Gate 2.', xp: 300, measure: (d) => p(maxReview(d, (r) => r.paying_users), 10) },
      { key: 'l3_poststreak', track: 'devmint', title: 'Post 7 days in a row', detail: 'One piece of content a day.', xp: 80, measure: (d) => p(bestRun(d, 'posted'), 7) },
      { key: 'l3_public', track: 'game', title: 'Publish a public test', detail: 'Live on Roblox, even if rough.', xp: 120 },
      { key: 'l3_event', track: 'community', title: 'Run a community event', detail: 'Sneak peek, giveaway or build night.', xp: 80 },
      { key: 'l3_waist', track: 'body', title: 'Waist down 0.5"', detail: 'Against your first Sunday measure.', xp: 100, measure: (d) => ({ value: Math.min(waistDrop(d), 0.5), target: 0.5 }) },
      { key: 'l3_fight', track: 'body', title: '2 fight trial classes', detail: 'BJJ or boxing/Muay Thai. Technique first.', xp: 80, measure: (d) => p(d.reviews.reduce((a, r) => a + (r.fight_classes ?? 0), 0), 2) },
      { key: 'l3_read', track: 'mind', title: '10 reading sessions', detail: '20 minutes each.', xp: 50, measure: (d) => p(habitCount(d, 'reading'), 10) },
    ],
  },
  {
    n: 4, name: 'Strategist', codename: 'THE $1K MONTH', window: 'Mar', required: 6,
    brief: 'A thousand a month and a test day handled.',
    missions: [
      { key: 'l4_mrr1k', track: 'devmint', title: '$1k MRR', detail: 'Gate 3 begins.', xp: 400, measure: (d) => p(maxReview(d, (r) => r.mrr), 1000) },
      { key: 'l4_d1', track: 'game', title: 'Track D1 retention', detail: 'Log it in two Sunday reviews.', xp: 60, measure: (d) => p(d.reviews.filter((r) => r.d1_retention_pct !== null).length, 2) },
      { key: 'l4_ccu', track: 'game', title: 'Peak 25 CCU', detail: 'Concurrent players at once.', xp: 120, measure: (d) => p(maxReview(d, (r) => r.game_ccu_peak), 25) },
      { key: 'l4_members', track: 'community', title: '100 members', detail: '', xp: 100, measure: (d) => p(maxReview(d, (r) => r.community_members), 100) },
      { key: 'l4_sat', track: 'mind', title: 'Sit the SAT (Mar 6)', detail: 'Sleep the two nights before.', xp: 150 },
      { key: 'l4_elo', track: 'mind', title: '+25 Elo', detail: 'From your baseline.', xp: 80, measure: (d) => p(eloGain(d), 25) },
      { key: 'l4_30', track: 'life', title: '30 days logged', detail: '', xp: 100, measure: (d) => p(loggedDays(d), 30) },
    ],
  },
  {
    n: 5, name: 'Architect', codename: 'REPEATABLE CHANNEL', window: 'Apr', required: 5,
    brief: 'One channel that brings signups every week.',
    missions: [
      { key: 'l5_views', track: 'devmint', title: 'Views up 3 weeks running', detail: 'Sunday reviews, week over week.', xp: 150, measure: (d) => {
        const v = sortedReviews(d).map((r) => r.views).filter((x): x is number => x !== null);
        let best = 0, run = 0;
        for (let i = 1; i < v.length; i++) { run = v[i]! > v[i - 1]! ? run + 1 : 0; best = Math.max(best, run); }
        return p(best, 3);
      } },
      { key: 'l5_updates', track: 'game', title: '4 weekly game updates', detail: 'Ship something every week for a month.', xp: 150 },
      { key: 'l5_ccu', track: 'game', title: 'Peak 100 CCU', detail: '', xp: 200, measure: (d) => p(maxReview(d, (r) => r.game_ccu_peak), 100) },
      { key: 'l5_active', track: 'community', title: '50 weekly active members', detail: '', xp: 120, measure: (d) => p(maxReview(d, (r) => r.community_active), 50) },
      { key: 'l5_fight8', track: 'body', title: '8 fight classes', detail: 'Two a week for a month.', xp: 120, measure: (d) => p(d.reviews.reduce((a, r) => a + (r.fight_classes ?? 0), 0), 8) },
      { key: 'l5_waist1', track: 'body', title: 'Waist down 1"', detail: '', xp: 150, measure: (d) => ({ value: Math.min(waistDrop(d), 1), target: 1 }) },
    ],
  },
  {
    n: 6, name: 'Magnate', codename: 'THE $10K MONTH', window: 'May', required: 5,
    brief: 'Ten thousand a month. Retention holds.',
    missions: [
      { key: 'l6_mrr10k', track: 'devmint', title: '$10k MRR', detail: 'Gate 4 begins.', xp: 800, measure: (d) => p(maxReview(d, (r) => r.mrr), 10000) },
      { key: 'l6_paying', track: 'devmint', title: '500 paying users', detail: '$20 plan math for $10k.', xp: 300, measure: (d) => p(maxReview(d, (r) => r.paying_users), 500) },
      { key: 'l6_robux', track: 'game', title: '100k Robux in a week', detail: '', xp: 250, measure: (d) => p(maxReview(d, (r) => r.robux_earned), 100000) },
      { key: 'l6_members', track: 'community', title: '1,000 members', detail: '', xp: 200, measure: (d) => p(maxReview(d, (r) => r.community_members), 1000) },
      { key: 'l6_elo', track: 'mind', title: '+100 Elo', detail: '', xp: 150, measure: (d) => p(eloGain(d), 100) },
      { key: 'l6_90', track: 'life', title: '90 days logged', detail: '', xp: 200, measure: (d) => p(loggedDays(d), 90) },
    ],
  },
  {
    n: 7, name: 'Mogul', codename: 'THE STUDIO', window: 'Jun', required: 4,
    brief: 'Hire with revenue, not hope. Second bet goes live.',
    missions: [
      { key: 'l7_hire', track: 'game', title: 'First paid collaborator', detail: 'Only once revenue pays for it.', xp: 300 },
      { key: 'l7_second', track: 'game', title: 'Second game in production', detail: 'Kept on its own track.', xp: 250 },
      { key: 'l7_mrr30k', track: 'devmint', title: '$30k MRR', detail: 'Your stated aim.', xp: 800, measure: (d) => p(maxReview(d, (r) => r.mrr), 30000) },
      { key: 'l7_defined', track: 'body', title: 'Photos show the definition', detail: 'Side by side with January.', xp: 200 },
      { key: 'l7_review', track: 'life', title: '20 Sunday reviews', detail: '', xp: 200, measure: (d) => p(d.reviews.length, 20) },
    ],
  },
  {
    n: 8, name: 'Legend', codename: 'THE CURVE', window: 'Jul', required: 3,
    brief: 'On the $1M curve. The system runs without you watching it.',
    missions: [
      { key: 'l8_100k', track: 'devmint', title: '$100k month', detail: 'Gate 5.', xp: 1500, measure: (d) => p(maxReview(d, (r) => r.mrr), 100000) },
      { key: 'l8_ccu1k', track: 'game', title: 'Peak 1,000 CCU', detail: '', xp: 600, measure: (d) => p(maxReview(d, (r) => r.game_ccu_peak), 1000) },
      { key: 'l8_elo300', track: 'mind', title: '+300 Elo', detail: '', xp: 400, measure: (d) => p(eloGain(d), 300) },
      { key: 'l8_180', track: 'life', title: '180 days logged', detail: '', xp: 500, measure: (d) => p(loggedDays(d), 180) },
    ],
  },
];

export function missionDone(m: Mission, d: CampaignData): boolean {
  if (d.checks.has(m.key)) return true;
  if (!m.measure) return false;
  const pr = m.measure(d);
  return pr.value >= pr.target;
}

export interface LevelState {
  level: Level;
  done: number;
  cleared: boolean;
  unlocked: boolean;
}

/** Levels clear in order: a later level's missions still count, but it only unlocks after the one before clears. */
export function campaignState(d: CampaignData): { levels: LevelState[]; current: LevelState; rank: number; missionXp: number } {
  let unlocked = true;
  let missionXp = 0;
  const levels = LEVELS.map((level) => {
    const doneMissions = level.missions.filter((m) => missionDone(m, d));
    missionXp += doneMissions.reduce((a, m) => a + m.xp, 0);
    const cleared = unlocked && doneMissions.length >= level.required;
    const state: LevelState = { level, done: doneMissions.length, cleared, unlocked };
    unlocked = cleared;
    return state;
  });
  const current = levels.find((l) => l.unlocked && !l.cleared) ?? levels[levels.length - 1]!;
  const rank = levels.filter((l) => l.cleared).length;
  return { levels, current, rank, missionXp };
}
