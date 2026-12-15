import { isValidOutcomeCgId } from './achievements';
import { isValidTutorialTipId } from './tutorial';
import {
  POTION_COLORS,
  type BoostersInventory,
  type Bottle,
  type BottleStyleId,
  type IngredientId,
  type PlayerProfile,
  type PotionColor,
  type SavedLevelRun,
} from './types';

const STORAGE_KEY = 'solstice_sort_profile_v2';
const LEGACY_STORAGE_KEY = 'solstice_sort_profile_v1';
const ACTIVE_RUN_STORAGE_KEY = 'solstice_sort_active_run_v1';
export const LIFE_REGEN_MS = 25 * 60 * 1000; // 25 minutes per life

export const IN_GAME_BOOSTER_COSTS: Record<keyof BoostersInventory, number> = {
  undo: 35,
  shuffle: 60,
  extraFlask: 100,
};

export const SINGLE_LIFE_COIN_COST = 40;
export const FULL_LIVES_COIN_COST = 150;
export const CONTINUE_COIN_COST = 100;
export const ESSENCE_POUCH_COIN_COST = 80;

export const DEFAULT_PROFILE: PlayerProfile = {
  highestLevel: 1,
  coins: 250,
  lives: 5,
  maxLives: 5,
  lastLifeTimestamp: Date.now(),
  streak: 0,
  bestStreak: 0,
  boosters: {
    undo: 5,
    shuffle: 3,
    extraFlask: 2,
  },
  ingredients: {
    citrus: 2,
    crystal: 1,
    dew: 1,
    mist: 0,
  },
  eventStars: 0,
  claimedEventMilestones: [],
  unlockedCgs: [],
  claimedCgRewards: [],
  totalDefeats: 0,
  seenNotifications: {
    cgIds: [],
    eventMilestones: [],
    alembicRecipes: [],
    dailyRewardDate: null,
  },
  seenTutorials: [],
  adsRemoved: false,
  soundEnabled: true,
  bgmEnabled: true,
  hapticsEnabled: true,
  colorSymbolsEnabled: false,
  bottleStyle: 'starlight',
  language: 'en',
  completedTrials: [],
  lastDailyRewardDate: null,
  dailyLoginStreak: 0,
};

export function regenerateLives(profile: PlayerProfile, now = Date.now()): PlayerProfile {
  if (profile.lives >= profile.maxLives) {
    return { ...profile, lives: profile.maxLives, lastLifeTimestamp: now };
  }
  const elapsed = Math.max(0, now - profile.lastLifeTimestamp);
  const gained = Math.floor(elapsed / LIFE_REGEN_MS);
  if (gained <= 0) return profile;

  const nextLives = Math.min(profile.maxLives, profile.lives + gained);
  const remainderMs = elapsed % LIFE_REGEN_MS;
  return {
    ...profile,
    lives: nextLives,
    lastLifeTimestamp: nextLives >= profile.maxLives ? now : now - remainderMs,
  };
}

export function getNextLifeCountdownMs(profile: PlayerProfile, now = Date.now()): number {
  if (profile.lives >= profile.maxLives) return 0;
  const elapsed = Math.max(0, now - profile.lastLifeTimestamp);
  const rem = LIFE_REGEN_MS - (elapsed % LIFE_REGEN_MS);
  return rem;
}

