import {
  AdventureItemId,
  CallMoveSourceKind,
  Category,
  computeCombatStats,
  createPrng,
  experienceForLevel,
  type HeldItemId,
  type LevelUpMove,
  movesKnownAtLevel,
  Nature,
  PokemonGender,
  rollGender,
  trainerMovesAtLevel,
} from "@pokemon-tactic/core";
import {
  AdventureRegionId,
  adventureSpecies,
  BICYCLE,
  GalarFlag,
  hasPersonality,
  KANTO_TRAINERS,
  KalosFlag,
  KantoFlag,
  KantoKeyItem,
  loadData,
  MEGA_RING,
  PERSONALITY_VALUES,
  SinnohFlag,
} from "@pokemon-tactic/data";
import { downloadTextFile } from "../../app/download-file";
import { readStored, unreadableCopies, writeStored } from "../../app/unreadable-copies";
import { REGIONS } from "../story/regions";

/** Un Pokémon du joueur, dans l'équipe ou au PC (plan 255). */
export interface OwnedPokemon {
  /** Identifiant stable dans la sauvegarde (pas l'id d'instance du combat). */
  uid: string;
  species: string;
  level: number;
  /** Expérience totale sur la courbe de l'espèce. */
  experience: number;
  /** PV actuels ; ils persistent d'un combat à l'autre jusqu'au soin (decision-1221). */
  currentHp: number;
  moveIds: string[];
  nature: Nature;
  /** Tiré une fois à la création ; il survit au combat, à l'évolution et au voyage. */
  gender: PokemonGender;
  /** La région où il a été reçu ou capturé : ailleurs, il n'obéit pas toujours (`obedience.ts`). */
  origin: AdventureRegionId;
  /** Pour les seules espèces à deux branches (Chenipotte, Coquiperl) : laquelle il suivra. */
  personality?: number;
  /** La Méga-Gemme choisie parmi celles du Sac, pour une espèce qui en a deux (`mega-stones.ts`). */
  megaStone?: HeldItemId;
}

/** Une capacité proposée à un Pokémon qui en connaît déjà quatre, en attente de la réponse du joueur. */
export interface PendingMove {
  uid: string;
  moveId: string;
}

/** Rencontres sauvages de la carte (plan 310). */
export interface WildRecord {
  /** Combats gagnés : ce qui fait se renouveler les rencontres. */
  wins: number;
  /** Étape quittée par son sauvage → rang du tirage où il en est parti. */
  gone: Record<string, number>;
  /** Étapes traversées : le rang du tirage en chemin ; absent tant que Red n'en a traversé aucune. */
  crossings?: number;
}

/** Là où se tient quelqu'un qui se balade (plan 337). */
export interface WandererPlace {
  /** `null` : parti se reposer, on ne le voit nulle part. */
  node: string | null;
  /** Le compte d'étapes de Red (`WandererRecord.steps`) quand il y est arrivé ou qu'il est parti. */
  since: number;
  /** Le niveau de son meilleur Pokémon s'il se bat là ; absent à un rendez-vous de la trame. */
  level?: number;
}

export interface WandererRecord {
  /** Étapes que Red a atteintes depuis que quelqu'un se balade. */
  steps: number;
  /** Par `Wanderer.id`. */
  places: Record<string, WandererPlace>;
}

/**
 * Où en était Red dans une région : ce que deux régions ne peuvent pas partager. Le reste (badges,
 * drapeaux, objets clés, dresseurs battus) porte des ids propres à sa région et reste dans la sauvegarde.
 */
export interface RegionPlace {
  /** Nœud de la carte du monde où se tient le joueur. */
  position: string;
  /** Dernier Centre Pokémon visité : là où ramène une défaite (decision-1209). */
  lastCenter: string;
  /** Absent d'une partie d'avant les rencontres visibles ou qui commence. */
  wilds?: WildRecord;
  /** Étapes déjà atteintes : on y roule. Absent d'une partie d'avant le vélo jusqu'à sa prochaine carte ouverte. */
  visited?: string[] | undefined;
  /** Ceux qui se baladent sur la carte ; absent d'une région sans eux, ou d'une partie d'avant eux. */
  wanderers?: WandererRecord | undefined;
}

