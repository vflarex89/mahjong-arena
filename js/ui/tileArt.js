import { getBaseSymbol } from "../core/engine.js";

const SVG_NS = "http://www.w3.org/2000/svg";
let svgUid = 0;

export const TILE_STYLE_COUNT = 4;

export function getTileStyleIndex(level) {
  const n = Math.max(1, Number(level) || 1);
  return Math.floor((n - 1) / 10) % TILE_STYLE_COUNT;
}

function getLevelTintShift(level) {
  const n = Math.max(1, Number(level) || 1);
  return (n - 1) % 10;
}

const CHAR_LABELS = {
  "🀇": ["一", "1 WAN", "#b91c1c"],
  "🀈": ["二", "2 WAN", "#162d42"],
  "🀉": ["三", "3 WAN", "#b91c1c"],
  "🀊": ["四", "4 WAN", "#162d42"],
  "🀋": ["五", "5 WAN", "#b91c1c"],
  "🀌": ["六", "6 WAN", "#162d42"],
  "🀍": ["七", "7 WAN", "#b91c1c"],
  "🀎": ["八", "8 WAN", "#162d42"],
  "🀏": ["九", "9 WAN", "#b91c1c"],
  "🀀": ["東", "EST", "#162d42"],
  "🀁": ["南", "SUD", "#162d42"],
  "🀂": ["西", "OVEST", "#162d42"],
  "🀃": ["北", "NORD", "#162d42"],
  "🀄": ["中", "ROSSO", "#b91c1c"],
  "🀅": ["發", "VERDE", "#146c43"],
  "🀆": ["白", "BIANCO", "#2d5f7c"]
};

const CIRCLE_COLORS = ["#146c43", "#b91c1c", "#1d4ed8", "#c2410c", "#6d28d9"];
const BAMBOO_COLORS = ["#146c43", "#15803d", "#b91c1c", "#0f766e"];

const LEVEL_PALETTES = [
  { top: "#ffffff", mid: "#fdfaf0", bot: "#efe4c6", stroke: "#cbb989", inner: "#dfd3b0", accent: "#162d42" },
  { top: "#ffffff", mid: "#f8fbff", bot: "#e6effa", stroke: "#adc5de", inner: "#cedff0", accent: "#1d4ed8" },
  { top: "#ffffff", mid: "#f7fcf8", bot: "#e4f2e8", stroke: "#a8ccb3", inner: "#cae3d2", accent: "#146c43" },
  { top: "#ffffff", mid: "#fffaf6", bot: "#f5e7dc", stroke: "#d9b79c", inner: "#ead2c0", accent: "#b91c1c" },
  { top: "#ffffff", mid: "#fbf8ff", bot: "#ece4f7", stroke: "#c2afe0", inner: "#daceee", accent: "#6d28d9" },
  { top: "#ffffff", mid: "#fffcf2", bot: "#f2e6c4", stroke: "#d6be80", inner: "#e6d6a8", accent: "#b45309" },
  { top: "#ffffff", mid: "#f5fcfd", bot: "#e1f2f5", stroke: "#9ecad2", inner: "#c2e0e6", accent: "#0f766e" },
  { top: "#ffffff", mid: "#fff8fb", bot: "#f5e3ec", stroke: "#d9aec4", inner: "#ebd0de", accent: "#be185d" },
  { top: "#ffffff", mid: "#fafbf6", bot: "#e8eee0", stroke: "#bac6a4", inner: "#d5dec5", accent: "#3f6212" },
  { top: "#ffffff", mid: "#f8f9fc", bot: "#e5eaf4", stroke: "#b4c0d6", inner: "#d1d9e8", accent: "#334155" }
];

const BONUS_THEME = {
  top: "#fffdf0",
  mid: "#fef0b5",
  bot: "#f4cb58",
  stroke: "#b45309",
  inner: "#e09f1f",
  accent: "#78350f",
  badgeFill: "#d97706",
  badgeText: "#fffbeb",
  label: "★MAGIA"
};

const SPECIAL_INK = {
  COS: "#1d4ed8",
  DSP: "#3730a3",
  MYT: "#b45309",
  REL: "#92400e",
  SEA: "#162d42",
  ARC: "#6d28d9",
  ALC: "#c2410c",
  CRY: "#0e7490",
  RUN: "#9f1239",
  GEM: "#be185d",
  TIM: "#334155",
  OCE: "#0f766e",
  MIN: "#5b21b6",
  CYB: "#15803d",
  CRP: "#047857",
  ELM: "#b91c1c",
  BOT: "#15803d",
  FAU: "#78350f",
  NAV: "#1d4ed8",
  MUS: "#a21caf",
  WTH: "#0284c7",
  MOT: "#b91c1c",
  ART: "#be185d",
  ARCH: "#334155",
  CIR: "#146c43"
};