export function loadProfile(): PlayerProfile {
  if (typeof window === 'undefined') return { ...DEFAULT_PROFILE };
  try {
    window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROFILE, lastLifeTimestamp: Date.now() };
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    const validStyles: BottleStyleId[] = [
      'starlight',
      'royal_crown',
      'crystal_prism',
      'botanical_brass',
    ];
    const unlockedCgs = Array.isArray(parsed.unlockedCgs)
      ? Array.from(new Set(parsed.unlockedCgs.filter(isValidOutcomeCgId)))
      : [];
    const claimedCgRewards = Array.isArray(parsed.claimedCgRewards)
      ? Array.from(
          new Set(
            parsed.claimedCgRewards.filter(
              (id) => isValidOutcomeCgId(id) && unlockedCgs.includes(id)
            )
          )
        )
      : [];

    const rawSeen = parsed.seenNotifications;
    const validRecipeIds = new Set<string>(ALEMBIC_RECIPES.map((r) => r.id));
    const seenNotifications = {
      cgIds: Array.isArray(rawSeen?.cgIds)
        ? Array.from(
            new Set(
              rawSeen.cgIds.filter(
                (id) => isValidOutcomeCgId(id) && unlockedCgs.includes(id)
              )
            )
          )
        : [],
      eventMilestones: Array.isArray(rawSeen?.eventMilestones)
        ? Array.from(
            new Set(
              rawSeen.eventMilestones.filter(
                (n): n is number => typeof n === 'number' && Number.isFinite(n)
              )
            )
          )
        : [],
      alembicRecipes: Array.isArray(rawSeen?.alembicRecipes)
        ? Array.from(
            new Set(
              rawSeen.alembicRecipes.filter(
                (id): id is string => typeof id === 'string' && validRecipeIds.has(id)
              )
            )
          )
        : [],
      dailyRewardDate:
        typeof rawSeen?.dailyRewardDate === 'string' ? rawSeen.dailyRewardDate : null,
    };

    const merged: PlayerProfile = {
      ...DEFAULT_PROFILE,
      ...parsed,
      bestStreak:
        typeof parsed.bestStreak === 'number' && Number.isFinite(parsed.bestStreak)
          ? Math.max(parsed.streak ?? 0, Math.floor(parsed.bestStreak))
          : Math.max(0, parsed.streak ?? 0),
      bgmEnabled:
        typeof parsed.bgmEnabled === 'boolean' ? parsed.bgmEnabled : DEFAULT_PROFILE.bgmEnabled,
      language: parsed.language === 'en' || parsed.language === 'zh' ? parsed.language : 'en',
      bottleStyle:
        parsed.bottleStyle && validStyles.includes(parsed.bottleStyle)
          ? parsed.bottleStyle
          : DEFAULT_PROFILE.bottleStyle,
      boosters: { ...DEFAULT_PROFILE.boosters, ...(parsed.boosters ?? {}) },
      ingredients: { ...DEFAULT_PROFILE.ingredients, ...(parsed.ingredients ?? {}) },
      claimedEventMilestones: Array.isArray(parsed.claimedEventMilestones)
        ? parsed.claimedEventMilestones
        : [],
      unlockedCgs,
      claimedCgRewards,
      totalDefeats:
        typeof parsed.totalDefeats === 'number' && Number.isFinite(parsed.totalDefeats)
          ? Math.max(0, Math.floor(parsed.totalDefeats))
          : unlockedCgs.filter((id) => id.startsWith('defeat_')).length,
      seenNotifications,
      seenTutorials: Array.isArray(parsed.seenTutorials)
        ? Array.from(new Set(parsed.seenTutorials.filter(isValidTutorialTipId)))
        : [],
      adsRemoved: Boolean(parsed.adsRemoved),
      completedTrials: Array.isArray(parsed.completedTrials) ? parsed.completedTrials : [],
      lastDailyRewardDate:
        typeof parsed.lastDailyRewardDate === 'string' ? parsed.lastDailyRewardDate : null,
      dailyLoginStreak:
        typeof parsed.dailyLoginStreak === 'number' && Number.isFinite(parsed.dailyLoginStreak)
          ? Math.max(0, Math.floor(parsed.dailyLoginStreak))
          : 0,
    };
    return regenerateLives(merged);
  } catch {
    return { ...DEFAULT_PROFILE, lastLifeTimestamp: Date.now() };
  }
}

export function saveProfile(profile: PlayerProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

const VALID_COLORS = new Set<string>(Object.keys(POTION_COLORS));

function isValidPotionColor(value: unknown): value is PotionColor {
  return typeof value === 'string' && VALID_COLORS.has(value);
}

function isValidBottle(value: unknown): value is Bottle {
  if (!value || typeof value !== 'object') return false;
  const b = value as Partial<Bottle>;
  if (typeof b.id !== 'string' || !Array.isArray(b.layers)) return false;
  for (const layer of b.layers) {
    if (
      !layer ||
      typeof layer !== 'object' ||
      !isValidPotionColor((layer as { color?: unknown }).color) ||
      typeof (layer as { hidden?: unknown }).hidden !== 'boolean'
    ) {
      return false;
    }
  }
  const obs = b.obstacle as Record<string, unknown> | undefined;
  if (!obs || typeof obs !== 'object' || typeof obs.type !== 'string') return false;
  if (obs.type === 'none') return true;
  if (obs.type === 'cork') return isValidPotionColor(obs.requiredColor);
  if (obs.type === 'crate') return isValidPotionColor(obs.lockColor);
  if (obs.type === 'curtain') return isValidPotionColor(obs.unlockColor);
  return false;
}

export function loadSavedLevelRun(): SavedLevelRun | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(ACTIVE_RUN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedLevelRun>;
    if (
      typeof parsed.levelNumber !== 'number' ||
      !Number.isFinite(parsed.levelNumber) ||
      parsed.levelNumber < 1
    ) {
      return null;
    }
    if (parsed.trialId !== null && typeof parsed.trialId !== 'string') {
      return null;
    }
    if (!Array.isArray(parsed.bottles) || parsed.bottles.length === 0) {
      return null;
    }
    if (!parsed.bottles.every(isValidBottle)) {
      return null;
    }
    const history: Bottle[][] = Array.isArray(parsed.history)
      ? parsed.history.filter(
          (snap): snap is Bottle[] => Array.isArray(snap) && snap.every(isValidBottle)
        )
      : [];
    return {
      levelNumber: Math.floor(parsed.levelNumber),
      trialId: parsed.trialId ?? null,
      bottles: parsed.bottles,
      history,
      moves:
        typeof parsed.moves === 'number' && Number.isFinite(parsed.moves)
          ? Math.max(0, Math.floor(parsed.moves))
          : 0,
      elapsedSec:
        typeof parsed.elapsedSec === 'number' && Number.isFinite(parsed.elapsedSec)
          ? Math.max(0, Math.floor(parsed.elapsedSec))
          : 0,
      freeStreakUndos:
        typeof parsed.freeStreakUndos === 'number' && Number.isFinite(parsed.freeStreakUndos)
          ? Math.max(0, Math.floor(parsed.freeStreakUndos))
          : 0,
      streakAutoApplied: Boolean(parsed.streakAutoApplied),
    };
  } catch {
    return null;
  }
}