export interface AdventureSave extends RegionPlace {
  version: number;
  playerName: string;
  /** Région en cours (plan 322) ; une partie écrite avant les régions s'ouvre à Kanto. */
  region: AdventureRegionId;
  team: OwnedPokemon[];
  box: OwnedPokemon[];
  bag: Partial<Record<AdventureItemId, number>>;
  /** Objets de quête (colis, Pokédex) et badges, par id. */
  keyItems: string[];
  badges: string[];
  money: number;
  /** Drapeaux de la trame. */
  flags: string[];
  /** Dresseurs battus (ils ne barrent plus le passage). */
  defeatedTrainers: string[];
  createdAt: string;
  /** Compteur pour les `uid`. */
  nextUid: number;
  /** Pokédex (plan 259) : espèces croisées en combat, espèces possédées un jour. */
  seen: string[];
  caught: string[];
  /** Écrites avec le résultat du combat, retirées une à une à la réponse (plan 311). */
  pendingMoves: PendingMove[];
  /** Les régions déjà commencées et quittées ; absent d'une partie qui n'a jamais voyagé. */
  leftRegions?: Partial<Record<AdventureRegionId, RegionPlace>>;
  /** À vélo ou sur sa monture (plan 336). */
  riding?: boolean;
}

function addSpecies(list: string[], species: string): void {
  if (!list.includes(species)) {
    list.push(species);
  }
}

/** Les espèces vues en combat (plan 259). */
export function registerSeen(save: AdventureSave, species: readonly string[]): void {
  for (const entry of species) {
    addSpecies(save.seen, entry);
  }
}

/** Les espèces possédées ; possédé vaut aussi vu. */
export function registerCaught(save: AdventureSave, species: readonly string[]): void {
  for (const entry of species) {
    addSpecies(save.caught, entry);
  }
  registerSeen(save, species);
}

/**
 * Inscrit au Pokédex tout ce que le joueur possède, sans que captures, dons et évolutions par objet
 * aient à y penser. Il ne voit que l'espèce du moment : une évolution en chaîne inscrit elle-même
 * les formes traversées.
 */
export function syncPokedex(save: AdventureSave): void {
  registerCaught(
    save,
    [...save.team, ...save.box].map((pokemon) => pokemon.species),
  );
}

const ADVENTURE_SAVE_VERSION = 1;
const STORAGE_KEY = "pt-adventure-save";
/** Les parties que le jeu n'a pas pu ouvrir. */
export const unreadableSaves = unreadableCopies(STORAGE_KEY);

const NATURES: readonly Nature[] = Object.values(Nature);

export function randomNature(random: () => number = Math.random): Nature {
  return NATURES[Math.floor(random() * NATURES.length)] ?? Nature.Hardy;
}

let playableMoves: ReadonlySet<string> | null = null;

/** Capacités que le moteur sait jouer (celles qui ont une surcouche tactique). */
export function isPlayableMove(moveId: string): boolean {
  if (playableMoves === null) {
    playableMoves = new Set(loadData().moves.map((move) => move.id));
  }
  return playableMoves.has(moveId);
}

function genderFor(species: string, random: () => number): PokemonGender {
  const definition = loadData().pokemon.find((entry) => entry.id === species);
  return definition === undefined
    ? PokemonGender.Genderless
    : rollGender(definition.genderRatio, random);
}

/** Le sexe d'un Pokémon d'une partie d'avant ce champ : tiré de son identité, donc le même à chaque lecture. */
function settledGender(pokemon: OwnedPokemon, createdAt: string): PokemonGender {
  let seed = 0;
  for (const character of `${createdAt}/${pokemon.uid}`) {
    seed = (Math.imul(seed, 31) + (character.codePointAt(0) ?? 0)) | 0;
  }
  return genderFor(pokemon.species, createPrng(seed));
}

export function maxHpOf(pokemon: Pick<OwnedPokemon, "species" | "level" | "nature">): number {
  const definition = loadData().pokemon.find((entry) => entry.id === pokemon.species);
  if (definition === undefined) {
    return 1;
  }
  return computeCombatStats(definition.baseStats, pokemon.level, pokemon.nature).hp;
}

/**
 * Capacités d'une espèce à `level`. Jamais vide : une espèce dont les premières capacités ne sont pas
 * codées (Ptitard et Hypocéan n'ont qu'Écume avant le niveau 7) prend la première jouable de sa liste,
 * sinon le moteur retomberait sur le jeu de capacités du Stade de Combat.
 */
