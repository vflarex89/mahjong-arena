import { mulberry32 } from "./rng.js";

export const TOTAL_LEVELS = 1000;

export const SYMBOLS = [
  "🀇", "🀈", "🀉", "🀊", "🀋", "🀌", "🀍", "🀎", "🀏",
  "🀙", "🀚", "🀛", "🀜", "🀝", "🀞", "🀟", "🀠", "🀡",
  "🀐", "🀑", "🀒", "🀓", "🀔", "🀕", "🀖", "🀗", "🀘",
  "🀀", "🀁", "🀂", "🀃", "🀄", "🀅", "🀆",
  "🀢", "🀣", "🀤", "🀥", "🀦", "🀧", "🀨", "🀩"
];

export const DIFFICULTY_TIERS = [
  {
    key: "easy",
    label: "Facile",
    cls: "easy",
    rank: 1,
    layers: 3,
    spanX: 12,
    spanY: 6,
    minTiles: 50,
    symbolCap: 12,
    peelTopBias: 0.85
  },
  {
    key: "medium",
    label: "Intermedio",
    cls: "medium",
    rank: 2,
    layers: 3,
    spanX: 14,
    spanY: 8,
    minTiles: 68,
    symbolCap: 16,
    peelTopBias: 0.65
  },
  {
    key: "hard",
    label: "Difficile",
    cls: "hard",
    rank: 3,
    layers: 4,
    spanX: 16,
    spanY: 8,
    minTiles: 88,
    symbolCap: 22,
    peelTopBias: 0.48
  },
  {
    key: "super-hard",
    label: "Super difficile",
    cls: "super-hard",
    rank: 4,
    layers: 4,
    spanX: 18,
    spanY: 10,
    minTiles: 112,
    symbolCap: 30,
    peelTopBias: 0.30
  },
  {
    key: "extreme",
    label: "Estremo",
    cls: "extreme",
    rank: 5,
    layers: 5,
    spanX: 20,
    spanY: 10,
    minTiles: 140,
    symbolCap: 42,
    peelTopBias: 0.15
  }
];

const SHAPE_COUNT = 12;

export function normalizeLevel(level) {
  const n = Number(level);
  if (!Number.isFinite(n)) return 1;
  return Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(n)));
}

export function getDifficultyInfo(level, rng = null) {
  const normalized = normalizeLevel(level);
  const roll =
    typeof rng === "function"
      ? rng()
      : mulberry32((normalized * 1103515245) >>> 0)();
  const idx = Math.min(
    DIFFICULTY_TIERS.length - 1,
    Math.floor(roll * DIFFICULTY_TIERS.length)
  );
  return DIFFICULTY_TIERS[idx];
}

function addCell(map, x, y, z) {
  const key = `${x},${y},${z}`;
  if (!map.has(key)) {
    map.set(key, { x, y, z });
  }
}

function buildRange(minVal, maxVal) {
  const arr = [];
  for (let v = minVal; v <= maxVal; v += 2) arr.push(v);
  return arr;
}

function isInsideSolidShape(shapeIndex, nx, ny) {
  const ax = Math.abs(nx);
  const ay = Math.abs(ny);

  switch (shapeIndex % SHAPE_COUNT) {
    case 0:
      return ax * ax * 0.85 + ay * ay <= 1.08 || (ay <= 0.25 && ax <= 1.05);

    case 1:
      return ax + ay <= 1.24;

    case 2:
      return ax <= 0.44 || ay <= 0.46;

    case 3:
      return ax <= 0.32 + ay * 0.72;

    case 4:
      return ay <= 0.32 + ax * 0.72;

    case 5: {
      const hy = -ny;
      const hx = nx;
      const eq = Math.pow(hx * hx + hy * hy - 0.72, 3) - hx * hx * Math.pow(hy, 3);
      return eq <= 0.08 || (ax <= 0.35 && ay <= 0.35);
    }

    case 6:
      return ay <= 0.72 || ax >= 0.48 || ax <= 0.22;

    case 7:
      return ax <= 0.48 + (ny + 1) * 0.36;

    case 8:
      return ny >= -0.15 || ax <= 0.24 || ax >= 0.62;

    case 9:
      return ay <= 0.92 && ax * 0.86 + ay * 0.5 <= 1.02;

    case 10:
      return ny <= 0.1 ? ax <= 0.92 : ax <= 0.92 - (ny - 0.1) * 0.78;

    case 11:
    default:
      return Math.pow(ax, 0.72) + Math.pow(ay, 0.72) <= 1.18;
  }
}

