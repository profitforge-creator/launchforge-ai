/**
 * The plan from Makai's info pack (Dec 26, 2026). These are his own targets and lists, not sample data:
 * every number shown against them comes from what he logs.
 */
import type { DailyNumberKey } from './types';

export type HabitGroup = 'morning' | 'midday' | 'training' | 'evening' | 'detox';

export interface HabitDef {
  key: string;
  label: string;
  group: HabitGroup;
  /** XP when checked (pack §9: habits 10, training 30, ship/post 40, chess 20, reading 15). */
  xp: number;
}

export const HABITS: readonly HabitDef[] = [
  { key: 'sunlight', label: 'Sunlight outside 2–10 min + big glass of water', group: 'morning', xp: 10 },
  { key: 'bed_made', label: 'Make bed, wash face', group: 'morning', xp: 10 },
  { key: 'spf', label: 'Moisturizer + SPF', group: 'morning', xp: 10 },
  { key: 'protein_breakfast', label: 'Protein breakfast, phone away', group: 'morning', xp: 10 },
  { key: 'top3_written', label: 'Write top 3: business, body, mind', group: 'morning', xp: 10 },
  { key: 'homework_first', label: 'Homework block first (precalc)', group: 'midday', xp: 10 },
  { key: 'water_refill', label: 'Water bottle refilled, walk between classes', group: 'midday', xp: 10 },
  { key: 'trained', label: 'Trained per split, top sets logged', group: 'training', xp: 30 },
  { key: 'fight_micro', label: '10 min shadow / footwork', group: 'training', xp: 10 },
  { key: 'shipped', label: 'Shipped one thing (ad, feature, fix)', group: 'evening', xp: 40 },
  { key: 'posted', label: 'Posted 1 piece of content', group: 'evening', xp: 40 },
  { key: 'chess', label: 'Chess 20 min', group: 'evening', xp: 20 },
  { key: 'reading', label: 'Reading 20 min', group: 'evening', xp: 15 },
  { key: 'logged_stats', label: 'Logged today’s stats', group: 'evening', xp: 10 },
  { key: 'phone_down_930', label: 'Phone down 9:30, charging across room', group: 'detox', xp: 10 },
  { key: 'no_doomscroll', label: 'No doomscroll in bed', group: 'detox', xp: 10 },
  { key: 'no_sugary_drinks', label: 'No sugary drinks', group: 'detox', xp: 10 },
  { key: 'no_fried', label: 'No fried / seed-oil food', group: 'detox', xp: 10 },
  { key: 'lights_out_1030', label: 'Lights out ~10:30', group: 'detox', xp: 10 },
] as const;

export const HABIT_GROUPS: { key: HabitGroup; label: string; time: string }[] = [
  { key: 'morning', label: 'Morning', time: '6:10 – 7:00' },
  { key: 'midday', label: 'School', time: 'Midday' },
  { key: 'training', label: 'Training', time: 'Per split' },
  { key: 'evening', label: 'Build + mind', time: 'Evening' },
  { key: 'detox', label: 'Detox', time: 'All day' },
];

export interface StatTarget {
  key: DailyNumberKey;
  label: string;
  unit: string;
  /** Starting range from the pack. Revised after week 1, never judged during it. */
  min?: number;
  max?: number;
  /** Lower is better (screen time). */
  lowerIsBetter?: boolean;
}

export const DAILY_TARGETS: readonly StatTarget[] = [
  { key: 'sleep_hrs', label: 'Sleep', unit: 'h', min: 7.5, max: 8.5 },
  { key: 'protein_g', label: 'Protein', unit: 'g', min: 160, max: 180 },
  { key: 'water_l', label: 'Water', unit: 'L', min: 3 },
  { key: 'steps', label: 'Steps', unit: '', min: 10000 },
  { key: 'deep_work_hrs', label: 'Deep work', unit: 'h', min: 2, max: 4 },
  { key: 'screen_hrs', label: 'Screen', unit: 'h', lowerIsBetter: true },
  { key: 'chess_min', label: 'Chess', unit: 'min', min: 20 },
  { key: 'reading_min', label: 'Reading', unit: 'min', min: 20 },
] as const;

export interface FoodItem {
  key: string;
  label: string;
}
export interface FoodGroup {
  key: string;
  label: string;
  items: FoodItem[];
}

