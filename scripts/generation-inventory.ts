/**
 * Inventaire d'une génération à ajouter au roster (skill `/generation`).
 *
 * Usage : pnpm generation:inventory <n> [--sprites] [--json <chemin>]
 *
 * Sort sur stdout un Markdown prêt à coller dans `docs/plans/NNN-generation-<n>.md`, et écrit le
 * même inventaire en JSON (par défaut dans le dossier temporaire du système). `--sprites` sonde
 * PMDCollab (AnimData.xml et en-têtes HTTP, rien n'est écrit dans le dépôt) ; sans lui, seul
 * l'état local des sprites est donné.
 *
 * Le tri des capacités et des talents est un premier tri par gabarit de description : une capacité
 * non codée dont la description courte (nombres, types, stats, statuts et météo remplacés par des
 * jokers) est celle d'une capacité codée est « exprimable », avec ce jumeau comme modèle. Tout le
 * reste est à confirmer au cadrage du lot.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { XMLParser } from "fast-xml-parser";
import { abilityHandlers } from "../packages/data/src/abilities/ability-definitions.js";
import { getTypeName } from "../packages/data/src/i18n/type-names.js";
import { itemHandlers } from "../packages/data/src/items/item-definitions.js";
import type { ReferencePokemon } from "../packages/data/src/loaders/reference-types.js";
import { tacticalOverrides } from "../packages/data/src/overrides/tactical.js";
import { playablePokemon } from "../packages/data/src/playable/playable-pokemon.js";
import {
  getLegalMoves,
  initializeLearnsetResolver,
} from "../packages/data/src/team/learnset-resolver.js";

const ROOT = resolve(import.meta.dirname, "..");
const REFERENCE = join(ROOT, "packages/data/reference");
const MIN_PLAYABLE_MOVES = 4;
const NAME_LANGUAGES = ["fr", "en", "es"];

// --- Référence -----------------------------------------------------------------------------

interface RefNames {
  en: string;
  fr: string | null;
}

interface RefPokemon extends ReferencePokemon {
  evolutions: { toId: string; method: string; condition: string | null }[];
  forms: (NonNullable<ReferencePokemon["forms"]>[number] & {
    formName: string;
    formType: string;
  })[];
  flags: { isLegendary: boolean; isMythical: boolean };
}

interface RefMove {
  id: string;
  names: RefNames;
  type: string;
  category: string;
  power: number | null;
  priority: number;
  target: string;
  flags: Record<string, boolean>;
  shortDescription: { en: string | null };
}

interface RefAbility {
  id: string;
  names: RefNames;
  shortDescription: { en: string | null };
}

interface RefItem {
  id: string;
  generation: number;
  names: RefNames;
  category: string;
  shortDescription: { en: string | null };
}

function readReference<T>(file: string): T[] {
  const parsed: unknown = JSON.parse(readFileSync(join(REFERENCE, file), "utf8"));
  if (!Array.isArray(parsed)) {
    throw new Error(`${file} : un tableau est attendu`);
  }
  return parsed as T[];
}

function englishText(text: { en: string | null }): string {
  return text.en ?? "";
}

function frName(names: RefNames): string {
  return names.fr ?? `${names.en} (nom FR absent de la référence)`;
}

function cell(text: string): string {
  return text.replaceAll("|", "/").replaceAll("\n", " ");
}

// --- Arguments -----------------------------------------------------------------------------

interface Options {
  generation: number;
  probeSprites: boolean;
  jsonPath: string;
}

function parseOptions(argv: string[]): Options {
  const generation = Number(argv.find((arg) => /^\d+$/.test(arg)));
  if (!Number.isInteger(generation) || generation < 1 || generation > 9) {
    throw new Error(
      "Usage : pnpm generation:inventory <n> [--sprites] [--json <chemin>], n de 1 à 9",
    );
  }
  const jsonIndex = argv.indexOf("--json");
  const jsonArgument = jsonIndex >= 0 ? argv[jsonIndex + 1] : undefined;
  return {
    generation,
    probeSprites: argv.includes("--sprites"),
    jsonPath: jsonArgument
      ? resolve(jsonArgument)
      : join(tmpdir(), "generation-inventory", `generation-${generation}.json`),
  };
}

// --- Gabarits de description -------------------------------------------------------------------

const TYPE_WORDS = [
  "normal",
  "fire",
  "water",
  "grass",
  "electric",
  "ice",
  "fighting",
  "poison",
  "ground",
  "flying",
  "psychic",
  "bug",
  "rock",
  "ghost",
  "dragon",
  "dark",
  "steel",
  "fairy",
];

const TEMPLATE_JOKERS: [RegExp, string][] = [
  [
    /\b(rain dance|sunny day|snowscape|a sandstorm|sandstorm|harsh sunlight|strong sunlight|sunlight|hail|snow|rain)\b/gi,
    "WEATHER",
  ],
  [
    /\b(sp\. atk|sp\. def|special attack|special defense|attack|defense|speed|accuracy|evasiveness|evasion)\b/gi,
    "STAT",
  ],
  [/\b(badly poison|poison|burn|paralyze|freeze|frostbite|sleep|confuse)\b/gi, "STATUS"],
  [new RegExp(`\\b(${TYPE_WORDS.join("|")})\\b`, "gi"), "TYPE"],
  [/\d+(\.\d+)?/g, "#"],
];

function descriptionTemplate(description: string): string {
  let template = description.trim().toLowerCase();
  for (const [pattern, joker] of TEMPLATE_JOKERS) {
    template = template.replace(pattern, joker);
  }
  return template;
}

// --- Tri des capacités -------------------------------------------------------------------------

type MoveVerdict = "exprimable" | "nouvelle" | "à adapter" | "hors périmètre";

const OUT_OF_SCOPE = /terastal|tera type|dynamax|z-move|z-crystal/i;
const ADAPT_RULES: [RegExp, string][] = [
  [/happiness|friendship/i, "bonheur (inexistant dans le jeu)"],
  [/hidden power|\bivs?\b/i, "IV (inexistants dans le jeu)"],
  [
    /switch(es)? out|switching|replacement|forces the target to switch|leaves the field/i,
    "switch (précédents : Demi-Tour en frappe et repli, Relais vers un allié adjacent)",
  ],
];
const ALLY_RULE = "allié (précédent : Coup d'Main sur un allié adjacent)";
const ALLY_TARGETS = new Set(["adjacentAlly", "allies", "adjacentAllyOrSelf"]);
const STANDARD_TARGETS = new Set(["normal", "self", "adjacentFoe", "any", "randomNormal"]);
const TARGET_LABELS: Record<string, string> = {
  allAdjacentFoes: "tous les adversaires adjacents",
  allAdjacent: "tous les adjacents",
  all: "tout le terrain",
  foeSide: "côté adverse",
  allySide: "côté allié",
  allyTeam: "toute l'équipe",
  scripted: "cible scriptée (riposte)",
  adjacentAlly: "un allié adjacent",
  allies: "les alliés",
  adjacentAllyOrSelf: "soi ou un allié adjacent",
};
const FLAG_LABELS: Record<string, string> = {
  wind: "vent",
  sound: "son",
  pulse: "onde",
  bullet: "projectile",
  slicing: "tranchant",
  charge: "2 tours",
  recharge: "recharge",
  distance: "longue portée",
};

interface MoveInventory {
  id: string;
  fr: string;
  type: string;
  typeFr: string;
  category: string;
  power: number | null;
  speciesCount: number;
  species: string[];
  verdict: MoveVerdict;
  twin: { id: string; fr: string } | null;
  adaptation: string[];
  note: string;
}

function categoryGroup(category: string): "status" | "damage" {
  return category === "status" ? "status" : "damage";
}

function twinKey(move: RefMove): string {
  return `${categoryGroup(move.category)}|${descriptionTemplate(englishText(move.shortDescription))}`;
}

function buildTwinIndex(moves: RefMove[], coded: ReadonlySet<string>): Map<string, RefMove[]> {
  const index = new Map<string, RefMove[]>();
  for (const move of moves) {
    if (coded.has(move.id) && englishText(move.shortDescription) !== "") {
      const bucket = index.get(twinKey(move)) ?? [];
      bucket.push(move);
      index.set(twinKey(move), bucket);
    }
  }
  return index;
}

function adaptationReasons(move: RefMove): string[] {
  const reasons: string[] = [];
  if (!STANDARD_TARGETS.has(move.target)) {
    reasons.push(`cible : ${TARGET_LABELS[move.target] ?? move.target}`);
  }
  for (const [flag, label] of Object.entries(FLAG_LABELS)) {
    if (move.flags[flag]) {
      reasons.push(label);
    }
  }
  if (/hits \d+(-\d+)? times/i.test(englishText(move.shortDescription))) {
    reasons.push("coups multiples");
  }
  if (move.priority !== 0) {
    reasons.push(`priorité ${move.priority > 0 ? "+" : ""}${move.priority}`);
  }
  return reasons;
}

function classifyMove(
  move: RefMove,
  species: string[],
  twins: Map<string, RefMove[]>,
): MoveInventory {
  const description = englishText(move.shortDescription);
  const base = {
    id: move.id,
    fr: frName(move.names),
    type: move.type,
    typeFr: getTypeName(move.type, "fr"),
    category: move.category,
    power: move.power && move.power > 0 ? move.power : null,
    speciesCount: species.length,
    species,
    note: description,
  };
  if (OUT_OF_SCOPE.test(description) || move.id.startsWith("tera-")) {
    return { ...base, verdict: "hors périmètre", twin: null, adaptation: [] };
  }
  const reasons = adaptationReasons(move);
  const adaptRule = ADAPT_RULES.find(([pattern]) => pattern.test(description));
  if (adaptRule || ALLY_TARGETS.has(move.target)) {
    const why = adaptRule ? adaptRule[1] : ALLY_RULE;
    return { ...base, verdict: "à adapter", twin: null, adaptation: [why, ...reasons] };
  }
  const candidates = twins.get(twinKey(move)) ?? [];
  const twin = candidates.find((candidate) => candidate.type === move.type) ?? candidates[0];
  if (!twin) {
    return {
      ...base,
      verdict: "nouvelle",
      twin: null,
      adaptation: ["mécanique à concevoir", ...reasons],
    };
  }
  if (twin.target !== move.target) {
    reasons.push(`cible autre que celle du jumeau (${move.target}, jumeau ${twin.target})`);
  }
  return {
    ...base,
    verdict: "exprimable",
    twin: { id: twin.id, fr: frName(twin.names) },
    adaptation: reasons,
  };
}

// --- Tri des talents ---------------------------------------------------------------------------

type AbilityVerdict = "exprimable" | "nouveau" | "sans effet" | "switch, à adapter";

const NO_EFFECT =
  /no (competitive )?(effect|use)|after battle|wild|encounter|outside of battle|hatch|\begg\b|contest/i;
const SWITCH_ABILITY = /switch|leav(es|ing) (the )?(battle|field)|flee|escape|\btrap/i;

interface AbilityInventory {
  id: string;
  fr: string;
  verdict: AbilityVerdict;
  twin: { id: string; fr: string } | null;
  baseOf: string[];
  otherSlotOf: string[];
  note: string;
}

// --- Objets ------------------------------------------------------------------------------------

type ItemVerdict = "utile en combat" | "sans effet en combat";

const ITEM_NO_EFFECT =
  /\bEXP\b|experience|effort values|money|happiness|friendship|level-based evolution|escape from any wild|encounter|contest|coolness|beauty|cuteness|smartness|toughness/i;
/** Objets de sac rangés en `heldItem` par la référence (objets X, baies d'EV). */
const BAG_ITEM = /raises happiness|effort values/i;