export function startingMoves(species: string, level: number): string[] {
  const learnset = adventureSpecies(species).learnset;
  return orFirstPlayable(learnset, movesKnownAtLevel(learnset, level, isPlayableMove));
}

/** Celles d'un Pokémon de dresseur, qui sait toujours attaquer si sa liste le permet. */
export function trainerMoves(species: string, level: number): string[] {
  const learnset = adventureSpecies(species).learnset;
  const attacks = attackingMoves();
  return orFirstPlayable(
    learnset,
    trainerMovesAtLevel(learnset, level, isPlayableMove, (moveId) => attacks.has(moveId)),
  );
}

function orFirstPlayable(learnset: readonly LevelUpMove[], known: string[]): string[] {
  if (known.length > 0) {
    return known;
  }
  const first = learnset.find((entry) => isPlayableMove(entry.moveId));
  return [first?.moveId ?? "tackle"];
}

let attackingMoveIds: ReadonlySet<string> | null = null;

/**
 * Capacités qui font des dégâts en Aventure : Métronome compte, il en tire une au hasard ; pas celles qui
 * demandent d'avoir mangé une baie, aucun Pokémon n'y tient d'objet.
 */
function attackingMoves(): ReadonlySet<string> {
  attackingMoveIds ??= new Set(
    loadData()
      .moves.filter(
        (move) =>
          move.callMove === CallMoveSourceKind.RandomAll ||
          (move.category !== Category.Status && move.requiresEatenBerry !== true),
      )
      .map((move) => move.id),
  );
  return attackingMoveIds;
}

/** Met une question en attente ; la même capacité ne se demande qu'une fois à un Pokémon. */
export function addPendingMove(
  save: Pick<AdventureSave, "pendingMoves">,
  added: PendingMove,
): void {
  const { uid, moveId } = added;
  if (!save.pendingMoves.some((entry) => entry.uid === uid && entry.moveId === moveId)) {
    save.pendingMoves.push({ uid, moveId });
  }
}

/** Une équipe d'Aventure : six Pokémon, les autres vont au PC. */
export const ADVENTURE_TEAM_SIZE = 6;

/** Range un Pokémon reçu (capture, don) : dans l'équipe, au PC si elle est pleine. Vrai s'il part au PC. */
export function receivePokemon(save: AdventureSave, pokemon: OwnedPokemon): boolean {
  const toBox = save.team.length >= ADVENTURE_TEAM_SIZE;
  (toBox ? save.box : save.team).push(pokemon);
  return toBox;
}

/** Avance un Pokémon d'une place dans l'équipe : les premiers debout vont au combat. */
export function raiseInTeam(save: AdventureSave, index: number): void {
  const above = save.team[index - 1];
  const raised = save.team[index];
  if (above !== undefined && raised !== undefined) {
    save.team[index - 1] = raised;
    save.team[index] = above;
  }
}

/** Un Pokémon neuf à `level`, PV pleins, ses 4 dernières capacités apprises ; consomme un `uid`. */
export function createOwnedPokemon(
  save: Pick<AdventureSave, "nextUid" | "region">,
  species: string,
  level: number,
  random: () => number = Math.random,
): OwnedPokemon {
  const data = adventureSpecies(species);
  const nature = randomNature(random);
  const owned: OwnedPokemon = {
    uid: `mon-${save.nextUid}`,
    species,
    level,
    experience: experienceForLevel(data.growthRate, level),
    currentHp: 1,
    moveIds: startingMoves(species, level),
    nature,
    origin: save.region,
    ...(hasPersonality(species) ? { personality: Math.floor(random() * PERSONALITY_VALUES) } : {}),
    gender: genderFor(species, random),
  };
  owned.currentHp = maxHpOf(owned);
  save.nextUid++;
  return owned;
}

export function newAdventureSave(
  playerName: string,
  region: AdventureRegionId = AdventureRegionId.Kanto,
): AdventureSave {
  const { home } = REGIONS[region].story;
  return {
    version: ADVENTURE_SAVE_VERSION,
    playerName,
    region,
    team: [],
    box: [],
    // Deux Potions pour les premiers combats (décision du 2026-12-08).
    bag: { [AdventureItemId.Potion]: 2 },
    keyItems: [],
    badges: [],
    money: 3000,
    position: home,
    lastCenter: home,
    flags: [],
    defeatedTrainers: [],
    createdAt: new Date().toISOString(),
    nextUid: 1,
    seen: [],
    caught: [],
    pendingMoves: [],
    visited: [home],
  };
}

