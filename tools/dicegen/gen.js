#!/usr/bin/env node
/**
 * Gerador de faces para o Dice So Nice (kits por personagem), em SVG renderizado com resvg.
 *
 *   node gen.js preview <saida.png>           folha de prévia (d20 em triângulos)
 *   node gen.js full <pasta> [kit ...]        faces + relevo de d6, d8, d10, d12, d20, d100
 *
 * Ícones: game-icons.net (CC BY 3.0), via @iconify-json/game-icons.
 * Fonte:  New Rocker (SIL OFL).
 */
const fs = require("fs");
const path = require("path");
const { Resvg } = require("@resvg/resvg-js");
const ICONS = require("@iconify-json/game-icons/icons.json");

const FONT_DIR = path.join(__dirname, "fonts");
const FONT_FILE = path.join(FONT_DIR, "NewRocker-Regular.ttf");
const FONT_FAMILY = "New Rocker";
const OUT_PX = 256;
const S = 512; // espaço de desenho

// ------------------------------------------------------------------ kits
const KITS = {
  thorgar: {
    title: "Thorgar (Guerreiro, Zaboo)",
    gem: ["#FFC2AE", "#EE4A31", "#6E0E06"], metal: ["#F6CF9C", "#B8682F", "#4D220B"],
    outline: "#1A0604", body: "#3B1712", frame: "forge", glow: "#FF7A45", decoGem: true,
    icons: { 1: "cracked-shield", 5: "viking-shield", 10: "fire-gem", 15: "anvil-impact", 20: "thor-hammer" },
  },
  akrov: {
    title: "Akrov (Monge, Leo)",
    gem: ["#D6EBFF", "#3E8CFF", "#0A2A6B"], metal: ["#FFFFFF", "#A3AFBD", "#39424E"],
    outline: "#040A17", body: "#12203B", frame: "beads", glow: "#7DB8FF", decoGem: true,
    icons: { 1: "cracked-mask", 5: "blindfold", 10: "cut-diamond", 15: "yin-yang", 20: "meditation" },
  },
  vorun: {
    title: "Vorun (Clérigo, Mindu)",
    gem: ["#FFF3C2", "#F2B431", "#6E4205"], metal: ["#FFE7A6", "#C38E28", "#563408"],
    outline: "#150A24", body: "#2A174A", frame: "runes", glow: "#FFD36B", cutGlow: "#C79BFF",
    icons: { 1: "broken-skull", 5: "rune-stone", 10: "crystal-growth", 15: "spectre", 20: "imperial-crown" },
  },
  durel: {
    title: "Durel (Mago, Icaro)",
    gem: ["#D2FFE0", "#2FC46A", "#0A4423"], metal: ["#F8E3A6", "#B98C3B", "#4A320F"],
    outline: "#03130A", body: "#0E2A20", frame: "orbit", glow: "#6BFFA0", decoGem: true,
    icons: { 1: "burning-book", 5: "lantern-flame", 10: "emerald", 15: "orbital", 20: "pointy-hat" },
  },
  voran: {
    title: "Voran (Ladino Soulknife, Ronaldo)",
    gem: ["#EEDDFF", "#9D5EFF", "#351273"], metal: ["#E6DDF7", "#7A6A96", "#221A31"],
    outline: "#07040E", body: "#150F24", frame: "psiblades", glow: "#C79BFF", decoGem: true,
    // Ladino Soulknife: mente falha (1), Sussurros Psíquicos (5), Teleporte Psíquico (15), Lâmina Psíquica (20)
    icons: { 1: "brain-leak", 5: "telepathy", 10: "floating-crystal", 15: "teleport", 20: "flying-dagger" },
  },
  cruzbranca: {
    title: "Mestre (A Profecia da Cruz Branca)",
    gem: ["#FFFFFF", "#E2DCCF", "#6F685D"], metal: ["#8C919B", "#363940", "#0C0D10"],
    outline: "#000000", body: "#0B0B0D", frame: "templar", glow: "#FF2A1F", decoGem: true,
    // olho sangrando (1), a seita (5), a profecia (10), garras (15), o dragão negro (20)
    icons: { 1: "bleeding-eye", 5: "templar-shield", 10: "scroll-unfurled", 15: "claw-slashes", 20: "spiked-dragon-head" },
  },
};