interface ItemInventory {
  id: string;
  fr: string;
  verdict: ItemVerdict;
  speciesSpecific: string | null;
  note: string;
}

// --- Sprites -----------------------------------------------------------------------------------

const KEY_ANIMATIONS = ["Idle", "Walk", "Attack", "Hurt", "Sleep", "Faint"];

interface SpriteConfig {
  pokedexEntries: { number: string; name: string; form?: string }[];
  baseUrl: string;
  outputDir: string;
}

interface SpriteProbe {
  id: string;
  status: number;
  portrait: boolean;
  missingAnimations: string[];
}

function readPath(value: unknown, path: string[]): unknown {
  let current = value;
  for (const key of path) {
    if (typeof current !== "object" || current === null || !(key in current)) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[key];
  }
  return current;
}

function animationList(xml: string): { name: string; copyOf: string | null }[] {
  const parser = new XMLParser({ ignoreAttributes: false, isArray: (name) => name === "Anim" });
  const parsed: unknown = parser.parse(xml);
  const anims = readPath(parsed, ["AnimData", "Anims", "Anim"]);
  if (!Array.isArray(anims)) {
    return [];
  }
  return anims.flatMap((anim: unknown) => {
    const name = readPath(anim, ["Name"]);
    const copyOf = readPath(anim, ["CopyOf"]);
    return typeof name === "string"
      ? [{ name, copyOf: typeof copyOf === "string" ? copyOf : null }]
      : [];
  });
}

