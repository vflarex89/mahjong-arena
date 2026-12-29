export const TOTAL_LEVELS = 1000;

export const SYMBOLS = [
  "🀀", "🀁", "🀂", "🀃", "🀄", "🀅", "🀆",
  "🀇", "🀈", "🀉", "🀊", "🀋", "🀌", "🀍", "🀎", "🀏",
  "🀐", "🀑", "🀒", "🀓", "🀔", "🀕", "🀖", "🀗", "🀘",
  "🀙", "🀚", "🀛", "🀜", "🀝", "🀞", "🀟", "🀠", "🀡"
];

const MIN_TILES = 30;
const MAX_TILES = 100;

const DIFFICULTY_TIERS = [
  {
    cls: "easy",
    label: "Facile",
    minLevel: 1,
    maxLevel: 5,
    minTiles: 30,
    maxTiles: 40,
    cols: 5,
    rows: 5,
    layers: 3,
    symbolCap: 12,
    peelTopBias: 0.78
  },
  {
    cls: "medium",
    label: "Intermedio",
    minLevel: 6,
    maxLevel: 15,
    minTiles: 42,
    maxTiles: 56,
    cols: 6,
    rows: 6,
    layers: 3,
    symbolCap: 18,
    peelTopBias: 0.62
  },
  {
    cls: "hard",
    label: "Difficile",
    minLevel: 16,
    maxLevel: 30,
    minTiles: 58,
    maxTiles: 74,
    cols: 6,
    rows: 7,
    layers: 4,
    symbolCap: 24,
    peelTopBias: 0.48
  },
  {
    cls: "super-hard",
    label: "Super Difficile",
    minLevel: 31,
    maxLevel: 50,
    minTiles: 76,
    maxTiles: 88,
    cols: 7,
    rows: 7,
    layers: 4,
    symbolCap: 28,
    peelTopBias: 0.36
  },
  {
    cls: "extreme",
    label: "Estremo",
    minLevel: 51,
    maxLevel: TOTAL_LEVELS,
    minTiles: 90,
    maxTiles: 100,
    cols: 7,
    rows: 7,
    layers: 5,
    symbolCap: 34,
    peelTopBias: 0.25
  }
];

function makeEvenInRange(value, min = MIN_TILES, max = MAX_TILES) {
  const clamped = Math.max(min, Math.min(max, Math.round(value)));
  return clamped % 2 === 0 ? clamped : clamped - 1;
}

function createRng(seed) {
  let s = (Math.abs(Math.floor(Number(seed) || 1)) * 1664525 + 1013904223) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

export function getLevelDifficulty(level) {
  const lvl = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(Number(level) || 1)));
  for (const tier of DIFFICULTY_TIERS) {
    if (lvl >= tier.minLevel && lvl <= tier.maxLevel) {
      return tier;
    }
  }
  return DIFFICULTY_TIERS[DIFFICULTY_TIERS.length - 1];
}

export function getLevelTileCount(level, tier = null, rng = null) {
  const lvl = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(Number(level) || 1)));
  const info = tier || getLevelDifficulty(lvl);
  const randomFn = typeof rng === "function" ? rng : createRng(lvl * 3571 + 13);
  const spanLevels = Math.max(1, Math.min(info.maxLevel, 80) - info.minLevel);
  const progress = Math.min(1, Math.max(0, (lvl - info.minLevel) / spanLevels));
  const base = info.minTiles + (info.maxTiles - info.minTiles) * progress;
  const jitter = (randomFn() - 0.5) * 4;
  return makeEvenInRange(base + jitter, info.minTiles, info.maxTiles);
}

function getLayerTargets(count, layers) {
  const weights = [];
  for (let z = 0; z < layers; z++) {
    weights.push(Math.pow(0.62, z));
  }
  const sum = weights.reduce((a, b) => a + b, 0);
  const targets = weights.map((w) => Math.max(4, Math.floor((count * w) / sum)));
  let diff = count - targets.reduce((a, b) => a + b, 0);
  let idx = 0;
  while (diff > 0) {
    targets[idx % layers] += 1;
    diff -= 1;
    idx += 1;
  }
  while (diff < 0) {
    const i = idx % layers;
    if (targets[i] > 2) {
      targets[i] -= 1;
      diff += 1;
    }
    idx += 1;
  }
  return targets;
}

