import { SYMBOLS, generateLayout, isTileFree } from "./levels.js";

export const MAX_TRAY_SLOTS = 4;
export const BONUS_TILE_POINTS = 500;
export const MAX_BONUS_PAIRS = 1;
export const MAGNET_EXTRA_PAIRS = 2;

export const TILE_CATEGORY_POINTS = {
  honors: 320,
  seasons: 280,
  deep_space: 310,
  mythology: 305,
  relics: 300,
  cosmos: 290,
  seals: 285,
  alchemy: 275,
  crystals: 270,
  runes: 265,
  gems: 260,
  arcana: 250,
  time: 245,
  ocean: 240,
  minerals: 235,
  cyber: 230,
  crypto: 228,
  elements: 225,
  botany: 220,
  fauna: 215,
  navigation: 212,
  music: 210,
  weather: 208,
  motors: 205,
  art: 202,
  architecture: 200,
  circuits: 195,
  characters: 180,
  circles: 150,
  bamboo: 120,
  default: 150
};

const EXTRA_SYMBOLS = [
  "🀐", "🀑", "🀒", "🀓", "🀔", "🀕", "🀖", "🀗", "🀘",
  "🀙", "🀚", "🀛", "🀜", "🀝", "🀞", "🀟", "🀠", "🀡",
  "🀢", "🀣", "🀤", "🀥", "🀦", "🀧", "🀨", "🀩"
];

