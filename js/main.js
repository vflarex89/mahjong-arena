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
  getOrCreateFriendCode,
  syncPlayerProfileToCloud,
  searchPlayersByName,
  sendFriendRequest,
  acceptFriendRequest,
  declineFriendRequest,
  removeFriend,
  fetchGlobalLeaderboard,
  fetchSocialSnapshot,
  subscribeToSocial,
  createDuelChallenge,
  submitDuelResult,
  subscribeToDuels,
  evaluateDuelOutcome
} from "./services/cloud.js";
import { t, translateCategory } from "./services/i18n.js";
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
import { openMinigamesHub, getAvailableMinigamesCount } from "./ui/minigames.js";

const MATCH_FADE_MS = 340;
const COMBO_WINDOW_MS = 3200;
const TABLE_THEME_COUNT = 6;
const PROGRESS_TICKS = [0, 25, 50, 75, 100];
const SPLASH_DURATION_MS = 700;
const PAUSE_TIMEOUT_MS = 15 * 60 * 1000;
const SESSION_PAUSE_STORAGE_KEY = "mahjong_arena_paused_session";
const TUTORIAL_STORAGE_KEY = "mahjong_arena_tutorial_done";
const USERNAME_STORAGE_KEY = "mahjong_arena_username";
const AVATAR_STORAGE_KEY = "mahjong_arena_avatar";
const TOTAL_SCORE_STORAGE_KEY = "mahjong_arena_total_score";
const DAILY_REWARD_STORAGE_KEY = "mahjong_arena_daily_reward";
const MAGIC_CHARGE_STORAGE_KEY = "mahjong_arena_magic_charges";
const FRAMES_STORAGE_KEY = "mahjong_arena_unlocked_frames";
const SELECTED_FRAME_STORAGE_KEY = "mahjong_arena_selected_frame";

const PROFILE_FRAMES = [
  { id: "none", label: "Standard" },
  { id: "gold-dragon", label: "🐉 Drago d'Oro" },
  { id: "jade-royal", label: "💚 Giada Reale" },
  { id: "lightning", label: "⚡ Fulmine Blu" }
];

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

const TIMEZONE_TO_COUNTRY = {
  "Europe/Rome": "IT",
  "Europe/Vatican": "IT",
  "Europe/San_Marino": "IT",
  "Europe/Zurich": "CH",
  "Europe/Paris": "FR",
  "Europe/Madrid": "ES",
  "Atlantic/Canary": "ES",
  "Europe/Berlin": "DE",
  "Europe/London": "GB",
  "Europe/Lisbon": "PT",
  "Atlantic/Madeira": "PT",
  "Europe/Amsterdam": "NL",
  "Europe/Brussels": "BE",
  "Europe/Vienna": "AT",
  "Europe/Warsaw": "PL",
  "Europe/Bucharest": "RO",
  "Europe/Athens": "GR",
  "America/New_York": "US",
  "America/Chicago": "US",
  "America/Denver": "US",
  "America/Los_Angeles": "US",
  "America/Phoenix": "US",
  "America/Anchorage": "US",
  "Pacific/Honolulu": "US",
  "America/Sao_Paulo": "BR",
  "America/Argentina/Buenos_Aires": "AR",
  "America/Toronto": "CA",
  "America/Vancouver": "CA",
  "America/Montreal": "CA",
  "Asia/Tokyo": "JP",
  "Asia/Shanghai": "CN",
  "Australia/Sydney": "AU",
  "Australia/Melbourne": "AU",
  "Australia/Perth": "AU"
};

const NATIONALITIES = [
  {
    code: "IT",
    label: "Italia",
    svg: `<svg viewBox="0 0 30 20" class="flag-svg"><rect width="10" height="20" fill="#009246"/><rect x="10" width="10" height="20" fill="#ffffff"/><rect x="20" width="10" height="20" fill="#ce2b37"/></svg>`
  },
  {
    code: "CH",
    label: "Svizzera",
    svg: `<svg viewBox="0 0 30 20" class="flag-svg"><rect width="30" height="20" fill="#d52b1e"/><rect x="13" y="4" width="4" height="12" fill="#ffffff"/><rect x="9" y="8" width="12" height="4" fill="#ffffff"/></svg>`
  },
  {
    code: "FR",
    label: "Francia",
    svg: `<svg viewBox="0 0 30 20" class="flag-svg"><rect width="10" height="20" fill="#0055a4"/><rect x="10" width="10" height="20" fill="#ffffff"/><rect x="20" width="10" height="20" fill="#ef4135"/></svg>`
  },
  {
    code: "ES",
    label: "Spagna",
    svg: `<svg viewBox="0 0 30 20" class="flag-svg"><rect width="30" height="20" fill="#aa151b"/><rect y="5" width="30" height="10" fill="#f1bf00"/></svg>`
  },
  {
    code: "DE",
    label: "Germania",
    svg: `<svg viewBox="0 0 30 20" class="flag-svg"><rect width="30" height="6.7" fill="#000000"/><rect y="6.7" width="30" height="6.7" fill="#dd0000"/><rect y="13.3" width="30" height="6.7" fill="#ffce00"/></svg>`
  },
  {
    code: "GB",
    label: "Regno Unito",
    svg: `<svg viewBox="0 0 30 20" class="flag-svg"><rect width="30" height="20" fill="#012169"/><path d="M0 0L30 20M30 0L0 20" stroke="#ffffff" stroke-width="4"/><path d="M0 0L30 20M30 0L0 20" stroke="#c8102e" stroke-width="2"/><path d="M15 0V20M0 10H30" stroke="#ffffff" stroke-width="6"/><path d="M15 0V20M0 10H30" stroke="#c8102e" stroke-width="3.5"/></svg>`
  },
  {
    code: "US",
    label: "Stati Uniti",
    svg: `<svg viewBox="0 0 30 20" class="flag-svg"><rect width="30" height="20" fill="#ffffff"/><path d="M0 1.5H30M0 5.5H30M0 9.5H30M0 13.5H30M0 17.5H30" stroke="#b22234" stroke-width="2"/><rect width="13" height="11" fill="#3c3b6e"/></svg>`
  },
  {
    code: "PT",
    label: "Portogallo",
    svg: `<svg viewBox="0 0 30 20" class="flag-svg"><rect width="12" height="20" fill="#006600"/><rect x="12" width="18" height="20" fill="#ff0000"/><circle cx="12" cy="10" r="3.6" fill="#ffcc00"/></svg>`
  },
  {
    code: "NL",
    label: "Paesi Bassi",
    svg: `<svg viewBox="0 0 30 20" class="flag-svg"><rect width="30" height="6.7" fill="#ae1c28"/><rect y="6.7" width="30" height="6.7" fill="#ffffff"/><rect y="13.3" width="30" height="6.7" fill="#21468b"/></svg>`
  },
  {
    code: "BE",
    label: "Belgio",
    svg: `<svg viewBox="0 0 30 20" class="flag-svg"><rect width="10" height="20" fill="#000000"/><rect x="10" width="10" height="20" fill="#fae042"/><rect x="20" width="10" height="20" fill="#ed2939"/></svg>`
  },
  {
    code: "AT",
    label: "Austria",
    svg: `<svg viewBox="0 0 30 20" class="flag-svg"><rect width="30" height="6.7" fill="#ed2939"/><rect y="6.7" width="30" height="6.7" fill="#ffffff"/><rect y="13.3" width="30" height="6.7" fill="#ed2939"/></svg>`
  },
  {
    code: "PL",
    label: "Polonia",
    svg: `<svg viewBox="0 0 30 20" class="flag-svg"><rect width="30" height="10" fill="#ffffff"/><rect y="10" width="30" height="10" fill="#dc143c"/></svg>`
  },
  {
    code: "RO",
    label: "Romania",
    svg: `<svg viewBox="0 0 30 20" class="flag-svg"><rect width="10" height="20" fill="#002b7f"/><rect x="10" width="10" height="20" fill="#fcd116"/><rect x="20" width="10" height="20" fill="#ce1126"/></svg>`
  },
  {
    code: "GR",
    label: "Grecia",
    svg: `<svg viewBox="0 0 30 20" class="flag-svg"><rect width="30" height="20" fill="#0d5eaf"/><path d="M0 3.3H30M0 7.7H30M0 12.2H30M0 16.6H30" stroke="#ffffff" stroke-width="2.2"/><rect width="11" height="11" fill="#0d5eaf"/><path d="M5.5 0V11M0 5.5H11" stroke="#ffffff" stroke-width="2.2"/></svg>`
  },
  {
    code: "BR",
    label: "Brasile",
    svg: `<svg viewBox="0 0 30 20" class="flag-svg"><rect width="30" height="20" fill="#009b3a"/><polygon points="15,2 27,10 15,18 3,10" fill="#ffdf00"/><circle cx="15" cy="10" r="4.2" fill="#002776"/></svg>`
  },
  {
    code: "AR",
    label: "Argentina",
    svg: `<svg viewBox="0 0 30 20" class="flag-svg"><rect width="30" height="6.7" fill="#74acdf"/><rect y="6.7" width="30" height="6.7" fill="#ffffff"/><rect y="13.3" width="30" height="6.7" fill="#74acdf"/><circle cx="15" cy="10" r="2.3" fill="#f6b40e"/></svg>`
  },
  {
    code: "CA",
    label: "Canada",
    svg: `<svg viewBox="0 0 30 20" class="flag-svg"><rect width="7.5" height="20" fill="#ff0000"/><rect x="7.5" width="15" height="20" fill="#ffffff"/><rect x="22.5" width="7.5" height="20" fill="#ff0000"/><polygon points="15,5 17,9 20,9 17.5,11.5 18.5,15 15,13 11.5,15 12.5,11.5 10,9 13,9" fill="#ff0000"/></svg>`
  },
  {
    code: "JP",
    label: "Giappone",
    svg: `<svg viewBox="0 0 30 20" class="flag-svg"><rect width="30" height="20" fill="#ffffff"/><circle cx="15" cy="10" r="5.5" fill="#bc002d"/></svg>`
  },
  {
    code: "CN",
    label: "Cina",
    svg: `<svg viewBox="0 0 30 20" class="flag-svg"><rect width="30" height="20" fill="#de2910"/><polygon points="6,3.5 7,6.5 10,6.5 7.6,8.2 8.5,11 6,9.2 3.5,11 4.4,8.2 2,6.5 5,6.5" fill="#ffde00"/></svg>`
  },
  {
    code: "AU",
    label: "Australia",
    svg: `<svg viewBox="0 0 30 20" class="flag-svg"><rect width="30" height="20" fill="#00008b"/><rect width="14" height="10" fill="#012169"/><path d="M7 0V10M0 5H14" stroke="#ffffff" stroke-width="2.4"/><path d="M7 0V10M0 5H14" stroke="#c8102e" stroke-width="1.3"/><circle cx="22" cy="6" r="1.2" fill="#ffffff"/><circle cx="25" cy="10" r="1.2" fill="#ffffff"/><circle cx="21" cy="14" r="1.4" fill="#ffffff"/><circle cx="7" cy="15" r="1.6" fill="#ffffff"/></svg>`
  },
  {
    code: "WORLD",
    label: "Altro",
    svg: `<svg viewBox="0 0 30 20" class="flag-svg"><rect width="30" height="20" fill="#0f3d5e"/><circle cx="15" cy="10" r="7" fill="#22c55e" stroke="#e0f2fe" stroke-width="1.2"/><path d="M8 10H22M15 3V17" stroke="#e0f2fe" stroke-width="1"/></svg>`
  }
];

