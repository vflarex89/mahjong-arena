import { isTileFree } from "../core/levels.js";
import { MAX_TRAY_SLOTS, getActiveTiles, findValidMoves } from "../core/engine.js";
import { createTileArt, getTileStyleIndex } from "./tileArt.js";

const TILE_W = 88;
const TILE_H = 118;
const STEP_X = 46;
const STEP_Y = 60;
const LAYER_OFFSET_X = 16;
const LAYER_OFFSET_Y = 19;
const DRAG_THRESHOLD_PX = 10;

let currentScale = 1;
let lastBoardSize = { width: 640, height: 480 };
let rafFitId = null;
let hintOverlayTimerId = null;
let renderedBoardVersion = null;
let tileNodesById = new Map();
let prevTrayIds = new Set();
let activeClickHandler = null;
let activeCalloutEl = null;
let activeCalloutTimer = null;

const POWER_ICON_PATHS = {
  hint: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.7 10.7c.7.6 1.2 1.5 1.4 2.3h4.6c.2-.8.7-1.7 1.4-2.3A6 6 0 0 0 12 3Z",
  undo: "M9 7 4 12l5 5M4 12h11a5 5 0 0 1 0 10h-2",
  shuffle: "M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5",
  resume: "M5 3l14 9-14 9V3Z"
};

const PRAISE_PALETTES = [
  { bgA: "#ffe58f", bgB: "#ff9f1c", text: "#141815" },
  { bgA: "#72efdd", bgB: "#00bbf9", text: "#071a21" },
  { bgA: "#ff99c8", bgB: "#f15bb5", text: "#1f0816" },
  { bgA: "#b8f2e6", bgB: "#2ec4b6", text: "#071f1c" }
];

function spawnMiniSparks(cx, cy, colorA, colorB) {
  const count = 8;
  for (let i = 0; i < count; i++) {
    const spark = document.createElement("div");
    spark.className = "match-spark";
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
    const dist = 42 + Math.random() * 36;
    spark.style.left = `${cx}px`;
    spark.style.top = `${cy}px`;
    spark.style.setProperty("--spark-color", i % 2 === 0 ? colorA : colorB);
    spark.style.setProperty("--spark-dx", `${Math.round(Math.cos(angle) * dist)}px`);
    spark.style.setProperty("--spark-dy", `${Math.round(Math.sin(angle) * dist)}px`);
    document.body.appendChild(spark);
    setTimeout(() => spark.remove(), 500);
  }
}

export function spawnMagnetEffect(boardEl, trayEl, magnetIds = []) {
  const idSet = new Set(magnetIds);
  const buttons = Array.from(boardEl.querySelectorAll(".tile")).filter((btn) =>
    idSet.has(btn.dataset.tileId)
  );

  for (const btn of buttons) {
    const r = btn.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) continue;

    const ring = document.createElement("div");
    ring.className = "wand-hit-ring";
    ring.style.left = `${Math.round(r.left + r.width * 0.5)}px`;
    ring.style.top = `${Math.round(r.top + r.height * 0.5)}px`;
    ring.style.width = `${Math.round(r.width + 8)}px`;
    ring.style.height = `${Math.round(r.height + 8)}px`;
    document.body.appendChild(ring);
    setTimeout(() => ring.remove(), 380);
  }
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
    ring.style.left = `${Math.round(r.left - 4)}px`;
    ring.style.top = `${Math.round(r.top - 4)}px`;
    ring.style.width = `${Math.round(r.width + 8)}px`;
    ring.style.height = `${Math.round(r.height + 8)}px`;
    document.body.appendChild(ring);
  }

  hintOverlayTimerId = setTimeout(() => clearHintRings(), 2800);
}

export function spawnRewardFlyby(power) {
  const svgNS = "http://www.w3.org/2000/svg";
  const wrap = document.createElement("div");
  wrap.className = "reward-flyby";

  const coin = document.createElement("div");
  coin.className = "reward-coin";

  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  const path = document.createElementNS(svgNS, "path");
  path.setAttribute("d", POWER_ICON_PATHS[power] || POWER_ICON_PATHS.hint);
  svg.appendChild(path);
  coin.appendChild(svg);
  wrap.appendChild(coin);

  document.body.appendChild(wrap);
  setTimeout(() => wrap.remove(), 820);
}

