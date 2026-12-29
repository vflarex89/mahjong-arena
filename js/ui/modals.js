export function hideModal(rootEl) {
  if (!rootEl) return;
  rootEl.innerHTML = "";
}

export function showModal(rootEl, options = {}) {
  if (!rootEl) return;
  hideModal(rootEl);

  const {
    variant = "default",
    badgeText = "",
    title = "",
    message = "",
    scoreCounter = null,
    showLogo = variant === "victory",
    actions = []
  } = options;

  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";

  const card = document.createElement("div");
  card.className = `modal-card modal-${variant}`;

  if (showLogo) {
    const logo = document.createElement("img");
    logo.src = "./assets/logo-mahjong-arena.jpg";
    logo.alt = "Mahjong Arena";
    logo.className = "modal-logo";
    card.appendChild(logo);
  }

  if (badgeText) {
    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = badgeText;
    card.appendChild(badge);
  }

  if (title) {
    const h2 = document.createElement("h2");
    h2.className = "modal-title";
    h2.textContent = title;
    card.appendChild(h2);
  }

  if (message) {
    const p = document.createElement("p");
    p.className = "modal-message";
    p.textContent = message;
    card.appendChild(p);
  }

  if (scoreCounter && typeof scoreCounter === "object") {
    const box = document.createElement("div");
    box.className = "modal-score";
    const lbl = document.createElement("span");
    lbl.textContent = scoreCounter.label || "Punteggio";
    const val = document.createElement("strong");
    val.textContent = String(scoreCounter.value ?? 0);
    box.append(lbl, val);
    card.appendChild(box);
  }

  if (Array.isArray(actions) && actions.length > 0) {
    const row = document.createElement("div");
    row.className = "modal-actions";

    for (const act of actions) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = act.label || "OK";
      if (act.primary) btn.classList.add("primary");
      btn.addEventListener("click", () => {
        hideModal(rootEl);
        if (typeof act.onClick === "function") act.onClick();
      });
      row.appendChild(btn);
    }

    card.appendChild(row);
  }

  backdrop.appendChild(card);
  rootEl.appendChild(backdrop);
}