const ANIMAL_AVATARS = [
  {
    id: "dragon",
    name: "Drago",
    svg: `<svg viewBox="0 0 64 64" class="avatar-svg"><circle cx="32" cy="32" r="32" fill="#0f3d2e"/><path d="M18 16l7 10M46 16l-7 10" stroke="#f4c95d" stroke-width="4" stroke-linecap="round"/><path d="M16 34c0-10 7-17 16-17s16 7 16 17c0 11-7 18-16 18s-16-7-16-18Z" fill="#22a06b"/><circle cx="25" cy="31" r="3.2" fill="#ffe58f"/><circle cx="39" cy="31" r="3.2" fill="#ffe58f"/><circle cx="25" cy="31" r="1.4" fill="#0b1e18"/><circle cx="39" cy="31" r="1.4" fill="#0b1e18"/><path d="M24 41c4 3 12 3 16 0" fill="none" stroke="#ffe58f" stroke-width="2.6" stroke-linecap="round"/><circle cx="28" cy="37" r="1.4" fill="#0b1e18"/><circle cx="36" cy="37" r="1.4" fill="#0b1e18"/></svg>`
  },
  {
    id: "panda",
    name: "Panda",
    svg: `<svg viewBox="0 0 64 64" class="avatar-svg"><circle cx="32" cy="32" r="32" fill="#1e3a5f"/><circle cx="18" cy="20" r="8" fill="#18181b"/><circle cx="46" cy="20" r="8" fill="#18181b"/><circle cx="32" cy="35" r="18" fill="#f8fafc"/><ellipse cx="24" cy="33" rx="5" ry="6.2" transform="rotate(-14 24 33)" fill="#18181b"/><ellipse cx="40" cy="33" rx="5" ry="6.2" transform="rotate(14 40 33)" fill="#18181b"/><circle cx="25" cy="32" r="1.8" fill="#fff"/><circle cx="39" cy="32" r="1.8" fill="#fff"/><ellipse cx="32" cy="40" rx="3.4" ry="2.2" fill="#18181b"/><path d="M28 44c2 2.2 6 2.2 8 0" fill="none" stroke="#18181b" stroke-width="2.2" stroke-linecap="round"/></svg>`
  },
  {
    id: "tiger",
    name: "Tigre",
    svg: `<svg viewBox="0 0 64 64" class="avatar-svg"><circle cx="32" cy="32" r="32" fill="#4c1d1d"/><circle cx="18" cy="21" r="7" fill="#f59e0b"/><circle cx="46" cy="21" r="7" fill="#f59e0b"/><circle cx="32" cy="35" r="18" fill="#fb923c"/><path d="M27 19l5 6 5-6M16 32l6 2M48 32l-6 2M17 38l5-1M47 38l-5-1" stroke="#1c1917" stroke-width="2.8" stroke-linecap="round" fill="none"/><ellipse cx="32" cy="42" rx="9" ry="7" fill="#fef3c7"/><circle cx="24" cy="32" r="2.6" fill="#1c1917"/><circle cx="40" cy="32" r="2.6" fill="#1c1917"/><polygon points="29,39 35,39 32,42.5" fill="#dc2626"/></svg>`
  },
  {
    id: "fox",
    name: "Volpe",
    svg: `<svg viewBox="0 0 64 64" class="avatar-svg"><circle cx="32" cy="32" r="32" fill="#134e4a"/><polygon points="15,15 27,26 17,33" fill="#ea580c"/><polygon points="49,15 37,26 47,33" fill="#ea580c"/><path d="M16 34c0-10 7-15 16-15s16 5 16 15c0 9-9 17-16 17s-16-8-16-17Z" fill="#f97316"/><path d="M16 35c5 2 10 8 16 16 6-8 11-14 16-16-2 10-9 16-16 16s-14-6-16-16Z" fill="#fff7ed"/><circle cx="24" cy="33" r="2.5" fill="#1c1917"/><circle cx="40" cy="33" r="2.5" fill="#1c1917"/><circle cx="32" cy="43" r="3" fill="#1c1917"/></svg>`
  },
  {
    id: "owl",
    name: "Gufo",
    svg: `<svg viewBox="0 0 64 64" class="avatar-svg"><circle cx="32" cy="32" r="32" fill="#312e81"/><path d="M17 18l8 7h14l8-7-2 12c2 12-4 21-13 21s-15-9-13-21l-2-12Z" fill="#92400e"/><circle cx="24" cy="33" r="7.5" fill="#fef3c7"/><circle cx="40" cy="33" r="7.5" fill="#fef3c7"/><circle cx="24" cy="33" r="3.4" fill="#1c1917"/><circle cx="40" cy="33" r="3.4" fill="#1c1917"/><polygon points="29,39 35,39 32,45" fill="#f59e0b"/></svg>`
  },
  {
    id: "wolf",
    name: "Lupo",
    svg: `<svg viewBox="0 0 64 64" class="avatar-svg"><circle cx="32" cy="32" r="32" fill="#1e293b"/><polygon points="16,14 27,26 17,33" fill="#64748b"/><polygon points="48,14 37,26 47,33" fill="#64748b"/><circle cx="32" cy="36" r="17" fill="#94a3b8"/><path d="M20 38c3-4 8-5 12-5s9 1 12 5c-2 8-7 14-12 14s-10-6-12-14Z" fill="#f1f5f9"/><circle cx="24" cy="33" r="2.6" fill="#38bdf8"/><circle cx="40" cy="33" r="2.6" fill="#38bdf8"/><polygon points="28.5,41 35.5,41 32,45" fill="#0f172a"/></svg>`
  },
  {
    id: "cat",
    name: "Gatto",
    svg: `<svg viewBox="0 0 64 64" class="avatar-svg"><circle cx="32" cy="32" r="32" fill="#4a1d4f"/><polygon points="16,16 27,24 17,32" fill="#f4c95d"/><polygon points="48,16 37,24 47,32" fill="#f4c95d"/><circle cx="32" cy="36" r="17" fill="#fde68a"/><circle cx="24" cy="34" r="2.8" fill="#1c1917"/><circle cx="40" cy="34" r="2.8" fill="#1c1917"/><polygon points="29.5,39 34.5,39 32,42" fill="#f43f5e"/><path d="M28 44c2 1.8 6 1.8 8 0M13 38h7M44 38h7M14 42h6M44 42h6" stroke="#78350f" stroke-width="1.8" stroke-linecap="round" fill="none"/></svg>`
  },
  {
    id: "koala",
    name: "Koala",
    svg: `<svg viewBox="0 0 64 64" class="avatar-svg"><circle cx="32" cy="32" r="32" fill="#14532d"/><circle cx="15" cy="29" r="9.5" fill="#9ca3af"/><circle cx="49" cy="29" r="9.5" fill="#9ca3af"/><circle cx="15" cy="29" r="5" fill="#e5e7eb"/><circle cx="49" cy="29" r="5" fill="#e5e7eb"/><circle cx="32" cy="36" r="16.5" fill="#cbd5e1"/><circle cx="24" cy="33" r="2.5" fill="#111827"/><circle cx="40" cy="33" r="2.5" fill="#111827"/><ellipse cx="32" cy="39" rx="4.2" ry="6" fill="#1f2937"/></svg>`
  }
];

const DAILY_REWARDS = [
  { day: 1, icon: "💡", label: "+1 Suggerimento", rewards: { hint: 1 }, flyby: "hint" },
  { day: 2, icon: "↩️", label: "+1 Annulla", rewards: { undo: 1 }, flyby: "undo" },
  { day: 3, icon: "🔀", label: "+1 Mescola", rewards: { shuffle: 1 }, flyby: "shuffle" },
  { day: 4, icon: "💡", label: "+2 Suggerimento", rewards: { hint: 2 }, flyby: "hint" },
  { day: 5, icon: "↩️", label: "+2 Annulla", rewards: { undo: 2 }, flyby: "undo" },
  { day: 6, icon: "🔀", label: "+2 Mescola", rewards: { shuffle: 2 }, flyby: "shuffle" },
  {
    day: 7,
    icon: "🏆",
    label: "GRAN PREMIO · +3 a tutti gli aiuti!",
    rewards: { hint: 3, undo: 3, shuffle: 3 },
    flyby: "shuffle",
    grand: true
  }
];

const TOUR_STEPS = [
  {
    interactive: true,
    tileIndex: 0,
    selector: "#board",
    titleKey: "tour1Title",
    textKey: "tour1Text"
  },
  {
    interactive: true,
    tileIndex: 1,
    selector: "#selection-tray",
    titleKey: "tour2Title",
    textKey: "tour2Text"
  },
  {
    selector: ".score-tube-rail",
    titleKey: "tour3Title",
    textKey: "tour3Text"
  },
  {
    selector: ".toolbar",
    titleKey: "tour4Title",
    textKey: "tour4Text"
  }
];

const splashEl = document.getElementById("splash-screen");
const splashFillEl = document.getElementById("splash-fill");
const splashPctEl = document.getElementById("splash-pct");
const homeScreenEl = document.getElementById("home-screen");
const homeLevelInfoEl = document.getElementById("home-level-info");
const homePlayerPreviewEl = document.getElementById("home-player-preview");
const homeProfileIconEl = document.getElementById("home-profile-icon");
const homeProfileDotEl = document.getElementById("home-profile-dot");
const homeFriendsDotEl = document.getElementById("home-friends-dot");
const homeDuelsDotEl = document.getElementById("home-duels-dot");
const homeMinigamesDotEl = document.getElementById("home-minigames-dot");
const homeDailyDotEl = document.getElementById("home-daily-dot");
const btnHomeProfileEl = document.getElementById("btn-home-profile");
const btnHomeFriendsEl = document.getElementById("btn-home-friends");
const btnHomeDuelsEl = document.getElementById("btn-home-duels");
const btnHomeLeaderboardEl = document.getElementById("btn-home-leaderboard");
const btnHomeMinigamesEl = document.getElementById("btn-home-minigames");
const btnHomePlayEl = document.getElementById("btn-home-play");
const btnHomeDailyEl = document.getElementById("btn-home-daily");
const btnMenuEl = document.getElementById("btn-menu");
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
const badgeMagicEl = document.getElementById("badge-magic");
const btnHintEl = document.getElementById("btn-hint");
const btnUndoEl = document.getElementById("btn-undo");
const btnShuffleEl = document.getElementById("btn-shuffle");
const btnMagicEl = document.getElementById("btn-magic");
const btnHelpEl = document.getElementById("btn-help");
const playerNameBtnEl = document.getElementById("player-name-btn");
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
let drainRafId = null;
let lastMatchAt = 0;
let comboStreak = 0;
let levelScore = 0;
let tickEls = [];
let tourState = null;
let isPausedByBackground = false;
let pausedAtMs = 0;
let activeDuel = null;

let charges = getSavedCharges();
let magicCharges = getSavedMagicCharges();
let unlockedFrames = getSavedUnlockedFrames();
let selectedFrameId = getSavedSelectedFrame();
let playerName = getSavedUsername();
let playerAvatarId = getSavedAvatarId();
let playerTotalScore = getSavedTotalScore();
const playerNationality = detectUserNationality();
const playerFriendCode = getOrCreateFriendCode();

let socialState = { friends: [], incomingRequests: [], sentRequests: [] };
let duelsList = [];
let refreshFriendsModalFn = null;

function animateVictoryDrainAndScore(fromScore, toScore, onComplete) {
  cancelAnimationFrame(drainRafId);
  const duration = 760;
  const startTs = performance.now();
  const prevTransition = progressFillEl.style.transition;
  progressFillEl.style.transition = "none";

  function frame(now) {
    const p = Math.min(1, (now - startTs) / duration);
    const eased = 1 - Math.pow(1 - p, 3);
    const pct = Math.max(0, Math.round((1 - eased) * 100));
    const currentScore = Math.round(fromScore + (toScore - fromScore) * eased);

    progressFillEl.style.height = `${pct}%`;
    progressFillEl.style.setProperty("--progress-pct", `${pct}%`);
    updateProgressTicks(pct);
    scoreEl.textContent = String(currentScore);

    if (p < 1) {
      drainRafId = requestAnimationFrame(frame);
    } else {
      progressFillEl.style.transition = prevTransition;
      scoreEl.textContent = String(toScore);
      if (typeof onComplete === "function") onComplete();
    }
  }

  drainRafId = requestAnimationFrame(frame);
}

function getSavedMagicCharges() {
  try {
    return Math.max(0, Math.floor(Number(localStorage.getItem(MAGIC_CHARGE_STORAGE_KEY)) || 0));
  } catch {
    return 0;
  }
}

function addMagicCharges(amount = 1) {
  magicCharges = Math.max(0, magicCharges + amount);
  try {
    localStorage.setItem(MAGIC_CHARGE_STORAGE_KEY, String(magicCharges));
  } catch {}
  syncChargesUI();
}