const VARIANT_GLYPHS = {
  "COS:SATURNO": "🪐", "COS:COMETA": "☄️", "COS:ECLISSI": "🌘", "COS:NEBULOSA": "🌌",
  "COS:PULSAR": "💫", "COS:ORBITA": "🛸", "COS:ZENIT": "🌟", "COS:QUASAR": "✨",
  "DSP:VOID": "🕳️", "DSP:MAGNETAR": "🧲", "DSP:BLAZAR": "💥", "DSP:HALO": "⭕",
  "DSP:PARSEC": "🚀", "DSP:SINGOL": "🌀", "DSP:DARK": "🌑", "DSP:EONE": "♾️",
  "MYT:ZEUS": "⚡", "MYT:ATENA": "🦉", "MYT:APOLLO": "☀️", "MYT:ARES": "⚔️",
  "MYT:ANUBI": "🐺", "MYT:RA": "🌞", "MYT:FENICE": "🐦‍🔥", "MYT:IDRA": "🐍",
  "REL:SCETTRO": "🪄", "REL:CALICE": "🏆", "REL:ELMO": "🪖", "REL:TOMO": "📖",
  "REL:AMULETO": "🧿", "REL:STELA": "🗿", "REL:TABULA": "📜", "REL:FORZIERE": "🧰",
  "SEA:SIGILLO": "🔏", "SEA:MARCHIO": "🏷️", "SEA:TIMBRO": "🔖", "SEA:CERAL": "🕯️",
  "SEA:BLASON": "🛡️", "SEA:STEMMA": "⚜️", "SEA:CIFRA": "🔢", "SEA:EMBLEMA": "🎖️",
  "ARC:SOLE": "☀️", "ARC:LUNA": "🌙", "ARC:STELLA": "⭐", "ARC:TORRE": "🗼",
  "ARC:RUOTA": "☸️", "ARC:CORONA": "👑", "ARC:CHIAVE": "🗝️", "ARC:SPECCHIO": "🪞",
  "ALC:FUOCO": "🔥", "ALC:ACQUA": "💧", "ALC:TERRA": "🌍", "ALC:ARIA": "💨",
  "ALC:ETERE": "✨", "ALC:CROGIOLO": "⚗️", "ALC:ELISIR": "🧪", "ALC:PIETRA": "🪨",
  "CRY:PRISMA": "🔺", "CRY:GEODE": "🪨", "CRY:FACET": "💠", "CRY:QUARZO": "🔮",
  "CRY:GHIACCIO": "🧊", "CRY:DRUSA": "❄️", "CRY:AGATA": "🟣", "CRY:VETRO": "🪟",
  "RUN:THOR": "🔨", "RUN:ODIN": "ᛟ", "RUN:FREYA": "ᚠ", "RUN:TYR": "ᛏ",
  "RUN:ALGIZ": "ᛉ", "RUN:SOWILO": "ᛋ", "RUN:DAGAZ": "ᛞ", "RUN:RAIDHO": "ᚱ",
  "GEM:DIAMANTE": "💎", "GEM:ZAFFIRO": "🔷", "GEM:TOPAZIO": "🔶", "GEM:PERLA": "🦪",
  "GEM:GRANATO": "♦️", "GEM:CORALLO": "🪸", "GEM:TORMAL": "💍", "GEM:BERILLO": "💚",
  "TIM:CRONO": "⏱️", "TIM:PENDOLO": "🕰️", "TIM:EPOCA": "⌛", "TIM:CICLO": "🔄",
  "TIM:ALBA": "🌅", "TIM:TRAM": "🌇", "TIM:ISTANTE": "⚡", "TIM:FUSO": "🌐",
  "OCE:ABISSO": "🦈", "OCE:ONDA": "🌊", "OCE:CORALLO": "🪸", "OCE:MAREA": "🐚",
  "OCE:FARO": "🚨", "OCE:POLIPO": "🐙", "OCE:BASALTO": "🪨", "OCE:REFUSO": "⚓",
  "MIN:AMBRA": "🟠", "MIN:GIADA": "🟢", "MIN:OSSIDIANA": "🖤", "MIN:SMERALDO": "❇️",
  "MIN:RUBINO": "❤️", "MIN:OPALE": "🤍", "MIN:ONICE": "⚫", "MIN:PIRITE": "🪙",
  "CYB:MATRIX": "💻", "CYB:HEX": "⬡", "CYB:PULSE": "📈", "CYB:NODE": "🕸️",
  "CYB:KERNEL": "🧠", "CYB:PROXY": "🛰️", "CYB:SIGNAL": "📡", "CYB:VECTOR": "📐",
  "CRP:HASH": "#️⃣", "CRP:CHIAVE": "🔑", "CRP:CIPHER": "🔐", "CRP:BLOCK": "🧱",
  "CRP:NONCE": "🎲", "CRP:TOKEN": "🪙", "CRP:SALT": "🧂", "CRP:ZERO": "0️⃣",
  "ELM:PLASMA": "⚡", "ELM:MAGMA": "🌋", "ELM:VAPORE": "♨️", "ELM:BRINA": "❄️",
  "ELM:FOLGORE": "🌩️", "ELM:POLVERE": "🌫️", "ELM:SABBIA": "🏜️", "ELM:NEBBIA": "☁️",
  "BOT:LOTUS": "🪷", "BOT:FELCE": "🌿", "BOT:EDERA": "🍃", "BOT:AGAVE": "🌵",
  "BOT:IRIS": "🪻", "BOT:MUSCHIO": "🪴", "BOT:CEDRO": "🌲", "BOT:MIMOSA": "🌼",
  "FAU:FALCO": "🦅", "FAU:LUPO": "🐺", "FAU:DRAGO": "🐉", "FAU:VOLPE": "🦊",
  "FAU:CERVO": "🦌", "FAU:CORVO": "🐦‍⬛", "FAU:AIRONE": "🦢", "FAU:LINCE": "🐆",
  "NAV:BUSSOLA": "🧭", "NAV:ROTTA": "🗺️", "NAV:SEXT": "📐", "NAV:POLARE": "🌟",
  "NAV:MERID": "🌐", "NAV:CARTO": "📜", "NAV:APPRODO": "⚓", "NAV:TIMONE": "☸️",
  "MUS:ACCORDO": "🎸", "MUS:RITMO": "🥁", "MUS:TIMBRO": "🎺", "MUS:ECO": "🔊",
  "MUS:FUGA": "🎹", "MUS:CANONE": "🎻", "MUS:ARPA": "🪕", "MUS:SOLO": "🎤",
  "WTH:AURORA": "🌌", "WTH:CICLONE": "🌪️", "WTH:GRANDINE": "🧊", "WTH:MONSONE": "🌧️",
  "WTH:ALISEO": "🌬️", "WTH:CIRRO": "⛅", "WTH:RAGGIO": "☀️", "WTH:CLIMA": "🌡️",
  "MOT:TURBO": "🐌", "MOT:PISTONE": "⚙️", "MOT:COPPIA": "🔧", "MOT:APEX": "🏁",
  "MOT:FRENO": "🛑", "MOT:MARCIA": "🕹️", "MOT:GAS": "⛽", "MOT:TELEM": "🏎️",
  "ART:AFFRESCO": "🖼️", "ART:TELA": "🎨", "ART:SCULT": "🗿", "ART:MOSAICO": "🧩",
  "ART:CHIOSTRO": "🏛️", "ART:INCIS": "✒️", "ART:TRATTO": "🖌️", "ART:TINTA": "🖍️",
  "ARCH:ARCO": "🌉", "ARCH:CUPOLA": "🕌", "ARCH:VOLTA": "⛪", "ARCH:COLONNA": "🏛️",
  "ARCH:GUGLIA": "🗼", "ARCH:PORTALE": "🚪", "ARCH:ATRIO": "🏰", "ARCH:CORNICE": "🪟",
  "CIR:CPU": "🖥️", "CIR:BUS": "🔌", "CIR:CHIP": "📟", "CIR:LASER": "🔦",
  "CIR:RADAR": "📡", "CIR:RELAY": "🔋", "CIR:CLOCK": "⏰", "CIR:GRID": "🎛️"
};