const nums = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => String(a + i));
// ring = raio da moldura (fração do lado), cy = centro vertical (fração), icons = usa ícones
const DICE = {
  d6:   { labels: nums(1, 6), ring: 0.40, cy: 0.50 },
  d8:   { labels: nums(1, 8), ring: 0.33, cy: 0.565 },
  d10:  { labels: [...nums(1, 9), "0"], ring: 0.30, cy: 0.52 },
  d12:  { labels: nums(1, 12), ring: 0.35, cy: 0.50 },
  d20:  { labels: nums(1, 20), ring: 0.32, cy: 0.575, icons: true },
  d100: { labels: [...nums(1, 9).map((n) => n + "0"), "00"], ring: 0.30, cy: 0.52 },
};

// ------------------------------------------------------------------ helpers
const f = (n) => Number(n.toFixed(2));
const polar = (cx, cy, r, deg) => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)];
const poly = (pts) => "M" + pts.map(([x, y]) => `${f(x)},${f(y)}`).join("L") + "Z";
const circle = (cx, cy, r) => `M${f(cx - r)},${f(cy)}a${f(r)},${f(r)} 0 1,0 ${f(2 * r)},0a${f(r)},${f(r)} 0 1,0 ${f(-2 * r)},0Z`;
const ringPath = (cx, cy, r1, r2) => circle(cx, cy, r1) + circle(cx, cy, r2); // usar fill-rule evenodd

