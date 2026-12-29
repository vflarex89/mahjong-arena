import { isTileFree } from "../core/levels.js";
import { MAX_TRAY_SLOTS, getActiveTiles, findValidMoves } from "../core/engine.js";
import { createTileArt, getTileStyleIndex } from "./tileArt.js";

const TILE_W = 88;
const TILE_H = 118;
const STEP_X = 46;
const STEP_Y = 60;
const LAYER_OFFSET_X = 16;
const LAYER_OFFSET_Y = 19;

const lastBoardPositions = new Map();
let currentScale = 1;
let lastBoardSize = { width: 1080, height: 720 };
let rafFitId = null;
let hintOverlayTimerId = null;

const POWER_ICON_PATHS = {
  hint: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.7 10.7c.7.6 1.2 1.5 1.4 2.3h4.6c.2-.8.7-1.7 1.4-2.3A6 6 0 0 0 12 3Z",
  undo: "M9 7 4 12l5 5M4 12h11a5 5 0 0 1 0 10h-2",
  shuffle: "M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5",
  resume: "M5 3l14 9-14 9V3Z"
};

const PRAISE_PALETTES = [
  { bgA: "#ffe58f", bgB: "#ff9f1c", text: "#141815", glow: "rgba(255, 159, 28, 0.88)" },
  { bgA: "#72efdd", bgB: "#00bbf9", text: "#071a21", glow: "rgba(0, 187, 249, 0.88)" },
  { bgA: "#ff99c8", bgB: "#f15bb5", text: "#1f0816", glow: "rgba(241, 91, 181, 0.88)" },
  { bgA: "#b8f2e6", bgB: "#2ec4b6", text: "#071f1c", glow: "rgba(46, 196, 182, 0.88)" },
  { bgA: "#ffd6a5", bgB: "#ff595e", text: "#220a0b", glow: "rgba(255, 89, 94, 0.88)" },
  { bgA: "#cdb4db", bgB: "#8338ec", text: "#ffffff", glow: "rgba(131, 56, 236, 0.88)" }
];

const TRAIL_PALETTES = [
  { color: "#ff4d6d", core: "#ffd6de" },
  { color: "#22d37b", core: "#c8ffe3" },
  { color: "#3898ff", core: "#d0e7ff" },
  { color: "#ffbe0b", core: "#fff3c4" },
  { color: "#fb5607", core: "#ffd8c2" },
  { color: "#9b5de5", core: "#ead8ff" },
  { color: "#00f5d4", core: "#ccfff7" }
];

function randRange(min, max) {
  return min + Math.random() * (max - min);
}

export function spawnMagnetEffect(boardEl, trayEl, magnetIds = [], tiles = []) {
  const trayRect = trayEl.getBoundingClientRect();
  const tx = trayRect.left + trayRect.width * 0.5;
  const ty = trayRect.top + trayRect.height * 0.5;

  const tileById = new Map(tiles.map((t) => [t.id, t]));
  const idSet = new Set(magnetIds);
  const buttons = Array.from(boardEl.querySelectorAll(".tile")).filter((btn) =>
    idSet.has(btn.dataset.tileId)
  );

  buttons.forEach((btn, idx) => {
    const r = btn.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;

    const cx = r.left + r.width * 0.5;
    const cy = r.top + r.height * 0.5;
    const delayMs = Math.min(240, idx * 55);
    const symbol = tileById.get(btn.dataset.tileId)?.symbol || "🀄";

    const ring = document.createElement("div");
    ring.className = "wand-hit-ring";
    ring.style.left = `${Math.round(cx)}px`;
    ring.style.top = `${Math.round(cy)}px`;
    ring.style.width = `${Math.round(r.width + 12)}px`;
    ring.style.height = `${Math.round(r.height + 12)}px`;
    ring.style.setProperty("--wand-delay", `${delayMs}ms`);
    ring.style.setProperty("--wand-delay-dur", "0.52s");

    document.body.appendChild(ring);
    ring.addEventListener("animationend", () => ring.remove(), { once: true });

    spawnTrailRibbon(cx - r.width * 0.5, cy - r.height * 0.5, tx - 33, ty - 42, symbol, delayMs);
    spawnSparks(cx, cy, "#ffe58f", 6);
  });
}