const SEASON_FLOWER_META = {
  "🀢": { label: "PRUGNO", color: "#be185d", petal: "#f9a8d4" },
  "🀣": { label: "ORCHIDEA", color: "#7e22ce", petal: "#d8b4fe" },
  "🀤": { label: "CRISANTEMO", color: "#d97706", petal: "#fde68a" },
  "🀥": { label: "BAMBU", color: "#15803d", petal: "#86efac" },
  "🀦": { label: "PRIMAVERA", color: "#16a34a", petal: "#bbf7d0" },
  "🀧": { label: "ESTATE", color: "#dc2626", petal: "#fca5a5" },
  "🀨": { label: "AUTUNNO", color: "#ea580c", petal: "#fdba74" },
  "🀩": { label: "INVERNO", color: "#0284c7", petal: "#bae6fd" }
};

function el(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  return node;
}

function drawFrame(svg, uid, styleIdx, isBonus, levelShift) {
  const pal = isBonus ? BONUS_THEME : LEVEL_PALETTES[levelShift % LEVEL_PALETTES.length];
  const gradId = `mj-bg-${uid}`;
  const sheenId = `mj-sh-${uid}`;
  const glossId = `mj-gl-${uid}`;

  const defs = el("defs");

  const bgGrad = el("linearGradient", { id: gradId, x1: "0%", y1: "0%", x2: "100%", y2: "100%" });
  bgGrad.appendChild(el("stop", { offset: "0%", "stop-color": pal.top }));
  bgGrad.appendChild(el("stop", { offset: "52%", "stop-color": pal.mid }));
  bgGrad.appendChild(el("stop", { offset: "100%", "stop-color": pal.bot }));
  defs.appendChild(bgGrad);

  const sheen = el("linearGradient", { id: sheenId, x1: "0%", y1: "0%", x2: "0%", y2: "100%" });
  sheen.appendChild(el("stop", { offset: "0%", "stop-color": "#ffffff", "stop-opacity": "0.92" }));
  sheen.appendChild(el("stop", { offset: "100%", "stop-color": "#ffffff", "stop-opacity": "0" }));
  defs.appendChild(sheen);

  const gloss = el("linearGradient", { id: glossId, x1: "0%", y1: "0%", x2: "100%", y2: "100%" });
  gloss.appendChild(el("stop", { offset: "0%", "stop-color": "#ffffff", "stop-opacity": "0.55" }));
  gloss.appendChild(el("stop", { offset: "38%", "stop-color": "#ffffff", "stop-opacity": "0.08" }));
  gloss.appendChild(el("stop", { offset: "100%", "stop-color": "#ffffff", "stop-opacity": "0" }));
  defs.appendChild(gloss);

  svg.appendChild(defs);

  const rx = styleIdx === 2 ? 5 : 10.5;
  const stroke = isBonus
    ? BONUS_THEME.stroke
    : styleIdx === 1
      ? "#c5a049"
      : styleIdx === 2
        ? "#4a6357"
        : pal.stroke;

  svg.appendChild(
    el("rect", {
      x: 2.5,
      y: 2.5,
      width: 95,
      height: 129,
      rx,
      fill: `url(#${gradId})`,
      stroke,
      "stroke-width": isBonus ? 2.4 : 1.7
    })
  );

  svg.appendChild(
    el("rect", {
      x: 7,
      y: 7,
      width: 86,
      height: 120,
      rx: Math.max(3, rx - 3.5),
      fill: "none",
      stroke: pal.inner,
      "stroke-width": 1.2
    })
  );
  svg.appendChild(
    el("rect", {
      x: 8.2,
      y: 8.2,
      width: 83.6,
      height: 117.6,
      rx: Math.max(2.5, rx - 4.2),
      fill: "none",
      stroke: "#ffffff",
      "stroke-opacity": 0.72,
      "stroke-width": 0.9
    })
  );

  svg.appendChild(
    el("rect", {
      x: 7.5,
      y: 5.5,
      width: 85,
      height: 24,
      rx: 6.5,
      fill: `url(#${sheenId})`,
      "pointer-events": "none"
    })
  );

  svg.appendChild(
    el("path", {
      d: "M10 10 L86 10 L42 62 L10 62 Z",
      fill: `url(#${glossId})`,
      "pointer-events": "none"
    })
  );

  const cornerColor = isBonus ? "#d97706" : pal.stroke;
  const corners = [
    "M12 19 L12 12 L19 12",
    "M81 12 L88 12 L88 19",
    "M12 115 L12 122 L19 122",
    "M81 122 L88 122 L88 115"
  ];
  for (const d of corners) {
    svg.appendChild(
      el("path", {
        d,
        fill: "none",
        stroke: cornerColor,
        "stroke-width": 1.3,
        "stroke-linecap": "round",
        opacity: 0.72
      })
    );
  }
}