async function probeSprite(baseUrl: string, pokemon: RefPokemon): Promise<SpriteProbe> {
  const number = String(pokemon.dexNumber).padStart(4, "0");
  const animData = await fetch(`${baseUrl}/sprite/${number}/AnimData.xml`);
  if (!animData.ok) {
    return {
      id: pokemon.id,
      status: animData.status,
      portrait: false,
      missingAnimations: KEY_ANIMATIONS,
    };
  }
  const anims = animationList(await animData.text());
  const missingAnimations: string[] = [];
  for (const key of KEY_ANIMATIONS) {
    const anim = anims.find((candidate) => candidate.name === key);
    const sheetUrl = `${baseUrl}/sprite/${number}/${anim?.copyOf ?? key}-Anim.png`;
    const sheet = anim ? await fetch(sheetUrl, { method: "HEAD" }) : null;
    if (!sheet?.ok) {
      missingAnimations.push(key);
    }
  }
  const portrait = await fetch(`${baseUrl}/portrait/${number}/Normal.png`, { method: "HEAD" });
  return { id: pokemon.id, status: 200, portrait: portrait.ok, missingAnimations };
}

async function probeSprites(baseUrl: string, species: RefPokemon[]): Promise<SpriteProbe[]> {
  const queue = [...species];
  const results: SpriteProbe[] = [];
  await Promise.all(
    Array.from({ length: 8 }, async () => {
      for (let next = queue.shift(); next; next = queue.shift()) {
        results.push(await probeSprite(baseUrl, next));
      }
    }),
  );
  return results;
}

// --- Inventaire --------------------------------------------------------------------------------

interface NamedRef {
  id: string;
  fr: string;
}

interface AbilityRef extends NamedRef {
  coded: boolean;
}

interface SpeciesRef extends NamedRef {
  generation: number;
}

interface SpeciesInventory {
  dex: number;
  id: string;
  fr: string;
  types: string[];
  inRoster: boolean;
  playableMoves: number;
  legalMoves: number;
  baseAbility: AbilityRef | null;
  otherAbilities: AbilityRef[];
  evolvesFrom: SpeciesRef | null;
  evolutions: SpeciesRef[];
  forms: { id: string; kind: string }[];
  isLegendary: boolean;
  /** Langues dont `packages/data/src/i18n/pokemon-names.<langue>.json` n'a pas l'espèce. */
  missingNames: string[];
  sprite: { inConfig: boolean; extracted: boolean; probe: SpriteProbe | null };
}

