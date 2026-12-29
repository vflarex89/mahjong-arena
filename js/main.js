import { TOTAL_LEVELS } from "./core/levels.js";
import {
  BONUS_TILE_POINTS,
  createLevelState,
  findValidMoves,
  selectTile,
  finalizeMatch,
  undoMove,
  shuffleRemainingTiles,
  getPairCategoryPoints
} from "./core/engine.js";
import {
  getLastLevel,
  setLastLevel,
  getLevelSeed,
  rotateLevelSeed,
  saveLevelCompletion,
  getSavedCharges,
  saveCharges
} from "./services/storage.js";
import {
  renderTray,
  renderBoard,
  refitBoard,
  spawnShuffleTrails,
  applyProgressiveShuffleWave,
  spawnMagnetEffect,
  spawnMatchCallout,
  spawnRewardFlyby,
  spawnHintRings,
  clearHintRings
} from "./ui/boardView.js";
import { showModal, hideModal } from "./ui/modals.js";

const MATCH_FADE_MS = 260;
const COMBO_WINDOW_MS = 3200;
const TABLE_THEME_COUNT = 6;
const PROGRESS_TICKS = [0, 25, 50, 75, 100];
const SPLASH_DURATION_MS = 1200;
const PRAISE_WORDS = [
  "Grande!",
  "Perfetto!",
  "Ottimo!",
  "Pulito!",
  "Top!",
  "Che colpo!",
  "Spaziale!",
  "Inarrestabile!"
];

const POWER_POOL = ["hint", "undo", "shuffle"];
const POWER_LABELS = {
  hint: "Suggerimento",
  undo: "Annulla",
  shuffle: "Mescola",
  resume: "Riprendi"
};

const splashEl = document.getElementById("splash-screen");
const splashFillEl = document.getElementById("splash-fill");
const splashPctEl = document.getElementById("splash-pct");
const trayEl = document.getElementById("selection-tray");
const boardEl = document.getElementById("board");
const modalRootEl = document.getElementById("modal-root");
const levelInputEl = document.getElementById("level-input");
const badgeEl = document.getElementById("difficulty-badge");
const scoreEl = document.getElementById("score-value");
const progressFillEl = document.getElementById("progress-fill");
const badgeHintEl = document.getElementById("badge-hint");
const badgeUndoEl = document.getElementById("badge-undo");
const badgeShuffleEl = document.getElementById("badge-shuffle");
const btnHintEl = document.getElementById("btn-hint");
const btnUndoEl = document.getElementById("btn-undo");
const btnShuffleEl = document.getElementById("btn-shuffle");
const tilesLeftEl = document.getElementById("tiles-left");
const movesLeftEl = document.getElementById("moves-left");
const timerEl = document.getElementById("timer");

let state = null;
let totalLevelTiles = 1;
let hintIds = [];
let timerSeconds = 0;
let timerId = null;
let matchTimeoutId = null;
let matchWatchdogId = null;
let shuffleTimeoutId = null;
let scoreBumpTimeoutId = null;
let lastMatchAt = 0;
let comboStreak = 0;
let levelScore = 0;
let tickEls = [];

let charges = getSavedCharges();

function runSplashScreen() {
  if (!splashEl || !splashFillEl || !splashPctEl) return;
  const start = performance.now();

  function step(now) {
    const t = Math.min(1, (now - start) / SPLASH_DURATION_MS);
    const eased = 1 - Math.pow(1 - t, 3);
    const pct = Math.round(eased * 100);

    splashFillEl.style.width = `${pct}%`;
    splashPctEl.textContent = `${pct}%`;

    if (t < 1) {
      requestAnimationFrame(step);
    } else {
      setTimeout(() => {
        splashEl.classList.add("hidden");
        setTimeout(() => splashEl.remove(), 450);
      }, 160);
    }
  }

  requestAnimationFrame(step);
}

function initProgressTicks() {
  const tubeEl = progressFillEl?.closest(".score-tube");
  if (!tubeEl || tubeEl.parentElement?.classList.contains("score-tube-wrap")) return;

  const wrap = document.createElement("div");
  wrap.className = "score-tube-wrap";
  tubeEl.parentNode.insertBefore(wrap, tubeEl);
  wrap.appendChild(tubeEl);

  const ticksContainer = document.createElement("div");
  ticksContainer.className = "score-tube-ticks";

  tickEls = PROGRESS_TICKS.map((val) => {
    const tick = document.createElement("span");
    tick.className = "score-tube-tick";
    tick.dataset.pct = String(val);
    tick.style.bottom = `${val}%`;
    tick.textContent = `${val}%`;
    ticksContainer.appendChild(tick);
    return tick;
  });

  wrap.appendChild(ticksContainer);
}

function updateProgressTicks(pct) {
  for (const el of tickEls) {
    const target = Number(el.dataset.pct) || 0;
    el.classList.toggle("reached", pct >= target && (target > 0 || pct > 0));
  }
}

function applyTableTheme(level) {
  const themeIdx = Math.floor((Math.max(1, Number(level) || 1) - 1) / 10) % TABLE_THEME_COUNT;
  document.body.dataset.tableTheme = String(themeIdx);
}