function getSavedUnlockedFrames() {
  try {
    const raw = localStorage.getItem(FRAMES_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(parsed) ? parsed : [];
    return Array.from(new Set(["none", ...list]));
  } catch {
    return ["none"];
  }
}

function getSavedSelectedFrame() {
  try {
    const val = (localStorage.getItem(SELECTED_FRAME_STORAGE_KEY) || "none").trim();
    return PROFILE_FRAMES.some((f) => f.id === val) ? val : "none";
  } catch {
    return "none";
  }
}

function unlockProfileFrame(frameId) {
  if (!unlockedFrames.includes(frameId)) {
    unlockedFrames.push(frameId);
    try {
      localStorage.setItem(FRAMES_STORAGE_KEY, JSON.stringify(unlockedFrames));
    } catch {}
  }
  selectedFrameId = frameId;
  try {
    localStorage.setItem(SELECTED_FRAME_STORAGE_KEY, frameId);
  } catch {}
  syncPlayerProfileUI();
}

function setSelectedFrame(frameId) {
  if (!unlockedFrames.includes(frameId)) return;
  selectedFrameId = frameId;
  try {
    localStorage.setItem(SELECTED_FRAME_STORAGE_KEY, frameId);
  } catch {}
  syncPlayerProfileUI();
}

function getFrameClass(frameId) {
  return frameId && frameId !== "none" ? `frame-${frameId}` : "";
}

function syncMinigamesBadgeUI() {
  if (!homeMinigamesDotEl) return;
  const count = getAvailableMinigamesCount();
  homeMinigamesDotEl.textContent = String(count);
  homeMinigamesDotEl.hidden = count <= 0;
}

function handleMinigameWin(gameType) {
  const lockedFrames = PROFILE_FRAMES.filter((f) => f.id !== "none" && !unlockedFrames.includes(f.id));
  if (lockedFrames.length > 0 && Math.random() < 0.45) {
    const chosen = lockedFrames[Math.floor(Math.random() * lockedFrames.length)];
    unlockProfileFrame(chosen.id);
    addMagicCharges(1);
    return `Hai sbloccato la cornice esclusiva ${chosen.label} + 1 ⚡ Fulmine del Drago!`;
  }
  addMagicCharges(1);
  return gameType === "blitz"
    ? "Hai vinto +1 ⚡ Fulmine del Drago (elimina 2 coppie all'istante)!"
    : "Hai vinto +1 ⚡ Fulmine del Drago (esclusivo dei minigiochi)!";
}

function handleMinigameConsolation(gameType, dragonsFound = 0) {
  if (gameType === "hunt" && dragonsFound === 1) {
    addCharges("hint", 1);
    return "Premio consolazione: +1 Suggerimento! Riprova domani.";
  }
  return "Nessun premio questa volta. Torna domani per un nuovo tentativo!";
}

function getSavedTotalScore() {
  try {
    return Math.max(0, Math.floor(Number(localStorage.getItem(TOTAL_SCORE_STORAGE_KEY)) || 0));
  } catch {
    return 0;
  }
}

function addTotalScore(points) {
  const delta = Math.max(0, Math.floor(Number(points) || 0));
  if (delta <= 0) return;
  playerTotalScore += delta;
  try {
    localStorage.setItem(TOTAL_SCORE_STORAGE_KEY, String(playerTotalScore));
  } catch {}
}

function calculateTimeBonus(totalTiles, elapsedSeconds) {
  const pairs = Math.max(1, Math.floor(totalTiles / 2));
  const parSeconds = pairs * 6;
  const maxBonus = pairs * 40;
  const sec = Math.max(0, Number(elapsedSeconds) || 0);
  if (sec >= parSeconds) return 0;
  const ratio = (parSeconds - sec) / parSeconds;
  return Math.round(maxBonus * ratio);
}

function clearSavedSessionPause() {
  pausedAtMs = 0;
  try {
    localStorage.removeItem(SESSION_PAUSE_STORAGE_KEY);
  } catch {}
}

function savePausedSession(nowMs = Date.now()) {
  if (!state || state.isResolvingMatch || activeDuel) return;
  const isHomeVisible = homeScreenEl && !homeScreenEl.classList.contains("hidden");
  if (isHomeVisible) return;

  pausedAtMs = nowMs;
  try {
    localStorage.setItem(
      SESSION_PAUSE_STORAGE_KEY,
      JSON.stringify({
        pausedAtMs: nowMs,
        level: state.level,
        timerSeconds,
        levelScore,
        totalLevelTiles
      })
    );
  } catch {}
}

function readPausedSession() {
  try {
    const raw = localStorage.getItem(SESSION_PAUSE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.pausedAtMs !== "number") return null;
    return parsed;
  } catch {
    return null;
  }
}

function abortMatchToHome(showExpiredModal = false) {
  clearInterval(timerId);
  timerId = null;
  cancelAnimationFrame(drainRafId);
  clearTimeout(matchTimeoutId);
  clearTimeout(matchWatchdogId);
  clearTimeout(shuffleTimeoutId);
  clearHintRings();
  boardEl.classList.remove("shuffling");

  activeDuel = null;
  state = null;
  hintIds = [];
  comboStreak = 0;
  lastMatchAt = 0;
  levelScore = 0;
  timerSeconds = 0;
  isPausedByBackground = false;
  clearSavedSessionPause();

  if (levelInputEl) levelInputEl.disabled = false;
  syncHomeLevelInfo();

  if (homeScreenEl) {
    homeScreenEl.classList.remove("hidden");
  }

  if (showExpiredModal) {
    showModal(modalRootEl, {
      title: t("noMovesTitle"),
      message: "La partita è stata interrotta perché la pausa ha superato i 15 minuti.",
      actions: [
        {
          label: t("retry"),
          primary: true,
          onClick: () => {
            hideModal(modalRootEl);
            enterGameFromHome();
          }
        },
        {
          label: t("close"),
          primary: false,
          onClick: () => hideModal(modalRootEl)
        }
      ]
    });
  }
}

function returnToMainMenu() {
  cancelAnimationFrame(drainRafId);
  if (activeDuel) {
    activeDuel = null;
    if (levelInputEl) levelInputEl.disabled = false;
    clearInterval(timerId);
    timerId = null;
    state = null;
  } else {
    pauseActiveMatch();
  }
  closeTour(false);
  clearHintRings();
  syncHomeLevelInfo();
  if (homeScreenEl) {
    homeScreenEl.classList.remove("hidden");
  }
}

function pauseActiveMatch() {
  if (!state || isPausedByBackground || activeDuel) return;
  const isHomeVisible = homeScreenEl && !homeScreenEl.classList.contains("hidden");
  if (isHomeVisible) return;

  isPausedByBackground = true;
  clearInterval(timerId);
  timerId = null;
  savePausedSession(Date.now());
}

function resumeOrExpirePausedMatch() {
  if (activeDuel) return;
  if (!isPausedByBackground && !state) {
    const saved = readPausedSession();
    if (!saved) return;
    const elapsed = Date.now() - saved.pausedAtMs;
    if (elapsed > PAUSE_TIMEOUT_MS) {
      abortMatchToHome(true);
    } else {
      clearSavedSessionPause();
    }
    return;
  }

  if (!isPausedByBackground) return;

  const saved = readPausedSession();
  const pauseStart = pausedAtMs || saved?.pausedAtMs || Date.now();
  const elapsed = Date.now() - pauseStart;

  if (elapsed > PAUSE_TIMEOUT_MS) {
    abortMatchToHome(true);
    return;
  }

  isPausedByBackground = false;
  clearSavedSessionPause();
  const isHomeVisible = homeScreenEl && !homeScreenEl.classList.contains("hidden");
  if (state && !isHomeVisible) {
    resumeTimer();
  }
}

function initSessionPauseLifecycle() {
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      pauseActiveMatch();
    } else {
      resumeOrExpirePausedMatch();
    }
  });

  window.addEventListener("pagehide", () => {
    pauseActiveMatch();
  });

  window.addEventListener("pageshow", () => {
    resumeOrExpirePausedMatch();
  });

  window.addEventListener("focus", () => {
    resumeOrExpirePausedMatch();
  });
}

function getAvatarById(id) {
  return ANIMAL_AVATARS.find((a) => a.id === id) || ANIMAL_AVATARS[0];
}

function getNationalityByCode(code) {
  return NATIONALITIES.find((n) => n.code === code) || NATIONALITIES[NATIONALITIES.length - 1];
}

function detectUserNationality() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && TIMEZONE_TO_COUNTRY[tz]) {
      return TIMEZONE_TO_COUNTRY[tz];
    }
  } catch {}

  const langs = Array.isArray(navigator.languages) && navigator.languages.length > 0
    ? navigator.languages
    : [navigator.language || ""];

  for (const lang of langs) {
    const parts = String(lang).split("-");
    if (parts.length >= 2) {
      const region = parts[1].toUpperCase();
      if (NATIONALITIES.some((n) => n.code === region)) {
        return region;
      }
    }
  }

  return "WORLD";
}

function getSavedUsername() {
  try {
    return (localStorage.getItem(USERNAME_STORAGE_KEY) || "").trim();
  } catch {
    return "";
  }
}

function getSavedAvatarId() {
  try {
    const saved = (localStorage.getItem(AVATAR_STORAGE_KEY) || "").trim();
    return ANIMAL_AVATARS.some((a) => a.id === saved) ? saved : ANIMAL_AVATARS[0].id;
  } catch {
    return ANIMAL_AVATARS[0].id;
  }
}

function pushProfileToCloud(levelOverride = null) {
  if (!playerName) return Promise.resolve();
  return syncPlayerProfileToCloud({
    code: playerFriendCode,
    name: playerName,
    avatarId: playerAvatarId,
    nationality: playerNationality,
    level: levelOverride ?? getLastLevel(),
    totalScore: playerTotalScore
  });
}

function buildLeaderboardRowEl(entry, rankLabel) {
  const avatar = getAvatarById(entry.avatarId);
  const nat = getNationalityByCode(entry.nationality);
  const frameCls = entry.isMe ? getFrameClass(selectedFrameId) : "";

  const row = document.createElement("div");
  row.className = "leaderboard-row";
  if (entry.isMe) row.classList.add("is-me");

  const rankEl = document.createElement("span");
  rankEl.className = "leaderboard-rank";
  rankEl.textContent = rankLabel;

  const info = document.createElement("div");
  info.className = "friend-info";
  info.innerHTML = `<span class="avatar-mini ${frameCls}">${avatar.svg}</span><span class="player-flag" title="${nat.label}">${nat.svg}</span><span class="friend-name"></span>`;
  info.querySelector(".friend-name").textContent = entry.isMe ? `${entry.name} (Tu)` : entry.name;

  const meta = document.createElement("div");
  meta.className = "leaderboard-meta";
  const lvlSpan = document.createElement("span");
  lvlSpan.className = "leaderboard-score";
  lvlSpan.textContent = `Liv. ${entry.level}`;
  const scoreSpan = document.createElement("span");
  scoreSpan.className = "leaderboard-level";
  scoreSpan.textContent = `${entry.totalScore.toLocaleString("it-IT")} pt`;
  meta.append(lvlSpan, scoreSpan);

  row.append(rankEl, info, meta);
  return row;
}

function populateGlobalLeaderboardList(listEl, syncPromise, currentLevel, maxRows = 15) {
  listEl.innerHTML = "";
  const loading = document.createElement("div");
  loading.className = "global-lb-loading";
  loading.textContent = "Caricamento classifica...";
  listEl.appendChild(loading);

  const meEntry = {
    code: playerFriendCode,
    name: playerName || "Tu",
    avatarId: playerAvatarId,
    nationality: playerNationality,
    level: Math.max(1, Number(currentLevel) || getLastLevel()),
    totalScore: playerTotalScore,
    isMe: true
  };

  Promise.resolve(syncPromise)
    .catch(() => {})
    .then(() => fetchGlobalLeaderboard(maxRows))
    .then((rows) => {
      if (!listEl.isConnected) return;
      listEl.innerHTML = "";

      const entries = (Array.isArray(rows) ? rows : []).map((r) => ({
        code: r.code,
        name: r.name || r.code,
        avatarId: r.avatarId,
        nationality: r.nationality,
        level: Math.max(1, Number(r.level) || 1),
        totalScore: Math.max(0, Math.floor(Number(r.totalScore) || 0)),
        isMe: r.code === playerFriendCode
      }));

      const myIndex = entries.findIndex((e) => e.isMe);
      if (myIndex !== -1) {
        entries[myIndex] = { ...entries[myIndex], ...meEntry };
        entries.sort((a, b) => (b.level !== a.level ? b.level - a.level : b.totalScore - a.totalScore));
      } else if (entries.length === 0) {
        entries.push(meEntry);
      }

      entries.forEach((entry, idx) => {
        const rank = idx + 1;
        const label = rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : `#${rank}`;
        listEl.appendChild(buildLeaderboardRowEl(entry, label));
      });

      const includedMe = entries.some((e) => e.isMe);
      if (!includedMe) {
        const sep = document.createElement("div");
        sep.className = "global-lb-sep";
        sep.textContent = "•••";
        listEl.appendChild(sep);
        listEl.appendChild(buildLeaderboardRowEl(meEntry, "—"));
      }
    });
}