interface Inventory {
  generation: number;
  generatedAt: string;
  jsonPath: string;
  counts: {
    codedMoves: number;
    codedAbilities: number;
    codedItems: number;
    roster: number;
    rosterGenerations: number[];
  };
  species: SpeciesInventory[];
  missingMoves: MoveInventory[];
  missingAbilities: AbilityInventory[];
  itemGeneration: number;
  heldItems: ItemInventory[];
  megaStones: number;
  crossLinks: {
    fromEarlier: { from: SpeciesRef; to: SpeciesRef }[];
    toEarlier: { from: SpeciesRef; to: SpeciesRef }[];
    toLater: { from: SpeciesRef; to: SpeciesRef }[];
    rosterLosingFinal: string[];
  };
  spritesProbed: boolean;
  outputDir: string;
}

async function buildInventory(options: Options): Promise<Inventory> {
  const n = options.generation;
  const pokemon = readReference<RefPokemon>("pokemon.json");
  const moves = readReference<RefMove>("moves.json");
  const abilities = readReference<RefAbility>("abilities.json");
  const items = readReference<RefItem>("items.json");
  initializeLearnsetResolver(pokemon);

  const pokemonById = new Map(pokemon.map((entry) => [entry.id, entry]));
  const moveById = new Map(moves.map((entry) => [entry.id, entry]));
  const abilityById = new Map(abilities.map((entry) => [entry.id, entry]));
  const codedMoves = new Set(Object.keys(tacticalOverrides));
  const codedAbilities = new Set<string>(abilityHandlers.map((handler) => handler.id));
  const codedItems = new Set<string>(itemHandlers.map((handler) => handler.id));
  const roster = new Set(playablePokemon.map((entry) => entry.id));
  const rosterGenerations = [
    ...new Set([...roster].flatMap((id) => pokemonById.get(id)?.generation ?? [])),
  ].sort((a, b) => a - b);

  const spriteConfigRaw: unknown = JSON.parse(
    readFileSync(join(ROOT, "scripts/sprite-config.json"), "utf8"),
  );
  const spriteConfig = spriteConfigRaw as SpriteConfig;
  const spriteNames = new Set(spriteConfig.pokedexEntries.map((entry) => entry.name));

  const generationSpecies = pokemon
    .filter((entry) => entry.generation === n)
    .sort((a, b) => a.dexNumber - b.dexNumber);
  const probes = options.probeSprites
    ? new Map(
        (await probeSprites(spriteConfig.baseUrl, generationSpecies)).map((probe) => [
          probe.id,
          probe,
        ]),
      )
    : null;

  const abilityRef = (id: string): AbilityRef => {
    const ability = abilityById.get(id);
    return { id, fr: ability ? frName(ability.names) : id, coded: codedAbilities.has(id) };
  };
  const nameFiles = NAME_LANGUAGES.map((language) => {
    const names: unknown = JSON.parse(
      readFileSync(join(ROOT, `packages/data/src/i18n/pokemon-names.${language}.json`), "utf8"),
    );
    return { language, names: typeof names === "object" && names !== null ? names : {} };
  });
  const speciesRef = (id: string): SpeciesRef => {
    const entry = pokemonById.get(id);
    return { id, fr: entry ? frName(entry.names) : id, generation: entry?.generation ?? 0 };
  };

  const missingMoveSpecies = new Map<string, string[]>();
  const species: SpeciesInventory[] = generationSpecies.map((entry) => {
    const legal = [...getLegalMoves(entry.id)];
    for (const moveId of legal) {
      if (!codedMoves.has(moveId)) {
        missingMoveSpecies.set(moveId, [...(missingMoveSpecies.get(moveId) ?? []), entry.id]);
      }
    }
    const { ability1, ability2, hidden } = entry.abilities;
    return {
      dex: entry.dexNumber,
      id: entry.id,
      fr: frName(entry.names),
      types: entry.types,
      inRoster: roster.has(entry.id),
      playableMoves: legal.filter((moveId) => codedMoves.has(moveId)).length,
      legalMoves: legal.length,
      baseAbility: ability1 ? abilityRef(ability1) : null,
      otherAbilities: [...new Set([ability2, hidden])].flatMap((id) =>
        id && id !== ability1 ? [abilityRef(id)] : [],
      ),
      evolvesFrom: entry.evolvesFrom ? speciesRef(entry.evolvesFrom) : null,
      evolutions: entry.evolutions.map((evolution) => speciesRef(evolution.toId)),
      forms: entry.forms.map((form) => ({ id: form.id, kind: form.formType })),
      isLegendary: entry.flags.isLegendary || entry.flags.isMythical,
      missingNames: nameFiles
        .filter(({ names }) => !Object.hasOwn(names, entry.id))
        .map(({ language }) => language),
      sprite: {
        inConfig: spriteNames.has(entry.id),
        extracted: existsSync(join(ROOT, spriteConfig.outputDir, entry.id)),
        probe: probes?.get(entry.id) ?? null,
      },
    };
  });

  const twins = buildTwinIndex(moves, codedMoves);
  const missingMoves = [...missingMoveSpecies]
    .flatMap(([moveId, holders]) => {
      const move = moveById.get(moveId);
      return move ? [classifyMove(move, holders, twins)] : [];
    })
    .sort((a, b) => b.speciesCount - a.speciesCount || a.fr.localeCompare(b.fr));

  const abilityTwins = new Map<string, RefAbility>();
  for (const ability of abilities) {
    if (codedAbilities.has(ability.id) && englishText(ability.shortDescription) !== "") {
      abilityTwins.set(descriptionTemplate(englishText(ability.shortDescription)), ability);
    }
  }
  const missingAbilityIds = new Set(
    species.flatMap((entry) =>
      [entry.baseAbility, ...entry.otherAbilities].flatMap((ability) =>
        ability && !ability.coded ? [ability.id] : [],
      ),
    ),
  );
  const missingAbilities = [...missingAbilityIds]
    .map((id): AbilityInventory => {
      const ability = abilityById.get(id);
      const description = ability ? englishText(ability.shortDescription) : "";
      const twin = abilityTwins.get(descriptionTemplate(description));
      let verdict: AbilityVerdict = "nouveau";
      if (NO_EFFECT.test(description)) {
        verdict = "sans effet";
      } else if (SWITCH_ABILITY.test(description)) {
        verdict = "switch, à adapter";
      } else if (twin) {
        verdict = "exprimable";
      }
      return {
        id,
        fr: ability ? frName(ability.names) : id,
        verdict,
        twin: verdict === "exprimable" && twin ? { id: twin.id, fr: frName(twin.names) } : null,
        baseOf: species.filter((entry) => entry.baseAbility?.id === id).map((entry) => entry.fr),
        otherSlotOf: species
          .filter((entry) => entry.otherAbilities.some((other) => other.id === id))
          .map((entry) => entry.fr),
        note: description,
      };
    })
    .sort(
      (a, b) =>
        b.baseOf.length - a.baseOf.length ||
        b.otherSlotOf.length - a.otherSlotOf.length ||
        a.fr.localeCompare(b.fr),
    );

  // La référence date les objets de Gen 2 et 3 tous en 3, et ceux de Gen 9 en 0.
  let itemGeneration = n;
  if (n <= 3) {
    itemGeneration = 3;
  } else if (n === 9) {
    itemGeneration = 0;
  }
  const speciesNames = pokemon.filter((entry) => entry.names.en.length > 3);
  const generationItems = items.filter(
    (item) => item.generation === itemGeneration && !codedItems.has(item.id),
  );
  const verdictOrder: ItemVerdict[] = ["utile en combat", "sans effet en combat"];
  const heldItems = generationItems
    .filter(
      (item) =>
        item.category !== "mega-stone" &&
        (/^held/i.test(englishText(item.shortDescription)) ||
          (item.category === "heldItem" && !BAG_ITEM.test(englishText(item.shortDescription)))),
    )
    .map((item): ItemInventory => {
      const description = englishText(item.shortDescription);
      const effect = description.split(/Breeding:|Traded/)[0] ?? description;
      const owner = speciesNames.find((entry) =>
        new RegExp(`\\b${entry.names.en}\\b`).test(effect),
      );
      return {
        id: item.id,
        fr: frName(item.names),
        verdict: ITEM_NO_EFFECT.test(description) ? "sans effet en combat" : "utile en combat",
        speciesSpecific: owner ? frName(owner.names) : null,
        note: description,
      };
    })
    .sort(
      (a, b) =>
        verdictOrder.indexOf(a.verdict) - verdictOrder.indexOf(b.verdict) ||
        a.fr.localeCompare(b.fr),
    );

  const fromEarlier = species.flatMap((entry) =>
    entry.evolvesFrom && entry.evolvesFrom.generation < n
      ? [{ from: entry.evolvesFrom, to: speciesRef(entry.id) }]
      : [],
  );
  const linksTo = (keep: (generation: number) => boolean): { from: SpeciesRef; to: SpeciesRef }[] =>
    species.flatMap((entry) =>
      entry.evolutions
        .filter((evolution) => keep(evolution.generation))
        .map((evolution) => ({ from: speciesRef(entry.id), to: evolution })),
    );

  return {
    generation: n,
    generatedAt: new Date().toISOString().slice(0, 10),
    jsonPath: options.jsonPath,
    counts: {
      codedMoves: codedMoves.size,
      codedAbilities: codedAbilities.size,
      codedItems: codedItems.size,
      roster: roster.size,
      rosterGenerations,
    },
    species,
    missingMoves,
    missingAbilities,
    itemGeneration,
    heldItems,
    megaStones: generationItems.filter((item) => item.category === "mega-stone").length,
    crossLinks: {
      fromEarlier,
      toEarlier: linksTo((generation) => generation < n),
      toLater: linksTo((generation) => generation > n),
      rosterLosingFinal: [
        ...new Set(fromEarlier.filter((link) => roster.has(link.from.id)).map((l) => l.from.fr)),
      ],
    },
    spritesProbed: options.probeSprites,
    outputDir: spriteConfig.outputDir,
  };
}

