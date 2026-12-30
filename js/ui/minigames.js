import { createTileArt } from "./tileArt.js";

const MINIGAME_STORAGE_KEY = "mahjong_arena_minigames_daily";

const BLITZ_SYMBOLS = ["🀀", "🀄", "🀅", "🀇", "🀐", "🀙"];
const HUNT_DRAGON_SYMBOL = "🀄";
const HUNT_DECOYS = ["🀀", "🀁", "🀂", "🀃", "🀇", "🀐", "🀙", "🀆", "🀅"];

function getTodayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function readDailyPlays() {
  const today = getTodayKey();
  try {
    const raw = localStorage.getItem(MINIGAME_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.date === today) {
        return { date: today, blitz: Boolean(parsed.blitz), hunt: Boolean(parsed.hunt) };
      }
    }
  } catch {}
  return { date: today, blitz: false, hunt: false };
}

function markPlayed(gameKey) {
  const state = readDailyPlays();
  state[gameKey] = true;
  try {
    localStorage.setItem(MINIGAME_STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

export function getAvailableMinigamesCount() {
  const plays = readDailyPlays();
  return (plays.blitz ? 0 : 1) + (plays.hunt ? 0 : 1);
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function openMinigamesHub(modalRootEl, { onWinSpecial, onConsolation, onUpdateBadge }) {
  modalRootEl.innerHTML = "";

  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";

  const card = document.createElement("div");
  card.className = "modal-card";

  let blitzTimerId = null;

  function closeAll() {
    clearInterval(blitzTimerId);
    modalRootEl.innerHTML = "";
    if (typeof onUpdateBadge === "function") onUpdateBadge();
  }

  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeAll();
  });

  function renderHub() {
    clearInterval(blitzTimerId);
    card.innerHTML = "";
    const plays = readDailyPlays();

    const title = document.createElement("h2");
    title.className = "modal-title";
    title.textContent = "🎮 Minigiochi";

    const sub = document.createElement("p");
    sub.className = "modal-message";
    sub.textContent = "1 tentativo al giorno per gioco. Vinci ⚡ Fulmine del Drago o Cornici Profilo!";

    const list = document.createElement("div");
    list.className = "mg-hub-list";

    const blitzCard = document.createElement("div");
    blitzCard.className = "mg-game-card";
    blitzCard.innerHTML = `
      <div class="mg-game-info">
        <div class="mg-game-title">⚡ Tavola Blitz 20s</div>
        <div class="mg-game-desc">Elimina 6 coppie in 20 secondi netti!</div>
      </div>
    `;
    const blitzBtn = document.createElement("button");
    blitzBtn.type = "button";
    blitzBtn.className = "friend-btn-sm friend-btn-accept";
    blitzBtn.textContent = plays.blitz ? "Fatto oggi" : "Gioca";
    blitzBtn.disabled = plays.blitz;
    blitzBtn.addEventListener("click", () => startBlitzGame());
    blitzCard.appendChild(blitzBtn);

    const huntCard = document.createElement("div");
    huntCard.className = "mg-game-card";
    huntCard.innerHTML = `
      <div class="mg-game-info">
        <div class="mg-game-title">🀄 Caccia al Drago d'Oro</div>
        <div class="mg-game-desc">Trova i 2 Draghi d'Oro su 9 tessere in 3 mosse!</div>
      </div>
    `;
    const huntBtn = document.createElement("button");
    huntBtn.type = "button";
    huntBtn.className = "friend-btn-sm friend-btn-accept";
    huntBtn.textContent = plays.hunt ? "Fatto oggi" : "Gioca";
    huntBtn.disabled = plays.hunt;
    huntBtn.addEventListener("click", () => startDragonHuntGame());
    huntCard.appendChild(huntBtn);

    list.append(blitzCard, huntCard);

    const actions = document.createElement("div");
    actions.className = "modal-actions";
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.textContent = "Chiudi";
    closeBtn.addEventListener("click", closeAll);
    actions.appendChild(closeBtn);

    card.append(title, sub, list, actions);
  }

  function renderResult(won, titleText, descText) {
    clearInterval(blitzTimerId);
    card.innerHTML = "";
    if (typeof onUpdateBadge === "function") onUpdateBadge();

    const badge = document.createElement("div");
    badge.className = "modal-badge";
    badge.textContent = won ? "🏆 Premio Speciale" : "Minigioco Terminato";

    const title = document.createElement("h2");
    title.className = "modal-title";
    title.textContent = titleText;

    const msg = document.createElement("p");
    msg.className = "modal-message";
    msg.textContent = descText;

    const actions = document.createElement("div");
    actions.className = "modal-actions";
    const backBtn = document.createElement("button");
    backBtn.type = "button";
    backBtn.className = "primary";
    backBtn.textContent = "Torna ai Minigiochi";
    backBtn.addEventListener("click", renderHub);
    actions.appendChild(backBtn);

    card.append(badge, title, msg, actions);
  }

  function startBlitzGame() {
    markPlayed("blitz");
    card.innerHTML = "";

    let timeLeft = 20.0;
    let firstIdx = null;
    let matchedCount = 0;
    let finished = false;

    const deck = shuffleArray([...BLITZ_SYMBOLS, ...BLITZ_SYMBOLS]);
    const matched = new Array(deck.length).fill(false);

    const header = document.createElement("div");
    header.className = "mg-play-header";
    const title = document.createElement("strong");
    title.textContent = "⚡ Tavola Blitz";
    const timerBadge = document.createElement("span");
    timerBadge.className = "mg-timer-badge";
    timerBadge.textContent = "20.0s";
    header.append(title, timerBadge);

    const grid = document.createElement("div");
    grid.className = "mg-blitz-grid";

    const tileBtns = deck.map((sym, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mg-blitz-tile";
      btn.appendChild(createTileArt(sym, 0, false, 1));

      btn.addEventListener("click", () => {
        if (finished || matched[idx] || idx === firstIdx) return;

        if (firstIdx === null) {
          firstIdx = idx;
          btn.classList.add("selected");
          return;
        }

        const prevIdx = firstIdx;
        firstIdx = null;
        tileBtns[prevIdx].classList.remove("selected");

        if (deck[prevIdx] === deck[idx]) {
          matched[prevIdx] = true;
          matched[idx] = true;
          tileBtns[prevIdx].classList.add("matched");
          tileBtns[idx].classList.add("matched");
          matchedCount += 2;

          if (matchedCount >= deck.length) {
            finished = true;
            clearInterval(blitzTimerId);
            const rewardDesc = onWinSpecial ? onWinSpecial("blitz") : "Premio sbloccato!";
            setTimeout(() => {
              renderResult(true, "⚡ Blitz Completato!", rewardDesc);
            }, 260);
          }
        } else {
          btn.classList.add("wrong");
          tileBtns[prevIdx].classList.add("wrong");
          setTimeout(() => {
            btn.classList.remove("wrong");
            tileBtns[prevIdx].classList.remove("wrong");
          }, 260);
        }
      });
      grid.appendChild(btn);
      return btn;
    });

    card.append(header, grid);

    const startTs = performance.now();
    blitzTimerId = setInterval(() => {
      const elapsed = (performance.now() - startTs) / 1000;
      timeLeft = Math.max(0, 20 - elapsed);
      timerBadge.textContent = `${timeLeft.toFixed(1)}s`;
      if (timeLeft <= 5) timerBadge.classList.add("urgent");
      if (timeLeft <= 0 && !finished) {
        finished = true;
        clearInterval(blitzTimerId);
        const consol = onConsolation ? onConsolation("blitz") : "Riprova domani!";
        renderResult(false, "⏱️ Tempo Scaduto!", consol);
      }
    }, 100);
  }

  function startDragonHuntGame() {
    markPlayed("hunt");
    card.innerHTML = "";

    const decoys = shuffleArray(HUNT_DECOYS).slice(0, 7).map((sym) => ({
      sym,
      isDragon: false
    }));
    const deck = shuffleArray([
      { sym: HUNT_DRAGON_SYMBOL, isDragon: true },
      { sym: HUNT_DRAGON_SYMBOL, isDragon: true },
      ...decoys
    ]);

    let triesLeft = 3;
    let dragonsFound = 0;
    let finished = false;

    const header = document.createElement("div");
    header.className = "mg-play-header";
    const title = document.createElement("strong");
    title.textContent = "🀄 Caccia al Drago d'Oro";
    const triesBadge = document.createElement("span");
    triesBadge.className = "mg-timer-badge";
    triesBadge.textContent = "Mosse: 3";
    header.append(title, triesBadge);

    const grid = document.createElement("div");
    grid.className = "mg-hunt-grid";

    deck.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mg-hunt-tile";
      btn.innerHTML = `<span class="mg-hunt-back">?</span>`;

      btn.addEventListener("click", () => {
        if (finished || btn.classList.contains("revealed")) return;
        btn.classList.add("revealed");
        btn.innerHTML = "";
        btn.appendChild(createTileArt(item.sym, 0, item.isDragon, 1));

        triesLeft -= 1;
        triesBadge.textContent = `Mosse: ${triesLeft}`;

        if (item.isDragon) {
          btn.classList.add("dragon");
          dragonsFound += 1;
          if (dragonsFound >= 2) {
            finished = true;
            const rewardDesc = onWinSpecial ? onWinSpecial("hunt") : "Premio sbloccato!";
            setTimeout(() => {
              renderResult(true, "🐉 Doppio Drago d'Oro!", rewardDesc);
            }, 520);
            return;
          }
        }

        if (triesLeft <= 0 && !finished) {
          finished = true;
          const consol = onConsolation ? onConsolation("hunt", dragonsFound) : "Riprova domani!";
          setTimeout(() => {
            renderResult(
              false,
              dragonsFound === 1 ? "Quasi! 1 Drago trovato" : "Nessun Drago d'Oro",
              consol
            );
          }, 600);
        }
      });
      grid.appendChild(btn);
    });

    card.append(header, grid);
  }

  backdrop.appendChild(card);
  modalRootEl.appendChild(backdrop);
  renderHub();
}