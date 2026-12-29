export const TOTAL_LEVELS = 1000;

const MIN_TILES = 30;
const MAX_TILES = 100;

function makeEvenInRange(value) {
  const clamped = Math.max(MIN_TILES, Math.min(MAX_TILES, Math.round(value)));
  return clamped % 2 === 0 ? clamped : clamped - 1;
}

function createRng(seed) {
  let s = (Math.abs(Number(seed) || 1) * 1664525 + 1013904223) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

export function getLevelDifficulty(level) {
  const lvl = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(Number(level) || 1)));
  if (lvl <= 15) return { cls: "easy", label: "Facile" };
  if (lvl <= 35) return { cls: "medium", label: "Medio" };
  if (lvl <= 65) return { cls: "hard", label: "Difficile" };
  if (lvl <= 120) return { cls: "super-hard", label: "Molto difficile" };
  return { cls: "extreme", label: "Estremo" };
}

export function getLevelTileCount(level) {
  const lvl = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(Number(level) || 1)));
  const progress = Math.min(1, (lvl - 1) / 149);
  const curved = MIN_TILES + (MAX_TILES - MIN_TILES) * Math.pow(progress, 0.82);
  return makeEvenInRange(curved);
}

function getMobileGridConfig(count, level) {
  const shapeIndex = (level - 1) % 4;
  if (count <= 44) {
    return { cols: 6, rows: 5, layers: 2, shape: shapeIndex };
  }
  if (count <= 64) {
    return { cols: 6, rows: 7, layers: 3, shape: shapeIndex };
  }
  if (count <= 84) {
    return { cols: 7, rows: 7, layers: 4, shape: shapeIndex };
  }
  return { cols: 7, rows: 8, layers: 5, shape: shapeIndex };
}

function isInShape(col, row, cols, rows, shape) {
  const cx = (cols - 1) / 2;
  const cy = (rows - 1) / 2;
  const dx = Math.abs(col - cx) / Math.max(1, cx);
  const dy = Math.abs(row - cy) / Math.max(1, cy);

  if (shape === 1) {
    return dx + dy <= 1.38;
  }
  if (shape === 2) {
    const isCorner = (col === 0 || col === cols - 1) && (row === 0 || row === rows - 1);
    return !isCorner;
  }
  if (shape === 3) {
    const midGap = Math.abs(row - cy) < 0.45 && (col === 0 || col === cols - 1);
    return !midGap;
  }
  return true;
}

export function buildLevelLayout(level, seed = 1) {
  const count = getLevelTileCount(level);
  const { cols, rows, layers, shape } = getMobileGridConfig(count, level);
  const rand = createRng(seed + level * 7919);

  const slots = [];
  const used = new Set();

  for (let z = 0; z < layers; z++) {
    const insetX = Math.min(Math.floor(z / 2), Math.floor((cols - 2) / 2));
    const insetY = Math.min(Math.floor((z + 1) / 2), Math.floor((rows - 2) / 2));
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
      const j = Math.floor(rand() * (i + 1));
      [layerCoords[i], layerCoords[j]] = [layerCoords[j], layerCoords[i]];
    }

    for (const coord of layerCoords) {
      if (slots.length >= count) break;
      used.add(coord.key);
      slots.push({ x: coord.x, y: coord.y, z: coord.z });
    }

    if (slots.length >= count) break;
  }

  for (let z = 0; slots.length < count && z < layers + 2; z++) {
    for (let r = 0; r < rows && slots.length < count; r++) {
      for (let c = 0; c < cols && slots.length < count; c++) {
        const x = c * 2;
        const y = r * 2;
        const key = `${x},${y},${z}`;
        if (!used.has(key)) {
          used.add(key);
          slots.push({ x, y, z });
        }
      }
    }
  }

  return slots.slice(0, count).map((pos, i) => ({
    id: `L${level}-T${i}`,
    x: pos.x,
    y: pos.y,
    z: pos.z,
    symbol: "",
    state: "board",
    isBonus: false
  }));
}

export function isTileFree(tile, activeTiles) {
  if (!tile || tile.state !== "board") return false;

  const hasCoverAbove = activeTiles.some(
    (other) =>
      other.id !== tile.id &&
      other.state === "board" &&
      other.z > tile.z &&
      Math.abs(other.x - tile.x) < 1.8 &&
      Math.abs(other.y - tile.y) < 1.8
  );
  if (hasCoverAbove) return false;

  const blockedLeft = activeTiles.some(
    (other) =>
      other.id !== tile.id &&
      other.state === "board" &&
      other.z === tile.z &&
      Math.abs(other.y - tile.y) < 1.4 &&
      other.x < tile.x &&
      tile.x - other.x < 2.1
  );

  const blockedRight = activeTiles.some(
    (other) =>
      other.id !== tile.id &&
      other.state === "board" &&
      other.z === tile.z &&
      Math.abs(other.y - tile.y) < 1.4 &&
      other.x > tile.x &&
      other.x - tile.x < 2.1
  );

  return !(blockedLeft && blockedRight);
}