// --- Markdown ----------------------------------------------------------------------------------

function lotVolumes(inventory: Inventory) {
  const notInRoster = inventory.species.filter((entry) => !entry.inRoster);
  const enough = (entry: SpeciesInventory): boolean => entry.playableMoves >= MIN_PLAYABLE_MOVES;
  const inScopeMoves = inventory.missingMoves.filter((move) => move.verdict !== "hors périmètre");
  const otherAbilities = inventory.missingAbilities.filter(
    (ability) => ability.baseOf.length === 0,
  );
  return {
    A: notInRoster.filter((entry) => enough(entry) && entry.baseAbility?.coded),
    B: notInRoster.filter((entry) => enough(entry) && !entry.baseAbility?.coded),
    baseAbilities: inventory.missingAbilities.filter((ability) => ability.baseOf.length > 0),
    C1: inScopeMoves.filter((move) => move.verdict === "exprimable"),
    C2: inScopeMoves.filter((move) => move.verdict !== "exprimable"),
    D: otherAbilities,
    E: notInRoster.filter((entry) => !enough(entry)),
    forms: inventory.species.filter((entry) => entry.forms.some((form) => form.kind !== "mega")),
    megas: inventory.species.filter((entry) => entry.forms.some((form) => form.kind === "mega")),
    F: inventory.heldItems.filter((item) => item.verdict === "utile en combat"),
    outOfScope: inventory.missingMoves.filter((move) => move.verdict === "hors périmètre"),
    inScopeMoves,
  };
}

