/**
 * finn-dice: kits de dados customizados para o Dice So Nice.
 *
 * Sistemas registrados (cada jogador escolhe o seu em
 * Configurações > Dice So Nice > Aparência):
 *
 *  - Finn Saltão (Orelha-de-Prata) .......... aventura em Cucoa
 *  - Grupo dos Anões (cada um com o cristal dele):
 *      Thorgar (Guerreiro, Zaboo) ........... rubi, forja
 *      Voran (Ladino Soulknife, Ronaldo) .... ametista, lâminas psíquicas
 *      Akrov (Monge, Leo) ................... safira, contas de oração
 *      Durel (Mago, Icaro) .................. esmeralda, astrolábio
 *      Vorun (Clérigo, Mindu) ............... âmbar, runas ancestrais
 *  - A Profecia da Cruz Branca:
 *      Mestre ............................... obsidiana, cruz pátea, dragão negro
 *
 * Todos os sistemas têm d4 (texto), d6, d8, d10, d12, d20 e d100 (imagens + relevo).
 */

const MODULE_ID = "finn-dice";
const MODULE_PATH = `modules/${MODULE_ID}`;

// Ordem das faces do d10 e do d100: por padrão 1..9 e depois "0" (valor 10).
// Se o número que aparece no dado não bater com o resultado no chat,
// troque para true (coloca a face "0" / "00" na frente).
const D10_ZERO_FIRST = false;

// Dados com imagem nas faces. "rotate" = d10/d100, cuja última face é o "0"/"00".
const IMAGE_DICE = [
  { type: "d6",   count: 6 },
  { type: "d8",   count: 8 },
  { type: "d10",  count: 10, rotate: true },
  { type: "d12",  count: 12 },
  { type: "d20",  count: 20 },
  { type: "d100", count: 10, rotate: true }
];

function faces(folder, die, count, suffix = "", rotate = false) {
  const list = Array.from({ length: count }, (_, i) => {
    const n = String(i + 1).padStart(2, "0");
    return `${MODULE_PATH}/${folder}/${die}_${n}${suffix}.png`;
  });
  if (rotate && D10_ZERO_FIRST) list.unshift(list.pop());
  return list;
}

let DiceSystemClass = null;
async function loadDiceSystem() {
  if (DiceSystemClass !== null) return DiceSystemClass;
  try {
    const url = foundry?.utils?.getRoute
      ? foundry.utils.getRoute("modules/dice-so-nice/api.js")
      : "/modules/dice-so-nice/api.js";
    DiceSystemClass = (await import(url)).DiceSystem ?? false;
  } catch (err) {
    console.warn(`${MODULE_ID} | DiceSystem indisponível, usando addSystem legado`, err);
    DiceSystemClass = false;
  }
  return DiceSystemClass;
}

async function registerSystem(dice3d, id, name, group) {
  const DiceSystem = await loadDiceSystem();
  if (DiceSystem) dice3d.addSystem(new DiceSystem(id, name, "default", group));
  else dice3d.addSystem({ id, name }, "default"); // Dice So Nice antigo
}

async function preload(dice3d, id) {
  try {
    if (typeof dice3d.preloadPresets === "function") await dice3d.preloadPresets(id);
  } catch (err) {
    console.warn(`${MODULE_ID} | preloadPresets(${id}) falhou (não é crítico)`, err);
  }
}

// ======================================================================
// Finn Saltão (inalterado desde a v0.2)
// ======================================================================
const FINN = {
  id: "finn",
  name: "Finn Saltão (Orelha-de-Prata)",
  group: "Finn Saltão",
  colorsets: {
    finn_prata: {
      name: "finn_prata", description: "Orelha-de-Prata (aço e latão)", category: "Finn Saltão",
      foreground: "#C9A24B", background: "#8E99A4", outline: "#2B2F36", edge: "#5C6670",
      texture: "metal", material: "metal", font: "Georgia", visibility: "visible"
    },
    finn_inspiracao: {
      name: "finn_inspiracao", description: "Inspiração Bárdica (latão polido)", category: "Finn Saltão",
      foreground: "#1B2A4A", background: "#C9A24B", outline: "#F3E3B3", edge: "#8A6A22",
      texture: "bronze01", material: "metal", font: "Georgia", visibility: "visible"
    },
    finn_arcano: {
      name: "finn_arcano", description: "Engrenagem arcana (bronze e brasa)", category: "Finn Saltão",
      foreground: "#FFB347", background: "#4A2F1A", outline: "#1A0F08", edge: "#7A4B26",
      texture: "bronze03", material: "metal", font: "Georgia", visibility: "visible"
    }
  },
  diceColorset: { d4: "finn_prata", d6: "finn_arcano", d8: "finn_inspiracao", d10: "finn_prata",
                  d12: "finn_prata", d20: "finn_prata", d100: "finn_prata" }
};