export const SPECIAL_FAMILIES = [
  { code: "COS", key: "cosmos", label: "Cosmo", points: TILE_CATEGORY_POINTS.cosmos, variants: ["SATURNO", "COMETA", "ECLISSI", "NEBULOSA", "PULSAR", "ORBITA", "ZENIT", "QUASAR"] },
  { code: "DSP", key: "deep_space", label: "Spazio Profondo", points: TILE_CATEGORY_POINTS.deep_space, variants: ["VOID", "MAGNETAR", "BLAZAR", "HALO", "PARSEC", "SINGOL", "DARK", "EONE"] },
  { code: "MYT", key: "mythology", label: "Mitologia", points: TILE_CATEGORY_POINTS.mythology, variants: ["ZEUS", "ATENA", "APOLLO", "ARES", "ANUBI", "RA", "FENICE", "IDRA"] },
  { code: "REL", key: "relics", label: "Reliquie", points: TILE_CATEGORY_POINTS.relics, variants: ["SCETTRO", "CALICE", "ELMO", "TOMO", "AMULETO", "STELA", "TABULA", "FORZIERE"] },
  { code: "SEA", key: "seals", label: "Sigilli", points: TILE_CATEGORY_POINTS.seals, variants: ["SIGILLO", "MARCHIO", "TIMBRO", "CERAL", "BLASON", "STEMMA", "CIFRA", "EMBLEMA"] },
  { code: "ARC", key: "arcana", label: "Arcani", points: TILE_CATEGORY_POINTS.arcana, variants: ["SOLE", "LUNA", "STELLA", "TORRE", "RUOTA", "CORONA", "CHIAVE", "SPECCHIO"] },
  { code: "ALC", key: "alchemy", label: "Alchimia", points: TILE_CATEGORY_POINTS.alchemy, variants: ["FUOCO", "ACQUA", "TERRA", "ARIA", "ETERE", "CROGIOLO", "ELISIR", "PIETRA"] },
  { code: "CRY", key: "crystals", label: "Cristalli", points: TILE_CATEGORY_POINTS.crystals, variants: ["PRISMA", "GEODE", "FACET", "QUARZO", "GHIACCIO", "DRUSA", "AGATA", "VETRO"] },
  { code: "RUN", key: "runes", label: "Rune", points: TILE_CATEGORY_POINTS.runes, variants: ["THOR", "ODIN", "FREYA", "TYR", "ALGIZ", "SOWILO", "DAGAZ", "RAIDHO"] },
  { code: "GEM", key: "gems", label: "Gioielli", points: TILE_CATEGORY_POINTS.gems, variants: ["DIAMANTE", "ZAFFIRO", "TOPAZIO", "PERLA", "GRANATO", "CORALLO", "TORMAL", "BERILLO"] },
  { code: "TIM", key: "time", label: "Tempo", points: TILE_CATEGORY_POINTS.time, variants: ["CRONO", "PENDOLO", "EPOCA", "CICLO", "ALBA", "TRAM", "ISTANTE", "FUSO"] },
  { code: "OCE", key: "ocean", label: "Oceano", points: TILE_CATEGORY_POINTS.ocean, variants: ["ABISSO", "ONDA", "CORALLO", "MAREA", "FARO", "POLIPO", "BASALTO", "REFUSO"] },
  { code: "MIN", key: "minerals", label: "Minerali", points: TILE_CATEGORY_POINTS.minerals, variants: ["AMBRA", "GIADA", "OSSIDIANA", "SMERALDO", "RUBINO", "OPALE", "ONICE", "PIRITE"] },
  { code: "CYB", key: "cyber", label: "Cyber", points: TILE_CATEGORY_POINTS.cyber, variants: ["MATRIX", "HEX", "PULSE", "NODE", "KERNEL", "PROXY", "SIGNAL", "VECTOR"] },
  { code: "CRP", key: "crypto", label: "Criptografia", points: TILE_CATEGORY_POINTS.crypto, variants: ["HASH", "CHIAVE", "CIPHER", "BLOCK", "NONCE", "TOKEN", "SALT", "ZERO"] },
  { code: "ELM", key: "elements", label: "Elementi", points: TILE_CATEGORY_POINTS.elements, variants: ["PLASMA", "MAGMA", "VAPORE", "BRINA", "FOLGORE", "POLVERE", "SABBIA", "NEBBIA"] },
  { code: "BOT", key: "botany", label: "Botanica", points: TILE_CATEGORY_POINTS.botany, variants: ["LOTUS", "FELCE", "EDERA", "AGAVE", "IRIS", "MUSCHIO", "CEDRO", "MIMOSA"] },
  { code: "FAU", key: "fauna", label: "Fauna", points: TILE_CATEGORY_POINTS.fauna, variants: ["FALCO", "LUPO", "DRAGO", "VOLPE", "CERVO", "CORVO", "AIRONE", "LINCE"] },
  { code: "NAV", key: "navigation", label: "Navigazione", points: TILE_CATEGORY_POINTS.navigation, variants: ["BUSSOLA", "ROTTA", "SEXT", "POLARE", "MERID", "CARTO", "APPRODO", "TIMONE"] },
  { code: "MUS", key: "music", label: "Musica", points: TILE_CATEGORY_POINTS.music, variants: ["ACCORDO", "RITMO", "TIMBRO", "ECO", "FUGA", "CANONE", "ARPA", "SOLO"] },
  { code: "WTH", key: "weather", label: "Meteorologia", points: TILE_CATEGORY_POINTS.weather, variants: ["AURORA", "CICLONE", "GRANDINE", "MONSONE", "ALISEO", "CIRRO", "RAGGIO", "CLIMA"] },
  { code: "MOT", key: "motors", label: "Motori", points: TILE_CATEGORY_POINTS.motors, variants: ["TURBO", "PISTONE", "COPPIA", "APEX", "FRENO", "MARCIA", "GAS", "TELEM"] },
  { code: "ART", key: "art", label: "Arte", points: TILE_CATEGORY_POINTS.art, variants: ["AFFRESCO", "TELA", "SCULT", "MOSAICO", "CHIOSTRO", "INCIS", "TRATTO", "TINTA"] },
  { code: "ARCH", key: "architecture", label: "Architettura", points: TILE_CATEGORY_POINTS.architecture, variants: ["ARCO", "CUPOLA", "VOLTA", "COLONNA", "GUGLIA", "PORTALE", "ATRIO", "CORNICE"] },
  { code: "CIR", key: "circuits", label: "Circuiti", points: TILE_CATEGORY_POINTS.circuits, variants: ["CPU", "BUS", "CHIP", "LASER", "RADAR", "RELAY", "CLOCK", "GRID"] }
];