function addCharges(power, amount = 1) {
  if (!Object.prototype.hasOwnProperty.call(charges, power)) return;
  charges[power] = Math.max(0, (Number(charges[power]) || 0) + amount);
  saveCharges(charges);
  syncChargesUI();
}

function consumeCharge(power, amount = 1) {
  if (!Object.prototype.hasOwnProperty.call(charges, power)) return false;
  if ((charges[power] || 0) < amount) return false;
  charges[power] -= amount;
  saveCharges(charges);
  syncChargesUI();
  return true;
}

function grantCompletionReward() {
  const power = POWER_POOL[Math.floor(Math.random() * POWER_POOL.length)];
  addCharges(power, 1);
  spawnRewardFlyby(power);
  return power;
}

function formatTime(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function startTimer() {
  clearInterval(timerId);
  timerSeconds = 0;
  timerEl.textContent = formatTime(timerSeconds);
  timerId = setInterval(() => {
    timerSeconds += 1;
    timerEl.textContent = formatTime(timerSeconds);
  }, 1000);
}

function bumpScore() {
  scoreEl.classList.remove("bump");
  void scoreEl.offsetWidth;
  scoreEl.classList.add("bump");
  clearTimeout(scoreBumpTimeoutId);
  scoreBumpTimeoutId = setTimeout(() => {
    scoreEl.classList.remove("bump");
  }, 180);
}

function syncChargesUI() {
  badgeHintEl.textContent = String(charges.hint);
  badgeUndoEl.textContent = String(charges.undo);
  badgeShuffleEl.textContent = String(charges.shuffle);

  btnHintEl.disabled = charges.hint <= 0;
  btnUndoEl.disabled = charges.undo <= 0;
  btnShuffleEl.disabled = charges.shuffle <= 0;
}

function getMagnetExtraPoints(stateRef) {
  const ids = stateRef?.pendingMagnetIds || [];
  if (ids.length < 2) return 0;
  const byId = new Map((stateRef.tiles || []).map((t) => [t.id, t]));
  let total = 0;
  for (let i = 0; i + 1 < ids.length; i += 2) {
    const a = byId.get(ids[i]);
    const b = byId.get(ids[i + 1]);
    total += getPairCategoryPoints(a, b).points;
  }
  return total;
}

function triggerMatchPraise(pair = [], bonus = { count: 0, magnetPairs: 0 }) {
  const now = performance.now();
  comboStreak = now - lastMatchAt <= COMBO_WINDOW_MS ? comboStreak + 1 : 1;
  lastMatchAt = now;

  const pairInfo = getPairCategoryPoints(pair[0], pair[1]);
  const magnetPairs = bonus.magnetPairs || 0;
  const magnetPoints = getMagnetExtraPoints(state);
  const bonusPoints = (bonus.count || 0) * BONUS_TILE_POINTS;
  const comboPoints = (comboStreak - 1) * 50;
  const gained = pairInfo.points + comboPoints + bonusPoints + magnetPoints;
  levelScore += gained;
  bumpScore();

  const label =
    (bonus.count || 0) > 0
      ? magnetPairs > 0
        ? `★ Calamita x${magnetPairs}! +${gained}`
        : `★ Bonus +${bonusPoints}!`
      : comboStreak >= 3
        ? `Combo x${comboStreak} · ${pairInfo.categoryLabel}! +${gained}`
        : comboStreak === 2
          ? `Doppietta · ${pairInfo.categoryLabel}! +${gained}`
          : `${pairInfo.categoryLabel} · ${PRAISE_WORDS[Math.floor(Math.random() * PRAISE_WORDS.length)]} +${gained}`;

  spawnMatchCallout(trayEl, label);
}

function syncUI(status = "ok") {
  renderTray(trayEl, state, hintIds);
  const { activeCount, movesCount } = renderBoard(boardEl, state, hintIds, handleTileSelect);

  const removedCount = Math.max(0, totalLevelTiles - (activeCount + state.tray.length));
  const pct = Math.min(100, Math.round((removedCount / totalLevelTiles) * 100));

  scoreEl.textContent = String(levelScore);
  progressFillEl.style.height = `${pct}%`;
  updateProgressTicks(pct);
  tilesLeftEl.textContent = String(activeCount + state.tray.length);
  movesLeftEl.textContent = String(movesCount);

  syncChargesUI();

  if (status === "completed") {
    clearInterval(timerId);
    clearHintRings();
    const rewardPower = grantCompletionReward();
    const rewardLabel = POWER_LABELS[rewardPower] || rewardPower;

    saveLevelCompletion(state.level, {
      timeSeconds: timerSeconds,
      hintsUsed: state.hintsUsed,
      shufflesUsed: state.shufflesUsed
    });

    const nextLevel = Math.min(TOTAL_LEVELS, state.level + 1);

    showModal(modalRootEl, {
      variant: "victory",
      badgeText: `Completato · ${state.info.label}`,
      title: "Livello superato!!",
      message: `Premio sbloccato: +1 ${rewardLabel}`,
      scoreCounter: {
        label: "Punteggio accumulato",
        value: levelScore
      },
      actions: [
        { label: `Livello ${nextLevel}`, primary: true, onClick: () => loadLevel(nextLevel, true) }
      ]
    });
  } else if (status === "tray_full") {
    clearInterval(timerId);
    clearHintRings();

    showModal(modalRootEl, {
      title: "Nessuna mossa possibile",
      message: "La barra ha raggiunto il limite di 4 tessere senza coppie da smarcare.",
      actions: [
        { label: "RIPROVA", primary: true, onClick: () => loadLevel(state.level, false) }
      ]
    });
  } else if (status === "no_moves") {
    clearInterval(timerId);
    clearHintRings();

    showModal(modalRootEl, {
      title: "Nessuna mossa possibile",
      message: "Non ci sono più coppie abbinabili.",
      actions: [
        { label: "RIPROVA", primary: true, onClick: () => loadLevel(state.level, false) }
      ]
    });
  }
}

function handleTileSelect(tileId) {
  if (!state || state.isResolvingMatch) return;
  hintIds = [];
  clearHintRings();
  const result = selectTile(state, tileId);

  if (result.status === "matching") {
    triggerMatchPraise(result.pair, result.bonus);
    syncUI("ok");
    if (Array.isArray(result.magnetIds) && result.magnetIds.length > 0) {
      requestAnimationFrame(() => {
        spawnMagnetEffect(boardEl, trayEl, result.magnetIds, state.tiles);
      });
    }
    clearTimeout(matchTimeoutId);
    clearTimeout(matchWatchdogId);
    matchTimeoutId = setTimeout(() => {
      clearTimeout(matchWatchdogId);
      const finalResult = finalizeMatch(state);
      syncUI(finalResult.status);
    }, MATCH_FADE_MS);

    matchWatchdogId = setTimeout(() => {
      if (state && state.isResolvingMatch) {
        const finalResult = finalizeMatch(state);
        syncUI(finalResult.status);
      }
    }, MATCH_FADE_MS + 700);
    return;
  }

  syncUI(result.status);
}

function handleShuffle() {
  if (!state || state.isResolvingMatch || charges.shuffle <= 0) return;
  if (!consumeCharge("shuffle", 1)) return;

  hintIds = [];
  clearHintRings();
  comboStreak = 0;
  levelScore = Math.max(0, levelScore - 100);
  const reverse = Math.random() < 0.5;
  spawnShuffleTrails(boardEl, state, reverse);
  shuffleRemainingTiles(state);
  syncUI("ok");
  const totalMs = applyProgressiveShuffleWave(boardEl, reverse);
  clearTimeout(shuffleTimeoutId);
  shuffleTimeoutId = setTimeout(() => {
    boardEl.classList.remove("shuffling");
  }, totalMs);
}

function loadLevel(level, forceNewSeed = false) {
  clearTimeout(matchTimeoutId);
  clearTimeout(matchWatchdogId);
  clearTimeout(shuffleTimeoutId);
  clearHintRings();
  boardEl.classList.remove("shuffling");
  hideModal(modalRootEl);
  hintIds = [];
  comboStreak = 0;
  lastMatchAt = 0;
  levelScore = 0;

  const normalized = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(Number(level) || 1)));
  const seed = forceNewSeed ? rotateLevelSeed(normalized) : (getLevelSeed(normalized) ?? rotateLevelSeed(normalized));

  state = createLevelState(normalized, seed);
  totalLevelTiles = Math.max(1, state.tiles.length);
  setLastLevel(state.level);
  applyTableTheme(state.level);

  levelInputEl.value = String(state.level);
  badgeEl.textContent = state.info.label;
  badgeEl.className = `badge ${state.info.cls}`;

  startTimer();
  syncUI("ok");
}

window.addEventListener("resize", () => {
  clearHintRings();
  refitBoard(boardEl);
});

document.getElementById("btn-go").addEventListener("click", () => loadLevel(levelInputEl.value, false));

btnUndoEl.addEventListener("click", () => {
  if (!state || state.isResolvingMatch || charges.undo <= 0) return;
  hintIds = [];
  clearHintRings();
  comboStreak = 0;
  if (undoMove(state)) {
    consumeCharge("undo", 1);
    levelScore = Math.max(0, levelScore - 40);
    syncUI("ok");
  }
});

btnShuffleEl.addEventListener("click", handleShuffle);

btnHintEl.addEventListener("click", () => {
  if (!state || state.isResolvingMatch || charges.hint <= 0) return;
  const moves = findValidMoves(state);
  if (moves.length > 0) {
    consumeCharge("hint", 1);
    hintIds = [moves[0][0].id, moves[0][1].id];
    state.hintsUsed += 1;
    levelScore = Math.max(0, levelScore - 60);
    syncUI("ok");
    requestAnimationFrame(() => {
      spawnHintRings(boardEl, hintIds, trayEl);
    });
  }
});

initProgressTicks();
loadLevel(getLastLevel(), false);
runSplashScreen();