export function clearHintRings() {
  clearTimeout(hintOverlayTimerId);
  document.querySelectorAll(".hint-ring").forEach((el) => el.remove());
}

export function spawnHintRings(boardEl, hintIds, trayEl = null) {
  clearHintRings();
  if (!Array.isArray(hintIds) || hintIds.length === 0) return;

  const targets = [
    ...Array.from(boardEl.querySelectorAll(".tile.hint")),
    ...(trayEl ? Array.from(trayEl.querySelectorAll(".tray-slot.hint")) : [])
  ];

  for (const btn of targets) {
    const r = btn.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) continue;

    const ring = document.createElement("div");
    ring.className = "hint-ring";
    ring.style.left = `${Math.round(r.left - 6)}px`;
    ring.style.top = `${Math.round(r.top - 6)}px`;
    ring.style.width = `${Math.round(r.width + 12)}px`;
    ring.style.height = `${Math.round(r.height + 12)}px`;
    document.body.appendChild(ring);
  }

  hintOverlayTimerId = setTimeout(() => clearHintRings(), 4200);
}

export function spawnRewardFlyby(power) {
  const svgNS = "http://www.w3.org/2000/svg";
  const wrap = document.createElement("div");
  wrap.className = "reward-flyby";

  const coin = document.createElement("div");
  coin.className = "reward-coin";

  const front = document.createElement("div");
  front.className = "reward-coin-face reward-coin-front";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  const path = document.createElementNS(svgNS, "path");
  path.setAttribute("d", POWER_ICON_PATHS[power] || POWER_ICON_PATHS.hint);
  svg.appendChild(path);
  front.appendChild(svg);

  const back = document.createElement("div");
  back.className = "reward-coin-face reward-coin-back";
  back.textContent = "+1";

  coin.append(front, back);
  wrap.appendChild(coin);

  requestAnimationFrame(() => {
    document.body.appendChild(wrap);
    wrap.addEventListener("animationend", () => wrap.remove(), { once: true });
  });
}

function getTrailPalette(symbol) {
  if (Math.random() < 0.45) {
    return TRAIL_PALETTES[Math.floor(Math.random() * TRAIL_PALETTES.length)];
  }
  const code = symbol?.codePointAt(0) || 0;
  if (code >= 0x1f007 && code <= 0x1f00f) return { color: "#ff4d4d", core: "#ffd1d1" };
  if (code >= 0x1f010 && code <= 0x1f018) return { color: "#22d37b", core: "#c8ffe3" };
  if (code >= 0x1f019 && code <= 0x1f021) return { color: "#3898ff", core: "#d0e7ff" };
  if (symbol === "🀄") return { color: "#ff3b5c", core: "#ffd0d8" };
  if (symbol === "🀅") return { color: "#19e68c", core: "#c9ffea" };
  if (symbol === "🀆") return { color: "#60a5fa", core: "#e0f2fe" };
  if (code >= 0x1f022 && code <= 0x1f025) return { color: "#f472b6", core: "#fce7f3" };
  if (code >= 0x1f026 && code <= 0x1f029) return { color: "#fb923c", core: "#ffedd5" };
  return { color: "#f4c95d", core: "#fef3c7" };
}

function spawnSparks(cx, cy, paletteColor, count = 14) {
  for (let i = 0; i < count; i++) {
    const spark = document.createElement("div");
    spark.className = "match-spark";
    const angle = randRange(0, Math.PI * 2);
    const dist = randRange(65, 165);
    const p = Math.random() < 0.5 ? paletteColor : TRAIL_PALETTES[Math.floor(Math.random() * TRAIL_PALETTES.length)].color;

    spark.style.left = `${Math.round(cx)}px`;
    spark.style.top = `${Math.round(cy)}px`;
    spark.style.setProperty("--spark-size", `${Math.round(randRange(9, 17))}px`);
    spark.style.setProperty("--spark-color", p);
    spark.style.setProperty("--spark-dx", `${Math.round(Math.cos(angle) * dist)}px`);
    spark.style.setProperty("--spark-dy", `${Math.round(Math.sin(angle) * dist)}px`);

    requestAnimationFrame(() => {
      document.body.appendChild(spark);
      spark.addEventListener("animationend", () => spark.remove(), { once: true });
    });
  }
}