function attachGlobalLeaderboardToVictoryModal(syncPromise, currentLevel) {
  const card = modalRootEl.querySelector(".modal-card");
  if (!card) return;

  const box = document.createElement("div");
  box.className = "global-lb-box";

  const header = document.createElement("div");
  header.className = "global-lb-header";
  header.textContent = "🌍 Classifica Globale";

  const list = document.createElement("div");
  list.className = "global-lb-list";

  box.append(header, list);

  const actionsEl = card.querySelector(".modal-actions");
  if (actionsEl) {
    card.insertBefore(box, actionsEl);
  } else {
    card.appendChild(box);
  }

  populateGlobalLeaderboardList(list, syncPromise, currentLevel, 15);
}

function openLeaderboardModal(initialTab = "global") {
  if (!playerName) {
    openProfileModal(() => openLeaderboardModal(initialTab), true);
    return;
  }

  const syncPromise = pushProfileToCloud();
  hideModal(modalRootEl);

  let activeTab = initialTab;

  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";

  const card = document.createElement("div");
  card.className = "modal-card";

  const title = document.createElement("h2");
  title.className = "modal-title";
  title.textContent = "🏆 Classifiche";

  const tabsBar = document.createElement("div");
  tabsBar.className = "friends-tabs two-cols";

  const tabGlobalBtn = document.createElement("button");
  tabGlobalBtn.type = "button";
  tabGlobalBtn.className = "friends-tab-btn";
  tabGlobalBtn.textContent = "🌍 Globale";

  const tabFriendsBtn = document.createElement("button");
  tabFriendsBtn.type = "button";
  tabFriendsBtn.className = "friends-tab-btn";
  tabFriendsBtn.textContent = "👥 Amici";

  tabsBar.append(tabGlobalBtn, tabFriendsBtn);

  const globalPanel = document.createElement("div");
  globalPanel.className = "friends-tab-panel";
  const globalList = document.createElement("div");
  globalList.className = "leaderboard-list";
  globalPanel.appendChild(globalList);

  const friendsPanel = document.createElement("div");
  friendsPanel.className = "friends-tab-panel";
  const friendsLbList = document.createElement("div");
  friendsLbList.className = "leaderboard-list";
  friendsPanel.appendChild(friendsLbList);

  const actions = document.createElement("div");
  actions.className = "modal-actions";
  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.textContent = t("close");
  closeBtn.addEventListener("click", () => hideModal(modalRootEl));
  actions.appendChild(closeBtn);

  function renderFriendsLb() {
    friendsLbList.innerHTML = "";
    const meEntry = {
      code: playerFriendCode,
      name: playerName,
      avatarId: playerAvatarId,
      nationality: playerNationality,
      level: getLastLevel(),
      totalScore: playerTotalScore,
      isMe: true
    };

    const entries = [
      meEntry,
      ...socialState.friends
        .filter((f) => f.code !== playerFriendCode)
        .map((f) => ({
          code: f.code,
          name: f.name || f.code,
          avatarId: f.avatarId,
          nationality: f.nationality,
          level: Math.max(1, Number(f.level) || 1),
          totalScore: Math.max(0, Math.floor(Number(f.totalScore) || 0)),
          isMe: false
        }))
    ];

    entries.sort((a, b) => (b.level !== a.level ? b.level - a.level : b.totalScore - a.totalScore));

    entries.forEach((entry, index) => {
      const rank = index + 1;
      const label = rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : `#${rank}`;
      friendsLbList.appendChild(buildLeaderboardRowEl(entry, label));
    });

    if (socialState.friends.length === 0) {
      const hint = document.createElement("div");
      hint.className = "friend-empty";
      hint.textContent = "Aggiungi amici dalla sezione Amici per sfidarli in classifica!";
      friendsLbList.appendChild(hint);
    }
  }

  function setTab(nextTab) {
    activeTab = nextTab;
    tabGlobalBtn.classList.toggle("active", activeTab === "global");
    tabFriendsBtn.classList.toggle("active", activeTab === "friends");
    globalPanel.style.display = activeTab === "global" ? "flex" : "none";
    friendsPanel.style.display = activeTab === "friends" ? "flex" : "none";
  }

  tabGlobalBtn.addEventListener("click", () => setTab("global"));
  tabFriendsBtn.addEventListener("click", () => setTab("friends"));

  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) hideModal(modalRootEl);
  });

  card.append(title, tabsBar, globalPanel, friendsPanel, actions);
  backdrop.appendChild(card);
  modalRootEl.appendChild(backdrop);

  setTab(activeTab);
  populateGlobalLeaderboardList(globalList, syncPromise, getLastLevel(), 20);
  renderFriendsLb();

  fetchSocialSnapshot(playerFriendCode).then((fresh) => {
    socialState = fresh;
    syncFriendsBadgeUI();
    if (friendsLbList.isConnected) {
      renderFriendsLb();
    }
  });
}

function savePlayerProfile(name, avatarId) {
  const cleaned = String(name || "").trim().slice(0, 20);
  const validAvatar = getAvatarById(avatarId).id;
  playerName = cleaned;
  playerAvatarId = validAvatar;
  try {
    if (cleaned) {
      localStorage.setItem(USERNAME_STORAGE_KEY, cleaned);
    } else {
      localStorage.removeItem(USERNAME_STORAGE_KEY);
    }
    localStorage.setItem(AVATAR_STORAGE_KEY, validAvatar);
  } catch {}
  syncPlayerProfileUI();
  pushProfileToCloud();
}

function syncPlayerProfileUI() {
  const avatar = getAvatarById(playerAvatarId);
  const nat = getNationalityByCode(playerNationality);
  const frameCls = getFrameClass(selectedFrameId);
  const flagHtml = nat.svg ? `<span class="player-flag" title="${nat.label}">${nat.svg}</span>` : "";

  if (homeProfileIconEl) {
    homeProfileIconEl.innerHTML = avatar.svg;
    homeProfileIconEl.className = `home-icon-visual ${frameCls}`.trim();
  }

  if (homeProfileDotEl) {
    homeProfileDotEl.hidden = Boolean(playerName);
  }

  if (homePlayerPreviewEl) {
    if (playerName) {
      homePlayerPreviewEl.classList.remove("missing");
      homePlayerPreviewEl.innerHTML = `<span class="avatar-mini ${frameCls}">${avatar.svg}</span>${flagHtml}<span class="player-name-text"></span>`;
      homePlayerPreviewEl.querySelector(".player-name-text").textContent = playerName;
    } else {
      homePlayerPreviewEl.classList.add("missing");
      homePlayerPreviewEl.textContent = t("setProfileHint");
    }
  }

  if (playerNameBtnEl) {
    if (playerName) {
      playerNameBtnEl.innerHTML = `<span class="avatar-mini ${frameCls}">${avatar.svg}</span>${flagHtml}<span class="player-name-text"></span>`;
      playerNameBtnEl.querySelector(".player-name-text").textContent = playerName;
      playerNameBtnEl.classList.add("visible");
    } else {
      playerNameBtnEl.innerHTML = "";
      playerNameBtnEl.classList.remove("visible");
    }
  }
}

function syncHomeLevelInfo() {
  const savedLevel = getLastLevel();
  if (!homeLevelInfoEl) return;
  if (state && isPausedByBackground) {
    homeLevelInfoEl.textContent = `In pausa · ${t("level")} ${state.level}`;
    return;
  }
  homeLevelInfoEl.textContent = savedLevel > 1 ? t("continueLevel", { n: savedLevel }) : `${t("level")} 1`;
}

function applyTranslations() {
  const playLabel = btnHomePlayEl?.querySelector("span");
  if (playLabel) playLabel.textContent = t("play");
  const profLabel = btnHomeProfileEl?.querySelector(".home-icon-label");
  if (profLabel) profLabel.textContent = t("profile");
  const friLabel = btnHomeFriendsEl?.querySelector(".home-icon-label");
  if (friLabel) friLabel.textContent = t("friends");
  const dailyLabel = btnHomeDailyEl?.querySelector(".home-icon-label");
  if (dailyLabel) dailyLabel.textContent = t("daily");

  const pwaTitle = document.querySelector(".pwa-install-title");
  if (pwaTitle) pwaTitle.textContent = t("pwaTitle");
  const pwaDesc = document.getElementById("pwa-install-desc");
  if (pwaDesc) pwaDesc.textContent = t("pwaDesc");
  const pwaBtn = document.getElementById("btn-pwa-install");
  if (pwaBtn) pwaBtn.textContent = t("pwaInstall");

  syncHomeLevelInfo();
  syncPlayerProfileUI();
}

function getPendingDuelsCount() {
  return duelsList.filter((d) => d.status !== "completed" && !d.results?.[playerFriendCode]).length;
}

function syncFriendsBadgeUI() {
  if (homeFriendsDotEl) {
    const reqCount = socialState.incomingRequests.length;
    homeFriendsDotEl.textContent = String(reqCount);
    homeFriendsDotEl.hidden = reqCount <= 0;
  }
  if (homeDuelsDotEl) {
    const duelCount = getPendingDuelsCount();
    homeDuelsDotEl.textContent = String(duelCount);
    homeDuelsDotEl.hidden = duelCount <= 0;
  }
}

function startDuelSession(duel) {
  if (!duel || !Array.isArray(duel.boards) || duel.boards.length < 3) return;
  const opponentCode = duel.participants.find((c) => c !== playerFriendCode);
  const opponent = duel.players?.[opponentCode] || { name: opponentCode || "Avversario" };

  activeDuel = {
    duelId: duel.id,
    duelData: duel,
    opponentCode,
    opponentName: opponent.name || opponentCode,
    roundIndex: 0,
    rounds: []
  };

  refreshFriendsModalFn = null;
  hideModal(modalRootEl);
  if (homeScreenEl) homeScreenEl.classList.add("hidden");
  loadDuelRound(0);
}

function loadDuelRound(roundIndex) {
  if (!activeDuel) return;
  const boardCfg = activeDuel.duelData.boards[roundIndex];
  if (!boardCfg) return;

  activeDuel.roundIndex = roundIndex;
  cancelAnimationFrame(drainRafId);
  closeTour(false);
  clearTimeout(matchTimeoutId);
  clearTimeout(matchWatchdogId);
  clearTimeout(shuffleTimeoutId);
  clearHintRings();
  clearSavedSessionPause();
  isPausedByBackground = false;
  boardEl.classList.remove("shuffling");
  hideModal(modalRootEl);
  hintIds = [];
  comboStreak = 0;
  lastMatchAt = 0;
  levelScore = 0;

  state = createLevelState(boardCfg.level, boardCfg.seed);
  totalLevelTiles = Math.max(1, state.tiles.length);
  applyTableTheme(boardCfg.level);

  if (levelInputEl) {
    levelInputEl.value = String(roundIndex + 1);
    levelInputEl.disabled = true;
  }

  if (badgeEl) {
    badgeEl.hidden = false;
    badgeEl.textContent = `⚔️ R${roundIndex + 1}/3`;
    badgeEl.className = "badge medium";
  }

  startTimer();
  syncUI("ok");
}