const FAMILY_BY_CODE = new Map(SPECIAL_FAMILIES.map((f) => [f.code, f]));

export function getBaseSymbol(symbol) {
  if (typeof symbol !== "string") return "";
  const idx = symbol.indexOf("#");
  return idx === -1 ? symbol : symbol.slice(0, idx);
}

export function getTileCategoryInfo(symbol) {
  const base = getBaseSymbol(symbol);

  if (base.startsWith("SET:")) {
    const [, code] = base.split(":");
    const fam = FAMILY_BY_CODE.get(code);
    if (fam) {
      return { key: fam.key, label: fam.label, points: fam.points };
    }
  }

  const cp = base?.codePointAt(0) || 0;
  if (cp >= 0x1f000 && cp <= 0x1f006) {
    return { key: "honors", label: "Onori", points: TILE_CATEGORY_POINTS.honors };
  }
  if (cp >= 0x1f022 && cp <= 0x1f029) {
    return { key: "seasons", label: "Fiori/Stagioni", points: TILE_CATEGORY_POINTS.seasons };
  }
  if (cp >= 0x1f007 && cp <= 0x1f00f) {
    return { key: "characters", label: "Wan", points: TILE_CATEGORY_POINTS.characters };
  }
  if (cp >= 0x1f019 && cp <= 0x1f021) {
    return { key: "circles", label: "Cerchi", points: TILE_CATEGORY_POINTS.circles };
  }
  if (cp >= 0x1f010 && cp <= 0x1f018) {
    return { key: "bamboo", label: "Bambù", points: TILE_CATEGORY_POINTS.bamboo };
  }

  return { key: "default", label: "Base", points: TILE_CATEGORY_POINTS.default };
}

export function getPairCategoryPoints(tileA, tileB) {
  const infoA = getTileCategoryInfo(tileA?.symbol);
  const infoB = getTileCategoryInfo(tileB?.symbol);
  const points = Math.max(infoA.points, infoB.points);
  const primary = infoA.points >= infoB.points ? infoA : infoB;
  return {
    points,
    categoryKey: primary.key,
    categoryLabel: primary.label
  };
}

export function areTilesMatching(tileA, tileB) {
  if (!tileA || !tileB || tileA.id === tileB.id) return false;
  return getBaseSymbol(tileA.symbol) === getBaseSymbol(tileB.symbol);
}

function getLevelSymbolPool(level, rng, pairCount, symbolCap = 24) {
  const base = Array.from(new Set([...(Array.isArray(SYMBOLS) ? SYMBOLS : []), ...EXTRA_SYMBOLS]));
  const lvl = Math.max(1, Number(level) || 1);

  const familiesCount = Math.min(SPECIAL_FAMILIES.length, 3 + ((lvl * 2) % 9));
  const famStart = (lvl * 7) % SPECIAL_FAMILIES.length;
  const chosenFamilies = [];
  for (let i = 0; i < familiesCount; i++) {
    chosenFamilies.push(SPECIAL_FAMILIES[(famStart + i * 3) % SPECIAL_FAMILIES.length]);
  }

  const specialPool = [];
  for (const fam of chosenFamilies) {
    const pickCount = Math.min(fam.variants.length, 3 + (lvl % 4));
    const offset = (lvl + fam.code.charCodeAt(0)) % fam.variants.length;
    for (let k = 0; k < pickCount; k++) {
      const variant = fam.variants[(offset + k) % fam.variants.length];
      specialPool.push(`SET:${fam.code}:${variant}`);
    }
  }

  const step = 11;
  const start = ((lvl - 1) * step) % Math.max(1, base.length);
  const rotated = [];
  for (let i = 0; i < base.length; i++) {
    rotated.push(base[(start + i) % base.length]);
  }

  const cap = Math.max(6, Math.min(base.length, Number(symbolCap) || base.length));
  const merged = Array.from(new Set([...specialPool, ...rotated.slice(0, cap)]));

  const needed = Math.max(pairCount, merged.length);
  const pool = [...merged];
  let variantRound = 1;
  while (pool.length < needed) {
    for (const sym of merged) {
      pool.push(`${sym}#L${lvl}-V${variantRound}`);
      if (pool.length >= needed) break;
    }
    variantRound += 1;
  }

  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }

  return pool.slice(0, needed);
}