/**
 * Migrations, de la version N à N+1. Une sauvegarde ne se casse jamais quand une région sort
 * (decision-1228) : chaque changement de format ajoute une entrée ici.
 */
const MIGRATIONS: Readonly<
  Record<number, (save: Record<string, unknown>) => Record<string, unknown>>
> = {};

/** Moment de la trame → l'objet clé qu'il donne depuis peu : une partie qui l'a déjà vécu le reçoit en s'ouvrant. */
const LATE_KEY_ITEMS: Readonly<Record<string, string>> = {
  [KalosFlag.MegaScene]: MEGA_RING,
  [SinnohFlag.EternaBuildingFreed]: BICYCLE,
  [GalarFlag.Bike]: BICYCLE,
};

/**
 * Ce que gagne un joueur dans la ville du magasin de vélos ou juste après : une partie d'avant le vélo qui l'a déjà
 * reçoit la Bicyclette sans y revenir.
 */
const PAST_BIKE_SHOP: ReadonlySet<string> = new Set([
  KantoKeyItem.Cut,
  "plain-badge",
  "dynamo-badge",
  "bolt-badge",
  "cliff-badge",
]);

/** Les objets clés de la partie, avec ceux que son avancée lui vaut depuis peu. */
export function withLateKeyItems({ flags, keyItems, badges, visited }: AdventureSave): string[] {
  const late = new Set(flags.flatMap((flag) => LATE_KEY_ITEMS[flag] ?? []));
  if (visited === undefined && [...keyItems, ...badges].some((id) => PAST_BIKE_SHOP.has(id))) {
    late.add(BICYCLE);
  }
  return [...keyItems, ...[...late].filter((item) => !keyItems.includes(item))];
}

/** Blue ferme la marche dans la Tour Pokémon ; un seul des trois, selon le starter. */
const TOWER_RIVALS = KANTO_TRAINERS.filter(
  ({ site, kind }) => site === "pokemon-tower" && kind === "rival",
).map(({ id }) => id);

/** Les moments de la trame, avec la Tour Pokémon : une partie d'avant son drapeau n'en a que Blue battu et la Pokéflûte. */
function withLateFlags({ flags, keyItems, defeatedTrainers }: AdventureSave): string[] {
  const isTowerFreed =
    keyItems.includes(KantoKeyItem.PokeFlute) &&
    TOWER_RIVALS.some((id) => defeatedTrainers.includes(id));
  return isTowerFreed && !flags.includes(KantoFlag.TowerFreed)
    ? [...flags, KantoFlag.TowerFreed]
    : flags;
}

export function migrateSave(raw: unknown): AdventureSave {
  if (typeof raw !== "object" || raw === null) {
    throw new Error("save is not an object");
  }
  let save = raw as Record<string, unknown>;
  let version = typeof save.version === "number" ? save.version : 0;
  if (version > ADVENTURE_SAVE_VERSION) {
    throw new Error(`save version ${version} is newer than this game`);
  }
  while (version < ADVENTURE_SAVE_VERSION) {
    const migrate = MIGRATIONS[version];
    if (migrate === undefined) {
      throw new Error(`no migration from version ${version}`);
    }
    save = migrate(save);
    version++;
    save.version = version;
  }
  const { visited: _, ...defaults } = newAdventureSave("");
  const merged = { ...defaults, ...(save as Partial<AdventureSave>) } as AdventureSave;
  assertSaveShape(merged);
  // Une partie d'avant la règle peut garder deux fois la même question.
  const unique: Pick<AdventureSave, "pendingMoves"> = { pendingMoves: [] };
  for (const pending of merged.pendingMoves) {
    addPendingMove(unique, pending);
  }
  // Une partie sans provenance n'a jamais voyagé : tous ses Pokémon viennent de sa région.
  const createdAt = typeof save.createdAt === "string" ? save.createdAt : "";
  const completed = (pokemon: OwnedPokemon): OwnedPokemon => ({
    ...pokemon,
    origin: pokemon.origin ?? merged.region,
    gender: pokemon.gender ?? settledGender(pokemon, createdAt),
  });
  return {
    ...merged,
    ...unique,
    flags: withLateFlags(merged),
    keyItems: withLateKeyItems(merged),
    team: merged.team.map(completed),
    box: merged.box.map(completed),
  };
}