export function spawnMatchCallout(anchorEl, label) {
  const rect = anchorEl.getBoundingClientRect();
  const pal = PRAISE_PALETTES[Math.floor(Math.random() * PRAISE_PALETTES.length)];
  const dir = Math.random() < 0.5 ? -1 : 1;

  const cx = Math.min(window.innerWidth * 0.76, Math.max(window.innerWidth * 0.24, rect.left + rect.width * randRange(0.3, 0.7)));
  const cy = Math.min(window.innerHeight * 0.45, Math.max(135, rect.bottom + 54));

  const wave = document.createElement("div");
  wave.className = "match-wave";
  wave.style.setProperty("--callout-x", `${Math.round(cx)}px`);
  wave.style.setProperty("--callout-y", `${Math.round(cy)}px`);
  wave.style.setProperty("--wave-color", pal.bgA);
  wave.style.setProperty("--wave-dur", `${randRange(0.95, 1.28).toFixed(2)}s`);

  const el = document.createElement("div");
  el.className = "match-callout";
  el.textContent = label;
  el.style.setProperty("--callout-x", `${Math.round(cx)}px`);
  el.style.setProperty("--callout-y", `${Math.round(cy)}px`);
  el.style.setProperty("--callout-bg-a", pal.bgA);
  el.style.setProperty("--callout-bg-b", pal.bgB);
  el.style.setProperty("--callout-text", pal.text);
  el.style.setProperty("--callout-glow", pal.glow);
  el.style.setProperty("--callout-dur", `${randRange(1.18, 1.52).toFixed(2)}s`);
  el.style.setProperty("--callout-rot-start", `${(dir * randRange(8, 18)).toFixed(1)}deg`);
  el.style.setProperty("--callout-rot-mid", `${(-dir * randRange(4, 10)).toFixed(1)}deg`);
  el.style.setProperty("--callout-rot-hold", `${(dir * randRange(2, 7)).toFixed(1)}deg`);
  el.style.setProperty("--callout-rot-end", `${(-dir * randRange(8, 18)).toFixed(1)}deg`);
  el.style.setProperty("--callout-dx-1", `${Math.round(dir * randRange(12, 32))}px`);
  el.style.setProperty("--callout-dy-1", `${Math.round(randRange(-26, -12))}px`);
  el.style.setProperty("--callout-dx-2", `${Math.round(-dir * randRange(10, 26))}px`);
  el.style.setProperty("--callout-dy-2", `${Math.round(randRange(-48, -28))}px`);
  el.style.setProperty("--callout-dx-end", `${Math.round(dir * randRange(24, 62))}px`);
  el.style.setProperty("--callout-dy-end", `${Math.round(randRange(-96, -64))}px`);

  spawnSparks(cx, cy, pal.bgB, 14);

  requestAnimationFrame(() => {
    document.body.append(wave, el);
    wave.addEventListener("animationend", () => wave.remove(), { once: true });
    el.addEventListener("animationend", () => el.remove(), { once: true });
  });
}