function pickTwoCoordsForPeeling(remainingCoords, rng, topBias = 0.5) {
  const free = remainingCoords.filter((coord) => isTileFree(coord, remainingCoords));
  if (free.length >= 2) {
    const sorted = [...free].sort(
      (a, b) => b.z - a.z || a.y - b.y || a.x - b.x
    );
    const windowSize = rng() < topBias ? Math.min(sorted.length, 3) : sorted.length;
    const first = sorted[Math.floor(rng() * windowSize)];
    const candidates = sorted.filter((c) => c.idx !== first.idx);
    const second = candidates[Math.floor(rng() * candidates.length)];
    return [first, second];
  }

  const byDepth = [...remainingCoords].sort(
    (a, b) => b.z - a.z || a.y - b.y || a.x - b.x
  );
  return [byDepth[0], byDepth[1]];
}

function buildSolvablePairedDeck(coords, rng, bonusPairIndex, symbolPool, topBias) {
  const usableCount = coords.length - (coords.length % 2);
  const assignments = new Array(usableCount);

  const poolCoords = coords.slice(0, usableCount).map((coord, idx) => ({
    x: coord.x,
    y: coord.y,
    z: coord.z,
    id: `slot-${idx}`,
    idx
  }));

  let remaining = [...poolCoords];
  let pairCursor = 0;

  while (remaining.length >= 2) {
    const [coordA, coordB] = pickTwoCoordsForPeeling(remaining, rng, topBias);
    if (!coordA || !coordB || coordA.idx === coordB.idx) break;

    const symbol = symbolPool[pairCursor % symbolPool.length];
    const bonusType = pairCursor === bonusPairIndex ? "magnet" : null;
    pairCursor += 1;

    assignments[coordA.idx] = { symbol, bonusType };
    assignments[coordB.idx] = { symbol, bonusType };

    remaining = remaining.filter((c) => c.idx !== coordA.idx && c.idx !== coordB.idx);
  }

  for (let i = 0; i < usableCount; i++) {
    if (!assignments[i]) {
      const symbol = symbolPool[i % symbolPool.length];
      assignments[i] = { symbol, bonusType: null };
    }
  }

  return assignments;
}

export function createLevelState(level, customSeed = null) {
  const { level: normalized, info, coords, rng } = generateLayout(level, customSeed);
  const usableCount = coords.length - (coords.length % 2);
  const pairCount = Math.floor(usableCount / 2);

  const bonusPairIndex =
    pairCount >= 1 && rng() < 0.85 ? Math.floor(rng() * pairCount) : -1;

  const symbolPool = getLevelSymbolPool(normalized, rng, pairCount, info.symbolCap);
  const deck = buildSolvablePairedDeck(
    coords,
    rng,
    bonusPairIndex,
    symbolPool,
    info.peelTopBias
  );

  const tiles = coords.slice(0, usableCount).map((coord, idx) => ({
    id: `t-${normalized}-${idx}`,
    x: coord.x,
    y: coord.y,
    z: coord.z,
    symbol: deck[idx].symbol,
    bonusType: deck[idx].bonusType,
    isBonus: Boolean(deck[idx].bonusType),
    state: "board"
  }));

  return {
    level: normalized,
    info,
    rng,
    tiles,
    tray: [],
    selectedId: null,
    matchingIds: [],
    pendingMagnetIds: [],
    pendingBonus: { count: 0, magnetPairs: 0 },
    isResolvingMatch: false,
    history: [],
    hintsUsed: 0,
    shufflesUsed: 0
  };
}

export function getActiveTiles(state) {
  return state.tiles.filter((t) => t.state === "board");
}