async function registerFinn(dice3d) {
  for (const cs of Object.values(FINN.colorsets)) dice3d.addColorset(cs);
  await registerSystem(dice3d, FINN.id, FINN.name, FINN.group);
  dice3d.addDicePreset({ type: "d4", labels: ["1", "2", "3", "4"], system: FINN.id,
                         colorset: FINN.diceColorset.d4, font: "Georgia" });
  for (const die of IMAGE_DICE) {
    dice3d.addDicePreset({
      type: die.type,
      labels: faces("assets/faces", die.type, die.count, "", die.rotate),
      bumpMaps: faces("assets/faces", die.type, die.count, "_bump", die.rotate),
      system: FINN.id,
      colorset: FINN.diceColorset[die.type]
    });
  }
  await preload(dice3d, FINN.id);
}

// ======================================================================
// Grupo dos Anões: um kit por personagem (imagens em assets/kits/<id>/)
// Cores geradas junto com as faces (tools/dicegen/gen.js).
// ======================================================================
const DWARF_GROUP = "Grupo dos Anões";
const DWARF_KITS = [
  { id: "thorgar", name: "Thorgar (Guerreiro, Zaboo)", cristal: "rubi",
    foreground: "#EE4A31", background: "#3B1712", outline: "#1A0604", edge: "#B8682F", material: "metal" },
  { id: "voran", name: "Voran (Ladino Soulknife, Ronaldo)", cristal: "ametista",
    foreground: "#9D5EFF", background: "#150F24", outline: "#07040E", edge: "#7A6A96", material: "glass" },
  { id: "akrov", name: "Akrov (Monge, Leo)", cristal: "safira",
    foreground: "#3E8CFF", background: "#12203B", outline: "#040A17", edge: "#A3AFBD", material: "metal" },
  { id: "durel", name: "Durel (Mago, Icaro)", cristal: "esmeralda",
    foreground: "#2FC46A", background: "#0E2A20", outline: "#03130A", edge: "#B98C3B", material: "metal" },
  { id: "vorun", name: "Vorun (Clérigo, Mindu)", cristal: "âmbar",
    foreground: "#F2B431", background: "#2A174A", outline: "#150A24", edge: "#C38E28", material: "metal" }
];

// ======================================================================
// Mestre: A Profecia da Cruz Branca (dragão negro e a seita da cruz branca)
// ======================================================================
const GM_GROUP = "A Profecia da Cruz Branca";
const GM_KITS = [
  { id: "cruzbranca", name: "Mestre (A Profecia da Cruz Branca)", cristal: "obsidiana e cruz branca",
    foreground: "#E2DCCF", background: "#0B0B0D", outline: "#000000", edge: "#363940", material: "glass" }
];

async function registerDwarfKit(dice3d, kit, group = DWARF_GROUP, prefix = "anao_") {
  const colorset = `${prefix}${kit.id}`;
  dice3d.addColorset({
    name: colorset,
    description: `${kit.name}: ${kit.cristal}`,
    category: group,
    foreground: kit.foreground,
    background: kit.background,
    outline: kit.outline,
    edge: kit.edge,
    texture: "none",
    material: kit.material,
    font: "Georgia",
    visibility: "visible"
  });
  const system = `${prefix}${kit.id}`;
  await registerSystem(dice3d, system, kit.name, group);
  dice3d.addDicePreset({ type: "d4", labels: ["1", "2", "3", "4"], system, colorset, font: "Georgia" });
  const folder = `assets/kits/${kit.id}`;
  for (const die of IMAGE_DICE) {
    dice3d.addDicePreset({
      type: die.type,
      labels: faces(folder, die.type, die.count, "", die.rotate),
      bumpMaps: faces(folder, die.type, die.count, "_bump", die.rotate),
      system,
      colorset
    });
  }
  await preload(dice3d, system);
}

Hooks.once("diceSoNiceReady", async (dice3d) => {
  await registerFinn(dice3d);
  for (const kit of DWARF_KITS) await registerDwarfKit(dice3d, kit);
  for (const kit of GM_KITS) await registerDwarfKit(dice3d, kit, GM_GROUP, "mestre_");
  console.log(`${MODULE_ID} | ${1 + DWARF_KITS.length + GM_KITS.length} sistemas de dados registrados`);
});