function drawNameplate(svg, text, color) {
  svg.appendChild(
    el("rect", {
      x: 15,
      y: 104.5,
      width: 70,
      height: 17.5,
      rx: 8.75,
      fill: color,
      "fill-opacity": 0.085,
      stroke: color,
      "stroke-opacity": 0.22,
      "stroke-width": 0.9
    })
  );

  const tLight = el("text", {
    x: 50,
    y: 117.3,
    "text-anchor": "middle",
    "font-size": 9.8,
    "font-weight": 800,
    "letter-spacing": 0.9,
    fill: "#ffffff",
    opacity: 0.65
  });
  tLight.textContent = text;
  svg.appendChild(tLight);

  const tName = el("text", {
    x: 50,
    y: 116.5,
    "text-anchor": "middle",
    "font-size": 9.8,
    "font-weight": 800,
    "letter-spacing": 0.9,
    fill: color
  });
  tName.textContent = text;
  svg.appendChild(tName);
}

function drawSpecialTile(svg, uid, baseSymbol, styleIdx, isBonus, levelShift) {
  const [, code, name] = baseSymbol.split(":");
  const ink = isBonus ? BONUS_THEME.accent : (SPECIAL_INK[code] || "#162d42");
  const glyph = VARIANT_GLYPHS[`${code}:${name}`] || "✦";

  drawFrame(svg, uid, styleIdx, isBonus, levelShift);

  const tShadow = el("text", {
    x: 50.8,
    y: 83.2,
    "text-anchor": "middle",
    "font-size": 60,
    "font-weight": 800,
    fill: "rgba(0,0,0,0.12)"
  });
  tShadow.textContent = glyph;
  svg.appendChild(tShadow);

  const tGlyph = el("text", {
    x: 50,
    y: 81.8,
    "text-anchor": "middle",
    "font-size": 60,
    "font-weight": 800,
    fill: ink
  });
  tGlyph.textContent = glyph;
  svg.appendChild(tGlyph);

  drawNameplate(svg, name || code, ink);

  if (isBonus) drawBonusTag(svg);
  return svg;
}