function spawnTrailRibbon(fromX, fromY, toX, toY, symbol, delayMs = 0) {
  const palette = getTrailPalette(symbol);
  const secondary = TRAIL_PALETTES[Math.floor(Math.random() * TRAIL_PALETTES.length)];
  const svgNS = "http://www.w3.org/2000/svg";
  const gradId = `trail-grad-${Math.random().toString(36).slice(2, 9)}`;

  const sx = fromX + TILE_W * 0.5 * currentScale;
  const sy = fromY + TILE_H * 0.5 * currentScale;
  const ex = toX + 33;
  const ey = toY + 42;
  const bend = (Math.random() < 0.5 ? -1 : 1) * randRange(50, 145);
  const cx = (sx + ex) * 0.5 + bend;
  const cy = Math.min(sy, ey) - randRange(45, 115);

  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("class", "trail-ribbon");
  svg.setAttribute("viewBox", `0 0 ${window.innerWidth} ${window.innerHeight}`);
  svg.style.setProperty("--ribbon-dur", `${randRange(0.46, 0.72).toFixed(2)}s`);
  if (delayMs > 0) svg.style.animationDelay = `${Math.round(delayMs)}ms`;

  const defs = document.createElementNS(svgNS, "defs");
  const grad = document.createElementNS(svgNS, "linearGradient");
  grad.setAttribute("id", gradId);
  grad.setAttribute("gradientUnits", "userSpaceOnUse");
  grad.setAttribute("x1", String(sx));
  grad.setAttribute("y1", String(sy));
  grad.setAttribute("x2", String(ex));
  grad.setAttribute("y2", String(ey));

  const stop0 = document.createElementNS(svgNS, "stop");
  stop0.setAttribute("offset", "0%");
  stop0.setAttribute("stop-color", secondary.color);
  stop0.setAttribute("stop-opacity", "0.18");

  const stop1 = document.createElementNS(svgNS, "stop");
  stop1.setAttribute("offset", "55%");
  stop1.setAttribute("stop-color", palette.color);
  stop1.setAttribute("stop-opacity", "0.75");

  const stop2 = document.createElementNS(svgNS, "stop");
  stop2.setAttribute("offset", "100%");
  stop2.setAttribute("stop-color", palette.core);
  stop2.setAttribute("stop-opacity", "0.95");

  grad.append(stop0, stop1, stop2);
  defs.appendChild(grad);
  svg.appendChild(defs);

  const path = document.createElementNS(svgNS, "path");
  path.setAttribute("d", `M ${sx} ${sy} Q ${cx} ${cy} ${ex} ${ey}`);
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", `url(#${gradId})`);
  path.setAttribute("stroke-width", String(Math.max(12, randRange(20, 34) * currentScale)));
  path.setAttribute("stroke-linecap", "round");
  svg.appendChild(path);

  requestAnimationFrame(() => {
    document.body.appendChild(svg);
    svg.addEventListener("animationend", () => svg.remove(), { once: true });
  });
}

function ensureStage(boardEl) {
  const wrapperEl = boardEl.closest(".board-wrapper");
  if (!wrapperEl) return null;

  let stageEl = boardEl.parentElement;
  if (!stageEl || !stageEl.classList.contains("board-stage")) {
    stageEl = document.createElement("div");
    stageEl.className = "board-stage";
    wrapperEl.appendChild(stageEl);
    stageEl.appendChild(boardEl);
  }
  return { wrapperEl, stageEl };
}

function fitBoardToWrapper(boardEl, boardWidth, boardHeight) {
  const refs = ensureStage(boardEl);
  if (!refs) return;
  const { wrapperEl, stageEl } = refs;

  const isMobile = window.innerWidth <= 720;
  const availW = Math.max(200, wrapperEl.clientWidth - (isMobile ? 6 : 20));
  const availH = Math.max(160, wrapperEl.clientHeight - (isMobile ? 6 : 16));
  const scale = Math.min(availW / boardWidth, availH / boardHeight);
  const maxScale = isMobile ? 1.45 : 1.12;
  currentScale = Number(Math.max(0.32, Math.min(maxScale, scale)).toFixed(4));

  stageEl.style.width = `${Math.round(boardWidth * currentScale)}px`;
  stageEl.style.height = `${Math.round(boardHeight * currentScale)}px`;
  boardEl.style.transform = `scale(${currentScale})`;
}

export function refitBoard(boardEl) {
  cancelAnimationFrame(rafFitId);
  rafFitId = requestAnimationFrame(() => {
    fitBoardToWrapper(boardEl, lastBoardSize.width, lastBoardSize.height);
  });
}

