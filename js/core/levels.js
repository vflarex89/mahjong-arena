export const TOTAL_LEVELS = 1000;

export const SYMBOLS = [
  "🀀", "🀁", "🀂", "🀃", "🀄", "🀅", "🀆",
  "🀇", "🀈", "🀉", "🀊", "🀋", "🀌", "🀍", "🀎", "🀏",
  "🀐", "🀑", "🀒", "🀓", "🀔", "🀕", "🀖", "🀗", "🀘",
  "🀙", "🀚", "🀛", "🀜", "🀝", "🀞", "🀟", "🀠", "🀡"
];

const MIN_TILES = 30;
const MAX_TILES = 100;

function makeEvenInRange(value) {
  const clamped = Math.max(MIN_TILES, Math.min(MAX_TILES, Math.round(value)));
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
  if (lvl <= 15) {
    return { cls: "easy", label: "Facile", symbolCap: 14, peelTopBias: 0.72 };
  }
  if (lvl <= 35) {
    return { cls: "medium", label: "Medio", symbolCap: 18, peelTopBias: 0.62 };
  }
  if (lvl <= 65) {
    return { cls: "hard", label: "Difficile", symbolCap: 24, peelTopBias: 0.52 };
  }
  if (lvl <= 120) {
    return { cls: "super-hard", label: "Molto difficile", symbolCap: 28, peelTopBias: 0.45 };
  }
  return { cls: "extreme", label: "Estremo", symbolCap: 34, peelTopBias: 0.38 };
}

export function getLevelTileCount(level) {
  const lvl = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(Number(level) || 1)));
  const progress = Math.min(1, (lvl - 1) / 149);
  const curved = MIN_TILES + (MAX_TILES - MIN_TILES) * Math.pow(progress, 0.82);
  return makeEvenInRange(curved);
}

function getMobileGridConfig(count, level) {
  const shape = (level - 1) % 4;
  if (count <= 44) return { cols: 5, rows: 5, layers: 3, shape };
  if (count <= 64) return { cols: 6, rows: 6, layers: 3, shape };
  if (count <= 84) return { cols: 6, rows: 7, layers: 4, shape };
  return { cols: 7, rows: 7, layers: 5, shape };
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
  const info = getLevelDifficulty(normalized);
  const count = getLevelTileCount(normalized);
  const { cols, rows, layers, shape } = getMobileGridConfig(count, normalized);
  const targets = getLayerTargets(count, layers);
  const seed = customSeed !== null && customSeed !== undefined ? customSeed : normalized * 9973 + 17;
  const rng = createRng(seed);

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
    info,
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