async function finishDuelRound(completed) {
  if (!activeDuel) return;
  clearInterval(timerId);
  timerId = null;
  clearHintRings();

  const remaining = state.tiles.filter((tItem) => tItem.state !== "matched").length;
  const tilesRemoved = Math.max(0, totalLevelTiles - remaining);
  const timeBonus = completed ? calculateTimeBonus(totalLevelTiles, timerSeconds) : 0;
  const roundScore = completed ? levelScore + timeBonus : 0;
  levelScore = roundScore;
  scoreEl.textContent = String(levelScore);

  activeDuel.rounds.push({
    completed,
    score: roundScore,
    timeSeconds: timerSeconds,
    tilesRemoved
  });

  const roundNum = activeDuel.roundIndex + 1;

  if (activeDuel.roundIndex < 2) {
    showModal(modalRootEl, {
      variant: completed ? "victory" : "default",
      badgeText: `⚔️ Duello · Round ${roundNum}/3`,
      title: completed ? "Round completato!" : "Tavola bloccata",
      message: completed
        ? `Tempo: ${formatTime(timerSeconds)} · Bonus velocità: +${timeBonus} pt`
        : "Nessuna mossa rimasta (0 pt in questo round).",
      scoreCounter: {
        label: `Punti Round ${roundNum}`,
        value: roundScore
      },
      actions: [
        {
          label: `Round ${roundNum + 1}/3`,
          primary: true,
          onClick: () => loadDuelRound(activeDuel.roundIndex + 1)
        }
      ]
    });
    return;
  }

  const totalDuelScore = activeDuel.rounds.reduce((acc, r) => acc + (Number(r.score) || 0), 0);
  const duelSnapshot = activeDuel;
  activeDuel = null;
  if (levelInputEl) levelInputEl.disabled = false;

  const updatedDuel = await submitDuelResult(duelSnapshot.duelId, playerFriendCode, {
    rounds: duelSnapshot.rounds,
    totalScore: totalDuelScore
  });

  const outcome = updatedDuel ? evaluateDuelOutcome(updatedDuel) : null;

  if (!outcome) {
    showModal(modalRootEl, {
      variant: "victory",
      badgeText: "⚔️ Duello · 3/3 Completati",
      title: "Sfida completata!",
      message: `In attesa che ${duelSnapshot.opponentName} completi le sue 3 tavole. Troverai il verdetto nella sezione Duelli.`,
      scoreCounter: {
        label: "Totale 3 Tavole",
        value: totalDuelScore
      },
      actions: [
        {
          label: "Torna al gioco",
          primary: true,
          onClick: () => loadLevel(getLastLevel(), false)
        }
      ]
    });
    return;
  }

  const myWins = outcome.roundsWon[playerFriendCode] || 0;
  const oppWins = outcome.roundsWon[duelSnapshot.opponentCode] || 0;
  const oppScore = outcome.totalScores[duelSnapshot.opponentCode] || 0;
  const iWon = outcome.winnerCode === playerFriendCode;
  const isDraw = outcome.winnerCode === "draw";

  let rewardText = "";
  if (iWon) {
    const rewardPower = grantCompletionReward();
    const rewardLabel = t(rewardPower) || POWER_LABELS[rewardPower] || rewardPower;
    rewardText = ` · Premio: +1 ${rewardLabel}!`;
  }

  showModal(modalRootEl, {
    variant: iWon ? "victory" : "default",
    badgeText: `⚔️ Duello vs ${duelSnapshot.opponentName}`,
    title: iWon ? "🏆 Hai vinto il duello!" : isDraw ? "🤝 Pareggio!" : "Hai perso il duello",
    message: `Round: ${myWins} - ${oppWins} · Punti: ${totalDuelScore.toLocaleString("it-IT")} vs ${oppScore.toLocaleString("it-IT")}${rewardText}`,
    scoreCounter: {
      label: "Tuo Totale",
      value: totalDuelScore
    },
    actions: [
      {
        label: "Torna al gioco",
        primary: true,
        onClick: () => loadLevel(getLastLevel(), false)
      }
    ]
  });
}

function openFriendsModal(initialTab = "friends") {
  if (!playerName) {
    openProfileModal(() => openFriendsModal(initialTab), true);
    return;
  }

  pushProfileToCloud();
  hideModal(modalRootEl);

  let activeTab = initialTab;
  let lastSearchResults = [];
  let hasSearched = false;

  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";

  const card = document.createElement("div");
  card.className = "modal-card";

  const title = document.createElement("h2");
  title.className = "modal-title";
  title.textContent = activeTab === "duels" ? "⚔️ Duelli" : t("friendsTitle");

  const tabsBar = document.createElement("div");
  tabsBar.className = "friends-tabs";

  const tabLeaderboardBtn = document.createElement("button");
  tabLeaderboardBtn.type = "button";
  tabLeaderboardBtn.className = "friends-tab-btn";
  tabLeaderboardBtn.textContent = "🏆 Classifica";

  const tabDuelsBtn = document.createElement("button");
  tabDuelsBtn.type = "button";
  tabDuelsBtn.className = "friends-tab-btn";
  tabDuelsBtn.textContent = "⚔️ Duelli";

  const tabFriendsBtn = document.createElement("button");
  tabFriendsBtn.type = "button";
  tabFriendsBtn.className = "friends-tab-btn";
  tabFriendsBtn.textContent = "👥 Amici";

  tabsBar.append(tabLeaderboardBtn, tabDuelsBtn, tabFriendsBtn);

  const leaderboardView = document.createElement("div");
  leaderboardView.className = "friends-tab-panel";
  const leaderboardList = document.createElement("div");
  leaderboardList.className = "leaderboard-list";
  leaderboardView.appendChild(leaderboardList);

  const duelsView = document.createElement("div");
  duelsView.className = "friends-tab-panel";
  const duelsListEl = document.createElement("div");
  duelsListEl.className = "duels-list";
  duelsView.appendChild(duelsListEl);

  const friendsView = document.createElement("div");
  friendsView.className = "friends-tab-panel";

  const searchRow = document.createElement("div");
  searchRow.className = "friend-add-row";
  const searchInput = document.createElement("input");
  searchInput.type = "text";
  searchInput.className = "username-input";
  searchInput.style.textTransform = "none";
  searchInput.style.letterSpacing = "normal";
  searchInput.placeholder = t("searchPlaceholder");
  searchInput.maxLength = 20;

  const searchBtn = document.createElement("button");
  searchBtn.type = "button";
  searchBtn.className = "primary";
  searchBtn.textContent = t("searchBtn");
  searchRow.append(searchInput, searchBtn);

  const feedbackEl = document.createElement("div");
  feedbackEl.className = "form-error";

  const searchSection = document.createElement("div");
  searchSection.className = "friend-section";
  searchSection.style.display = "none";
  const searchTitle = document.createElement("div");
  searchTitle.className = "friend-section-title";
  searchTitle.textContent = t("searchResults");
  const searchList = document.createElement("div");
  searchList.className = "friend-list";
  searchSection.append(searchTitle, searchList);

  const reqSection = document.createElement("div");
  reqSection.className = "friend-section";
  const reqTitle = document.createElement("div");
  reqTitle.className = "friend-section-title";
  reqTitle.textContent = t("requestsReceived");
  const reqList = document.createElement("div");
  reqList.className = "friend-list";
  reqSection.append(reqTitle, reqList);

  const friendsSection = document.createElement("div");
  friendsSection.className = "friend-section";
  const friendsTitle = document.createElement("div");
  friendsTitle.className = "friend-section-title";
  friendsTitle.textContent = t("yourFriends");
  const friendsList = document.createElement("div");
  friendsList.className = "friend-list";
  friendsSection.append(friendsTitle, friendsList);

  friendsView.append(searchRow, feedbackEl, searchSection, reqSection, friendsSection);

  const actions = document.createElement("div");
  actions.className = "modal-actions";
  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.textContent = t("close");

  function closeModal() {
    refreshFriendsModalFn = null;
    hideModal(modalRootEl);
  }

  closeBtn.addEventListener("click", closeModal);
  actions.appendChild(closeBtn);

  function setTab(nextTab) {
    activeTab = nextTab;
    title.textContent =
      activeTab === "duels"
        ? "⚔️ Duelli"
        : activeTab === "leaderboard"
          ? "🏆 Classifica Amici"
          : t("friendsTitle");
    tabLeaderboardBtn.classList.toggle("active", activeTab === "leaderboard");
    tabDuelsBtn.classList.toggle("active", activeTab === "duels");
    tabFriendsBtn.classList.toggle("active", activeTab === "friends");
    leaderboardView.style.display = activeTab === "leaderboard" ? "flex" : "none";
    duelsView.style.display = activeTab === "duels" ? "flex" : "none";
    friendsView.style.display = activeTab === "friends" ? "flex" : "none";
    if (activeTab === "friends") {
      requestAnimationFrame(() => searchInput.focus());
    }
  }

  tabLeaderboardBtn.addEventListener("click", () => setTab("leaderboard"));
  tabDuelsBtn.addEventListener("click", () => setTab("duels"));
  tabFriendsBtn.addEventListener("click", () => setTab("friends"));

  function renderLeaderboard() {
    leaderboardList.innerHTML = "";

    const meEntry = {
      code: playerFriendCode,
      name: playerName,
      avatarId: playerAvatarId,
      nationality: playerNationality,
      level: getLastLevel(),
      totalScore: playerTotalScore,
      isMe: true
    };

    const entries = [
      meEntry,
      ...socialState.friends
        .filter((f) => f.code !== playerFriendCode)
        .map((f) => ({
          code: f.code,
          name: f.name || f.code,
          avatarId: f.avatarId,
          nationality: f.nationality,
          level: Math.max(1, Number(f.level) || 1),
          totalScore: Math.max(0, Math.floor(Number(f.totalScore) || 0)),
          isMe: false
        }))
    ];

    entries.sort((a, b) => {
      if (b.level !== a.level) return b.level - a.level;
      return b.totalScore - a.totalScore;
    });

    entries.forEach((entry, index) => {
      const rank = index + 1;
      const label = rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : `#${rank}`;
      leaderboardList.appendChild(buildLeaderboardRowEl(entry, label));
    });

    if (socialState.friends.length === 0) {
      const hint = document.createElement("div");
      hint.className = "friend-empty";
      hint.textContent = "Aggiungi amici dalla scheda Amici per sfidarli in classifica!";
      leaderboardList.appendChild(hint);
    }
  }

  function renderDuels() {
    duelsListEl.innerHTML = "";
    if (duelsList.length === 0) {
      const empty = document.createElement("div");
      empty.className = "friend-empty";
      empty.textContent = "Nessun duello attivo. Vai su Amici e premi ⚔️ per sfidare qualcuno su 3 tavole (senza aiuti)!";
      duelsListEl.appendChild(empty);
      return;
    }

    for (const duel of duelsList) {
      const opponentCode = (duel.participants || []).find((c) => c !== playerFriendCode);
      const opponent = duel.players?.[opponentCode] || { name: opponentCode || "Avversario" };
      const avatar = getAvatarById(opponent.avatarId);
      const nat = getNationalityByCode(opponent.nationality);
      const myRes = duel.results?.[playerFriendCode];
      const oppRes = duel.results?.[opponentCode];
      const outcome = evaluateDuelOutcome(duel);

      const box = document.createElement("div");
      box.className = "duel-card";

      const top = document.createElement("div");
      top.className = "duel-card-top";

      const info = document.createElement("div");
      info.className = "friend-info";
      info.innerHTML = `<span class="avatar-mini">${avatar.svg}</span><span class="player-flag" title="${nat.label}">${nat.svg}</span><span class="friend-name"></span>`;
      info.querySelector(".friend-name").textContent = `vs ${opponent.name || opponentCode}`;

      const right = document.createElement("div");
      right.className = "friend-row-actions";

      if (!myRes) {
        const playBtn = document.createElement("button");
        playBtn.type = "button";
        playBtn.className = "friend-btn-sm friend-btn-accept";
        playBtn.textContent = "Gioca";
        playBtn.addEventListener("click", () => startDuelSession(duel));
        right.appendChild(playBtn);
      } else if (!outcome) {
        const waitTag = document.createElement("span");
        waitTag.className = "duel-badge wait";
        waitTag.textContent = "In attesa...";
        right.appendChild(waitTag);
      } else {
        const iWon = outcome.winnerCode === playerFriendCode;
        const isDraw = outcome.winnerCode === "draw";
        const resTag = document.createElement("span");
        resTag.className = `duel-badge ${iWon ? "win" : isDraw ? "draw" : "lose"}`;
        resTag.textContent = iWon ? "🏆 Vinto" : isDraw ? "🤝 Pari" : "Perso";
        right.appendChild(resTag);
      }

      top.append(info, right);

      const boardsLine = document.createElement("div");
      boardsLine.className = "duel-boards-line";
      boardsLine.textContent = "3 Tavole casuali · Aiuti bloccati";

      box.append(top, boardsLine);

      if (outcome) {
        const myWins = outcome.roundsWon[playerFriendCode] || 0;
        const oppWins = outcome.roundsWon[opponentCode] || 0;
        const summary = document.createElement("div");
        summary.className = "duel-summary";
        summary.textContent = `Round ${myWins}-${oppWins} · Punti: ${(myRes?.totalScore || 0).toLocaleString("it-IT")} vs ${(oppRes?.totalScore || 0).toLocaleString("it-IT")}`;
        box.appendChild(summary);
      } else if (myRes) {
        const summary = document.createElement("div");
        summary.className = "duel-summary";
        summary.textContent = `Tuo punteggio: ${(myRes.totalScore || 0).toLocaleString("it-IT")} pt`;
        box.appendChild(summary);
      }

      duelsListEl.appendChild(box);
    }
  }

  function renderSearchResults() {
    if (!hasSearched) {
      searchSection.style.display = "none";
      return;
    }
    searchSection.style.display = "flex";
    searchList.innerHTML = "";

    if (lastSearchResults.length === 0) {
      const empty = document.createElement("div");
      empty.className = "friend-empty";
      empty.textContent = t("noPlayerFound");
      searchList.appendChild(empty);
      return;
    }

    const friendCodeSet = new Set(socialState.friends.map((f) => f.code));
    const sentCodeSet = new Set(socialState.sentRequests || []);

    for (const player of lastSearchResults) {
      const avatar = getAvatarById(player.avatarId);
      const nat = getNationalityByCode(player.nationality);
      const row = document.createElement("div");
      row.className = "friend-row";

      const info = document.createElement("div");
      info.className = "friend-info";
      info.innerHTML = `<span class="avatar-mini">${avatar.svg}</span><span class="player-flag" title="${nat.label}">${nat.svg}</span><span class="friend-name"></span>`;
      info.querySelector(".friend-name").textContent = player.name || player.code;

      const rowActions = document.createElement("div");
      rowActions.className = "friend-row-actions";

      const lvl = document.createElement("span");
      lvl.className = "friend-level";
      lvl.textContent = `Liv. ${Math.max(1, Number(player.level) || 1)}`;

      const addPlayerBtn = document.createElement("button");
      addPlayerBtn.type = "button";
      addPlayerBtn.className = "friend-btn-sm friend-btn-accept";

      if (friendCodeSet.has(player.code)) {
        addPlayerBtn.textContent = t("friendOk");
        addPlayerBtn.disabled = true;
      } else if (sentCodeSet.has(player.code)) {
        addPlayerBtn.textContent = t("sent");
        addPlayerBtn.disabled = true;
      } else {
        addPlayerBtn.textContent = t("add");
        addPlayerBtn.addEventListener("click", async () => {
          addPlayerBtn.disabled = true;
          addPlayerBtn.textContent = "...";
          const res = await sendFriendRequest(playerFriendCode, player.code);
          feedbackEl.className = res.ok ? "form-success" : "form-error";
          feedbackEl.textContent = res.message;
          addPlayerBtn.textContent = res.ok ? t("sent") : t("add");
          if (!res.ok) addPlayerBtn.disabled = false;
        });
      }

      rowActions.append(lvl, addPlayerBtn);
      row.append(info, rowActions);
      searchList.appendChild(row);
    }
  }

  function renderLists() {
    const reqCount = socialState.incomingRequests.length;
    const duelCount = getPendingDuelsCount();
    tabDuelsBtn.textContent = duelCount > 0 ? `⚔️ Duelli (${duelCount})` : "⚔️ Duelli";
    tabFriendsBtn.textContent = reqCount > 0 ? `👥 Amici (${reqCount})` : "👥 Amici";

    renderLeaderboard();
    renderDuels();
    renderSearchResults();

    reqList.innerHTML = "";
    if (reqCount === 0) {
      reqSection.style.display = "none";
    } else {
      reqSection.style.display = "flex";
      for (const req of socialState.incomingRequests) {
        const avatar = getAvatarById(req.avatarId);
        const nat = getNationalityByCode(req.nationality);
        const row = document.createElement("div");
        row.className = "friend-row";

        const info = document.createElement("div");
        info.className = "friend-info";
        info.innerHTML = `<span class="avatar-mini">${avatar.svg}</span><span class="player-flag" title="${nat.label}">${nat.svg}</span><span class="friend-name"></span>`;
        info.querySelector(".friend-name").textContent = req.name || req.code;

        const rowActions = document.createElement("div");
        rowActions.className = "friend-row-actions";

        const acceptBtn = document.createElement("button");
        acceptBtn.type = "button";
        acceptBtn.className = "friend-btn-sm friend-btn-accept";
        acceptBtn.textContent = t("accept");
        acceptBtn.addEventListener("click", () => acceptFriendRequest(playerFriendCode, req.code));

        const declineBtn = document.createElement("button");
        declineBtn.type = "button";
        declineBtn.className = "friend-btn-sm friend-btn-danger";
        declineBtn.textContent = "✕";
        declineBtn.addEventListener("click", () => declineFriendRequest(playerFriendCode, req.code));

        rowActions.append(acceptBtn, declineBtn);
        row.append(info, rowActions);
        reqList.appendChild(row);
      }
    }

    friendsList.innerHTML = "";
    if (socialState.friends.length === 0) {
      const empty = document.createElement("div");
      empty.className = "friend-empty";
      empty.textContent = t("noFriendsYet");
      friendsList.appendChild(empty);
    } else {
      for (const friend of socialState.friends) {
        const avatar = getAvatarById(friend.avatarId);
        const nat = getNationalityByCode(friend.nationality);
        const row = document.createElement("div");
        row.className = "friend-row";

        const info = document.createElement("div");
        info.className = "friend-info";
        info.innerHTML = `<span class="avatar-mini">${avatar.svg}</span><span class="player-flag" title="${nat.label}">${nat.svg}</span><span class="friend-name"></span>`;
        info.querySelector(".friend-name").textContent = friend.name || friend.code;

        const rowActions = document.createElement("div");
        rowActions.className = "friend-row-actions";

        const duelBtn = document.createElement("button");
        duelBtn.type = "button";
        duelBtn.className = "friend-btn-sm friend-btn-duel";
        duelBtn.title = "Sfida (3 tavole)";
        duelBtn.textContent = "⚔️";
        duelBtn.addEventListener("click", async () => {
          duelBtn.disabled = true;
          duelBtn.textContent = "...";
          const created = await createDuelChallenge(
            {
              code: playerFriendCode,
              name: playerName,
              avatarId: playerAvatarId,
              nationality: playerNationality
            },
            friend
          );
          if (created) {
            startDuelSession(created);
          } else {
            duelBtn.disabled = false;
            duelBtn.textContent = "⚔️";
          }
        });

        const remBtn = document.createElement("button");
        remBtn.type = "button";
        remBtn.className = "friend-btn-sm friend-btn-danger";
        remBtn.title = t("close");
        remBtn.textContent = "✕";
        remBtn.addEventListener("click", () => removeFriend(playerFriendCode, friend.code));

        rowActions.append(duelBtn, remBtn);
        row.append(info, rowActions);
        friendsList.appendChild(row);
      }
    }
  }

  async function handleSearch() {
    const val = searchInput.value.trim();
    if (!val) return;
    searchBtn.disabled = true;
    feedbackEl.className = "form-error";
    feedbackEl.textContent = "";
    lastSearchResults = await searchPlayersByName(playerFriendCode, val);
    hasSearched = true;
    searchBtn.disabled = false;
    renderSearchResults();
  }

  searchBtn.addEventListener("click", handleSearch);
  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") handleSearch();
  });

  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeModal();
  });

  refreshFriendsModalFn = renderLists;
  card.append(title, tabsBar, leaderboardView, duelsView, friendsView, actions);
  backdrop.appendChild(card);
  modalRootEl.appendChild(backdrop);
  setTab(activeTab);
  renderLists();

  fetchSocialSnapshot(playerFriendCode).then((fresh) => {
    socialState = fresh;
    syncFriendsBadgeUI();
    if (refreshFriendsModalFn === renderLists) {
      renderLists();
    }
  });
}