export function spawnShuffleTrails(boardEl, state, reverse = false) {
  const boardRect = boardEl.getBoundingClientRect();
  const active = getActiveTiles(state).filter((t) => isTileFree(t, getActiveTiles(state)));
  if (active.length === 0) return;

  const xs = active.map((t) => t.x);
  const minX = Math.min(...xs);
  const spanX = Math.max(1, Math.max(...xs) - minX);
  const sweepSpanMs = 520;

  const ordered = [...active].sort((a, b) => (reverse ? b.x - a.x : a.x - b.x));
  for (const tile of ordered.slice(0, 14)) {
    const pos = lastBoardPositions.get(tile.id);
    const x = pos ? pos.left : boardRect.left + tile.x * STEP_X * currentScale + 16;
    const y = pos ? pos.top : boardRect.top + tile.y * STEP_Y * currentScale + 48;
    const normX = (tile.x - minX) / spanX;
    const progress = reverse ? 1 - normX : normX;
    const delayMs = progress * sweepSpanMs;
    spawnTrailRibbon(x, y, x + randRange(-55, 55), y + randRange(-55, 35), tile.symbol, delayMs);
  }
}

export function applyProgressiveShuffleWave(boardEl, reverse = false) {
  const tiles = Array.from(boardEl.querySelectorAll(".tile"));
  if (tiles.length === 0) return 760;

  const rects = tiles.map((el) => ({ el, left: parseFloat(el.style.left) || 0 }));
  const minLeft = Math.min(...rects.map((r) => r.left));
  const spanLeft = Math.max(1, Math.max(...rects.map((r) => r.left)) - minLeft);
  const sweepSpanMs = 560;
  let maxEndMs = 620;

  for (const { el, left } of rects) {
    const norm = (left - minLeft) / spanLeft;
    const progress = reverse ? 1 - norm : norm;
    const delayMs = Math.round(progress * sweepSpanMs);
    const durMs = Math.round(randRange(460, 640));
    el.style.setProperty("--shuffle-delay", `${delayMs}ms`);
    el.style.setProperty("--shuffle-dur", `${durMs}ms`);
    maxEndMs = Math.max(maxEndMs, delayMs + durMs);
  }

  boardEl.classList.remove("shuffling");
  void boardEl.offsetWidth;
  boardEl.classList.add("shuffling");
  return maxEndMs + 40;
}

export function renderTray(trayEl, state, hintIds = []) {
  const prevSlotRects = Array.from(trayEl.children).map((child) => child.getBoundingClientRect());
  const trayRect = trayEl.getBoundingClientRect();
  const styleIdx = getTileStyleIndex(state.level);
  trayEl.innerHTML = "";

  for (let i = 0; i < MAX_TRAY_SLOTS; i++) {
    const slot = document.createElement("div");
    slot.className = "tray-slot";
    const tile = state.tray[i];

    if (tile) {
      slot.classList.add("filled");
      if (tile.isBonus) {
        slot.classList.add("bonus");
        slot.dataset.bonus = "wand";
      }
      if (hintIds.includes(tile.id)) slot.classList.add("hint");
      slot.appendChild(createTileArt(tile.symbol, styleIdx, tile.isBonus, state.level));

      const boardRect = lastBoardPositions.get(tile.id);
      const prevRect = prevSlotRects[i];
      const approxLeft = trayRect.left + 16 + i * 78;
      const approxTop = trayRect.top + 7;

      if (boardRect) {
        const dx = boardRect.left - approxLeft;
        const dy = boardRect.top - approxTop;
        slot.style.setProperty("--fly-x", `${Math.round(dx)}px`);
        slot.style.setProperty("--fly-y", `${Math.round(dy)}px`);
        slot.style.setProperty("--fly-rot", `${randRange(-14, 14).toFixed(1)}deg`);
        spawnTrailRibbon(boardRect.left, boardRect.top, approxLeft, approxTop, tile.symbol);
        lastBoardPositions.delete(tile.id);
      } else if (prevRect && prevRect.width > 0) {
        const dx = prevRect.left - approxLeft;
        const dy = prevRect.top - approxTop;
        slot.style.setProperty("--fly-x", `${Math.round(dx)}px`);
        slot.style.setProperty("--fly-y", `${Math.round(dy)}px`);
        slot.style.setProperty("--fly-rot", `${randRange(-8, 8).toFixed(1)}deg`);
      }

      if (state.matchingIds.includes(tile.id)) {
        const pal = TRAIL_PALETTES[Math.floor(Math.random() * TRAIL_PALETTES.length)];
        const dir = Math.random() < 0.5 ? -1 : 1;
        slot.classList.add("matching");
        slot.style.setProperty("--match-ring", pal.color);
        slot.style.setProperty("--match-dur", `${randRange(0.4, 0.58).toFixed(2)}s`);
        slot.style.setProperty("--out-dx", `${Math.round(dir * randRange(10, 26))}px`);
        slot.style.setProperty("--out-dy", `${Math.round(randRange(-24, -10))}px`);
        slot.style.setProperty("--out-rot", `${(dir * randRange(4, 12)).toFixed(1)}deg`);
      }
    }

    trayEl.appendChild(slot);
  }
}