// ------------------------------------------------------------------ molduras (devolvem paths)
// Cada moldura devolve { band: path (evenodd), deco: [paths], cuts: [paths] }.
const FRAMES = {
  // forja anã: hexágono com rebites
  forge(cx, cy, R) {
    const hex = (r) => Array.from({ length: 6 }, (_, i) => polar(cx, cy, r, 30 + 60 * i));
    const band = poly(hex(R)) + poly(hex(R * 0.86).reverse());
    const deco = hex(R * 0.93).map(([x, y]) => circle(x, y, R * 0.055));
    const mids = Array.from({ length: 6 }, (_, i) => polar(cx, cy, R * 0.80, 60 * i));
    const notches = mids.map(([x, y], i) => {
      const a = 60 * i, w = 7;
      return poly([polar(cx, cy, R * 0.86, a - w), polar(cx, cy, R * 0.86, a + w), polar(cx, cy, R * 0.78, a)]);
    });
    return { band, deco: [...deco, ...notches], cuts: [] };
  },
  // contas de oração: anel com contas
  beads(cx, cy, R) {
    const band = ringPath(cx, cy, R * 0.84, R * 0.78);
    const deco = Array.from({ length: 18 }, (_, i) => {
      const [x, y] = polar(cx, cy, R * 0.93, i * 20 - 90);
      return circle(x, y, i % 3 === 0 ? R * 0.075 : R * 0.052);
    });
    return { band, deco, cuts: [] };
  },
  // círculo de runas: faixa larga com runas entalhadas
  runes(cx, cy, R) {
    const band = ringPath(cx, cy, R, R * 0.80);
    const glyphs = [
      [[0, -1, 0, 1], [0, -1, 0.6, -0.4]],               // ᚠ simplificada
      [[0, -1, 0, 1], [0, -0.2, 0.6, -0.8]],              // ᚱ
      [[-0.4, -1, -0.4, 1], [0.4, -1, 0.4, 1], [-0.4, -0.4, 0.4, 0.2]], // ᚺ
      [[0, -1, 0, 1], [-0.5, -0.6, 0.5, 0.6]],            // ᛁ cortada
      [[-0.5, -1, 0.5, 1], [0.5, -1, -0.5, 1]],           // ᚷ
      [[0, -1, 0, 1], [0, -0.3, -0.55, 0.3], [0, -0.3, 0.55, 0.3]], // ᛉ
    ];
    const cuts = [];
    const n = 16, rm = R * 0.90, h = R * 0.07;
    for (let i = 0; i < n; i++) {
      const a = i * (360 / n) - 90;
      const rad = (a * Math.PI) / 180;
      const [mx, my] = polar(cx, cy, rm, a);
      // eixo "vertical" da runa aponta para fora do centro
      const ux = Math.cos(rad), uy = Math.sin(rad), vx = -uy, vy = ux;
      for (const [x1, y1, x2, y2] of glyphs[i % glyphs.length]) {
        cuts.push(`M${f(mx + vx * x1 * h + ux * y1 * h)},${f(my + vy * x1 * h + uy * y1 * h)}` +
                  `L${f(mx + vx * x2 * h + ux * y2 * h)},${f(my + vy * x2 * h + uy * y2 * h)}`);
      }
    }
    return { band, deco: [], cuts };
  },
  // astrolábio: anel fino com estrelas de 4 pontas
  orbit(cx, cy, R) {
    const band = ringPath(cx, cy, R * 0.90, R * 0.84);
    const star = (x, y, r) => poly(Array.from({ length: 8 }, (_, i) => polar(x, y, i % 2 ? r * 0.32 : r, i * 45 - 90)));
    const deco = [];
    for (let i = 0; i < 8; i++) {
      const [x, y] = polar(cx, cy, R * 0.87, i * 45 - 90);
      deco.push(i % 2 === 0 ? star(x, y, R * 0.16) : circle(x, y, R * 0.045));
    }
    return { band, deco, cuts: [] };
  },
  // lâminas da alma: anel com 8 lâminas psíquicas orbitando
  psiblades(cx, cy, R) {
    const band = ringPath(cx, cy, R * 0.84, R * 0.77);
    const deco = [];
    for (let i = 0; i < 8; i++) {
      const a = i * 45 - 90 + 22.5;
      deco.push(poly([polar(cx, cy, R * 0.80, a), polar(cx, cy, R * 0.90, a - 5.5), polar(cx, cy, R * 1.17, a), polar(cx, cy, R * 0.90, a + 5.5)]));
      const [x, y] = polar(cx, cy, R * 0.92, a + 22.5);
      deco.push(poly([polar(x, y, R * 0.05, -90 + a + 22.5), polar(x, y, R * 0.05, a + 22.5), polar(x, y, R * 0.05, 90 + a + 22.5), polar(x, y, R * 0.05, 180 + a + 22.5)]));
    }
    return { band, deco, cuts: [] };
  },
  // cruz pátea da seita + espinhos de dragão
  templar(cx, cy, R) {
    const band = ringPath(cx, cy, R * 0.86, R * 0.78);
    const deco = [];
    for (let i = 0; i < 4; i++) {
      const a = i * 90 - 90;
      deco.push(poly([polar(cx, cy, R * 0.80, a - 10), polar(cx, cy, R * 1.13, a - 21),
                      polar(cx, cy, R * 1.05, a), polar(cx, cy, R * 1.13, a + 21), polar(cx, cy, R * 0.80, a + 10)]));
    }
    const decoMetal = [];
    for (let i = 0; i < 4; i++) {
      for (const off of [-12, 12]) {
        const a = i * 90 - 45 + off;
        decoMetal.push(poly([polar(cx, cy, R * 0.84, a - 5), polar(cx, cy, R * 1.03, a + (off > 0 ? 4 : -4)), polar(cx, cy, R * 0.84, a + 5)]));
      }
    }
    return { band, deco, decoMetal, cuts: [] };
  },
  // tempestade: estrela de raios pontiaguda
  storm(cx, cy, R) {
    const n = 12;
    const outer = Array.from({ length: n * 2 }, (_, i) => polar(cx, cy, i % 2 ? R * 0.80 : R * 1.0, i * (180 / n) - 90 + (i % 2 ? 4 : 0)));
    const band = poly(outer) + circle(cx, cy, R * 0.76);
    return { band, deco: [], cuts: [] };
  },
};

// ------------------------------------------------------------------ ícones
function iconSvg(name, x, y, size, attrs) {
  const ic = ICONS.icons[name];
  if (!ic) throw new Error("ícone não encontrado: " + name);
  const w = ic.width || ICONS.width || 512, h = ic.height || ICONS.height || 512;
  const k = size / Math.max(w, h);
  const body = ic.body.replace(/fill="currentColor"/g, "");
  return `<g transform="translate(${f(x - (w * k) / 2)},${f(y - (h * k) / 2)}) scale(${k.toFixed(5)})" ${attrs(k)}>${body}</g>`;
}