/** Une sauvegarde importée à la main peut être n'importe quoi : la forme se vérifie avant d'ouvrir la carte. */
function assertSaveShape(save: AdventureSave): void {
  const lists = [
    save.team,
    save.box,
    save.flags,
    save.defeatedTrainers,
    save.badges,
    save.keyItems,
    save.seen,
    save.caught,
    save.pendingMoves,
  ];
  if (!lists.every(Array.isArray)) {
    throw new Error("save lists are malformed");
  }
  if (!Object.hasOwn(REGIONS, save.region)) {
    throw new Error(`unknown region ${save.region}`);
  }
  assertPlaceShape(save);
  for (const [region, place] of Object.entries(save.leftRegions ?? {})) {
    if (!Object.hasOwn(REGIONS, region)) {
      throw new Error(`unknown region ${region}`);
    }
    assertPlaceShape(place);
  }
  if (typeof save.money !== "number" || typeof save.bag !== "object" || save.bag === null) {
    throw new Error("save money or bag is malformed");
  }
  for (const pending of save.pendingMoves) {
    if (typeof pending?.uid !== "string" || typeof pending.moveId !== "string") {
      throw new Error("save pending move is malformed");
    }
  }
  for (const pokemon of [...save.team, ...save.box]) {
    if (
      typeof pokemon?.species !== "string" ||
      typeof pokemon.level !== "number" ||
      !Array.isArray(pokemon.moveIds)
    ) {
      throw new Error("save Pokémon is malformed");
    }
    adventureSpecies(pokemon.species);
  }
}

function assertPlaceShape(place: RegionPlace): void {
  if (typeof place?.position !== "string" || typeof place.lastCenter !== "string") {
    throw new Error("save position is malformed");
  }
  const { wilds, visited } = place;
  if (visited !== undefined && !Array.isArray(visited)) {
    throw new Error("save visited steps are malformed");
  }
  if (
    wilds !== undefined &&
    (typeof wilds?.wins !== "number" ||
      typeof wilds.gone !== "object" ||
      wilds.gone === null ||
      !(wilds.crossings === undefined || typeof wilds.crossings === "number"))
  ) {
    throw new Error("save wild sightings are malformed");
  }
  assertWanderersShape(place.wanderers);
}

function assertWanderersShape(wanderers: WandererRecord | undefined): void {
  if (wanderers === undefined) {
    return;
  }
  const places = Object.values(wanderers?.places ?? { missing: null });
  const wellFormed = places.every(
    (place) =>
      (place?.node === null || typeof place?.node === "string") && typeof place.since === "number",
  );
  if (typeof wanderers?.steps !== "number" || !wellFormed) {
    throw new Error("save wanderers are malformed");
  }
}

export function loadAdventureSave(): AdventureSave | null {
  const text = readStored(STORAGE_KEY);
  if (text === null) {
    return null;
  }
  try {
    return migrateSave(JSON.parse(text));
  } catch (error) {
    // biome-ignore lint/suspicious/noConsole: une sauvegarde illisible doit laisser une trace
    console.error("adventure save unreadable", error);
    unreadableSaves.keep(text);
    return null;
  }
}

export function writeAdventureSave(save: AdventureSave): boolean {
  return writeStored(STORAGE_KEY, JSON.stringify(save));
}

/** Télécharge la sauvegarde en fichier JSON (export obligatoire, decision-1208). */
export function exportAdventureSave(save: AdventureSave): void {
  downloadTextFile(
    `pokemon-tactics-aventure-${save.playerName || "partie"}.json`,
    JSON.stringify(save, null, 2),
    "application/json",
  );
}

/** Ouvre un sélecteur de fichier et rend la sauvegarde lue, migrée ; `null` si annulé. */
export function importAdventureSave(): Promise<AdventureSave | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/json,.json";
    input.addEventListener("cancel", () => resolve(null));
    input.addEventListener("change", () => {
      const file = input.files?.[0];
      if (file === undefined) {
        resolve(null);
        return;
      }
      file
        .text()
        .then((text) => resolve(migrateSave(JSON.parse(text))))
        .catch(reject);
    });
    input.click();
  });
}