function drawCirclePip(parent, cx, cy, r, color, isBonus, bgFill) {
  const innerHole = isBonus ? BONUS_THEME.mid : bgFill;
  parent.appendChild(el("circle", { cx, cy: cy + 1.2, r, fill: "rgba(0,0,0,0.16)" }));
  parent.appendChild(el("circle", { cx, cy, r, fill: color }));
  parent.appendChild(
    el("ellipse", {
      cx: cx - r * 0.28,
      cy: cy - r * 0.3,
      rx: r * 0.34,
      ry: r * 0.2,
      transform: `rotate(-28 ${cx - r * 0.28} ${cy - r * 0.3})`,
      fill: "rgba(255,255,255,0.42)"
    })
  );
  parent.appendChild(el("circle", { cx, cy, r: r * 0.72, fill: "none", stroke: innerHole, "stroke-width": 1.6 }));
  parent.appendChild(el("circle", { cx, cy, r: r * 0.44, fill: "none", stroke: innerHole, "stroke-width": 1.15, "stroke-dasharray": "2.4 2" }));
  parent.appendChild(el("circle", { cx, cy, r: r * 0.2, fill: innerHole }));
}

function drawCircles(svg, count, styleIdx, isBonus, levelShift) {
  const lvlPal = LEVEL_PALETTES[levelShift % LEVEL_PALETTES.length];
  const positions = {
    1: [[50, 67]],
    2: [[50, 41], [50, 93]],
    3: [[27, 38], [50, 67], [73, 96]],
    4: [[30, 41], [70, 41], [30, 93], [70, 93]],
    5: [[29, 39], [71, 39], [50, 67], [29, 95], [71, 95]],
    6: [[30, 35], [70, 35], [30, 67], [70, 67], [30, 99], [70, 99]],
    7: [[27, 31], [50, 39], [73, 47], [30, 75], [70, 75], [30, 102], [70, 102]],
    8: [[30, 31], [70, 31], [30, 55], [70, 55], [30, 79], [70, 79], [30, 103], [70, 103]],
    9: [[26, 35], [50, 35], [74, 35], [26, 67], [50, 67], [74, 67], [26, 99], [50, 99], [74, 99]]
  };

  const pts = positions[count] || positions[1];
  const palette = isBonus ? [BONUS_THEME.accent, BONUS_THEME.stroke, "#162d42"] : CIRCLE_COLORS;

  pts.forEach(([cx, cy], idx) => {
    const color = isBonus
      ? palette[(idx + styleIdx) % palette.length]
      : count === 1
        ? "#b91c1c"
        : palette[(idx + count + styleIdx + levelShift) % palette.length];
    const r = count === 1 ? 26 : count <= 4 ? 14.5 : 11;
    drawCirclePip(svg, cx, cy, r, color, isBonus, lvlPal.mid);
  });
}