function getLocalDateKey(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getDailyRewardState() {
  const today = getLocalDateKey(0);
  const yesterday = getLocalDateKey(-1);
  let saved = { lastClaimDate: "", streak: 0 };

  try {
    const raw = localStorage.getItem(DAILY_REWARD_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        saved = {
          lastClaimDate: String(parsed.lastClaimDate || ""),
          streak: Math.max(0, Math.min(7, Number(parsed.streak) || 0))
        };
      }
    }
  } catch {}

  const claimedToday = saved.lastClaimDate === today;
  let currentStreak = saved.streak;

  if (!claimedToday && saved.lastClaimDate !== yesterday) {
    currentStreak = 0;
  } else if (!claimedToday && saved.lastClaimDate === yesterday && currentStreak >= 7) {
    currentStreak = 0;
  }

  const nextDay = claimedToday ? currentStreak : Math.min(7, currentStreak + 1);
  return { today, claimedToday, currentStreak, nextDay };
}

function saveDailyRewardState(lastClaimDate, streak) {
  try {
    localStorage.setItem(
      DAILY_REWARD_STORAGE_KEY,
      JSON.stringify({ lastClaimDate, streak })
    );
  } catch {}
}

function syncDailyBadgeUI() {
  if (!homeDailyDotEl) return;
  const info = getDailyRewardState();
  homeDailyDotEl.hidden = info.claimedToday;
}

function openDailyRewardsModal() {
  hideModal(modalRootEl);

  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";

  const card = document.createElement("div");
  card.className = "modal-card";

  const header = document.createElement("div");
  header.className = "daily-header";

  const titleWrap = document.createElement("div");
  const title = document.createElement("h2");
  title.className = "daily-title";
  title.textContent = t("dailyTitle");
  const sub = document.createElement("p");
  sub.className = "daily-sub";
  sub.textContent = t("dailySub");
  titleWrap.append(title, sub);

  const streakBadge = document.createElement("span");
  streakBadge.className = "daily-streak-badge";
  header.append(titleWrap, streakBadge);

  const grid = document.createElement("div");
  grid.className = "daily-grid";

  const claimBtn = document.createElement("button");
  claimBtn.type = "button";
  claimBtn.className = "daily-claim-btn";

  const actions = document.createElement("div");
  actions.className = "modal-actions";
  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.textContent = t("close");
  closeBtn.addEventListener("click", () => hideModal(modalRootEl));
  actions.appendChild(closeBtn);

  function refresh() {
    const info = getDailyRewardState();
    streakBadge.textContent = `${info.currentStreak} / 7`;
    grid.innerHTML = "";

    for (const item of DAILY_REWARDS) {
      const cell = document.createElement("div");
      cell.className = "daily-day";
      if (item.grand) cell.classList.add("grand");

      const isClaimed = item.day <= info.currentStreak;
      const isToday = !info.claimedToday && item.day === info.nextDay;

      if (isClaimed) cell.classList.add("claimed");
      if (isToday) cell.classList.add("today");

      const rewardText = item.grand ? t("grandPrizeLabel") : item.label;

      if (item.grand) {
        const left = document.createElement("div");
        const num = document.createElement("div");
        num.className = "daily-day-num";
        num.textContent = t("day", { n: 7 });
        const rew = document.createElement("div");
        rew.className = "daily-day-reward";
        rew.textContent = rewardText;
        left.append(num, rew);

        const right = document.createElement("div");
        right.className = "daily-day-icon";
        right.textContent = isClaimed ? "✅" : item.icon;
        cell.append(left, right);
      } else {
        const num = document.createElement("div");
        num.className = "daily-day-num";
        num.textContent = t("day", { n: item.day });

        const icon = document.createElement("div");
        icon.className = "daily-day-icon";
        icon.textContent = item.icon;

        const rew = document.createElement("div");
        rew.className = "daily-day-reward";
        rew.textContent = rewardText;

        cell.append(num, icon, rew);

        if (isClaimed) {
          const status = document.createElement("div");
          status.className = "daily-day-status";
          status.textContent = t("claimed");
          cell.appendChild(status);
        }
      }

      grid.appendChild(cell);
    }

    if (info.claimedToday) {
      claimBtn.disabled = true;
      claimBtn.textContent = t("claimedTodayBtn");
    } else {
      const todayReward = DAILY_REWARDS[info.nextDay - 1];
      claimBtn.disabled = false;
      claimBtn.textContent = todayReward.grand
        ? t("claimGrandBtn")
        : t("claimBtn", { n: info.nextDay, r: todayReward.label });
    }

    syncDailyBadgeUI();
  }

  claimBtn.addEventListener("click", () => {
    const info = getDailyRewardState();
    if (info.claimedToday) return;
    const rewardItem = DAILY_REWARDS[info.nextDay - 1];
    if (!rewardItem) return;

    for (const [power, amount] of Object.entries(rewardItem.rewards)) {
      addCharges(power, amount);
    }
    saveDailyRewardState(info.today, info.nextDay);
    spawnRewardFlyby(rewardItem.flyby);
    refresh();
  });

  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) hideModal(modalRootEl);
  });

  card.append(header, grid, claimBtn, actions);
  backdrop.appendChild(card);
  modalRootEl.appendChild(backdrop);
  refresh();
}