export function spawnMatchCallout(anchorEl, label) {
  clearTimeout(activeCalloutTimer);
  if (activeCalloutEl) {
    activeCalloutEl.remove();
    activeCalloutEl = null;
  }

  const rect = anchorEl.getBoundingClientRect();
  const pal = PRAISE_PALETTES[Math.floor(Math.random() * PRAISE_PALETTES.length)];
  const cx = Math.round(window.innerWidth * 0.5);
  const sparkY = Math.round(rect.top + rect.height * 0.5);
  const cy = Math.round(Math.min(window.innerHeight * 0.4, Math.max(104, rect.bottom + 26)));

  spawnMiniSparks(cx, sparkY, pal.bgA, pal.bgB);

  const el = document.createElement("div");
  el.className = "match-callout";
  el.textContent = label;
  el.style.setProperty("--callout-x", `${cx}px`);
  el.style.setProperty("--callout-y", `${cy}px`);
  el.style.setProperty("--callout-bg-a", pal.bgA);
  el.style.setProperty("--callout-bg-b", pal.bgB);
  el.style.setProperty("--callout-text", pal.text);

  document.body.appendChild(el);
  activeCalloutEl = el;
  activeCalloutTimer = setTimeout(() => {
    el.remove();
    if (activeCalloutEl === el) activeCalloutEl = null;
  }, 880);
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

export function spawnShuffleTrails() {}

export function applyProgressiveShuffleWave(boardEl, reverse = false) {
  const tiles = Array.from(boardEl.querySelectorAll(".tile:not(.gone)"));
  if (tiles.length === 0) return 300;

  const rects = tiles.map((el) => ({ el, left: parseFloat(el.style.left) || 0 }));
  const minLeft = Math.min(...rects.map((r) => r.left));
  const spanLeft = Math.max(1, Math.max(...rects.map((r) => r.left)) - minLeft);
  const sweepSpanMs = 150;

  for (const { el, left } of rects) {
    const norm = (left - minLeft) / spanLeft;
    const progress = reverse ? 1 - norm : norm;
    el.style.setProperty("--shuffle-delay", `${Math.round(progress * sweepSpanMs)}ms`);
  }

  boardEl.classList.remove("shuffling");
  void boardEl.offsetWidth;
  boardEl.classList.add("shuffling");
  return sweepSpanMs + 300;
}

export function renderTray(trayEl, state, hintIds = []) {
  const styleIdx = getTileStyleIndex(state.level);
  const frag = document.createDocumentFragment();
  const nextIds = new Set();

  for (let i = 0; i < MAX_TRAY_SLOTS; i++) {
    const slot = document.createElement("div");
    slot.className = "tray-slot";
    const tile = state.tray[i];

    if (tile) {
      nextIds.add(tile.id);
      slot.classList.add("filled");
      const isMatching = state.matchingIds.includes(tile.id);
      if (isMatching) {
        slot.classList.add("matching");
      } else if (!prevTrayIds.has(tile.id)) {
        slot.classList.add("tray-enter");
      }
      if (tile.isBonus) {
        slot.classList.add("bonus");
        slot.dataset.bonus = "wand";
      }
      if (hintIds.includes(tile.id)) slot.classList.add("hint");
      slot.appendChild(createTileArt(tile.symbol, styleIdx, tile.isBonus, state.level));
    }

    frag.appendChild(slot);
  }

  prevTrayIds = nextIds;
  trayEl.replaceChildren(frag);
}

function attachTileInteractions(el, tileId) {
  let pointerId = null;
  let startX = 0;
  let startY = 0;
  let isDragging = false;
  let suppressNextClick = false;
  let snapTimer = null;

  function isOverTray(clientX, clientY) {
    const trayEl = document.getElementById("selection-tray");
    if (!trayEl) return false;
    const r = trayEl.getBoundingClientRect();
    const pad = 26;
    return (
      clientX >= r.left - pad &&
      clientX <= r.right + pad &&
      clientY >= r.top - pad &&
      clientY <= r.bottom + pad
    );
  }

  function setTrayHover(active) {
    const trayEl = document.getElementById("selection-tray");
    if (trayEl) trayEl.classList.toggle("drag-over", active);
  }

  function resetDrag(withSnap) {
    setTrayHover(false);
    el.classList.remove("tile-dragging");
    if (withSnap) {
      el.classList.add("tile-snapback");
      el.style.transform = "";
      clearTimeout(snapTimer);
      snapTimer = setTimeout(() => {
        el.classList.remove("tile-snapback");
      }, 230);
    } else {
      el.classList.remove("tile-snapback");
      el.style.transform = "";
    }
  }

  el.addEventListener("pointerdown", (e) => {
    if (el.disabled || el.classList.contains("gone")) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    pointerId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    isDragging = false;
    clearTimeout(snapTimer);
    el.classList.remove("tile-snapback");
    try {
      el.setPointerCapture(pointerId);
    } catch {}
  });

  el.addEventListener("pointermove", (e) => {
    if (pointerId === null || e.pointerId !== pointerId) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    if (!isDragging) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
      isDragging = true;
      el.classList.add("tile-dragging");
    }

    const scale = currentScale || 1;
    const tx = dx / scale;
    const ty = dy / scale;
    el.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(1.08)`;
    setTrayHover(isOverTray(e.clientX, e.clientY));
  });

  function finishPointer(e, cancelled) {
    if (pointerId === null || e.pointerId !== pointerId) return;
    const wasDragging = isDragging;
    pointerId = null;
    isDragging = false;
    try {
      if (el.hasPointerCapture(e.pointerId)) {
        el.releasePointerCapture(e.pointerId);
      }
    } catch {}

    if (!wasDragging) return;

    suppressNextClick = true;
    setTimeout(() => {
      suppressNextClick = false;
    }, 60);

    if (!cancelled && isOverTray(e.clientX, e.clientY)) {
      resetDrag(false);
      if (activeClickHandler) activeClickHandler(tileId);
    } else {
      resetDrag(true);
    }
  }

  el.addEventListener("pointerup", (e) => finishPointer(e, false));
  el.addEventListener("pointercancel", (e) => finishPointer(e, true));

  el.addEventListener("click", (e) => {
    if (suppressNextClick) {
      e.preventDefault();
      return;
    }
    if (activeClickHandler) activeClickHandler(tileId);
  });
}

function buildBoardDom(boardEl, state, onTileSelect) {
  boardEl.innerHTML = "";
  tileNodesById = new Map();
  prevTrayIds = new Set();
  activeClickHandler = onTileSelect;

  const styleIdx = getTileStyleIndex(state.level);

  let minLeft = Infinity;
  let minTop = Infinity;
  let maxRight = 0;
  let maxBottom = 0;

  for (const t of state.tiles) {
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
    maxRight = 560;
    maxBottom = 420;
  }

  const padX = 16;
  const padY = 22;
  const boardWidth = Math.max(320, maxRight - minLeft + padX * 2);
  const boardHeight = Math.max(260, maxBottom - minTop + padY * 2);
  lastBoardSize = { width: boardWidth, height: boardHeight };

  boardEl.style.width = `${boardWidth}px`;
  boardEl.style.height = `${boardHeight}px`;
  fitBoardToWrapper(boardEl, boardWidth, boardHeight);

  const sorted = [...state.tiles].sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x);
  const frag = document.createDocumentFragment();

  for (const tile of sorted) {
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

    const leftPx = tile.x * STEP_X + tile.z * LAYER_OFFSET_X - minLeft + padX;
    const topPx = tile.y * STEP_Y - tile.z * LAYER_OFFSET_Y - minTop + padY;

    el.appendChild(createTileArt(tile.symbol, styleIdx, tile.isBonus, state.level));
    el.style.left = `${leftPx}px`;
    el.style.top = `${topPx}px`;
    el.style.zIndex = String((tile.z + 1) * 1000 + Math.round(tile.y * 10) + Math.round(tile.x));
    attachTileInteractions(el, tile.id);

    tileNodesById.set(tile.id, el);
    frag.appendChild(el);
  }

  boardEl.appendChild(frag);
  renderedBoardVersion = state.boardVersion || `${state.level}`;
  refitBoard(boardEl);
}

export function renderBoard(boardEl, state, hintIds, onTileSelect) {
  const version = state.boardVersion || `${state.level}`;
  if (renderedBoardVersion !== version || tileNodesById.size === 0) {
    buildBoardDom(boardEl, state, onTileSelect);
  } else {
    activeClickHandler = onTileSelect;
  }

  const active = getActiveTiles(state);
  const hintSet = new Set(hintIds);
  const resolving = Boolean(state.isResolvingMatch);

  for (const tile of state.tiles) {
    const el = tileNodesById.get(tile.id);
    if (!el) continue;

    if (tile.state !== "board") {
      el.classList.add("gone");
      el.classList.remove("hint", "selected", "tile-dragging", "tile-snapback");
      el.style.transform = "";
      el.disabled = true;
      continue;
    }

    el.classList.remove("gone");
    const free = isTileFree(tile, active);
    el.classList.toggle("locked", !free);
    el.classList.toggle("selected", free && tile.id === state.selectedId);
    el.classList.toggle("hint", free && hintSet.has(tile.id));
    el.style.pointerEvents = resolving ? "none" : "auto";
    el.disabled = !free || resolving;
  }

  return {
    activeCount: active.length,
    movesCount: findValidMoves(state).length
  };
}