function drawBambooStalk(svg, x, y, h, color, innerLine) {
  const half = h * 0.5;
  svg.appendChild(el("rect", { x: x - 5.5, y: y + 1.2, width: 11, height: h, rx: 5, fill: "rgba(0,0,0,0.14)" }));
  svg.appendChild(el("rect", { x: x - 5.5, y, width: 11, height: h, rx: 5, fill: color }));
  svg.appendChild(el("rect", { x: x - 6.8, y: y + half - 2.2, width: 13.6, height: 4.4, rx: 2.2, fill: color }));
  svg.appendChild(el("line", { x1: x - 6.8, y1: y + half, x2: x + 6.8, y2: y + half, stroke: innerLine, "stroke-width": 1.8 }));
  svg.appendChild(el("rect", { x: x - 2.6, y: y + 3, width: 2.2, height: half - 5, rx: 1, fill: "rgba(255,255,255,0.34)" }));
  svg.appendChild(el("rect", { x: x - 2.6, y: y + half + 2.5, width: 2.2, height: half - 5.5, rx: 1, fill: "rgba(255,255,255,0.28)" }));
}

function drawBamboo(svg, count, styleIdx, isBonus, levelShift) {
  const lvlPal = LEVEL_PALETTES[levelShift % LEVEL_PALETTES.length];
  const innerLine = isBonus ? BONUS_THEME.mid : lvlPal.mid;

  if (count === 1) {
    svg.appendChild(
      el("path", {
        d: "M50 22 C67 35, 72 60, 58 78 C70 87, 69 107, 50 116 C31 107, 30 87, 42 78 C28 60, 33 35, 50 22 Z",
        fill: "rgba(0,0,0,0.12)",
        transform: "translate(0, 1.5)"
      })
    );
    svg.appendChild(
      el("path", {
        d: "M50 22 C67 35, 72 60, 58 78 C70 87, 69 107, 50 116 C31 107, 30 87, 42 78 C28 60, 33 35, 50 22 Z",
        fill: isBonus ? BONUS_THEME.accent : "#146c43"
      })
    );
    svg.appendChild(el("circle", { cx: 50, cy: 69, r: 10.5, fill: isBonus ? BONUS_THEME.badgeFill : "#b91c1c" }));
    svg.appendChild(el("circle", { cx: 50, cy: 69, r: 4.5, fill: innerLine }));
    return;
  }

  const cols = count <= 4 ? 2 : 3;
  const rows = Math.ceil(count / cols);
  const startX = cols === 2 ? 33 : 24;
  const gapX = cols === 2 ? 34 : 26;
  const startY = 26;
  const gapY = rows === 2 ? 50 : 32;
  const palette = isBonus ? [BONUS_THEME.accent, BONUS_THEME.stroke] : BAMBOO_COLORS;

  for (let i = 0; i < count; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const x = startX + c * gapX;
    const y = startY + r * gapY;
    const color = isBonus
      ? palette[(i + styleIdx) % palette.length]
      : i === 0 && count === 7
        ? "#b91c1c"
        : palette[(i + r + styleIdx + levelShift) % palette.length];
    const h = rows === 2 ? 36 : 24;
    drawBambooStalk(svg, x, y, h, color, innerLine);
  }
}