/** His weekly staples (pack §3), grouped. Whey and electrolytes are his "optional, no hype" items. */
export const FOODS: readonly FoodGroup[] = [
  {
    key: 'protein', label: 'Protein anchors', items: [
      { key: 'chicken', label: 'Chicken' }, { key: 'ground_beef', label: 'Ground beef 90%+' }, { key: 'steak', label: 'Steak' },
      { key: 'eggs', label: 'Eggs' }, { key: 'salmon', label: 'Salmon' }, { key: 'shrimp', label: 'Shrimp' },
      { key: 'greek_yogurt', label: 'Greek yogurt' }, { key: 'cottage_cheese', label: 'Cottage cheese' }, { key: 'milk', label: 'Milk' },
    ],
  },
  {
    key: 'carbs', label: 'Clean carbs', items: [
      { key: 'rice', label: 'Rice' }, { key: 'oats', label: 'Oats' }, { key: 'potatoes', label: 'Potatoes' },
      { key: 'sweet_potatoes', label: 'Sweet potatoes' }, { key: 'tortillas', label: 'Tortillas / bread' },
    ],
  },
  {
    key: 'plants', label: 'Fruit + veg', items: [
      { key: 'bananas', label: 'Bananas' }, { key: 'berries', label: 'Berries' }, { key: 'apples', label: 'Apples' },
      { key: 'spinach', label: 'Spinach' }, { key: 'broccoli', label: 'Broccoli' }, { key: 'carrots', label: 'Carrots' },
      { key: 'peppers', label: 'Peppers' }, { key: 'avocado', label: 'Avocado' },
    ],
  },
  {
    key: 'fats', label: 'Fats + flavor', items: [
      { key: 'olive_oil', label: 'Olive oil' }, { key: 'butter', label: 'Butter' }, { key: 'peanut_butter', label: 'Peanut butter' },
      { key: 'honey', label: 'Honey' }, { key: 'salsa', label: 'Salsa / hot sauce' }, { key: 'cheese', label: 'Cheese' },
    ],
  },
  {
    key: 'optional', label: 'Optional', items: [
      { key: 'whey', label: 'Whey' }, { key: 'electrolytes', label: 'Electrolyte packets' },
    ],
  },
];

export const ALL_FOOD_KEYS = new Set(FOODS.flatMap((g) => g.items.map((i) => i.key)));

export const MEALS: { key: string; label: string; protein: string; items: string }[] = [
  { key: 'breakfast', label: 'Breakfast', protein: '40–50g', items: '3–4 eggs + Greek yogurt or cottage cheese + fruit — or protein oats (oats, whey, banana, peanut butter)' },
  { key: 'lunch', label: 'Lunch', protein: '40–50g', items: 'Chicken or turkey wrap, rice bowl, or leftovers: meat + rice/potato + veg' },
  { key: 'pre', label: 'Pre-training', protein: '60–90 min before', items: 'Banana + whey or Greek yogurt. Light, not greasy' },
  { key: 'dinner', label: 'Dinner', protein: '50–60g', items: 'Biggest protein: chicken, 90%+ beef, salmon, shrimp or steak + rice/potatoes + veg + olive oil/butter' },
  { key: 'snack', label: 'Evening snack', protein: '25–40g', items: 'Only if short: cottage cheese, Greek yogurt, a shake, or eggs' },
];

export const LIMITS = ['Sugary drinks', 'Fried / seed-oil food', 'Ultra-processed snacks', 'Late-night binges', 'Alcohol (none)'];

export const EATING_OUT = '“Grilled dry, no oil, butter only if you need it, no sauce or mayo.”';
export const EATING_OUT_PICKS = 'Grilled chicken, fish or steak kabobs · black beans · steamed veg · rice · salad, dressing on the side';

/** Weekly split (pack §5), Monday first. */
export const SPLIT: { day: string; training: string; focus: string }[] = [
  { day: 'Mon', training: 'Gym 4:15 · legs + speed · sauna', focus: 'Ship ad/content, metrics check' },
  { day: 'Tue', training: 'Track 5:30', focus: 'Game build session' },
  { day: 'Wed', training: 'Gym 4:00 · upper + pull-ups · sauna', focus: 'User talks, money hour' },
  { day: 'Thu', training: 'Track 5:30', focus: 'Game build / DevMint feature' },
  { day: 'Fri', training: 'Gym 4:15 · power + tempo · sauna', focus: 'Post best content, weekly numbers draft' },
  { day: 'Sat', training: 'Gym 10:00 · upper · sauna', focus: 'SAT practice, long build block' },
  { day: 'Sun', training: 'Rest, walk, mobility', focus: 'Weekly review, plan week, groceries + meal prep' },
];

/** Money gates in order (pack §1A). Thresholds are monthly revenue except gate 1 ($1 ever) and 2 (10 paying). */
export const GATES = [
  { n: 1, label: 'Payments live + first $1' },
  { n: 2, label: 'First 10 paying users' },
  { n: 3, label: '$1k → $10k / month' },
  { n: 4, label: '$10k → $100k / month' },
  { n: 5, label: '$100k+ / month' },
] as const;

/** Doubling curve that sums to ~$1M over 6 months (pack §1A). */
export const MILLION_CURVE = [16_000, 32_000, 63_000, 127_000, 254_000, 508_000] as const;

export const SAT_DATE = '2027-03-06';
export const SAT_REGISTER_BY = '2027-02-19';

export const PROTEIN_TARGET = 160;
export const XP_PER_LEVEL = 1000;