// ------------------------------------------------------------------ face
function faceSvg(kit, die, label, mode) {
  const cfg = DICE[die];
  const R = S * cfg.ring, cx = S / 2, cy = S * cfg.cy;
  const color = mode === "color";
  const OUT = kit.outline;
  const strokeW = R * 0.075; // contorno escuro
  const gemFill = color ? "url(#gem)" : "#fff";
  const metalFill = color ? "url(#metal)" : "#fff";
  const outlineAttrs = (w) => (color ? `stroke="${OUT}" stroke-width="${f(w)}" stroke-linejoin="round" paint-order="stroke"` : "");

  const fr = FRAMES[kit.frame](cx, cy, R);
  let g = "";
  for (const d of fr.decoMetal || []) g += `<path d="${d}" fill="${metalFill}" ${outlineAttrs(strokeW * 0.6)}/>`;
  g += `<path d="${fr.band}" fill="${metalFill}" fill-rule="evenodd" ${outlineAttrs(strokeW * 0.8)}/>`;
  for (const d of fr.deco) g += kit.decoGem && color
    ? `<path d="${d}" fill="url(#gem)" ${outlineAttrs(strokeW * 0.5)} filter="url(#shadow)"/>`
    : `<path d="${d}" fill="${metalFill}" ${outlineAttrs(strokeW * 0.6)}/>`;
  if (fr.cuts.length) g += `<path d="${fr.cuts.join("")}" fill="none" stroke="${color ? OUT : "#000"}" stroke-width="${f(R * 0.035)}" stroke-linecap="round"/>`;
  if (fr.cuts.length && color && kit.cutGlow) g += `<path d="${fr.cuts.join("")}" fill="none" stroke="${kit.cutGlow}" stroke-width="${f(R * 0.02)}" stroke-linecap="round" filter="url(#cutglow)"/>`;
  if (color) g += `<path d="${fr.band}" fill="none" fill-rule="evenodd" stroke="#ffffff" stroke-opacity="0.35" stroke-width="${f(R * 0.012)}"/>`;

  const icon = cfg.icons ? kit.icons[Number(label)] : null;
  const two = label.length > 1;
  const textAttrs = color
    ? `fill="url(#gem)" stroke="${OUT}" stroke-width="${f(strokeW)}" stroke-linejoin="round" paint-order="stroke" filter="url(#shadow)"`
    : `fill="#fff"`;
  const text = (y, size) =>
    `<text x="${cx}" y="${f(y + size * 0.36)}" font-family="${FONT_FAMILY}" font-size="${f(size)}" text-anchor="middle" ${textAttrs}>${label}</text>`;

  if (icon) {
    const size = two ? R * 0.66 : R * 0.78;
    g += text(cy - R * 0.42, size);
    g += iconSvg(icon, cx, cy + R * 0.33, R * 0.76, (k) =>
      color ? `fill="url(#gem)" stroke="${OUT}" stroke-width="${f((strokeW * 0.75) / k)}" stroke-linejoin="round" paint-order="stroke" filter="url(#shadow)"` : `fill="#fff"`);
  } else {
    const size = two ? R * (label.length > 1 && die === "d100" ? 0.98 : 1.04) : R * 1.30;
    g += text(cy + R * 0.02, size);
    if (label === "6" || label === "9") {
      const y = cy + R * 0.60, w = R * 0.34, h = R * 0.07;
      g += `<rect x="${f(cx - w / 2)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${f(h / 2)}" fill="${gemFill}" ${outlineAttrs(strokeW * 0.5)}/>`;
    }
  }

  const defs = color
    ? `<defs>
        <linearGradient id="gem" x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stop-color="${kit.gem[0]}"/><stop offset="0.45" stop-color="${kit.gem[1]}"/><stop offset="1" stop-color="${kit.gem[2]}"/>
        </linearGradient>
        <linearGradient id="metal" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="${kit.metal[0]}"/><stop offset="0.5" stop-color="${kit.metal[1]}"/><stop offset="1" stop-color="${kit.metal[2]}"/>
        </linearGradient>
        <filter id="shadow" x="-30%" y="-30%" width="160%" height="160%">${kit.glow
          ? `<feDropShadow dx="0" dy="0" stdDeviation="${f(R * 0.05)}" flood-color="${kit.glow}" flood-opacity="1"/>
             <feDropShadow dx="0" dy="0" stdDeviation="${f(R * 0.09)}" flood-color="${kit.glow}" flood-opacity="0.8"/>
             <feDropShadow dx="0" dy="${f(R * 0.02)}" stdDeviation="${f(R * 0.02)}" flood-color="#000" flood-opacity="0.6"/>`
          : `<feDropShadow dx="0" dy="${f(R * 0.03)}" stdDeviation="${f(R * 0.025)}" flood-color="#000" flood-opacity="0.55"/>`}
        </filter>${kit.cutGlow ? `
        <filter id="cutglow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="0" stdDeviation="${f(R * 0.03)}" flood-color="${kit.cutGlow}" flood-opacity="1"/></filter>` : ""}
      </defs>`
    : "";
  const bg = color ? "" : `<rect width="${S}" height="${S}" fill="#000"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">${defs}${bg}${g}</svg>`;
}