function drawSeasonFlower(svg, meta, isBonus) {
  const petalFill = isBonus ? BONUS_THEME.badgeFill : meta.petal;
  const strokeColor = isBonus ? BONUS_THEME.accent : meta.color;

  for (let k = 0; k < 6; k++) {
    const ang = (k * Math.PI) / 3;
    svg.appendChild(
      el("circle", {
        cx: 50 + Math.cos(ang) * 20,
        cy: 61 + Math.sin(ang) * 20,
        r: 13.5,
        fill: petalFill,
        stroke: strokeColor,
        "stroke-width": 1.6
      })
    );
  }
  svg.appendChild(el("circle", { cx: 50, cy: 61, r: 10.5, fill: strokeColor }));
  svg.appendChild(el("circle", { cx: 50, cy: 61, r: 4, fill: "#fffdf6" }));

  drawNameplate(svg, meta.label, strokeColor);
}

function drawBonusTag(svg) {
  svg.appendChild(
    el("rect", {
      x: 38,
      y: 9,
      width: 52,
      height: 17,
      rx: 8.5,
      fill: BONUS_THEME.badgeFill,
      stroke: "#78350f",
      "stroke-width": 1.1
    })
  );
  const t = el("text", {
    x: 64,
    y: 20.5,
    "text-anchor": "middle",
    "font-size": 9,
    "font-weight": 900,
    fill: BONUS_THEME.badgeText
  });
  t.textContent = BONUS_THEME.label;
  svg.appendChild(t);
}

export function createTileArt(symbol, styleIdx = 0, isBonus = false, level = 1) {
  const uid = ++svgUid;
  const style = ((Number(styleIdx) % TILE_STYLE_COUNT) + TILE_STYLE_COUNT) % TILE_STYLE_COUNT;
  const levelShift = getLevelTintShift(level);
  const bonus = Boolean(isBonus);
  const baseSymbol = getBaseSymbol(symbol);
  const svg = el("svg", { viewBox: "0 0 100 134", role: "img", "aria-label": baseSymbol });

  if (baseSymbol.startsWith("SET:")) {
    return drawSpecialTile(svg, uid, baseSymbol, style, bonus, levelShift);
  }

  drawFrame(svg, uid, style, bonus, levelShift);

  const mapped = CHAR_LABELS[baseSymbol];
  if (mapped) {
    const [hanzi, sub, baseColor] = mapped;
    const color = bonus ? BONUS_THEME.accent : baseColor;

    const tHighlight = el("text", {
      x: 50.6,
      y: 80.2,
      "text-anchor": "middle",
      "font-size": 57,
      "font-weight": 900,
      "font-family": "'Noto Serif SC', 'Songti SC', Georgia, serif",
      fill: "rgba(255,255,255,0.8)"
    });
    tHighlight.textContent = hanzi;
    svg.appendChild(tHighlight);

    const tShadow = el("text", {
      x: 49.6,
      y: 78.2,
      "text-anchor": "middle",
      "font-size": 57,
      "font-weight": 900,
      "font-family": "'Noto Serif SC', 'Songti SC', Georgia, serif",
      fill: "rgba(0,0,0,0.14)"
    });
    tShadow.textContent = hanzi;
    svg.appendChild(tShadow);

    const tMain = el("text", {
      x: 50,
      y: 79,
      "text-anchor": "middle",
      "font-size": 57,
      "font-weight": 900,
      "font-family": "'Noto Serif SC', 'Songti SC', Georgia, serif",
      fill: color
    });
    tMain.textContent = hanzi;
    svg.appendChild(tMain);

    drawNameplate(svg, sub, color);
    if (bonus) drawBonusTag(svg);
    return svg;
  }

  const cp = baseSymbol?.codePointAt(0) || 0;
  if (cp >= 0x1f019 && cp <= 0x1f021) {
    drawCircles(svg, cp - 0x1f019 + 1, style, bonus, levelShift);
    if (bonus) drawBonusTag(svg);
    return svg;
  }

  if (cp >= 0x1f010 && cp <= 0x1f018) {
    drawBamboo(svg, cp - 0x1f010 + 1, style, bonus, levelShift);
    if (bonus) drawBonusTag(svg);
    return svg;
  }

  const meta = SEASON_FLOWER_META[baseSymbol];
  if (meta) {
    drawSeasonFlower(svg, meta, bonus);
    if (bonus) drawBonusTag(svg);
    return svg;
  }

  const tGlyph = el("text", { x: 50, y: 86, "text-anchor": "middle", "font-size": 66, fill: bonus ? BONUS_THEME.accent : "#1b3329" });
  tGlyph.textContent = baseSymbol;
  svg.appendChild(tGlyph);
  if (bonus) drawBonusTag(svg);

  return svg;
}