export function renderBoard(boardEl, state, hintIds, onTileSelect) {
  boardEl.innerHTML = "";
  const active = getActiveTiles(state);
  const styleIdx = getTileStyleIndex(state.level);

  let minLeft = Infinity;
  let minTop = Infinity;
  let maxRight = 0;
  let maxBottom = 0;

  for (const t of active) {
    const left = t.x * STEP_X + t.z * LAYER_OFFSET_X;
    const top = t.y * STEP_Y - t.z * LAYER_OFFSET_Y;
    if (left < minLeft) minLeft = left;
    if (top < minTop) minTop = top;
    if (left + TILE_W > maxRight) maxRight = left + TILE_W;
    if (top + TILE_H > maxBottom) maxBottom = top + TILE_H;
  }

  if (!Number.isFinite(minLeft)) {
    minLeft = 0;
    minTop = 0;
    maxRight = 920;
    maxBottom = 560;
  }

  const padX = 20;
  const padY = 28;
  const boardWidth = Math.max(360, maxRight - minLeft + padX * 2);
  const boardHeight = Math.max(280, maxBottom - minTop + padY * 2);
  lastBoardSize = { width: boardWidth, height: boardHeight };

  boardEl.style.width = `${boardWidth}px`;
  boardEl.style.height = `${boardHeight}px`;
  fitBoardToWrapper(boardEl, boardWidth, boardHeight);

  const boardRect = boardEl.getBoundingClientRect();
  const sorted = [...active].sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x);

  for (const tile of sorted) {
    const free = isTileFree(tile, active);
    const el = document.createElement("button");
    el.type = "button";
    el.className = "tile";
    el.dataset.tileId = tile.id;
    el.dataset.z = String(tile.z);
    el.style.setProperty("--z", String(tile.z));

    if (tile.isBonus) {
      el.classList.add("bonus");
      el.dataset.bonus = "wand";
    }
    if (!free) {
      el.classList.add("locked");
    } else if (tile.id === state.selectedId) {
      el.classList.add("selected");
    }
    if (free && hintIds.includes(tile.id)) {
      el.classList.add("hint");
    }

    const dir = Math.random() < 0.5 ? -1 : 1;
    el.style.setProperty("--shuf-dx", `${Math.round(dir * randRange(14, 42))}px`);
    el.style.setProperty("--shuf-dy", `${Math.round(randRange(-32, 18))}px`);
    el.style.setProperty("--shuf-rot", `${(dir * randRange(4, 14)).toFixed(1)}deg`);
    el.style.setProperty("--shuffle-dur", `${randRange(0.48, 0.74).toFixed(2)}s`);

    const leftPx = tile.x * STEP_X + tile.z * LAYER_OFFSET_X - minLeft + padX;
    const topPx = tile.y * STEP_Y - tile.z * LAYER_OFFSET_Y - minTop + padY;

    lastBoardPositions.set(tile.id, {
      left: boardRect.left + leftPx * currentScale,
      top: boardRect.top + topPx * currentScale
    });

    el.appendChild(createTileArt(tile.symbol, styleIdx, tile.isBonus, state.level));
    el.style.left = `${leftPx}px`;
    el.style.top = `${topPx}px`;
    el.style.zIndex = String((tile.z + 1) * 1000 + Math.round(tile.y * 10) + Math.round(tile.x));
    el.style.pointerEvents = state.isResolvingMatch ? "none" : "auto";
    el.disabled = !free || Boolean(state.isResolvingMatch);

    el.addEventListener("click", () => onTileSelect(tile.id));
    boardEl.appendChild(el);
  }

  refitBoard(boardEl);

  return {
    activeCount: active.length,
    movesCount: findValidMoves(state).length
  };
}