function render(svg, width = OUT_PX) {
  const r = new Resvg(svg, {
    fitTo: { mode: "width", value: width },
    font: { fontFiles: [FONT_FILE], loadSystemFonts: false, defaultFontFamily: FONT_FAMILY },
  });
  return r.render().asPng();
}

// ------------------------------------------------------------------ modos
function preview(outFile, kitNames = Object.keys(KITS), show = ["1", "5", "10", "15", "20", "7"]) {
  const cell = 300, pad = 20;
  const W = show.length * cell + pad * 2, H = kitNames.length * cell + pad * 2;
  let body = `<rect width="${W}" height="${H}" fill="#1b1b1f"/>`;
  kitNames.map((n) => KITS[n]).forEach((kit, r) => {
    show.forEach((label, c) => {
      const x = pad + c * cell, y = pad + r * cell;
      // triângulo do d20 com leve degradê do corpo
      const tri = `M${x + cell / 2},${y + 14} L${x + cell - 14},${y + cell - 26} L${x + 14},${y + cell - 26} Z`;
      body += `<defs><linearGradient id="b${r}${c}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${kit.body}" stop-opacity="1"/><stop offset="1" stop-color="#000" stop-opacity="1"/></linearGradient></defs>`;
      body += `<path d="${tri}" fill="${kit.body}" stroke="#000" stroke-opacity="0.6" stroke-width="3"/>`;
      const sfx = `_${r}_${c}`;
      const inner = faceSvg(kit, "d20", label, "color")
        .replace(` width="${S}" height="${S}"`, ` x="${x + 14}" y="${y}" width="${cell - 28}" height="${cell - 28}"`)
        .replace(/id="(gem|metal|shadow|cutglow)"/g, `id="$1${sfx}"`)
        .replace(/url\(#(gem|metal|shadow|cutglow)\)/g, `url(#$1${sfx})`);
      body += inner;
    });
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg>`;
  fs.writeFileSync(outFile, render(svg, W));
  console.log("preview:", outFile);
}

function full(outDir, names) {
  for (const name of names) {
    const kit = KITS[name];
    const dir = path.join(outDir, "kits", name);
    fs.mkdirSync(dir, { recursive: true });
    for (const [die, cfg] of Object.entries(DICE)) {
      cfg.labels.forEach((label, i) => {
        const n = String(i + 1).padStart(2, "0");
        fs.writeFileSync(path.join(dir, `${die}_${n}.png`), render(faceSvg(kit, die, label, "color")));
        fs.writeFileSync(path.join(dir, `${die}_${n}_bump.png`), render(faceSvg(kit, die, label, "bump")));
      });
    }
    console.log(name, "ok");
  }
}

module.exports = { KITS, DICE, faceSvg };

if (require.main === module) {
  const [mode = "preview", out = "preview.png", ...rest] = process.argv.slice(2);
  if (mode === "preview") preview(out);
  else if (mode === "kitpreview") preview(rest[0] ? out : out, [rest[0]], rest.slice(1));
  else full(out, rest.length ? rest : Object.keys(KITS));
}