function openProfileModal(onSaved = null, requiredForPlay = false) {
  hideModal(modalRootEl);

  let selectedAvatarId = playerAvatarId;

  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";

  const card = document.createElement("div");
  card.className = "modal-card";

  const title = document.createElement("h2");
  title.className = "modal-title";
  title.textContent = t("profileTitle");

  const msg = document.createElement("p");
  msg.className = "modal-message";
  msg.textContent = t("profileMsg");

  const input = document.createElement("input");
  input.type = "text";
  input.className = "username-input";
  input.placeholder = t("namePlaceholder");
  input.maxLength = 20;
  input.value = playerName;

  const errorEl = document.createElement("div");
  errorEl.className = "form-error";

  const avatarGrid = document.createElement("div");
  avatarGrid.className = "avatar-grid";

  const optionEls = ANIMAL_AVATARS.map((animal) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "avatar-option";
    if (animal.id === selectedAvatarId) btn.classList.add("selected");

    const pic = document.createElement("span");
    pic.className = "avatar-option-pic";
    pic.innerHTML = animal.svg;

    const lbl = document.createElement("span");
    lbl.className = "avatar-option-name";
    lbl.textContent = animal.name;

    btn.append(pic, lbl);
    btn.addEventListener("click", () => {
      selectedAvatarId = animal.id;
      for (const el of optionEls) el.classList.remove("selected");
      btn.classList.add("selected");
    });

    avatarGrid.appendChild(btn);
    return btn;
  });

  const framePicker = document.createElement("div");
  framePicker.className = "frame-picker";
  const frameTitle = document.createElement("div");
  frameTitle.className = "frame-picker-title";
  frameTitle.textContent = "Cornici Profilo (Minigiochi)";
  const frameRow = document.createElement("div");
  frameRow.className = "frame-picker-row";

  const frameChips = PROFILE_FRAMES.map((frame) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "frame-chip";
    const isUnlocked = unlockedFrames.includes(frame.id);
    chip.textContent = isUnlocked ? frame.label : `🔒 ${frame.label}`;
    chip.disabled = !isUnlocked;
    if (frame.id === selectedFrameId) chip.classList.add("selected");
    chip.addEventListener("click", () => {
      if (!isUnlocked) return;
      setSelectedFrame(frame.id);
      for (const c of frameChips) c.classList.remove("selected");
      chip.classList.add("selected");
    });
    frameRow.appendChild(chip);
    return chip;
  });

  framePicker.append(frameTitle, frameRow);

  const actions = document.createElement("div");
  actions.className = "modal-actions";

  if (!requiredForPlay) {
    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.textContent = t("close");
    cancelBtn.addEventListener("click", () => hideModal(modalRootEl));
    actions.appendChild(cancelBtn);
  }

  const saveBtn = document.createElement("button");
  saveBtn.type = "button";
  saveBtn.className = "primary";
  saveBtn.textContent = requiredForPlay ? t("saveAndContinue") : t("saveProfile");

  function submit() {
    const val = input.value.trim();
    if (!val) {
      input.classList.add("invalid");
      errorEl.textContent = t("nameRequired");
      input.focus();
      return;
    }
    savePlayerProfile(val, selectedAvatarId);
    hideModal(modalRootEl);
    if (typeof onSaved === "function") onSaved();
  }

  input.addEventListener("input", () => {
    input.classList.remove("invalid");
    errorEl.textContent = "";
  });

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") submit();
  });

  saveBtn.addEventListener("click", submit);

  if (!requiredForPlay) {
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) hideModal(modalRootEl);
    });
  }

  actions.appendChild(saveBtn);
  card.append(title, msg, input, errorEl, avatarGrid, framePicker, actions);
  backdrop.appendChild(card);
  modalRootEl.appendChild(backdrop);

  requestAnimationFrame(() => input.focus());
}

function enterGameFromHome() {
  if (!playerName) {
    openProfileModal(() => enterGameFromHome(), true);
    return;
  }

  const saved = readPausedSession();
  const canResume = Boolean(state && isPausedByBackground && saved && Date.now() - saved.pausedAtMs <= PAUSE_TIMEOUT_MS);

  if (homeScreenEl) {
    homeScreenEl.classList.add("hidden");
  }

  if (canResume) {
    isPausedByBackground = false;
    clearSavedSessionPause();
    syncHomeLevelInfo();
    resumeTimer();
    syncUI("ok");
    return;
  }

  clearSavedSessionPause();
  isPausedByBackground = false;
  loadLevel(getLastLevel(), false);
  setTimeout(() => startTour(false), 300);
}

function initHomeScreen() {
  syncHomeLevelInfo();

  applyTranslations();
  syncPlayerProfileUI();
  syncDailyBadgeUI();
  syncFriendsBadgeUI();
  syncMinigamesBadgeUI();
  pushProfileToCloud(getLastLevel());

  subscribeToSocial(playerFriendCode, (nextSocial) => {
    socialState = nextSocial;
    syncFriendsBadgeUI();
    if (typeof refreshFriendsModalFn === "function") {
      refreshFriendsModalFn();
    }
  });

  subscribeToDuels(playerFriendCode, (nextDuels) => {
    duelsList = nextDuels;
    syncFriendsBadgeUI();
    if (typeof refreshFriendsModalFn === "function") {
      refreshFriendsModalFn();
    }
  });

  if (btnHomeProfileEl) {
    btnHomeProfileEl.addEventListener("click", () => openProfileModal(null, false));
  }
  if (btnHomeFriendsEl) {
    btnHomeFriendsEl.addEventListener("click", () => openFriendsModal("friends"));
  }
  if (btnHomeDuelsEl) {
    btnHomeDuelsEl.addEventListener("click", () => openFriendsModal("duels"));
  }
  if (btnHomeLeaderboardEl) {
    btnHomeLeaderboardEl.addEventListener("click", () => openLeaderboardModal("global"));
  }
  if (btnHomeMinigamesEl) {
    btnHomeMinigamesEl.addEventListener("click", () => {
      openMinigamesHub(modalRootEl, {
        onWinSpecial: handleMinigameWin,
        onConsolation: handleMinigameConsolation,
        onUpdateBadge: syncMinigamesBadgeUI
      });
    });
  }
  if (btnHomeDailyEl) {
    btnHomeDailyEl.addEventListener("click", () => openDailyRewardsModal());
  }
  if (btnHomePlayEl) {
    btnHomePlayEl.addEventListener("click", enterGameFromHome);
  }
  if (btnMenuEl) {
    btnMenuEl.addEventListener("click", returnToMainMenu);
  }
}

function closeTour(markDone = true) {
  if (markDone) {
    try {
      localStorage.setItem(TUTORIAL_STORAGE_KEY, "1");
    } catch {}
  }
  if (tourState) {
    clearTimeout(tourState.advanceTimer);
    tourState.spotlight.remove();
    tourState.card.remove();
    tourState = null;
    hintIds = [];
    clearHintRings();
    if (state) syncUI("ok");
  }
}

function positionTourTarget(target) {
  if (!tourState || !target) return;
  const pad = 6;
  const rect = target.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  const top = Math.max(4, Math.min(vh - 20, rect.top - pad));
  const left = Math.max(4, Math.min(vw - 20, rect.left - pad));
  const width = Math.max(24, Math.min(vw - left - 4, rect.width + pad * 2));
  const height = Math.max(24, Math.min(vh - top - 4, rect.height + pad * 2));

  tourState.spotlight.style.top = `${Math.round(top)}px`;
  tourState.spotlight.style.left = `${Math.round(left)}px`;
  tourState.spotlight.style.width = `${Math.round(width)}px`;
  tourState.spotlight.style.height = `${Math.round(height)}px`;

  const cardRect = tourState.card.getBoundingClientRect();
  const cardH = cardRect.height || 140;
  const cardW = cardRect.width || Math.min(340, vw - 20);
  const spaceAbove = top - 10;
  const spaceBelow = vh - (top + height) - 10;

  let cardTop;
  if (spaceBelow >= cardH + 10) {
    cardTop = top + height + 10;
  } else if (spaceAbove >= cardH + 10) {
    cardTop = top - cardH - 10;
  } else if (spaceBelow >= spaceAbove) {
    cardTop = Math.max(10, vh - cardH - 12);
  } else {
    cardTop = 10;
  }

  let cardLeft = left + width / 2 - cardW / 2;
  cardLeft = Math.max(10, Math.min(vw - cardW - 10, cardLeft));
  cardTop = Math.max(10, Math.min(vh - cardH - 10, cardTop));

  tourState.card.style.top = `${Math.round(cardTop)}px`;
  tourState.card.style.left = `${Math.round(cardLeft)}px`;
}

function startTour(force = false) {
  if (!force) {
    try {
      if (localStorage.getItem(TUTORIAL_STORAGE_KEY) === "1") return;
    } catch {}
  }

  closeTour(false);

  const moves = state ? findValidMoves(state) : [];
  const boardPair = moves.find(([a, b]) => a.state === "board" && b.state === "board") || null;

  const spotlight = document.createElement("div");
  spotlight.className = "tour-spotlight";

  const card = document.createElement("div");
  card.className = "tour-card";

  const tagEl = document.createElement("div");
  tagEl.className = "tour-step-tag";

  const titleEl = document.createElement("h3");
  titleEl.className = "tour-title";

  const textEl = document.createElement("p");
  textEl.className = "tour-text";
  textEl.style.whiteSpace = "pre-line";

  const footer = document.createElement("div");
  footer.className = "tour-footer";

  const skipBtn = document.createElement("button");
  skipBtn.type = "button";
  skipBtn.className = "tour-skip";
  skipBtn.textContent = t("skip");
  skipBtn.addEventListener("click", () => closeTour(true));

  const nav = document.createElement("div");
  nav.className = "tour-nav";

  const prevBtn = document.createElement("button");
  prevBtn.type = "button";
  prevBtn.textContent = t("back");

  const nextBtn = document.createElement("button");
  nextBtn.type = "button";
  nextBtn.className = "tour-next";

  nav.append(prevBtn, nextBtn);
  footer.append(skipBtn, nav);
  card.append(tagEl, titleEl, textEl, footer);

  document.body.append(spotlight, card);

  tourState = {
    stepIndex: 0,
    pair: boardPair,
    expectedTileId: null,
    advanceTimer: null,
    spotlight,
    card,
    renderStep: null
  };

  function renderStep() {
    if (!tourState) return;
    const step = TOUR_STEPS[tourState.stepIndex];
    const isGuided = Boolean(step.interactive && tourState.pair && tourState.pair[step.tileIndex]);

    tagEl.textContent = t("tourTag", { i: tourState.stepIndex + 1, n: TOUR_STEPS.length });
    titleEl.textContent = t(step.titleKey);
    textEl.textContent = t(step.textKey);

    if (isGuided) {
      const targetTile = tourState.pair[step.tileIndex];
      tourState.expectedTileId = targetTile.id;
      hintIds = [targetTile.id];
      syncUI("ok");
      prevBtn.style.display = "none";
      nextBtn.style.display = "none";
      requestAnimationFrame(() => {
        const tileEl = boardEl.querySelector(".tile.hint") || boardEl;
        positionTourTarget(tileEl);
      });
    } else {
      tourState.expectedTileId = null;
      if (hintIds.length > 0) {
        hintIds = [];
        syncUI("ok");
      }
      prevBtn.style.display = tourState.stepIndex > 2 ? "" : "none";
      nextBtn.style.display = "";
      nextBtn.textContent = tourState.stepIndex === TOUR_STEPS.length - 1 ? t("start") : t("next");
      requestAnimationFrame(() => {
        const el = document.querySelector(step.selector);
        positionTourTarget(el);
      });
    }
  }

  tourState.renderStep = renderStep;

  prevBtn.addEventListener("click", () => {
    if (tourState && tourState.stepIndex > 2) {
      tourState.stepIndex -= 1;
      renderStep();
    }
  });

  nextBtn.addEventListener("click", () => {
    if (!tourState) return;
    if (tourState.stepIndex < TOUR_STEPS.length - 1) {
      tourState.stepIndex += 1;
      renderStep();
    } else {
      closeTour(true);
    }
  });

  renderStep();
}