export function saveSavedLevelRun(run: SavedLevelRun | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!run) {
      window.localStorage.removeItem(ACTIVE_RUN_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(ACTIVE_RUN_STORAGE_KEY, JSON.stringify(run));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearSavedLevelRun(): void {
  saveSavedLevelRun(null);
}

export interface AlembicRecipe {
  id: 'undo_tonic' | 'shuffle_draught' | 'flask_elixir';
  name: string;
  description: string;
  rewardKey: 'undo' | 'shuffle' | 'extraFlask';
  rewardAmount: number;
  cost: Record<IngredientId, number>;
}

export const ALEMBIC_RECIPES: AlembicRecipe[] = [
  {
    id: 'undo_tonic',
    name: 'Solar Rewind Tonic',
    description: 'Brews +2 Undo charges for tricky turns',
    rewardKey: 'undo',
    rewardAmount: 2,
    cost: { citrus: 2, crystal: 1, dew: 0, mist: 0 },
  },
  {
    id: 'shuffle_draught',
    name: 'Zephyr Mix Draught',
    description: 'Brews +1 Shuffle charge to remix open flasks',
    rewardKey: 'shuffle',
    rewardAmount: 1,
    cost: { citrus: 1, crystal: 0, dew: 2, mist: 1 },
  },
  {
    id: 'flask_elixir',
    name: 'Crystal Vessel Elixir',
    description: 'Brews +1 Extra Flask charge for tight boards',
    rewardKey: 'extraFlask',
    rewardAmount: 1,
    cost: { citrus: 1, crystal: 2, dew: 1, mist: 1 },
  },
];

export interface EventMilestone {
  starsRequired: number;
  rewardCoins: number;
  rewardBooster?: { key: 'undo' | 'shuffle' | 'extraFlask'; amount: number; label: string };
}

export const EVENT_MILESTONES: EventMilestone[] = [
  { starsRequired: 10, rewardCoins: 80 },
  {
    starsRequired: 25,
    rewardCoins: 120,
    rewardBooster: { key: 'undo', amount: 2, label: '+2 Undo' },
  },
  {
    starsRequired: 45,
    rewardCoins: 160,
    rewardBooster: { key: 'shuffle', amount: 1, label: '+1 Shuffle' },
  },
  {
    starsRequired: 70,
    rewardCoins: 220,
    rewardBooster: { key: 'extraFlask', amount: 1, label: '+1 Flask' },
  },
  {
    starsRequired: 100,
    rewardCoins: 400,
    rewardBooster: { key: 'extraFlask', amount: 2, label: '+2 Flasks' },
  },
];

export function getCraftableRecipeIds(profile: PlayerProfile): string[] {
  return ALEMBIC_RECIPES.filter((recipe) =>
    (Object.keys(recipe.cost) as IngredientId[]).every(
      (k) => profile.ingredients[k] >= recipe.cost[k]
    )
  ).map((recipe) => recipe.id);
}

export function getCraftableRecipeCount(profile: PlayerProfile): number {
  return getCraftableRecipeIds(profile).length;
}

export function getClaimableMilestoneStars(profile: PlayerProfile): number[] {
  return EVENT_MILESTONES.filter(
    (m) =>
      profile.eventStars >= m.starsRequired &&
      !profile.claimedEventMilestones.includes(m.starsRequired)
  ).map((m) => m.starsRequired);
}

export function getClaimableMilestoneCount(profile: PlayerProfile): number {
  return getClaimableMilestoneStars(profile).length;
}