function countUnblockedAfterRemoval(tileA, tileB, active) {
  const remaining = active.filter((t) => t.id !== tileA.id && t.id !== tileB.id);
  let freeCount = 0;
  for (const t of remaining) {
    if (isTileFree(t, remaining)) freeCount += 1;
  }
  return freeCount;
}

export function findValidMoves(state) {
  const active = getActiveTiles(state);
  const freeTiles = active.filter((t) => isTileFree(t, active));
  const pairs = [];

  for (const trayTile of state.tray) {
    const boardMatch = freeTiles.find((bt) => areTilesMatching(trayTile, bt));
    if (boardMatch) pairs.push([trayTile, boardMatch]);
  }

  const boardPairs = [];
  for (let i = 0; i < freeTiles.length; i++) {
    for (let j = i + 1; j < freeTiles.length; j++) {
      if (areTilesMatching(freeTiles[i], freeTiles[j])) {
        boardPairs.push([freeTiles[i], freeTiles[j]]);
      }
    }
  }

  boardPairs.sort(
    (a, b) =>
      countUnblockedAfterRemoval(b[0], b[1], active) -
      countUnblockedAfterRemoval(a[0], a[1], active)
  );

  for (const pair of boardPairs) {
    const alreadyIncluded = pairs.some(
      ([a, b]) =>
        (a.id === pair[0].id && b.id === pair[1].id) ||
        (a.id === pair[1].id && b.id === pair[0].id)
    );
    if (!alreadyIncluded) pairs.push(pair);
  }

  return pairs;
}

function findMatchingPairInTray(tray) {
  for (let i = 0; i < tray.length; i++) {
    for (let j = i + 1; j < tray.length; j++) {
      if (areTilesMatching(tray[i], tray[j])) return [tray[i], tray[j]];
    }
  }
  return null;
}

function findExtraBoardPairs(state, excludedIds, maxPairs = MAGNET_EXTRA_PAIRS) {
  const active = getActiveTiles(state).filter((t) => !excludedIds.has(t.id));
  const freeTiles = active.filter((t) => isTileFree(t, active));
  const used = new Set(excludedIds);
  const pulled = [];

  for (let i = 0; i < freeTiles.length && pulled.length < maxPairs; i++) {
    const a = freeTiles[i];
    if (used.has(a.id)) continue;
    for (let j = i + 1; j < freeTiles.length; j++) {
      const b = freeTiles[j];
      if (used.has(b.id)) continue;
      if (areTilesMatching(a, b)) {
        used.add(a.id);
        used.add(b.id);
        pulled.push([a, b]);
        break;
      }
    }
  }

  return pulled;
}

function summarizePairBonus(tileA, tileB) {
  const isMagnet = Boolean(
    tileA?.isBonus || tileB?.isBonus || tileA?.bonusType || tileB?.bonusType
  );
  return { count: isMagnet ? 1 : 0, isMagnet };
}

function hasAnyRemainingPair(state) {
  const active = getActiveTiles(state);
  const symbolCounts = new Map();
  for (const t of active) {
    const key = getBaseSymbol(t.symbol);
    symbolCounts.set(key, (symbolCounts.get(key) || 0) + 1);
  }
  for (const tt of state.tray) {
    const key = getBaseSymbol(tt.symbol);
    if ((symbolCounts.get(key) || 0) >= 1) return true;
  }
  for (const count of symbolCounts.values()) {
    if (count >= 2) return true;
  }
  return false;
}