function generateSolidShape(shapeIndex, maxX, maxY, targetLayers) {
  const cells = new Map();
  const centerX = maxX / 2;
  const centerY = maxY / 2;
  const baseRows = buildRange(0, maxY);
  const baseCols = buildRange(0, maxX);

  for (const y of baseRows) {
    for (const x of baseCols) {
      const nx = (x - centerX) / Math.max(1, centerX);
      const ny = (y - centerY) / Math.max(1, centerY);
      if (isInsideSolidShape(shapeIndex, nx, ny)) {
        addCell(cells, x, y, 0);
      }
    }
  }

  for (let z = 1; z < targetLayers; z++) {
    const shrinkY = Math.min(Math.floor(maxY / 2) - 1, Math.floor((z + 1) / 2) * 2);
    const shrinkX = Math.min(Math.floor(maxX / 2) - 1, shrinkY * 2);
    const minX = shrinkX;
    const endX = maxX - shrinkX;
    const minY = shrinkY;
    const endY = maxY - shrinkY;

    if (minX > endX || minY > endY) continue;

    const halfSpanX = Math.max(1, (endX - minX) / 2);
    const halfSpanY = Math.max(1, (endY - minY) / 2);
    const offsetX = z % 2 === 1 ? 1 : 0;

    for (let y = minY; y <= endY; y += 2) {
      for (let x = minX; x <= endX; x += 2) {
        const nx = (x - centerX) / halfSpanX;
        const ny = (y - centerY) / halfSpanY;
        if (isInsideSolidShape(shapeIndex, nx, ny)) {
          addCell(cells, x + offsetX, y, z);
        }
      }
    }
  }

  const list = Array.from(cells.values()).sort(
    (a, b) => a.z - b.z || a.y - b.y || a.x - b.x
  );

  if (list.length % 2 === 1) {
    list.pop();
  }

  return list;
}

function buildShapeCoords(shapeIndex, tier) {
  const minTiles = Math.max(50, tier.minTiles || 50);
  let curX = tier.spanX;
  let curY = tier.spanY;
  let curLayers = Math.max(3, tier.layers);

  let list = generateSolidShape(shapeIndex, curX, curY, curLayers);
  let guard = 0;

  while (list.length < minTiles && guard < 8) {
    curX += 2;
    curY += 2;
    if (guard % 2 === 1) curLayers += 1;
    list = generateSolidShape(shapeIndex, curX, curY, curLayers);
    guard += 1;
  }

  return list;
}

export function generateLayout(level, customSeed = null) {
  const normalized = normalizeLevel(level);
  const baseSeed =
    customSeed && Number(customSeed) > 0
      ? (Number(customSeed) >>> 0)
      : ((normalized * 2654435761) >>> 0);
  const rng = mulberry32(baseSeed);
  const info = getDifficultyInfo(normalized, rng);

  const shapeIndex = (normalized - 1) % SHAPE_COUNT;
  const coords = buildShapeCoords(shapeIndex, info);

  return {
    level: normalized,
    info,
    coords,
    rng
  };
}

function sameCoordIdentity(a, b) {
  if (a === b) return true;
  if (a.id && b.id && a.id === b.id) return true;
  if (a.idx !== undefined && b.idx !== undefined && a.idx === b.idx) return true;
  return false;
}

export function isTileFree(tile, activeTiles) {
  const x = Number(tile.x) || 0;
  const y = Number(tile.y) || 0;
  const z = Number(tile.z) || 0;

  for (const other of activeTiles) {
    if (sameCoordIdentity(tile, other)) continue;
    const oz = Number(other.z) || 0;
    if (oz <= z) continue;
    const ox = Number(other.x) || 0;
    const oy = Number(other.y) || 0;
    if (Math.abs(ox - x) < 1.65 && Math.abs(oy - y) < 1.55) {
      return false;
    }
  }

  let hasLeft = false;
  let hasRight = false;

  for (const other of activeTiles) {
    if (sameCoordIdentity(tile, other)) continue;
    const oz = Number(other.z) || 0;
    if (oz !== z) continue;
    const ox = Number(other.x) || 0;
    const oy = Number(other.y) || 0;
    if (Math.abs(oy - y) >= 1.2) continue;

    const dx = ox - x;
    if (dx < 0 && Math.abs(dx) <= 2.0) hasLeft = true;
    if (dx > 0 && dx <= 2.0) hasRight = true;
    if (hasLeft && hasRight) return false;
  }

  return true;
}