function countBy<T>(list: T[], key: (entry: T) => string): string {
  const counts = new Map<string, number>();
  for (const entry of list) {
    counts.set(key(entry), (counts.get(key(entry)) ?? 0) + 1);
  }
  return [...counts].map(([label, count]) => `${count} ${label}`).join(", ");
}

function renderMarkdown(inventory: Inventory): string {
  const n = inventory.generation;
  const lots = lotVolumes(inventory);
  const { species, missingMoves, missingAbilities, heldItems, crossLinks } = inventory;
  const lines: string[] = [];
  const out = (line = ""): void => {
    lines.push(line);
  };
  const types = (list: string[]): string => list.map((type) => getTypeName(type, "fr")).join("/");
  const withGeneration = (ref: SpeciesRef): string =>
    ref.generation === n ? ref.fr : `${ref.fr} (Gen ${ref.generation})`;
  const playableCounts = species.map((entry) => entry.playableMoves);
  const itemLabel =
    inventory.itemGeneration === 0
      ? "sans génération dans la référence, donc Gen 9"
      : `datés Gen ${inventory.itemGeneration} dans la référence`;
  const baseMissing = species.filter((entry) => entry.baseAbility && !entry.baseAbility.coded);

  out(`## Inventaire (\`pnpm generation:inventory ${n}\`, ${inventory.generatedAt})`);
  out();
  out(
    `Référence : \`packages/data/reference/pokemon.json\`, ${species.length} espèces de Gen ${n} (n° ${species[0]?.dex ?? "?"} à ${species.at(-1)?.dex ?? "?"}). ` +
      `Roster actuel : ${inventory.counts.roster} entrées, générations ${inventory.counts.rosterGenerations.join(", ")}. ` +
      `Codés : ${inventory.counts.codedMoves} capacités, ${inventory.counts.codedAbilities} talents, ${inventory.counts.codedItems} objets.`,
  );
  out();
  out(
    "Capacités jouables = learnset légal (niveau, CT, tuteur, chaîne d'évolution, op-sets) ∩ capacités codées ; talent de base = `ability1`, le seul que le chargeur donne.",
  );
  out();
  out("| Mesure | Valeur |");
  out("|---|---|");
  out(
    `| Espèces de Gen ${n} | ${species.length} (${species.filter((entry) => !entry.evolvesFrom).length} sans pré-évolution, ${species.filter((entry) => entry.evolvesFrom).length} évolutions, ${species.filter((entry) => entry.isLegendary).length} légendaires ou fabuleux) |`,
  );
  const inRoster = species.filter((entry) => entry.inRoster);
  out(
    `| Déjà au roster | ${inRoster.length} (noms manquants dans \`pokemon-names.*.json\` : ${inRoster.filter((entry) => entry.missingNames.length > 0).length}) |`,
  );
  out(
    `| Avec ${MIN_PLAYABLE_MOVES} capacités jouables ou plus | ${species.filter((entry) => entry.playableMoves >= MIN_PLAYABLE_MOVES).length} (de ${Math.min(...playableCounts)} à ${Math.max(...playableCounts)}) |`,
  );
  out(
    `| Sous le seuil de ${MIN_PLAYABLE_MOVES} | ${lots.E.length}${lots.E.length ? ` : ${lots.E.map((entry) => `${entry.fr} (${entry.playableMoves})`).join(", ")}` : ""} |`,
  );
  out(
    `| Talent de base non codé | ${baseMissing.length} espèces, ${lots.baseAbilities.length} talents |`,
  );
  out(`| Jouables sans code neuf (lot A) | ${lots.A.length} |`);
  out(
    `| Capacités des learnsets non codées | ${missingMoves.length} : ${countBy(missingMoves, (move) => move.verdict)} |`,
  );
  out(
    `| Talents non codés (tous emplacements) | ${missingAbilities.length} : ${countBy(missingAbilities, (ability) => ability.verdict)} |`,
  );
  out(
    `| Objets tenus non codés ${itemLabel} | ${heldItems.length} (${lots.F.length} utiles en combat)${inventory.megaStones ? ` ; ${inventory.megaStones} méga-gemmes hors périmètre` : ""} |`,
  );
  out(
    `| Espèces avec formes à part | ${lots.forms.length} (hors méga) ; ${lots.megas.length} avec méga, hors périmètre |`,
  );
  out();

  out("### Espèces");
  out();
  out(
    "| N° | Espèce | Types | Roster | Cap. jouables / légales | Talent de base | Pré-évolution | Évolutions | Formes |",
  );
  out("|---|---|---|---|---|---|---|---|---|");
  for (const entry of species) {
    const base = entry.baseAbility
      ? `${entry.baseAbility.fr}${entry.baseAbility.coded ? "" : " **(non codé)**"}`
      : "aucun";
    out(
      `| ${entry.dex} | ${entry.fr} | ${types(entry.types)} | ${entry.inRoster ? "oui" : ""} | ${entry.playableMoves} / ${entry.legalMoves} | ${base} | ${entry.evolvesFrom ? withGeneration(entry.evolvesFrom) : ""} | ${entry.evolutions.map(withGeneration).join(", ")} | ${entry.forms.map((form) => `${form.id} (${form.kind})`).join(", ")} |`,
    );
  }
  out();

  out("### Capacités non codées");
  out();
  out(
    "Premier tri par gabarit de description : « exprimable » = même effet qu'une capacité codée (le jumeau, modèle à copier) ; « à adapter » = bonheur, IV, switch ou allié ; « nouvelle » = rien de comparable ; « hors périmètre » = téracristal, Dynamax, capacités Z.",
  );
  out();
  out(
    "| Capacité (id) | Esp. | Type | Cat. | Puiss. | Tri | Jumeau ou raison | Effet (référence) |",
  );
  out("|---|---|---|---|---|---|---|---|");
  for (const move of missingMoves) {
    const why = move.twin
      ? `comme ${move.twin.fr}`
      : move.verdict === "à adapter"
        ? (move.adaptation[0] ?? "")
        : "";
    out(
      `| ${move.fr} (${move.id}) | ${move.speciesCount} | ${move.typeFr} | ${move.category} | ${move.power ?? ""} | ${move.verdict} | ${why} | ${cell(move.note)} |`,
    );
  }
  out();

  out("### Capacités à adaptation tactique (`move-pattern-designer`)");
  out();
  out(
    "Toute capacité neuve reçoit un ciblage. Celles-ci demandent un vrai choix de motif ; les autres partent du ciblage de leur jumeau, à confirmer par le même agent.",
  );
  out();
  out("| Capacité (id) | Esp. | Pourquoi |");
  out("|---|---|---|");
  for (const move of lots.inScopeMoves.filter((entry) => entry.adaptation.length > 0)) {
    out(`| ${move.fr} (${move.id}) | ${move.speciesCount} | ${move.adaptation.join(" ; ")} |`);
  }
  out();

  out("### Talents non codés");
  out();
  out("| Talent (id) | Tri | Talent de base de | Autre emplacement de | Effet (référence) |");
  out("|---|---|---|---|---|");
  for (const ability of missingAbilities) {
    const verdict = ability.twin ? `exprimable (comme ${ability.twin.fr})` : ability.verdict;
    out(
      `| ${ability.fr} (${ability.id}) | ${verdict} | ${ability.baseOf.join(", ")} | ${ability.otherSlotOf.join(", ")} | ${cell(ability.note)} |`,
    );
  }
  out();

  out(`### Objets tenus non codés (${itemLabel})`);
  out();
  if (n <= 3) {
    out(
      "La référence date les objets de Gen 2 et de Gen 3 tous en Gen 3 : la liste mêle les deux.",
    );
    out();
  }
  out("| Objet (id) | Tri | Propre à | Effet (référence) |");
  out("|---|---|---|---|");
  for (const item of heldItems) {
    out(
      `| ${item.fr} (${item.id}) | ${item.verdict} | ${item.speciesSpecific ?? ""} | ${cell(item.note)} |`,
    );
  }
  out();

  out("### Évolutions croisées avec les générations précédentes");
  out();
  for (const link of crossLinks.fromEarlier) {
    out(`- ${withGeneration(link.from)} → ${link.to.fr}`);
  }
  for (const link of crossLinks.toEarlier) {
    out(`- ${link.from.fr} → ${withGeneration(link.to)} (pré-évolution d'une espèce existante)`);
  }
  if (crossLinks.fromEarlier.length + crossLinks.toEarlier.length === 0) {
    out("Aucune.");
  }
  out();
  if (crossLinks.rosterLosingFinal.length > 0) {
    out(
      `Espèces du roster qui cessent d'être « dernière évolution » : ${crossLinks.rosterLosingFinal.join(", ")}. \`final-evolution-stage.ts\` suit sans édition ; les tirages graine des tests changent.`,
    );
    out();
  }
  if (crossLinks.toLater.length > 0) {
    out(
      `Évolutions vers une génération future : ${crossLinks.toLater.map((link) => `${link.from.fr} → ${withGeneration(link.to)}`).join(", ")}.`,
    );
    out();
  }

  out("### Sprites PMDCollab");
  out();
  const inConfig = species.filter((entry) => entry.sprite.inConfig).length;
  const extracted = species.filter((entry) => entry.sprite.extracted).length;
  out(
    `- Dans \`scripts/sprite-config.json\` : ${inConfig} / ${species.length} ; extraits dans \`${inventory.outputDir}\` : ${extracted} / ${species.length}.`,
  );
  if (inventory.spritesProbed) {
    const probes = species.flatMap((entry) =>
      entry.sprite.probe ? [{ fr: entry.fr, probe: entry.sprite.probe }] : [],
    );
    const present = probes.filter(({ probe }) => probe.status === 200);
    const list = (entries: { fr: string }[]): string =>
      entries.length ? entries.map((entry) => entry.fr).join(", ") : "aucune";
    out(
      `- Sonde PMDCollab : ${present.length} / ${probes.length} présentes ; absentes : ${list(probes.filter(({ probe }) => probe.status !== 200))}.`,
    );
    out(`- Sans portrait : ${list(present.filter(({ probe }) => !probe.portrait))}.`);
    const missingKey = present.filter(({ probe }) =>
      probe.missingAnimations.some((anim) => anim !== "Faint"),
    );
    out(
      `- Animation clé manquante (Idle, Walk, Attack, Hurt, Sleep) : ${missingKey.length ? missingKey.map(({ fr, probe }) => `${fr} (${probe.missingAnimations.join(", ")})`).join(", ") : "aucune"}.`,
    );
    out(
      `- Sans K.O. (Faint) : ${present.filter(({ probe }) => probe.missingAnimations.includes("Faint")).length} / ${present.length}, état normal du pipeline.`,
    );
  } else {
    out(
      "- PMDCollab non sondé : relancer avec `--sprites` (lit AnimData.xml et les en-têtes, n'écrit rien).",
    );
  }
  if (lots.forms.length > 0) {
    out(
      `- Formes à part, hors sonde (sprites PMDCollab dans un sous-dossier de l'espèce) : ${lots.forms
        .map(
          (entry) =>
            `${entry.fr} (${entry.forms
              .filter((form) => form.kind !== "mega")
              .map((form) => form.id)
              .join(", ")})`,
        )
        .join(", ")}.`,
    );
  }
  out();

  out("## Découpage proposé");
  out();
  out("| Lot | Contenu | Volume |");
  out("|---|---|---|");
  out(
    `| A | Roster sans code neuf : \`playable-pokemon.ts\`, sprites, noms | ${lots.A.length} espèces |`,
  );
  out(
    `| B | Talents de base manquants : ${lots.baseAbilities.map((ability) => ability.fr).join(", ") || "aucun"} | ${lots.baseAbilities.length} talents, ${lots.B.length} espèces de plus |`,
  );
  out(`| C1 | Capacités exprimables (jumeau codé) | ${lots.C1.length} capacités |`);
  out(
    `| C2 | Capacités nouvelles ou à adapter | ${lots.C2.length} capacités (${countBy(lots.C2, (move) => move.verdict)}) |`,
  );
  out(
    `| D | Talents des autres emplacements | ${lots.D.length} talents (${countBy(lots.D, (ability) => ability.verdict) || "aucun"}) |`,
  );
  out(
    `| E | Cas particuliers : espèces sous le seuil${lots.E.length ? ` (${lots.E.map((entry) => entry.fr).join(", ")})` : ""}, formes à part | ${lots.E.length} espèces, ${lots.forms.length} à formes |`,
  );
  out(`| F | Objets tenus utiles en combat | ${lots.F.length} objets |`);
  out();
  out(
    `Méga-évolutions (hors périmètre, aucune dans le jeu) : ${lots.megas.map((entry) => entry.fr).join(", ") || "aucune"}.`,
  );
  out();
  out(
    `Hors périmètre, non comptés : ${lots.outOfScope.map((move) => `${move.fr} (${move.speciesCount} esp.)`).join(", ") || "aucune capacité"}${inventory.megaStones ? ` ; ${inventory.megaStones} méga-gemmes` : ""}.`,
  );
  return `${lines.join("\n")}\n`;
}

const options = parseOptions(process.argv.slice(2));
const inventory = await buildInventory(options);
mkdirSync(dirname(options.jsonPath), { recursive: true });
const lots = lotVolumes(inventory);
const ids = (list: { id: string }[]): string[] => list.map((entry) => entry.id);
const lotIds = {
  A: ids(lots.A),
  B: { abilities: ids(lots.baseAbilities), species: ids(lots.B) },
  C1: ids(lots.C1),
  C2: ids(lots.C2),
  D: ids(lots.D),
  E: { species: ids(lots.E), forms: ids(lots.forms) },
  F: ids(lots.F),
};
writeFileSync(options.jsonPath, `${JSON.stringify({ ...inventory, lots: lotIds }, null, 1)}\n`);
process.stderr.write(`JSON écrit : ${options.jsonPath}\n`);
process.stdout.write(renderMarkdown(inventory));