export function selectTile(state, tileId) {
  if (state.isResolvingMatch) return { status: "busy" };

  const active = getActiveTiles(state);
  const tile = active.find((t) => t.id === tileId);
  if (!tile || !isTileFree(tile, active)) {
    return { status: "locked" };
  }

  if (state.tray.length >= MAX_TRAY_SLOTS) {
    return { status: "tray_full" };
  }

  state.history.push({
    tileId: tile.id,
    prevState: tile.state,
    trayIds: state.tray.map((t) => t.id),
    selectedId: state.selectedId
  });

  tile.state = "tray";
  state.tray.push(tile);
  state.selectedId = null;

  const pair = findMatchingPairInTray(state.tray);
  if (pair) {
    state.matchingIds = [pair[0].id, pair[1].id];
    const bonusInfo = summarizePairBonus(pair[0], pair[1]);
    const magnetPairs = bonusInfo.isMagnet
      ? findExtraBoardPairs(state, new Set(state.matchingIds), MAGNET_EXTRA_PAIRS)
      : [];

    state.pendingMagnetIds = magnetPairs.flatMap(([a, b]) => [a.id, b.id]);
    state.pendingBonus = { count: bonusInfo.count, magnetPairs: magnetPairs.length };
    state.isResolvingMatch = true;

    return {
      status: "matching",
      pair,
      bonus: state.pendingBonus,
      magnetIds: state.pendingMagnetIds
    };
  }

  if (state.tray.length >= MAX_TRAY_SLOTS) return { status: "tray_full" };

  const remainingBoard = getActiveTiles(state);
  if (remainingBoard.length === 0 && state.tray.length === 0) {
    return { status: "completed" };
  }

  if (
    findValidMoves(state).length === 0 &&
    state.tray.length >= MAX_TRAY_SLOTS - 1 &&
    !hasAnyRemainingPair(state)
  ) {
    return { status: "no_moves" };
  }

  return { status: "ok" };
}

export function finalizeMatch(state) {
  try {
    const ids = new Set([
      ...(state.matchingIds || []),
      ...(state.pendingMagnetIds || [])
    ]);

    const strayPair = findMatchingPairInTray(state.tray);
    if (strayPair) {
      ids.add(strayPair[0].id);
      ids.add(strayPair[1].id);
    }

    if (ids.size === 0) return { status: "ok" };

    for (const tile of state.tiles) {
      if (ids.has(tile.id)) tile.state = "matched";
    }

    state.tray = state.tray.filter((t) => !ids.has(t.id));

    const remainingBoard = getActiveTiles(state);
    if (remainingBoard.length === 0 && state.tray.length === 0) {
      return { status: "completed" };
    }

    if (state.tray.length >= MAX_TRAY_SLOTS) return { status: "tray_full" };

    if (
      remainingBoard.length > 0 &&
      findValidMoves(state).length === 0 &&
      state.tray.length >= MAX_TRAY_SLOTS - 1 &&
      !hasAnyRemainingPair(state)
    ) {
      return { status: "no_moves" };
    }

    return { status: "ok" };
  } finally {
    state.matchingIds = [];
    state.pendingMagnetIds = [];
    state.pendingBonus = { count: 0, magnetPairs: 0 };
    state.isResolvingMatch = false;
  }
}

export function undoMove(state) {
  if (state.isResolvingMatch || state.history.length === 0) return false;

  const last = state.history.pop();
  const tile = state.tiles.find((t) => t.id === last.tileId);
  if (!tile) return false;

  tile.state = last.prevState;
  state.tray = last.trayIds
    .map((id) => state.tiles.find((t) => t.id === id))
    .filter((t) => t && t.state === "tray");
  state.selectedId = last.selectedId;
  state.matchingIds = [];
  state.pendingMagnetIds = [];
  state.pendingBonus = { count: 0, magnetPairs: 0 };
  return true;
}

export function shuffleRemainingTiles(state) {
  const boardTiles = getActiveTiles(state);
  if (boardTiles.length < 2) return;

  const payload = boardTiles.map((t) => ({
    symbol: t.symbol,
    bonusType: t.bonusType || null,
    isBonus: Boolean(t.bonusType)
  }));
  for (let i = payload.length - 1; i > 0; i--) {
    const j = Math.floor(state.rng() * (i + 1));
    const tmp = payload[i];
    payload[i] = payload[j];
    payload[j] = tmp;
  }

  boardTiles.forEach((tile, idx) => {
    tile.symbol = payload[idx].symbol;
    tile.bonusType = payload[idx].bonusType;
    tile.isBonus = payload[idx].isBonus;
  });

  state.shufflesUsed += 1;
  state.selectedId = null;
}