function isInShape(col, row, cols, rows, shape) {
  const cx = (cols - 1) / 2;
  const cy = (rows - 1) / 2;
  const dx = Math.abs(col - cx) / Math.max(1, cx);
  const dy = Math.abs(row - cy) / Math.max(1, cy);

  if (shape === 1) return dx + dy <= 1.38;
  if (shape === 2) return !((col === 0 || col === cols - 1) && (row === 0 || row === rows - 1));
  if (shape === 3) return !(Math.abs(row - cy) < 0.45 && (col === 0 || col === cols - 1));
  return true;
}

export function generateLayout(level, customSeed = null) {
  const normalized = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(Number(level) || 1)));
  const seed = customSeed !== null && customSeed !== undefined ? customSeed : normalized * 9973 + 17;
  const rng = createRng(seed);

  const tier = getLevelDifficulty(normalized);
  const count = getLevelTileCount(normalized, tier, rng);
  const { cols, rows, layers } = tier;
  const shape = Math.floor(rng() * 4);
  const targets = getLayerTargets(count, layers);

  const coords = [];
  const used = new Set();

  for (let z = 0; z < layers; z++) {
    const insetX = Math.min(Math.floor(z / 2), Math.floor((cols - 2) / 2));
    const insetY = Math.min(Math.floor(z / 2), Math.floor((rows - 2) / 2));
    const layerCoords = [];

    for (let r = insetY; r < rows - insetY; r++) {
      for (let c = insetX; c < cols - insetX; c++) {
        if (z === 0 && !isInShape(c, r, cols, rows, shape)) continue;
        const x = c * 2;
        const y = r * 2;
        const key = `${x},${y},${z}`;
        if (!used.has(key)) {
          layerCoords.push({ x, y, z, key });
        }
      }
    }

    for (let i = layerCoords.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [layerCoords[i], layerCoords[j]] = [layerCoords[j], layerCoords[i]];
    }

    const limit = Math.min(targets[z], count - coords.length);
    for (let i = 0; i < layerCoords.length && i < limit; i++) {
      const coord = layerCoords[i];
      used.add(coord.key);
      coords.push({ x: coord.x, y: coord.y, z: coord.z });
    }
  }

  for (let z = 0; coords.length < count && z < layers + 2; z++) {
    for (let r = 0; r < rows && coords.length < count; r++) {
      for (let c = 0; c < cols && coords.length < count; c++) {
        const x = c * 2;
        const y = r * 2;
        const key = `${x},${y},${z}`;
        if (!used.has(key)) {
          used.add(key);
          coords.push({ x, y, z });
        }
      }
    }
  }

  return {
    level: normalized,
    info: {
      cls: tier.cls,
      label: tier.label,
      symbolCap: tier.symbolCap,
      peelTopBias: tier.peelTopBias
    },
    coords: coords.slice(0, count),
    rng
  };
}

export function isTileFree(tile, activeTiles) {
  if (!tile) return false;
  if (tile.state && tile.state !== "board") return false;

  const isBoardTile = (other) =>
    other &&
    other.id !== tile.id &&
    (!other.state || other.state === "board");

  const hasCoverAbove = activeTiles.some(
    (other) =>
      isBoardTile(other) &&
      other.z > tile.z &&
      Math.abs(other.x - tile.x) < 1.8 &&
      Math.abs(other.y - tile.y) < 1.8
  );
  if (hasCoverAbove) return false;

  const blockedLeft = activeTiles.some(
    (other) =>
      isBoardTile(other) &&
      other.z === tile.z &&
      Math.abs(other.y - tile.y) < 1.4 &&
      other.x < tile.x &&
      tile.x - other.x < 2.1
  );

  const blockedRight = activeTiles.some(
    (other) =>
      isBoardTile(other) &&
      other.z === tile.z &&
      Math.abs(other.y - tile.y) < 1.4 &&
      other.x > tile.x &&
      other.x - tile.x < 2.1
  );

  return !(blockedLeft && blockedRight);
}