function runSplashScreen(onDone) {
  if (!splashEl || !splashFillEl || !splashPctEl) {
    if (typeof onDone === "function") onDone();
    return;
  }
  const start = performance.now();

  function step(now) {
    const tProgress = Math.min(1, (now - start) / SPLASH_DURATION_MS);
    const eased = 1 - Math.pow(1 - tProgress, 3);
    const pct = Math.round(eased * 100);

    splashFillEl.style.width = `${pct}%`;
    splashPctEl.textContent = `${pct}%`;

    if (tProgress < 1) {
      requestAnimationFrame(step);
    } else {
      setTimeout(() => {
        splashEl.classList.add("hidden");
        setTimeout(() => {
          splashEl.remove();
          resumeOrExpirePausedMatch();
          if (typeof onDone === "function") onDone();
        }, 300);
      }, 100);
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

function resumeTimer() {
  clearInterval(timerId);
  timerEl.textContent = formatTime(timerSeconds);
  timerId = setInterval(() => {
    timerSeconds += 1;
    timerEl.textContent = formatTime(timerSeconds);
  }, 1000);
}

function startTimer() {
  timerSeconds = 0;
  resumeTimer();
}

function bumpScore() {
  scoreEl.classList.remove("bump");
  void scoreEl.offsetWidth;
  scoreEl.classList.add("bump");
  clearTimeout(scoreBumpTimeoutId);
  scoreBumpTimeoutId = setTimeout(() => {
    scoreEl.classList.remove("bump");
  }, 140);
}

function syncChargesUI() {
  const lockedByDuel = Boolean(activeDuel);
  badgeHintEl.textContent = lockedByDuel ? "🔒" : String(charges.hint);
  badgeUndoEl.textContent = lockedByDuel ? "🔒" : String(charges.undo);
  badgeShuffleEl.textContent = lockedByDuel ? "🔒" : String(charges.shuffle);
  if (badgeMagicEl) badgeMagicEl.textContent = lockedByDuel ? "🔒" : String(magicCharges);

  btnHintEl.disabled = lockedByDuel || charges.hint <= 0;
  btnUndoEl.disabled = lockedByDuel || charges.undo <= 0;
  btnShuffleEl.disabled = lockedByDuel || charges.shuffle <= 0;
  if (btnMagicEl) btnMagicEl.disabled = lockedByDuel || magicCharges <= 0;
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

  const catLabel = translateCategory(pairInfo.categoryLabel);
  const praise = PRAISE_WORDS[Math.floor(Math.random() * PRAISE_WORDS.length)];

  const label =
    (bonus.count || 0) > 0
      ? magnetPairs > 0
        ? t("magnetCombo", { n: magnetPairs, pts: gained })
        : t("bonusPoints", { pts: bonusPoints })
      : comboStreak >= 3
        ? t("combo3", { n: comboStreak, cat: catLabel, pts: gained })
        : comboStreak === 2
          ? t("combo2", { cat: catLabel, pts: gained })
          : t("matchSingle", { cat: catLabel, praise, pts: gained });

  spawnMatchCallout(trayEl, label);
}

function syncUI(status = "ok") {
  renderTray(trayEl, state, hintIds);
  const { activeCount, movesCount } = renderBoard(boardEl, state, hintIds, handleTileSelect);

  const removedCount = Math.max(0, totalLevelTiles - (activeCount + state.tray.length));
  const pct = Math.min(100, Math.round((removedCount / totalLevelTiles) * 100));

  scoreEl.textContent = String(levelScore);
  progressFillEl.style.height = `${pct}%`;
  progressFillEl.style.setProperty("--progress-pct", `${pct}%`);
  updateProgressTicks(pct);
  tilesLeftEl.textContent = String(activeCount + state.tray.length);
  movesLeftEl.textContent = String(movesCount);

  syncChargesUI();

  if (activeDuel && (status === "completed" || status === "tray_full" || status === "no_moves")) {
    finishDuelRound(status === "completed");
    return;
  }

  if (status === "completed") {
    clearInterval(timerId);
    timerId = null;
    clearSavedSessionPause();
    clearHintRings();

    const baseScore = levelScore;
    const timeBonus = calculateTimeBonus(totalLevelTiles, timerSeconds);
    const finalScore = baseScore + timeBonus;
    levelScore = finalScore;
    addTotalScore(finalScore);

    const rewardPower = grantCompletionReward();
    const rewardLabel = t(rewardPower) || POWER_LABELS[rewardPower] || rewardPower;

    saveLevelCompletion(state.level, {
      timeSeconds: timerSeconds,
      hintsUsed: state.hintsUsed,
      shufflesUsed: state.shufflesUsed
    });

    const nextLevel = Math.min(TOTAL_LEVELS, state.level + 1);
    const syncPromise = pushProfileToCloud(nextLevel);
    const timeMsg = `Tempo: ${formatTime(timerSeconds)} · Bonus velocità: +${timeBonus} pt`;

    animateVictoryDrainAndScore(baseScore, finalScore, () => {
      showModal(modalRootEl, {
        variant: "victory",
        badgeText: t("completed"),
        title: playerName ? t("victoryTitleNamed", { name: playerName }) : t("victoryTitle"),
        message: `${timeMsg} · ${t("rewardUnlocked", { r: rewardLabel })}`,
        scoreCounter: {
          label: t("scoreLabel"),
          value: finalScore
        },
        actions: [
          { label: `${t("level")} ${nextLevel}`, primary: true, onClick: () => loadLevel(nextLevel, true) }
        ]
      });

      attachGlobalLeaderboardToVictoryModal(syncPromise, nextLevel);
    });
  } else if (status === "tray_full") {
    clearInterval(timerId);
    timerId = null;
    clearSavedSessionPause();
    clearHintRings();

    showModal(modalRootEl, {
      title: t("noMovesTitle"),
      message: t("trayFullMsg"),
      actions: [
        { label: t("retry"), primary: true, onClick: () => loadLevel(state.level, false) }
      ]
    });
  } else if (status === "no_moves") {
    clearInterval(timerId);
    timerId = null;
    clearSavedSessionPause();
    clearHintRings();

    showModal(modalRootEl, {
      title: t("noMovesTitle"),
      message: t("noMovesMsg"),
      actions: [
        { label: t("retry"), primary: true, onClick: () => loadLevel(state.level, false) }
      ]
    });
  }
}

function handleTileSelect(tileId) {
  if (!state || state.isResolvingMatch) return;
  if (tourState && tourState.expectedTileId && tileId !== tourState.expectedTileId) {
    return;
  }

  const matchedTourMove = Boolean(tourState && tourState.expectedTileId === tileId);
  hintIds = [];
  clearHintRings();
  const result = selectTile(state, tileId);

  if (result.status === "matching") {
    triggerMatchPraise(result.pair, result.bonus);
    syncUI("ok");
    if (Array.isArray(result.magnetIds) && result.magnetIds.length > 0) {
      spawnMagnetEffect(boardEl, trayEl, result.magnetIds, state.tiles);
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
    }, MATCH_FADE_MS + 400);

    if (matchedTourMove && tourState) {
      tourState.expectedTileId = null;
      tourState.advanceTimer = setTimeout(() => {
        if (!tourState) return;
        tourState.stepIndex = 2;
        tourState.renderStep();
      }, MATCH_FADE_MS + 80);
    }
    return;
  }

  syncUI(result.status);

  if (matchedTourMove && tourState && tourState.stepIndex === 0) {
    tourState.stepIndex = 1;
    tourState.renderStep();
  }
}

function handleMagicBolt() {
  if (activeDuel || !state || state.isResolvingMatch || magicCharges <= 0) return;
  const moves = findValidMoves(state);
  if (moves.length === 0) return;

  const pickedIds = new Set();
  const pickedPairs = [];
  for (const [a, b] of moves) {
    if (pickedIds.has(a.id) || pickedIds.has(b.id)) continue;
    pickedIds.add(a.id);
    pickedIds.add(b.id);
    pickedPairs.push([a, b]);
    if (pickedPairs.length >= 2) break;
  }

  if (pickedPairs.length === 0) return;

  magicCharges -= 1;
  try {
    localStorage.setItem(MAGIC_CHARGE_STORAGE_KEY, String(magicCharges));
  } catch {}

  const hitIds = Array.from(pickedIds);
  spawnMagnetEffect(boardEl, trayEl, hitIds);

  for (const [a, b] of pickedPairs) {
    a.state = "matched";
    b.state = "matched";
  }
  state.tray = state.tray.filter((tItem) => !pickedIds.has(tItem.id));

  const gained = pickedPairs.length * 180;
  levelScore += gained;
  bumpScore();
  spawnMatchCallout(trayEl, `⚡ Fulmine del Drago! +${gained}`);

  const allCleared = state.tiles.every((tItem) => tItem.state === "matched");
  if (allCleared) {
    syncUI("completed");
  } else {
    const remainingMoves = findValidMoves(state).length;
    syncUI(remainingMoves === 0 ? "no_moves" : "ok");
  }
}

function handleShuffle() {
  if (activeDuel || !state || state.isResolvingMatch || charges.shuffle <= 0) return;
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
  activeDuel = null;
  cancelAnimationFrame(drainRafId);
  if (levelInputEl) levelInputEl.disabled = false;
  closeTour(false);
  clearTimeout(matchTimeoutId);
  clearTimeout(matchWatchdogId);
  clearTimeout(shuffleTimeoutId);
  clearHintRings();
  clearSavedSessionPause();
  isPausedByBackground = false;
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
  pushProfileToCloud(state.level);

  levelInputEl.value = String(state.level);
  if (badgeEl) {
    badgeEl.hidden = true;
    badgeEl.textContent = "";
  }

  startTimer();
  syncUI("ok");
}

function initPwaInstall() {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }

  const INSTALL_SEEN_KEY = "mahjong_arena_install_prompt_seen";
  const bannerEl = document.getElementById("pwa-install-banner");
  const descEl = document.getElementById("pwa-install-desc");
  const installBtn = document.getElementById("btn-pwa-install");
  const closeBtn = document.getElementById("btn-pwa-close");
  if (!bannerEl || !installBtn || !closeBtn) return;

  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

  let alreadySeen = false;
  try {
    alreadySeen = localStorage.getItem(INSTALL_SEEN_KEY) === "1";
  } catch {}

  if (isStandalone || alreadySeen) return;

  let deferredPrompt = null;
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const isAndroid = /android/i.test(navigator.userAgent);

  function dismissBanner() {
    bannerEl.hidden = true;
    try {
      localStorage.setItem(INSTALL_SEEN_KEY, "1");
    } catch {}
  }

  closeBtn.addEventListener("click", dismissBanner);

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    bannerEl.hidden = false;
  });

  installBtn.addEventListener("click", async () => {
    if (!deferredPrompt) {
      dismissBanner();
      return;
    }
    deferredPrompt.prompt();
    try {
      await deferredPrompt.userChoice;
    } catch {}
    deferredPrompt = null;
    dismissBanner();
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    dismissBanner();
  });

  if (isIos) {
    if (descEl) {
      descEl.textContent = t("pwaIos");
    }
    installBtn.textContent = t("pwaGotIt");
    setTimeout(() => {
      if (!isStandalone) bannerEl.hidden = false;
    }, SPLASH_DURATION_MS + 650);
  } else if (isAndroid) {
    setTimeout(() => {
      if (isStandalone || !bannerEl.hidden) return;
      if (descEl) {
        descEl.textContent = t("pwaAndroid");
      }
      installBtn.textContent = t("pwaGotIt");
      bannerEl.hidden = false;
    }, SPLASH_DURATION_MS + 1200);
  }
}

window.addEventListener("resize", () => {
  clearHintRings();
  if (state) refitBoard(boardEl);
  if (tourState && tourState.renderStep) {
    tourState.renderStep();
  }
});

if (levelInputEl) {
  levelInputEl.addEventListener("change", () => {
    if (activeDuel) return;
    loadLevel(levelInputEl.value, false);
    levelInputEl.blur();
  });
  levelInputEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !activeDuel) {
      loadLevel(levelInputEl.value, false);
      levelInputEl.blur();
    }
  });
}

if (btnHelpEl) {
  btnHelpEl.addEventListener("click", () => startTour(true));
}
if (playerNameBtnEl) {
  playerNameBtnEl.addEventListener("click", () => openProfileModal(null, false));
}

btnUndoEl.addEventListener("click", () => {
  if (activeDuel || !state || state.isResolvingMatch || charges.undo <= 0) return;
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

if (btnMagicEl) {
  btnMagicEl.addEventListener("click", handleMagicBolt);
}

btnHintEl.addEventListener("click", () => {
  if (activeDuel || !state || state.isResolvingMatch || charges.hint <= 0) return;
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

initSessionPauseLifecycle();
initPwaInstall();
initProgressTicks();
initHomeScreen();
runSplashScreen();