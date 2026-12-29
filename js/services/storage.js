const KEY_LAST_LEVEL = "mahjong_arena_last_level";
const KEY_PROGRESS = "mahjong_arena_progress";
const KEY_CHARGES = "mahjong_arena_charges";
const KEY_LEVEL_SEEDS = "mahjong_arena_level_seeds";

const DEFAULT_CHARGES = {
  hint: 1,
  undo: 1,
  shuffle: 1,
  resume: 0
};

export function getLastLevel() {
  const raw = Number(localStorage.getItem(KEY_LAST_LEVEL) || "1");
  return Number.isFinite(raw) && raw >= 1 ? Math.min(1000, Math.floor(raw)) : 1;
}

export function setLastLevel(level) {
  localStorage.setItem(KEY_LAST_LEVEL, String(level));
}

export function getLevelSeed(level) {
  try {
    const map = JSON.parse(localStorage.getItem(KEY_LEVEL_SEEDS) || "{}");
    const val = Number(map[String(level)]);
    return Number.isFinite(val) && val > 0 ? (val >>> 0) : null;
  } catch {
    return null;
  }
}

export function setLevelSeed(level, seed) {
  try {
    const map = JSON.parse(localStorage.getItem(KEY_LEVEL_SEEDS) || "{}");
    map[String(level)] = (Number(seed) >>> 0) || 1;
    localStorage.setItem(KEY_LEVEL_SEEDS, JSON.stringify(map));
  } catch {
    // ignora errori di quota/storage
  }
}

export function rotateLevelSeed(level) {
  const nextSeed = ((Math.random() * 0xffffffff) ^ (Date.now() >>> 0)) >>> 0 || 1;
  setLevelSeed(level, nextSeed);
  return nextSeed;
}

export function loadProgress() {
  try {
    return JSON.parse(localStorage.getItem(KEY_PROGRESS) || "{}");
  } catch {
    return {};
  }
}

export function saveLevelCompletion(level, stats) {
  const progress = loadProgress();
  const prev = progress[level] || { completions: 0, bestTime: null };
  progress[level] = {
    completions: prev.completions + 1,
    bestTime:
      prev.bestTime === null
        ? stats.timeSeconds
        : Math.min(prev.bestTime, stats.timeSeconds),
    lastHints: stats.hintsUsed,
    lastShuffles: stats.shufflesUsed
  };
  localStorage.setItem(KEY_PROGRESS, JSON.stringify(progress));
}

export function getSavedCharges() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY_CHARGES) || "null");
    if (!raw || typeof raw !== "object") return { ...DEFAULT_CHARGES };
    return {
      hint: Math.max(0, Number(raw.hint) || 0),
      undo: Math.max(0, Number(raw.undo) || 0),
      shuffle: Math.max(0, Number(raw.shuffle) || 0),
      resume: Math.max(0, Number(raw.resume) || 0)
    };
  } catch {
    return { ...DEFAULT_CHARGES };
  }
}

export function saveCharges(charges) {
  const normalized = {
    hint: Math.max(0, Number(charges?.hint) || 0),
    undo: Math.max(0, Number(charges?.undo) || 0),
    shuffle: Math.max(0, Number(charges?.shuffle) || 0),
    resume: Math.max(0, Number(charges?.resume) || 0)
  };
  localStorage.setItem(KEY_CHARGES, JSON.stringify(normalized));
}